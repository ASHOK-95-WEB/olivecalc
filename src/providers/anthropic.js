/**
 * Anthropic Claude Provider Adapter (Messages API)
 * Official docs: https://platform.claude.com/docs/en/api/overview
 * Model default: claude-haiku-5-5 (configurable via env.ANTHROPIC_MODEL)
 */

var SYSTEM_PROMPT = 'You are OliveCalc, a helpful general-purpose AI assistant displayed on a small 240x84px LCD screen. Answer any question directly and accurately according to what is asked: give clear direct answers for general knowledge, language, science, coding, or everyday questions; show brief steps and the final result only when solving math or calculation problems. Use plain text only with no markdown formatting or emojis, and keep replies concise so they paginate cleanly.';

export async function callAnthropic(reqData, env, timeoutMs) {
  var apiKey = env && env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return { ok: false, status: 503, error: 'Claude API key not configured.' };
  }

  var model = (env && env.ANTHROPIC_MODEL) || 'claude-haiku-5-5';
  var messages = [];

  for (var i = 0; i < reqData.history.length; i++) {
    var h = reqData.history[i];
    messages.push({
      role: h.role,
      content: h.text
    });
  }

  var userContent = [];
  if (reqData.image) {
    userContent.push({
      type: 'image',
      source: {
        type: 'base64',
        media_type: reqData.image.mimeType,
        data: reqData.image.base64
      }
    });
  }
  userContent.push({ type: 'text', text: reqData.message });
  messages.push({ role: 'user', content: userContent });

  var controller = new AbortController();
  var timer = setTimeout(function () { controller.abort(); }, timeoutMs);

  try {
    var res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: model,
        max_tokens: 512,
        system: SYSTEM_PROMPT,
        messages: messages
      }),
      signal: controller.signal
    });

    clearTimeout(timer);

    if (!res.ok) {
      return {
        ok: false,
        status: res.status === 401 ? 401 : 502,
        error: 'Claude error (' + res.status + ').'
      };
    }

    var json = await res.json();
    var text = 'No text returned.';
    if (json && Array.isArray(json.content)) {
      var parts = [];
      for (var j = 0; j < json.content.length; j++) {
        var c = json.content[j];
        if (c && c.type === 'text' && typeof c.text === 'string') {
          parts.push(c.text);
        }
      }
      if (parts.length > 0) {
        text = parts.join('\n').trim();
      }
    }
    return { ok: true, provider: 'anthropic', model: model, reply: text };
  } catch (err) {
    clearTimeout(timer);
    if (err && err.name === 'AbortError') {
      return { ok: false, status: 504, error: 'Claude request timed out.' };
    }
    return { ok: false, status: 502, error: 'Claude network error.' };
  }
}
