# Kay Kay Group — corporate website

A responsive, static-export Next.js / TypeScript website for **kaykaygroup.in**, prepared for Hostinger Cloud Startup. The brand assets are the original approved source artwork provided by the owner; the entities appear in the approved order.

## Local review

Requires Node.js 20.9+ (Node 22 LTS recommended) and npm.

```sh
npm ci
npm run check
npm run build
npx serve out
```

Alternatively, serve the exported `out/` directory with any static web server.

## Deployment (after approval)

- Repository: Guidsoft/kaykaygroup.
- Review branch: doorway-prototype; main is intentionally not the production release until approved.
- Hostinger: select Git repository and branch after approving the review. Use a Next.js static/export build with command `npm run build`, output directory `out`. If using a static site/file manager, upload the **contents** of `out/` to the document root.
- Keep the currently configured Microsoft 365 MX, SPF/TXT and Autodiscover/CNAME records. Only change the web-hosting records as instructed by Hostinger.
- This site does not need a server, database, analytics, API keys or environment secrets. Deploy under HTTPS.
- No GitHub Actions workflows are included.

## Before publishing

1. Confirm the group email address; update `groupEmail` in `app/data.ts` only with a verified mailbox.
2. Review and approve the draft Chairman’s message (not presented as a personal quotation), organisation descriptions and proposed Studios/Enterprises taglines.
3. Confirm legal affiliation and operating entity before making any public WhatsApp verification statements. Neutral umbrella brand wording is used in this review.
4. Review the privacy/terms copy for actual operations and applicable requirements.
5. Verify legal identity and consent for Guru Foundation's independent affiliation. Its own governance and accounts are preserved.
6. Verify links and contact options. No contact form submits data and the WhatsApp number is not displayed yet.
7. Enable optional analytics, CRM integration, contact forms and WhatsApp only after the relevant email, operating entity, privacy and backend decisions.

## Doorway prototype
The entrance uses a single short photographic animation of the young professional woman based on the supplied KayCraft reference: she smiles, grasps the gold latch, pulls the single door open and releases the handle to gesture toward the illuminated foyer. Framing is waist-up to avoid artificial footsteps or sliding leg poses. The clip plays muted, once. At about 2.6 seconds, when the hand releases the handle and opens in invitation, the entity directory appears with a temporary open-foyer backdrop. The original logo cards emerge one by one from the doorway and settle into their data-driven grid slots, using fade, swivel, zoom, fly-in, wipe, float, flip, spin, and grow entrances. The guide is shown on the right, her open palm directed toward the entities on the left. After the sequence, the open-foyer backdrop fades away, leaving all logos and their original links. Skip animation is available throughout; reduced-motion visitors receive the final gallery without animation. The welcome clip is generated from a 16-frame animation and encoded as a lightweight H.264 MP4 with interpolated frames. No separately moving CSS door or character sprite is used.

Visitors can skip or replay the intro, access either directory directly, and use the reduced-motion/no-script fallback. Playback failure or timeout reveals the entity directory. The homepage directory is compact; the Businesses page retains full entity descriptions. Technology products remain a separate section. The Kayleo navy/teal concept remains provisional.
