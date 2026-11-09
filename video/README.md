# Campus Connect product film (Remotion)

Separate from the app: its own `package.json` and `node_modules`. The app's `tsconfig.json` excludes this folder.

```bash
cd video
npm install
npm run studio   # preview and edit in the browser
npm run render   # out/campus-connect-film.mp4 (1920x1080, 30 fps)
npm run poster   # out/film-poster.jpg
npm run share    # ../website/assets/share.jpg, the 1200x630 link preview
```

## Adding the screen recordings
1. Put each recording in `public/recordings/`, for example `public/recordings/ask-me.mp4`.
2. In `src/Film.tsx`, point that scene's `media` at it (`'recordings/ask-me.mp4'`). Stills and videos can be mixed.
3. Re-render.

## Putting the film on the website
Copy `out/campus-connect-film.mp4` and `out/film-poster.jpg` into `website/assets/film/` (and captions as `.vtt` if you have them), then set in `website/site-config.js`:
`filmUrl: '/assets/film/campus-connect-film.mp4'` and `filmPoster: '/assets/film/film-poster.jpg'`.

Remotion is free for individuals and teams of up to three people; check remotion.dev/license if the team grows.
