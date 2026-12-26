/**
 * OliveCalc Backend Security Helpers
 * - Optional shared access PIN check (APP_ACCESS_PIN secret)
 * - Simple in-memory per-IP rate limiter (best-effort per isolate)
 * - Request size, provider, message, and image validation
 * - Safe JSON response helpers with security headers
 */

var ALLOWED_PROVIDERS = {
  openai: true,
  gemini: true,
  anthropic: true
};

var rateBuckets = new Map();

export function securityHeaders(extra) {
  var h = {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Cache-Control': 'no-store'
  };
  if (extra) {
    var keys = Object.keys(extra);
    for (var i = 0; i < keys.length; i++) {
      h[keys[i]] = extra[keys[i]];
    }
  }
  return h;
}

export function jsonResponse(payload, status, origin) {
  var headers = securityHeaders({
    'Content-Type': 'application/json; charset=utf-8'
  });
  if (origin) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = 'POST, GET, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type, X-OliveCalc-Pin';
  }
  return new Response(JSON.stringify(payload), {
    status: status || 200,
    headers: headers
  });
}

export function checkAccessPin(request, env) {
  var requiredPin = (env && env.APP_ACCESS_PIN) ? String(env.APP_ACCESS_PIN).trim() : '';
  if (!requiredPin) {
    return { ok: true };
  }
  var supplied = request.headers.get('X-OliveCalc-Pin') || '';
  if (!constantTimeEqual(supplied, requiredPin)) {
    return { ok: false, error: 'Unauthorized: invalid PIN.' };
  }
  return { ok: true };
}

function constantTimeEqual(a, b) {
  if (a.length !== b.length) {
    return false;
  }
  var diff = 0;
  for (var i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function checkRateLimit(request, env) {
  var limit = parseInt((env && env.RATE_LIMIT_PER_MIN) || '20', 10);
  if (isNaN(limit) || limit <= 0) {
    return { ok: true };
  }
  var ip = request.headers.get('CF-Connecting-IP') || 'local';
  var now = Date.now();
  var windowMs = 60000;
  var bucket = rateBuckets.get(ip);

  if (!bucket || (now - bucket.start) > windowMs) {
    bucket = { start: now, count: 0 };
  }
  bucket.count += 1;
  rateBuckets.set(ip, bucket);

  if (rateBuckets.size > 500) {
    var firstKey = rateBuckets.keys().next().value;
    rateBuckets.delete(firstKey);
  }

  if (bucket.count > limit) {
    return { ok: false, error: 'Rate limit exceeded. Try again in 1 min.' };
  }
  return { ok: true };
}

export function validateChatPayload(body, env) {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Invalid JSON request body.' };
  }

  var provider = String(body.provider || '').toLowerCase().trim();
  if (!ALLOWED_PROVIDERS[provider]) {
    return { ok: false, error: 'Unsupported provider. Use openai, gemini, or anthropic.' };
  }

  var message = (typeof body.message === 'string') ? body.message.trim() : '';
  var maxChars = parseInt((env && env.MAX_MESSAGE_CHARS) || '800', 10) || 800;
  if (message.length > maxChars) {
    return { ok: false, error: 'Message too long (max ' + maxChars + ' chars).' };
  }

  var image = null;
  if (body.image && typeof body.image === 'object') {
    var mime = String(body.image.mimeType || '').toLowerCase();
    var data = String(body.image.base64 || '');
    if (mime !== 'image/jpeg' && mime !== 'image/png' && mime !== 'image/webp') {
      return { ok: false, error: 'Unsupported image format. Use JPEG, PNG, or WebP.' };
    }
    var maxBytes = parseInt((env && env.MAX_IMAGE_BYTES) || '262144', 10) || 262144;
    var estimatedBytes = Math.ceil((data.length * 3) / 4);
    if (estimatedBytes > maxBytes) {
      return { ok: false, error: 'Image too large (max ' + Math.round(maxBytes / 1024) + ' KB).' };
    }
    if (!/^[A-Za-z0-9+/=]+$/.test(data)) {
      return { ok: false, error: 'Invalid base64 image data.' };
    }
    image = { mimeType: mime, base64: data };
  }

  if (!message && !image) {
    return { ok: false, error: 'Provide a message or an image.' };
  }

  var history = [];
  if (Array.isArray(body.history)) {
    var slice = body.history.slice(-4);
    for (var i = 0; i < slice.length; i++) {
      var h = slice[i];
      if (h && (h.role === 'user' || h.role === 'assistant') && typeof h.text === 'string') {
        history.push({ role: h.role, text: h.text.slice(0, 400) });
      }
    }
  }

  return {
    ok: true,
    data: {
      provider: provider,
      message: message || 'Solve this math question briefly step by step.',
      history: history,
      image: image
    }
  };
}

export function resetRateLimitsForTest() {
  rateBuckets.clear();
}
