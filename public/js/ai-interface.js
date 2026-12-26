/**
 * OliveCalc AI Interface Module
 * - Talks to /api/chat on the same-origin Cloudflare Worker backend
 * - Automatically falls back to local mock response when no backend is reachable
 * - Paginates long replies into compact 4-line LCD pages (240 x 84 px friendly)
 */
(function (root) {
  var CHARS_PER_LINE = 36;
  var LINES_PER_PAGE = 4;

  function wrapLines(text) {
    var clean = String(text || '').replace(/\r/g, '');
    var rawLines = clean.split('\n');
    var lines = [];
    var i;
    for (i = 0; i < rawLines.length; i++) {
      var words = rawLines[i].split(/\s+/);
      var current = '';
      var j;
      for (j = 0; j < words.length; j++) {
        var w = words[j];
        if (!w) { continue; }
        if (!current) {
          current = w;
        } else if ((current.length + 1 + w.length) <= CHARS_PER_LINE) {
          current += ' ' + w;
        } else {
          lines.push(current);
          current = w;
        }
        while (current.length > CHARS_PER_LINE) {
          lines.push(current.slice(0, CHARS_PER_LINE));
          current = current.slice(CHARS_PER_LINE);
        }
      }
      if (current) { lines.push(current); }
    }
    if (lines.length === 0) {
      lines.push('');
    }
    return lines;
  }

  function paginateText(text) {
    var lines = wrapLines(text);
    var pages = [];
    var i;
    for (i = 0; i < lines.length; i += LINES_PER_PAGE) {
      pages.push(lines.slice(i, i + LINES_PER_PAGE).join('\n'));
    }
    return pages.length ? pages : [''];
  }

  function localMockReply(provider, message, hasImage) {
    var tag = provider === 'openai' ? 'GPT' :
              (provider === 'gemini' ? 'GEM' : 'CLD');
    if (hasImage) {
      return '[' + tag + ' DEMO] Image attached. Deploy Worker + enable AI_MODE=live with encrypted key to solve photo questions.';
    }
    return '[' + tag + ' DEMO] Q: ' + String(message || '').slice(0, 50) +
      ' | Free demo mode active. Real API calls are disabled by default to prevent cost.';
  }

  function sendMessage(opts, callback) {
    var provider = opts.provider || 'gemini';
    var message = opts.message || '';
    var history = opts.history || [];
    var image = opts.image || null;
    var pin = opts.pin || '';

    if (typeof fetch !== 'function' || window.location.protocol === 'file:') {
      callback(null, {
        ok: true,
        mode: 'mock',
        provider: provider,
        reply: localMockReply(provider, message, Boolean(image))
      });
      return;
    }

    var headers = { 'Content-Type': 'application/json' };
    if (pin) {
      headers['X-OliveCalc-Pin'] = pin;
    }

    var payload = {
      provider: provider,
      message: message,
      history: history.slice(-4)
    };
    if (image) {
      payload.image = {
        mimeType: image.mimeType,
        base64: image.base64
      };
    }

    fetch('/api/chat', {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(payload)
    }).then(function (res) {
      return res.json().then(function (json) {
        if (!res.ok || !json.ok) {
          callback(json.error || ('HTTP ' + res.status), null);
        } else {
          callback(null, json);
        }
      });
    }).catch(function () {
      // Graceful demo fallback when previewing standalone HTML without Worker backend
      callback(null, {
        ok: true,
        mode: 'mock',
        provider: provider,
        reply: localMockReply(provider, message, Boolean(image))
      });
    });
  }

  var api = {
    paginateText: paginateText,
    sendMessage: sendMessage
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.OliveCalcAI = api;
  }
})(typeof window !== 'undefined' ? window : this);
