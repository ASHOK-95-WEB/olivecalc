/**
 * OliveCalc Cloudflare Worker Entry Point
 * Serves /api/* routes securely and falls back to Static Assets binding (./public).
 */

import {
  jsonResponse,
  checkAccessPin,
  checkRateLimit,
  validateChatPayload
} from './security.js';
import { getProviderStatus, routeAiRequest } from './ai-router.js';

export default {
  async fetch(request, env) {
    var url = new URL(request.url);
    var origin = (env && env.ALLOWED_ORIGIN) || '*';

    if (url.pathname.startsWith('/api/')) {
      if (request.method === 'OPTIONS') {
        return jsonResponse({ ok: true }, 204, origin);
      }

      if (url.pathname === '/api/health' && request.method === 'GET') {
        return jsonResponse({
          ok: true,
          service: 'olivecalc',
          status: getProviderStatus(env)
        }, 200, origin);
      }

      if (url.pathname === '/api/chat' && request.method === 'POST') {
        var pinCheck = checkAccessPin(request, env);
        if (!pinCheck.ok) {
          return jsonResponse({ ok: false, error: pinCheck.error }, 401, origin);
        }

        var rateCheck = checkRateLimit(request, env);
        if (!rateCheck.ok) {
          return jsonResponse({ ok: false, error: rateCheck.error }, 429, origin);
        }

        var body;
        try {
          body = await request.json();
        } catch (err) {
          return jsonResponse({ ok: false, error: 'Invalid JSON body.' }, 400, origin);
        }

        var valid = validateChatPayload(body, env);
        if (!valid.ok) {
          return jsonResponse({ ok: false, error: valid.error }, 400, origin);
        }

        var result = await routeAiRequest(valid.data, env);
        return jsonResponse(result, result.ok ? 200 : (result.status || 502), origin);
      }

      return jsonResponse({ ok: false, error: 'Not found.' }, 404, origin);
    }

    if (env && env.ASSETS && env.ASSETS.fetch) {
      return env.ASSETS.fetch(request);
    }

    return new Response('OliveCalc Static Assets binding unavailable.', { status: 500 });
  }
};
