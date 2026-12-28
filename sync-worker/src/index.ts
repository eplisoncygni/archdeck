/**
 * ArchDeck Cloud Sync Worker (TypeScript on Cloudflare Workers + KV)
 *
 * Stores one JSON progress blob per SHA-256(email:pin) key.
 * Raw email and PIN are hashed on the client and never stored here.
 *
 * Routes:
 *   GET  /health      -> Liveness check
 *   GET  /sync/:key   -> Fetch { state, updatedAt } (404 if not yet created)
 *   PUT  /sync/:key   -> Save { state, updatedAt } (max 256 KB)
 */

export interface Env {
  ARCHDECK_SYNC: KVNamespace;
}

const KEY_PATTERN = /^[a-f0-9]{64}$/;
const MAX_BODY_BYTES = 262_144; // 256 KB safety cap

function getCorsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get('Origin') || '';
  const isAllowed =
    origin === 'https://eplisoncygni.github.io' ||
    origin.startsWith('http://localhost:') ||
    origin.startsWith('http://127.0.0.1:');

  return {
    'Access-Control-Allow-Origin': isAllowed ? origin : 'https://eplisoncygni.github.io',
    'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function jsonResponse(data: unknown, status: number, request: Request): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...getCorsHeaders(request),
    },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: getCorsHeaders(request) });
    }

    const url = new URL(request.url);

    // Health check
    if (url.pathname === '/health' && request.method === 'GET') {
      return jsonResponse({ ok: true, service: 'archdeck-sync' }, 200, request);
    }

    // Match /sync/:64-hex-key
    const match = url.pathname.match(/^\/sync\/([a-f0-9]+)$/);
    if (!match) {
      return jsonResponse({ error: 'Not found' }, 404, request);
    }

    const syncKey = match[1];
    if (!KEY_PATTERN.test(syncKey)) {
      return jsonResponse({ error: 'Invalid sync key format' }, 400, request);
    }

    // Read progress blob
    if (request.method === 'GET') {
      const raw = await env.ARCHDECK_SYNC.get(syncKey);
      if (!raw) {
        return jsonResponse({ error: 'No synced progress found' }, 404, request);
      }
      return new Response(raw, {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
          ...getCorsHeaders(request),
        },
      });
    }

    // Write progress blob
    if (request.method === 'PUT') {
      const contentLength = Number(request.headers.get('Content-Length') || 0);
      if (contentLength > MAX_BODY_BYTES) {
        return jsonResponse({ error: 'Payload too large (max 256 KB)' }, 413, request);
      }

      const rawText = await request.text();
      if (rawText.length > MAX_BODY_BYTES) {
        return jsonResponse({ error: 'Payload too large (max 256 KB)' }, 413, request);
      }

      let parsed: { state?: unknown; updatedAt?: unknown };
      try {
        parsed = JSON.parse(rawText);
      } catch {
        return jsonResponse({ error: 'Invalid JSON body' }, 400, request);
      }

      if (!parsed || typeof parsed !== 'object' || !parsed.state || typeof parsed.state !== 'object') {
        return jsonResponse({ error: 'Body must include a "state" object' }, 400, request);
      }

      const updatedAt = typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now();
      const envelope = JSON.stringify({ state: parsed.state, updatedAt });

      await env.ARCHDECK_SYNC.put(syncKey, envelope);
      return jsonResponse({ ok: true, updatedAt }, 200, request);
    }

    return jsonResponse({ error: 'Method not allowed' }, 405, request);
  },
};
