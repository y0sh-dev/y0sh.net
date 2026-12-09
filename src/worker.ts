interface AssetsBinding {
  fetch(request: Request): Promise<Response>;
}

export interface Env {
  ASSETS: AssetsBinding;
  DISCORD_WEBHOOK_URL?: string;
}

interface ContactPayload {
  name?: unknown;
  replyPlatform?: unknown;
  replyTo?: unknown;
  message?: unknown;
  website?: unknown;
}

const PLATFORM_LABELS: Record<string, string> = {
  none: 'None',
  email: 'Email',
  discord: 'Discord',
  github: 'GitHub',
  x: 'X',
  other: 'Other',
};

const RATE_LIMIT_WINDOW_SEC = 3600;
const RATE_LIMIT_MAX_REQUESTS = 2;

function jsonResponse(body: Record<string, unknown>, status: number, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...extraHeaders,
    },
  });
}

async function isRateLimited(request: Request): Promise<boolean> {
  const ip = request.headers.get('CF-Connecting-IP');
  if (!ip) return false;

  const cache = (caches as unknown as { default?: Cache }).default;
  if (!cache) return false;

  const cacheKey = new Request(`https://rate-limit.y0sh.net/contact/${encodeURIComponent(ip)}`, {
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

function normalizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/contact') {
      if (request.method !== 'POST') {
        return jsonResponse({ error: 'Method not allowed.' }, 405);
      }

      let payload: ContactPayload;
      try {
        payload = (await request.json()) as ContactPayload;
      } catch {
        return jsonResponse({ error: 'Invalid JSON payload.' }, 400);
      }

      // Honeypot check: silently accept bot submissions without forwarding.
      if (typeof payload.website === 'string' && payload.website.trim().length > 0) {
        return jsonResponse({ ok: true }, 200);
      }

      if (await isRateLimited(request)) {
        return jsonResponse(
          { error: 'Too many requests. Please wait a few minutes and try again.' },
          429,
          { 'Retry-After': String(RATE_LIMIT_WINDOW_SEC) }
        );
      }

      const name = normalizeString(payload.name, 100);
      const rawPlatform = normalizeString(payload.replyPlatform, 20).toLowerCase() || 'none';
      const platform = rawPlatform in PLATFORM_LABELS ? rawPlatform : 'other';
      const replyTo = normalizeString(payload.replyTo, 200);
      const message = typeof payload.message === 'string' ? payload.message.trim() : '';

      if (platform !== 'none' && replyTo.length === 0) {
        return jsonResponse({ error: 'Reply handle or address is required for the selected platform.' }, 400);
      }
      if (message.length === 0) {
        return jsonResponse({ error: 'Message is required.' }, 400);
      }
      if (message.length > 2000) {
        return jsonResponse({ error: 'Message must be 2000 characters or fewer.' }, 400);
      }

      if (!env.DISCORD_WEBHOOK_URL) {
        return jsonResponse({ error: 'Contact endpoint is not configured yet.' }, 503);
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
        return jsonResponse({ error: 'Failed to deliver message.' }, 502);
      }

      return jsonResponse({ ok: true }, 200);
    }

    return env.ASSETS.fetch(request);
  },
};
