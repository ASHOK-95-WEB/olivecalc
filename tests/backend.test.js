import assert from 'node:assert';
import {
  validateChatPayload,
  checkAccessPin,
  checkRateLimit,
  resetRateLimitsForTest
} from '../src/security.js';
import { getProviderStatus, routeAiRequest } from '../src/ai-router.js';

let passed = 0;

// 1. Default status is mock with zero keys required
const st = getProviderStatus({});
assert.strictEqual(st.mode, 'mock');
assert.strictEqual(st.providers.openai.configured, false);
assert.strictEqual(st.providers.gemini.configured, false);
assert.strictEqual(st.providers.anthropic.configured, false);
passed += 1;

// 2. Payload validation rejects bad provider
const badProv = validateChatPayload({ provider: 'unknown', message: 'hi' }, {});
assert.strictEqual(badProv.ok, false);
passed += 1;

// 3. Payload validation rejects empty message and no image
const emptyMsg = validateChatPayload({ provider: 'gemini', message: '   ' }, {});
assert.strictEqual(emptyMsg.ok, false);
passed += 1;

// 4. Payload validation accepts valid message
const goodMsg = validateChatPayload({ provider: 'gemini', message: '2+2?' }, {});
assert.strictEqual(goodMsg.ok, true);
assert.strictEqual(goodMsg.data.provider, 'gemini');
passed += 1;

// 5. Payload validation rejects oversized message
const longMsg = validateChatPayload({ provider: 'openai', message: 'a'.repeat(900) }, { MAX_MESSAGE_CHARS: '800' });
assert.strictEqual(longMsg.ok, false);
passed += 1;

// 6. Mock mode returns normalized response without external network call
const mockRes = await routeAiRequest(goodMsg.data, { AI_MODE: 'mock' });
assert.strictEqual(mockRes.ok, true);
assert.strictEqual(mockRes.mode, 'mock');
assert.ok(mockRes.reply.includes('GEM MOCK'));
passed += 1;

// 7. Live mode fails safely when API key is missing
const unconf = await routeAiRequest(goodMsg.data, { AI_MODE: 'live' });
assert.strictEqual(unconf.ok, false);
assert.strictEqual(unconf.status, 503);
passed += 1;

// 8. Access PIN check enforces header when APP_ACCESS_PIN secret is set
const reqNoPin = new Request('https://example.com/api/chat', { method: 'POST' });
const reqGoodPin = new Request('https://example.com/api/chat', {
  method: 'POST',
  headers: { 'X-OliveCalc-Pin': '4321' }
});
assert.strictEqual(checkAccessPin(reqNoPin, { APP_ACCESS_PIN: '4321' }).ok, false);
assert.strictEqual(checkAccessPin(reqGoodPin, { APP_ACCESS_PIN: '4321' }).ok, true);
passed += 1;

// 9. Rate limit enforces per-min cap
resetRateLimitsForTest();
const rlReq = new Request('https://example.com/api/chat', {
  headers: { 'CF-Connecting-IP': '1.2.3.4' }
});
assert.strictEqual(checkRateLimit(rlReq, { RATE_LIMIT_PER_MIN: '2' }).ok, true);
assert.strictEqual(checkRateLimit(rlReq, { RATE_LIMIT_PER_MIN: '2' }).ok, true);
assert.strictEqual(checkRateLimit(rlReq, { RATE_LIMIT_PER_MIN: '2' }).ok, false);
passed += 1;

console.log('PASS backend tests: ' + passed + '/' + passed);
