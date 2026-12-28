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
The homepage uses one young professional woman, based on the supplied KayCraft reference. She is front-facing, smiling and stationary next to a single door. Her palm begins at the latch; the door swings inward, opening the view into the illuminated foyer while she holds her welcoming pose. After approximately 4.4 seconds the original entity logos fade in beside a welcoming portrait of the same woman. No walking frames, translated body poses, or leg animation are used. Visitors can skip or replay the intro, access either directory directly, and use the reduced-motion/no-script fallback. The homepage directory is compact; the Businesses page retains full entity descriptions. Technology products remain a separate section. The Kayleo navy/teal concept remains provisional.

The entry is intentionally a fixed photo pose and animated door, not a full-motion character video. The portrait remains in one location throughout the opening.
