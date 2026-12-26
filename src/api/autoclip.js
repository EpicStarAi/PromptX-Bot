// Private AutoClip sidecar: only report readiness and the configured browser URL.
// Never proxy arbitrary URLs, jobs or credentials through the Telegram bot.
function httpUrl(value) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password
      ? url : null;
  } catch { return null; }
}

export function autoClipWebUrl(env = process.env) {
  return httpUrl(env.AUTOCLIP_WEB_URL)?.href ?? null;
}

export async function getAutoClipStatus(env = process.env, request = fetch) {
  const webUrl = autoClipWebUrl(env);
  const internal = httpUrl(env.AUTOCLIP_INTERNAL_URL);
  if (!webUrl || !internal) return { configured: false, available: false, webUrl: null };
  try {
    const response = await request(new URL('/api/v1/health/', internal), {
      signal: AbortSignal.timeout(4000), redirect: 'error'
    });
    return { configured: true, available: response.ok, webUrl };
  } catch {
    return { configured: true, available: false, webUrl };
  }
}
