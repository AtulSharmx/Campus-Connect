# Campus Connect website: design notes (rebuild, November 2026)

The previous landing page and support pages were replaced. The old version is kept in git at tag `pre-website-rebuild`.

## Pages
`/` home, `/inside/`, `/story/`, `/download/`, `/support/`, and the policies `/privacy/`, `/terms/`, `/guidelines/`, `/cookies/`, `/data-requests/`, `/accessibility/`. Each page is a folder with an `index.html`. Old `.html` addresses redirect in `render.yaml`. Policy text was moved over unchanged, except the accessibility page, which now describes this site (no screenshot viewer or download dialog).

## System
- One stylesheet (`site.css`) and one script (`site.js`). No build step, no tracking, no storage.
- Type: Newsreader (OFL, self-hosted woff2) for headings and reading text; General Sans (Fontshare FFL) for interface text.
- Colour: white paper, `#EEF3F8` mist bands, ink `#102133`, logo navy `#163B5E`, logo blue `#0097FF`. The blue has one job: where something lives in the app (the question index) and keyboard focus.
- The one memorable thing: the home "question index", real student questions set like a book index with dotted leaders pointing to the part of the app that answers them. It states no campus facts, so it does not go stale.
- Motion: only the home headline entrance and the Inside page phone that follows the chapter in view. Both stop under reduced motion.

## Settings (`site-config.js`)
`apkUrl`, `apkSizeBytes`, `playUrl` (Download page shows Google Play once set), `filmUrl` and `filmPoster` (the home poster becomes a video player once set; nothing loads until Play is pressed).
