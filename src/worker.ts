interface AssetsBinding {
  fetch(request: Request): Promise<Response>;
}

export interface Env {
  ASSETS: AssetsBinding;
  DISCORD_WEBHOOK_URL?: string;
}

interface ContactPayload {
  name?: unknown;
  replyTo?: unknown;
  message?: unknown;
  website?: unknown;
}

function jsonResponse(body: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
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

      const name = normalizeString(payload.name, 100);
      const replyTo = normalizeString(payload.replyTo, 200);
      const message = typeof payload.message === 'string' ? payload.message.trim() : '';

      if (message.length === 0) {
        return jsonResponse({ error: 'Message is required.' }, 400);
      }
      if (message.length > 2000) {
        return jsonResponse({ error: 'Message must be 2000 characters or fewer.' }, 400);
      }

      if (!env.DISCORD_WEBHOOK_URL) {
        return jsonResponse({ error: 'Contact endpoint is not configured yet.' }, 503);
      }

      const lines = [
        '**y0sh.net contact**',
        `Name: ${name || '(anonymous)'}`,
        `Reply-To: ${replyTo || '(none)'}`,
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
