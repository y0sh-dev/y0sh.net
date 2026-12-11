interface AssetsBinding {
  fetch(request: Request): Promise<Response>;
}

export interface Env {
  ASSETS: AssetsBinding;
  DISCORD_WEBHOOK_URL?: string;
  RATE_LIMIT_SALT?: string;
}

interface ContactPayload {
  name?: unknown;
  replyPlatform?: unknown;
  replyTo?: unknown;
  message?: unknown;
  website?: unknown;
}

interface HtmlRewriterElement {
  setAttribute(name: string, value: string): void;
}

declare const HTMLRewriter: {
  new (): {
    on(selector: string, handlers: { element(el: HtmlRewriterElement): void }): {
      transform(response: Response): Response;
    };
  };
};

const RATE_LIMIT_WINDOW_SEC = 3600;
const RATE_LIMIT_MAX_REQUESTS = 2;
const MAX_CONTACT_BODY_BYTES = 8192;

const PLATFORM_LABELS: Record<string, string> = {
  none: 'None',
  email: 'Email',
  discord: 'Discord',
  github: 'GitHub',
  x: 'X',
  other: 'Other',
};

function applyCommonSecurityHeaders(headers: Headers, isHttps: boolean): void {
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  if (isHttps) {
    headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
}

function generateNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function buildCsp(nonce: string): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    "form-action 'self'",
  ].join('; ');
}

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  isHttps: boolean,
  extraHeaders?: Record<string, string>
): Response {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  applyCommonSecurityHeaders(headers, isHttps);
  return new Response(JSON.stringify(body), { status, headers });
}

function normalizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

async function hashIpDaily(ip: string, env: Env): Promise<string> {
  const day = new Date().toISOString().slice(0, 10);
  const salt = env.RATE_LIMIT_SALT ?? 'y0sh-net-daily-salt';
  const data = new TextEncoder().encode(`${day}:${salt}:${ip}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  const bytes = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < 16; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

async function isRateLimited(request: Request, env: Env): Promise<boolean> {
  const ip = request.headers.get('CF-Connecting-IP');
  if (!ip) return false;

  const cache = (caches as unknown as { default?: Cache }).default;
  if (!cache) return false;

  const ipHash = await hashIpDaily(ip, env);
  const cacheKey = new Request(`https://rate-limit.y0sh.net/contact/${ipHash}`, {
    method: 'GET',
  });

  const now = Math.floor(Date.now() / 1000);
  let count = 0;
  let resetAt = now + RATE_LIMIT_WINDOW_SEC;

  const existing = await cache.match(cacheKey);
  if (existing) {
    try {
      const data = (await existing.json()) as { count?: number; resetAt?: number };
      if (typeof data.resetAt === 'number' && data.resetAt > now) {
        count = typeof data.count === 'number' ? data.count : 0;
        resetAt = data.resetAt;
      }
    } catch {}
  }

  if (count >= RATE_LIMIT_MAX_REQUESTS) {
    return true;
  }

  const ttl = Math.max(1, resetAt - now);
  await cache.put(
    cacheKey,
    new Response(JSON.stringify({ count: count + 1, resetAt }), {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': `public, max-age=${ttl}`,
      },
    })
  );

  return false;
}

function isSameOriginRequest(request: Request, requestOrigin: string): boolean {
  const secFetchSite = request.headers.get('Sec-Fetch-Site');
  if (secFetchSite === 'cross-site') {
    return false;
  }

  const origin = request.headers.get('Origin');
  if (origin && origin !== requestOrigin) {
    return false;
  }

  return true;
}

async function handleContact(request: Request, env: Env, url: URL): Promise<Response> {
  const isHttps = url.protocol === 'https:';

  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405, isHttps);
  }

  if (!isSameOriginRequest(request, url.origin)) {
    return jsonResponse({ error: 'Forbidden.' }, 403, isHttps);
  }

  const contentType = request.headers.get('Content-Type') ?? '';
  if (!contentType.toLowerCase().startsWith('application/json')) {
    return jsonResponse({ error: 'Unsupported content type.' }, 415, isHttps);
  }

  const contentLengthHeader = request.headers.get('Content-Length');
  if (contentLengthHeader) {
    const declaredBytes = Number(contentLengthHeader);
    if (Number.isFinite(declaredBytes) && declaredBytes > MAX_CONTACT_BODY_BYTES) {
      return jsonResponse({ error: 'Payload too large.' }, 413, isHttps);
    }
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return jsonResponse({ error: 'Failed to read request body.' }, 400, isHttps);
  }

  if (new TextEncoder().encode(rawBody).byteLength > MAX_CONTACT_BODY_BYTES) {
    return jsonResponse({ error: 'Payload too large.' }, 413, isHttps);
  }

  let payload: ContactPayload;
  try {
    payload = JSON.parse(rawBody) as ContactPayload;
  } catch {
    return jsonResponse({ error: 'Invalid JSON payload.' }, 400, isHttps);
  }

  // Honeypot check: silently accept bot submissions without forwarding.
  if (typeof payload.website === 'string' && payload.website.trim().length > 0) {
    return jsonResponse({ ok: true }, 200, isHttps);
  }

  if (await isRateLimited(request, env)) {
    return jsonResponse(
      { error: 'Too many requests. Please wait a bit and try again.' },
      429,
      isHttps,
      { 'Retry-After': String(RATE_LIMIT_WINDOW_SEC) }
    );
  }

  const name = normalizeString(payload.name, 100);
  const rawPlatform = normalizeString(payload.replyPlatform, 20).toLowerCase() || 'none';
  const platform = rawPlatform in PLATFORM_LABELS ? rawPlatform : 'other';
  const replyTo = normalizeString(payload.replyTo, 200);
  const message = typeof payload.message === 'string' ? payload.message.trim() : '';

  if (platform !== 'none' && replyTo.length === 0) {
    return jsonResponse(
      { error: 'Reply handle or address is required for the selected platform.' },
      400,
      isHttps
    );
  }
  if (message.length === 0) {
    return jsonResponse({ error: 'Message is required.' }, 400, isHttps);
  }
  if (message.length > 2000) {
    return jsonResponse({ error: 'Message must be 2000 characters or fewer.' }, 400, isHttps);
  }

  if (!env.DISCORD_WEBHOOK_URL) {
    return jsonResponse({ error: 'Contact endpoint is not configured yet.' }, 503, isHttps);
  }

  const replyLine =
    platform === 'none' || !replyTo
      ? '(none)'
      : `[${PLATFORM_LABELS[platform]}] ${replyTo}`;

  const lines = [
    '**y0sh.net contact**',
    `Name: ${name || '(anonymous)'}`,
    `Reply-To: ${replyLine}`,
    '',
    message,
  ];

  const webhookRes = await fetch(env.DISCORD_WEBHOOK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      content: lines.join('\n').slice(0, 2000),
      allowed_mentions: { parse: [] },
    }),
  });

  if (!webhookRes.ok) {
    return jsonResponse({ error: 'Failed to deliver message.' }, 502, isHttps);
  }

  return jsonResponse({ ok: true }, 200, isHttps);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const isHttps = url.protocol === 'https:';

    if (url.pathname === '/api/contact') {
      return handleContact(request, env, url);
    }

    const assetRes = await env.ASSETS.fetch(request);
    const headers = new Headers(assetRes.headers);
    applyCommonSecurityHeaders(headers, isHttps);

    const contentType = headers.get('Content-Type') ?? '';
    if (contentType.toLowerCase().includes('text/html')) {
      const nonce = generateNonce();
      headers.set('Content-Security-Policy', buildCsp(nonce));

      const rewritten = new HTMLRewriter()
        .on('script', {
          element(el) {
            el.setAttribute('nonce', nonce);
          },
        })
        .transform(
          new Response(assetRes.body, {
            status: assetRes.status,
            statusText: assetRes.statusText,
            headers,
          })
        );

      return rewritten;
    }

    return new Response(assetRes.body, {
      status: assetRes.status,
      statusText: assetRes.statusText,
      headers,
    });
  },
};
