# Campus Connect website: design notes (editorial showcase, November 2026)

**Design frozen on 9 November 2026 for Synergy.** Change only facts, copy corrections, broken behaviour, and the film or QR settings below. No layout, type or colour changes without a new decision from the team.

Earlier versions are kept in git: tags `pre-website-rebuild` (the old landing page), `pre-editorial-v2` (the first rebuild) and `pre-refine-v3` (before the art-direction pass).

## Pages
`/` home, `/inside/`, `/story/`, `/download/` (the permanent QR target), `/support/`, and the policies `/privacy/`, `/terms/`, `/guidelines/`, `/cookies/`, `/data-requests/`, `/accessibility/`. Each page is a folder with an `index.html`, so direct links and refreshes work on any static host. Old `.html` addresses redirect in `render.yaml`. Policy text is unchanged from the previous site.

Primary navigation: Home, Inside, Our story, Download. Support and policies sit in the footer and at the bottom of the phone menu, which is a full-screen sheet of large serif links.

## Visual system
- Type: Newsreader (OFL, self-hosted variable woff2) for display and reading; General Sans (Fontshare FFL) for interface text. Headlines are set large with tight tracking and deliberate line breaks.
- Colour: white paper; `#EEF3F8` behind app screens; ink `#102133`; logo navy `#163B5E`; `#0E2A45` for the dark moments (film, people); logo blue `#0097FF` only for focus and "where in the app".
- Scale: the big serif is kept for the hero and a few statements; section headings sit at 30 to 48 px, so pages read in rhythm instead of shouting. Section spacing tops out at 96 px.
- Home: hero with headline, action and two real screens in one viewport; a navy film board showing frames rendered from the Remotion film (pick a scene to swap the frame); an indented typographic statement; one day in three screens (a swipe strip on phones); a byline-style team line; a practical close with a QR code to `/download` for the Synergy stall (hidden on phones).
- Inside: one interactive showcase of six parts of the app (ARIA tabs, previous/next, arrow keys, swipe), then the question index and a short "also in the app" row.
- Story: a pull quote beside the verified account, real Clubs and Notices screens as what it looks like now, and the team with what the project is and is not. No numbered timeline.
- Motion: the hero text moves into place (movement only, so it is painted at once), the hero screens fade up, and screens cross-fade when a person picks one. All stop under reduced motion.

## Product film
`site-config.js` → `filmUrl`, `filmPoster`, `filmCaptions` (WebVTT), `filmLength`. Without `filmUrl` the home page shows frames rendered from the film being edited (`assets/film-frames/`, re-render with `npx remotion still` in `../video`) and "Film in production", with no play button. With it, Play appears; nothing downloads until it is pressed; the player has native controls, a loading spinner, captions when supplied, and an error message with Try again. The film itself is built in `../video` (Remotion), which also renders the share image `assets/share.jpg` (`npm run share`).

## Measured (local server, Chrome, mobile emulation)
Lighthouse: Accessibility, Best Practices and SEO 100 on `/`, `/inside/` and `/story/`. Trace with Slow 4G and 4x CPU on `/`: LCP 1.79 s, CLS 0.00. Page heights at 1440 px after the art-direction pass: home 4213 px (was 5846), Inside 2736 (was 6720), Story 2589 (was 3014). Real hosting and real phones still need checking after deploy.

## Download QR
`assets/qr-download.svg` opens `https://campusconnets.in/download/` (checked by decoding it). It stays hidden until `qrReady: true` in `site-config.js`. Turn it on, and print it, only after that address is live and the code has been scanned on a real phone. If the domain changes, run `python scripts/website-qr.py https://NEW-DOMAIN/download/` (it decodes the result and fails on a mismatch) together with `node scripts/website-meta.mjs https://NEW-DOMAIN/`.
