# PromptX — AutoClip Studio

This optional, isolated service uses [AutoClip](https://github.com/zhouxiaoka/autoclip), MIT license (AutoClip Team, 2024), pinned to commit `9ace3b93e95b42bbe9fdd8875a4b4593cbc841a5`. The upstream checkout retains its license and source. No provider credentials are committed.

## Deployment (Docker Compose v2)

1. Run `bash install.sh` inside this directory to initialize a private `.env`; edit its Tailnet bind address, allowed hosts, Ollama endpoint and model. The script generates a token; keep it confidential.
2. Rerun `bash install.sh` to build and launch. Only loopback and the specified private Tailnet IP are bound. Do **not** use a public bind address. Limit Tailnet access to authorized operators. All users of that private editor share its workspace; it is not a public multi-tenant service.
3. Check `curl -f http://127.0.0.1:18800/api/v1/health/`. Set `AUTOCLIP_INTERNAL_URL` and `AUTOCLIP_WEB_URL` in the PromptX bot environment to the actual service addresses. Restart PromptX only after building its web bundle.
4. On PromptX's home screen choose **AutoClip Studio**, or send `/autoclip` in Telegram. The API `GET /api/autoclip/status` reports real HTTP readiness and only the configured browser URL; the editor opens externally (no cross-user job proxy or automatic publishing).
5. Validate Ollama connection in the editor and import a permitted local video + SRT first. Local ASR requires separate model setup if subtitles are absent. No paid model is configured by this integration.

Stop only this service: `docker compose -p promptx-autoclip stop`. Data, logs and uploads persist. Never delete them to troubleshoot. For MCP/CLI usage, see upstream's docs/MCP.en.md; this sidecar does not expose MCP publicly.

## Tests

From the repository root: `node --test src/api/autoclip.test.js` and `cd web && npm ci && npm run build`. The HTTP readiness test does not prove AI clipping quality or ASR availability.

## Standalone Telegram bridge

When the original PromptX bot process is not running, `npm run start:autoclip` runs a small independent Telegram worker with `/start`, `/autoclip`, `/status` and `/help` for the private AutoClip Studio. It does not invoke OpenAI, Hypit, or other paid providers. Set the actual `TELEGRAM_BOT_TOKEN` outside Git, `AUTOCLIP_EXPECTED_BOT_USERNAME`, and both AutoClip URLs. For private use, set `AUTOCLIP_ALLOWED_TELEGRAM_IDS` to operator Telegram IDs. An optional HTTPS `WEBAPP_URL` adds a real PromptX Mini App button. Never run both bridge and original polling bot with the same token. The bridge refuses mismatched identity, existing webhook or a competing poller; it never deletes webhooks, drops pending updates, or sends the AutoClip editor token. It is not the full legacy bot runtime.

Tests: `node --test src/api/autoclip.test.js src/autoclip-telegram.test.js`.
