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
The entrance uses a single short photographic animation of the young professional based on the supplied KayCraft reference. She looks toward the latch, opens the single door without walking, returns her gaze to the visitor and lifts her open palm in a relaxed invitation. The matching, naturally lit portrait maintains the same identity, navy suit and restrained smile in the entity directory. The full 3.625-second film completes, including its held inviting pose. The opaque final frame remains under a single 680-ms gallery dissolve with a restrained, dimmed open-foyer backdrop; only after the dissolve completes do original logos emerge sequentially in restrained fade, swivel, zoom, fly-in, wipe, float, flip, spin and grow transitions, settle in their data-driven slots, and remain clickable. The guide presents the entities to her left. The film is generated from a 12-frame animation and encoded in H.264 with interpolated frames; it is not actual live-action footage. The entrance is silent by default. The optional Replay with sound control enables synchronized foley embedded in the movie: the latch cue begins at 1.02 seconds, after the guide has touched the handle; the soft hinge/door-motion cue is aligned to the opening (about 1.44–2.36 seconds). Playback uses the same video/audio media clock, preventing a separate soundtrack from running ahead during loading. Every original entity receives the same quiet, short chime at its actual CSS animationstart event (once per card, with no buildup of overlapping sounds). The sample is decoded after the visitor explicitly opts into sound. Mute, skip, reduced motion, and leaving the visible tab silence the effects. There is no background music, speech, or audio autoplay. Reduced-motion visitors receive the directory immediately.

Visitors can skip or replay the intro, access either directory directly, and use the reduced-motion/no-script fallback. Playback failure or timeout reveals the entity directory. The homepage directory is compact; the Businesses page retains full entity descriptions. Technology products remain a separate section. Kayleo Studio uses the latest supplied logo lockup, displayed as an exact clipped region of the original promotional artwork, on the homepage and Technology page.
