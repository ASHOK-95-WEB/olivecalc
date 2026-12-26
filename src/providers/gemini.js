/**
 * Google Gemini Provider Adapter (generateContent REST API)
 * Official docs: https://ai.google.dev/gemini-api/docs/get-started
 * Model default: gemini-3.1-flash-lite (configurable via env.GEMINI_MODEL)
 */

var SYSTEM_PROMPT = 'You are OliveCalc, a helpful general-purpose AI assistant displayed on a small 240x84px LCD screen. Answer any question directly and accurately according to what is asked: give clear direct answers for general knowledge, language, science, coding, or everyday questions; show brief steps and the final result only when solving math or calculation problems. Use plain text only with no markdown formatting or emojis, and keep replies concise so they paginate cleanly.';

export async function callGemini(reqData, env, timeoutMs) {
  var apiKey = env && env.GEMINI_API_KEY;
  if (!apiKey) {
    return { ok: false, status: 503, error: 'Gemini API key not configured.' };
  }

  var model = (env && env.GEMINI_MODEL) || 'gemini-3.1-flash-lite';
  var url = 'https://generativelanguage.googleapis.com/v1beta/models/' +
    encodeURIComponent(model) + ':generateContent';

  var contents = [];
  for (var i = 0; i < reqData.history.length; i++) {
    var h = reqData.history[i];
    contents.push({
      role: h.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: h.text }]
    });
  }

  var parts = [{ text: reqData.message }];
  if (reqData.image) {
    parts.push({
      inline_data: {
        mime_type: reqData.image.mimeType,
        data: reqData.image.base64
      }
    });
  }
  contents.push({ role: 'user', parts: parts });

  var controller = new AbortController();
  var timer = setTimeout(function () { controller.abort(); }, timeoutMs);

  try {
    var res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: contents,
        generationConfig: {
          maxOutputTokens: 512,
          temperature: 0.2
        }
      }),
      signal: controller.signal
    });

    clearTimeout(timer);

    if (!res.ok) {
      return {
        ok: false,
        status: res.status === 401 || res.status === 403 ? 401 : 502,
        error: 'Gemini error (' + res.status + ').'
      };
    }

    var json = await res.json();
    var text = 'No text returned.';
    if (json && Array.isArray(json.candidates) && json.candidates[0] &&
        json.candidates[0].content && Array.isArray(json.candidates[0].content.parts)) {
      var out = [];
      for (var j = 0; j < json.candidates[0].content.parts.length; j++) {
        var p = json.candidates[0].content.parts[j];
        if (p && typeof p.text === 'string') {
          out.push(p.text);
        }
      }
      if (out.length > 0) {
        text = out.join('\n').trim();
      }
    }
    return { ok: true, provider: 'gemini', model: model, reply: text };
  } catch (err) {
    clearTimeout(timer);
    if (err && err.name === 'AbortError') {
      return { ok: false, status: 504, error: 'Gemini request timed out.' };
    }
    return { ok: false, status: 502, error: 'Gemini network error.' };
  }
}
