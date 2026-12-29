# Kay Kay Group Connect — isolated WhatsApp Cloud API backend

Release 1.1.0 — webhook diagnostics (2026-12-29); Node.js >=22.13, no external dependencies. Intended host: https://api.kaykaygroup.in. Existing group website is not part of this branch.

## Run and test
```sh
npm ci
npm run build
npm test
npm start
```
Hostinger Node web app: Other/Node.js preset, npm, Node 22.13+ or 24, entry server.mjs (unconditional bootstrap; service logic in service.mjs), start npm start, optional build npm run build. Platform supplies PORT. Set environment variables privately via hPanel; never commit a live .env or expose secrets in chat/screenshots. Leave messaging mode off for initial webhook verification.

## Endpoints
- GET /health — non-sensitive service readiness.
- GET /webhooks/whatsapp — validates Meta hub.mode and hub.verify_token and returns only hub.challenge on match.
- POST /webhooks/whatsapp — validates raw-body HMAC SHA-256 against Meta app secret, then matches production WhatsApp Business Account ID and phone number ID. Returns 200 after durable handling. Does not accept unsigned payloads.
- GET /admin/enquiries — disabled until ADMIN_TOKEN is configured; requires Bearer token, no browser-side token, optional entity filter and limit. Access only to authorised central admins; no entity agents should receive this central credential. No customer-facing admin UI yet.

## Meta configuration
1. Add a random high-entropy META_VERIFY_TOKEN in hPanel secret environment variables. For example, generate locally using a password manager or `openssl rand -hex 32`. Enter the identical value in Meta's Verify token field; keep it secret.
2. Callback URL https://api.kaykaygroup.in/webhooks/whatsapp.
3. App Settings > Basic: store the app secret as META_APP_SECRET in hosting only. Use the production Phone Number ID and WhatsApp Business Account ID (not the SIM digits and not the Meta test IDs).
4. Verify and save; subscribe to the messages webhook field and ensure the app is subscribed to the correct WhatsApp Business Account. Confirm the actual production connection in Meta.
5. For pilot only: create a least-privilege system user token with WhatsApp messaging permission for the connected app and WABA; store as WHATSAPP_ACCESS_TOKEN, never in website JS, GitHub or screenshots. Set MESSAGE_MODE=pilot and PILOT_RECIPIENTS to opt-in test mobile numbers in country-code digits; no plus signs required. Set AUTO_REPLY=true only after confirming the pilot. Default off.
6. Meet the Meta publishing requirements and revise privacy notices before real production testing; do not start unsolicited messages or enable paid templates. Live mode needs separate owner approval after consent, routing and billing policy review.

## Routing
- 12 entity/product destinations in approved order; 0 is group/general.
- Website button text can include [KK:pathways], [KK:consulting], [KK:enterprises], [KK:blogs], [KK:infraas], [KK:studios], [KK:guidsoft], [KK:vaasthu], [KK:foundation], [KK:kaynest], [KK:kaycraft], [KK:kayleo], or [KK:group].
- English/Telugu menu, explicit selection, general enquiries, agent request, STOP/START controls.
- Pilot replies only in response to a message received within 24 hours. No marketing/template broadcasts, no paid-message initiation.
- Records minimal metadata (message id, sender number, category/entity, message kind and timestamp); does not retain raw inbound text, media or customer profile names. Metadata expires after 30 days except opt-out suppression. No automated assignment to different legal entities/CRM or external team sharing in this release; it provides entity-tagged records accessible only to the authorised operator.
- Data directory is private (default ~/.kaykay-connect); persistent storage/permissions must be confirmed after deployment and before live use. Use DATA_DIR to specify a private persistent absolute path if needed. Never store SQLite in a public static directory. Backups/retention procedure and privacy notices needed before real customer traffic.
- Sending is fail-closed when credentials or mode are missing. Deduplication prevents routine webhook replays; ambiguous send attempts are flagged uncertain instead of repeated. A real Meta end-to-end test is required after hosting. No credentials included.

## Version 1.1.0 — controlled webhook diagnostics
Keep MESSAGE_MODE=off and AUTO_REPLY=false while testing Meta dashboard sample events. In Hostinger Runtime Logs, look for JSON records with event `whatsapp.webhook.received`, signature `valid`, and status 200. The sample normally includes dummy IDs; `wabaMismatch` or `phoneMismatch` counts are expected in that case. No sample data should be stored or replied to. A matched, valid incoming event in off mode increments `modeBlocked`, not `stored`.
- Rejected requests log only a reason and HTTP status. Valid requests log counts including duplicate, stale, invalid, modeBlocked, stored, statuses and statusUpdated. No customer data, headers, payload, raw message content or credentials are logged.
- A signed sample proves transport/signature acceptance, not production message processing. A real event in off mode confirms account/phone matching without persisting enquiries. Enable an allowlisted pilot only after publishing requirements, private persistent storage, token permissions and consent have been verified.
- Health endpoint release version is 1.1.0. Confirm it after manual redeploy, then test the messages sample. Do not set live mode.
- SQLite persistence and replay handling are covered by local tests. Hostinger storage persistence, cold-start delivery and background processing still require on-host verification. Do not rely on an always-running retry worker on idle-suspended hosting.
