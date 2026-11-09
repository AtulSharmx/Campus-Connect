# Campus Connect website: design notes (editorial showcase, November 2026)

Earlier versions are kept in git: tag `pre-website-rebuild` (the old landing page) and `pre-editorial-v2` (the first rebuild).

## Pages
`/` home, `/inside/`, `/story/`, `/download/` (the permanent QR target), `/support/`, and the policies `/privacy/`, `/terms/`, `/guidelines/`, `/cookies/`, `/data-requests/`, `/accessibility/`. Each page is a folder with an `index.html`, so direct links and refreshes work on any static host. Old `.html` addresses redirect in `render.yaml`. Policy text is unchanged from the previous site.

Primary navigation: Home, Inside, Our story, Download. Support and policies sit in the footer and at the bottom of the phone menu, which is a full-screen sheet of large serif links.

## Visual system
- Type: Newsreader (OFL, self-hosted variable woff2) for display and reading; General Sans (Fontshare FFL) for interface text. Headlines are set large with tight tracking and deliberate line breaks.
- Colour: white paper; `#EEF3F8` behind app screens; ink `#102133`; logo navy `#163B5E`; `#0E2A45` for the dark moments (film, people); logo blue `#0097FF` only for focus and "where in the app".
- Each section has its own composition: a type-only hero, a full-width film stage, an indented typographic statement, a staggered "one day, three screens" sequence (a swipe strip on phones), a dark band with the team's names, a centred close. Inside is organised by what students do, not by feature, and opens with a viewer of real screens.
- Motion: the home headline arrives once; the screen viewer cross-fades when a person picks a screen. Both stop under reduced motion.

## Product film
`site-config.js` → `filmUrl`, `filmPoster`, `filmCaptions` (WebVTT), `filmLength`. Without `filmUrl` the home page shows a contact sheet of five real screens and "Film coming soon", with no play button. With it, Play appears; nothing downloads until it is pressed; the player has native controls, a loading spinner, captions when supplied, and an error message with Try again. The film itself is built in `../video` (Remotion), which also renders the share image `assets/share.jpg` (`npm run share`).

## Measured (local server, Chrome, mobile emulation)
Lighthouse: Accessibility, Best Practices and SEO 100 on `/` and `/inside/`. Trace with Slow 4G and 4x CPU on `/`: LCP 1.67 s, INP 12 ms, CLS 0.06. Real hosting and real phones still need checking after deploy.
