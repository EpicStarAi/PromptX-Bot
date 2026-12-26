import test from 'node:test';
import assert from 'node:assert/strict';
import { readBridgeConfig, validateIdentity } from './autoclip-telegram.js';

const env = {
  TELEGRAM_BOT_TOKEN: '123456789:fake_test_value_only_00000000',
  AUTOCLIP_EXPECTED_BOT_USERNAME: '@PromptXAI_bot',
  AUTOCLIP_WEB_URL: 'http://100.94.152.114:18800/',
  AUTOCLIP_INTERNAL_URL: 'http://127.0.0.1:18800',
  AUTOCLIP_ALLOWED_TELEGRAM_IDS: '111,222',
};

test('bridge requires a token, expected bot identity and AutoClip configuration', () => {
  assert.throws(() => readBridgeConfig({}), /missing_bot_token/);
  const cfg = readBridgeConfig(env);
  assert.equal(cfg.expectedUsername, 'promptxai_bot');
  assert.deepEqual([...cfg.allowedIds], ['111', '222']);
  assert.equal(cfg.miniApp, null);
});

test('accepts only an HTTPS optional Mini App', () => {
  assert.equal(readBridgeConfig({...env, WEBAPP_URL:'http://localhost:3105'}).miniApp, null);
  assert.equal(readBridgeConfig({...env, WEBAPP_URL:'https://example.com/'}).miniApp, 'https://example.com/');
});

test('refuses a different bot or existing webhook without changing Telegram configuration', () => {
  assert.throws(() => validateIdentity({username:'AnotherBot'}, {}, 'promptxai_bot'), /wrong_bot_identity/);
  assert.throws(() => validateIdentity({username:'PromptXAI_bot'}, {url:'https://example.com/webhook'}, 'promptxai_bot'), /existing_webhook/);
  assert.doesNotThrow(() => validateIdentity({username:'PromptXAI_bot'}, {url:''}, 'promptxai_bot'));
});
