import 'dotenv/config';
import { Bot, InlineKeyboard } from 'grammy';
import { pathToFileURL } from 'node:url';
import { autoClipWebUrl, getAutoClipStatus } from './api/autoclip.js';

export function readBridgeConfig(env = process.env) {
  const token = (env.TELEGRAM_BOT_TOKEN || '').trim();
  const expectedUsername = (env.AUTOCLIP_EXPECTED_BOT_USERNAME || '').trim().replace(/^@/, '').toLowerCase();
  if (!/^\d+:[A-Za-z0-9_-]{20,}$/.test(token)) throw new Error('missing_bot_token');
  if (!/^[a-z0-9_]{5,32}$/.test(expectedUsername)) throw new Error('missing_expected_username');
  if (!autoClipWebUrl(env) || !env.AUTOCLIP_INTERNAL_URL) throw new Error('missing_autoclip_urls');
  const allowedIds = new Set((env.AUTOCLIP_ALLOWED_TELEGRAM_IDS || '').split(',').map(v => v.trim()).filter(Boolean));
  if ([...allowedIds].some(v => !/^\d+$/.test(v))) throw new Error('invalid_allowed_ids');
  let miniApp = null;
  try {
    const url = new URL(env.WEBAPP_URL);
    if (url.protocol === 'https:' && !url.username && !url.password) miniApp = url.href;
  } catch {}
  return { token, expectedUsername, webUrl: autoClipWebUrl(env), allowedIds, miniApp };
}

export function validateIdentity(me, webhook, expectedUsername) {
  if (!me?.username || me.username.toLowerCase() !== expectedUsername) throw new Error('wrong_bot_identity');
  if (webhook?.url) throw new Error('existing_webhook');
}

export async function runBridge(env = process.env) {
  const cfg = readBridgeConfig(env);
  const bot = new Bot(cfg.token);
  await bot.init();
  validateIdentity(bot.botInfo, await bot.api.getWebhookInfo(), cfg.expectedUsername);
  const reply = async (ctx) => {
    if (ctx.chat?.type !== 'private') return;
    if (cfg.allowedIds.size && !cfg.allowedIds.has(String(ctx.from?.id))) {
      return ctx.reply('Доступ к частному редактору ограничен.');
    }
    const state = await getAutoClipStatus(env);
    if (!state.available) return ctx.reply('AutoClip сейчас недоступен. Попробуй позже.');
    const keyboard = new InlineKeyboard().url('✂️ Открыть AutoClip Studio', cfg.webUrl);
    if (cfg.miniApp) keyboard.row().webApp('Открыть PromptX', cfg.miniApp);
    return ctx.reply('AutoClip Studio готов. Загрузи видео, выбери формат и создай клипы. Для частного редактора подключи Tailscale; токен доступа к самому редактору остаётся отдельным.', { reply_markup: keyboard });
  };
  for (const command of ['start', 'autoclip', 'help', 'status']) bot.command(command, reply);
  console.log('AutoClip Telegram bridge ready for @' + bot.botInfo.username);
  let offset;
  let stopping = false;
  let failures = 0;
  process.once('SIGTERM', () => { stopping = true; });
  process.once('SIGINT', () => { stopping = true; });
  // Do not delete webhooks or drop pending updates. A competing poller triggers fail-closed.
  while (!stopping) {
    try {
      const updates = await bot.api.getUpdates({ offset, timeout: 20, allowed_updates: ['message'] });
      failures = 0;
      for (const update of updates) {
        if (stopping) break;
        try { await bot.handleUpdate(update); }
        catch { console.error('AutoClip update handling failed'); }
        offset = update.update_id + 1;
      }
    } catch (error) {
      if (error?.error_code === 409) throw new Error('existing_poller');
      if (error?.error_code === 401 || error?.error_code === 403) throw new Error('telegram_authorization_failed');
      if (++failures >= 3) throw new Error('telegram_polling_failed');
      await new Promise(resolve => setTimeout(resolve, 5000));
    }
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  runBridge().catch(error => {
    const safe = ['missing_bot_token', 'missing_expected_username', 'missing_autoclip_urls', 'invalid_allowed_ids',
      'wrong_bot_identity', 'existing_webhook', 'existing_poller', 'telegram_authorization_failed'].includes(error?.message);
    // Never print errors that can contain a Telegram token or full request URL.
    console.error(safe ? 'AutoClip bridge not started: ' + error.message : 'AutoClip bridge request failed');
    process.exitCode = safe ? 78 : 1;
  });
}
