/**
 * OliveCalc AI Router
 * Routes validated requests to Mock mode (free default) or configured live provider.
 */

import { callOpenAI } from './providers/openai.js';
import { callGemini } from './providers/gemini.js';
import { callAnthropic } from './providers/anthropic.js';

export function getProviderStatus(env) {
  var isLive = env && String(env.AI_MODE || 'mock').toLowerCase() === 'live';
  return {
    mode: isLive ? 'live' : 'mock',
    pinRequired: Boolean(env && env.APP_ACCESS_PIN),
    providers: {
      openai: {
        configured: Boolean(env && env.OPENAI_API_KEY),
        model: (env && env.OPENAI_MODEL) || 'gpt-6.1-terra'
      },
      gemini: {
        configured: Boolean(env && env.GEMINI_API_KEY),
        model: (env && env.GEMINI_MODEL) || 'gemini-3.1-flash-lite'
      },
      anthropic: {
        configured: Boolean(env && env.ANTHROPIC_API_KEY),
        model: (env && env.ANTHROPIC_MODEL) || 'claude-haiku-5-5'
      }
    }
  };
}

function buildMockReply(reqData) {
  var label = reqData.provider === 'openai' ? 'GPT' :
              (reqData.provider === 'gemini' ? 'GEM' : 'CLD');
  if (reqData.image) {
    return '[' + label + ' MOCK] Img received. Live mode off (no API cost). Enable AI_MODE=live + secret key to analyze photos.';
  }
  var msg = reqData.message.slice(0, 60);
  return '[' + label + ' MOCK] Q: ' + msg + ' | Demo mode active (free). Set AI_MODE=live & secret key for real answers.';
}

export async function routeAiRequest(reqData, env) {
  var mode = env && String(env.AI_MODE || 'mock').toLowerCase();
  if (mode !== 'live') {
    return {
      ok: true,
      mode: 'mock',
      provider: reqData.provider,
      model: 'mock-local',
      reply: buildMockReply(reqData)
    };
  }

  var timeoutMs = parseInt((env && env.REQUEST_TIMEOUT_MS) || '20000', 10) || 20000;
  var result;

  if (reqData.provider === 'openai') {
    result = await callOpenAI(reqData, env, timeoutMs);
  } else if (reqData.provider === 'gemini') {
    result = await callGemini(reqData, env, timeoutMs);
  } else if (reqData.provider === 'anthropic') {
    result = await callAnthropic(reqData, env, timeoutMs);
  } else {
    return { ok: false, status: 400, error: 'Unsupported provider.' };
  }

  if (result.ok) {
    result.mode = 'live';
  }
  return result;
}
