/**
 * OpenAI Provider Adapter (Responses API)
 * Official docs: https://developers.openai.com/api/docs/quickstart
 * Model default: gpt-6.1-terra (configurable via env.OPENAI_MODEL)
 */

var SYSTEM_PROMPT = 'You are OliveCalc, a helpful general-purpose AI assistant displayed on a small 240x84px LCD screen. Answer any question directly and accurately according to what is asked: give clear direct answers for general knowledge, language, science, coding, or everyday questions; show brief steps and the final result only when solving math or calculation problems. Use plain text only with no markdown formatting or emojis, and keep replies concise so they paginate cleanly.';

export async function callOpenAI(reqData, env, timeoutMs) {
  var apiKey = env && env.OPENAI_API_KEY;
  if (!apiKey) {
    return { ok: false, status: 503, error: 'OpenAI API key not configured.' };
  }

  var model = (env && env.OPENAI_MODEL) || 'gpt-6.1-terra';
  var input = [];

  for (var i = 0; i < reqData.history.length; i++) {
    var h = reqData.history[i];
    input.push({
      role: h.role,
      content: h.text
    });
  }

  var userContent = [{ type: 'input_text', text: reqData.message }];
  if (reqData.image) {
    userContent.push({
      type: 'input_image',
      image_url: 'data:' + reqData.image.mimeType + ';base64,' + reqData.image.base64
    });
  }
  input.push({ role: 'user', content: userContent });

  var controller = new AbortController();
  var timer = setTimeout(function () { controller.abort(); }, timeoutMs);

  try {
    var res = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + apiKey
      },
      body: JSON.stringify({
        model: model,
        instructions: SYSTEM_PROMPT,
        input: input,
        max_output_tokens: 512
      }),
      signal: controller.signal
    });

    clearTimeout(timer);

    if (!res.ok) {
      return {
        ok: false,
        status: res.status === 401 ? 401 : 502,
        error: 'OpenAI error (' + res.status + ').'
      };
    }

    var json = await res.json();
    var text = extractOpenAIText(json);
    return { ok: true, provider: 'openai', model: model, reply: text };
  } catch (err) {
    clearTimeout(timer);
    if (err && err.name === 'AbortError') {
      return { ok: false, status: 504, error: 'OpenAI request timed out.' };
    }
    return { ok: false, status: 502, error: 'OpenAI network error.' };
  }
}

function extractOpenAIText(json) {
  if (!json) { return 'Empty response.'; }
  if (typeof json.output_text === 'string' && json.output_text.trim()) {
    return json.output_text.trim();
  }
  if (Array.isArray(json.output)) {
    var parts = [];
    for (var i = 0; i < json.output.length; i++) {
      var item = json.output[i];
      if (item && Array.isArray(item.content)) {
        for (var j = 0; j < item.content.length; j++) {
          var c = item.content[j];
          if (c && typeof c.text === 'string') {
            parts.push(c.text);
          }
        }
      }
    }
    if (parts.length > 0) {
      return parts.join('\n').trim();
    }
  }
  return 'No text returned.';
}
