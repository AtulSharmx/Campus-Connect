# Campus Connect product film (Remotion)

Separate from the app: its own `package.json` and `node_modules`. The app's `tsconfig.json` excludes this folder.

```bash
cd video
npm install
npm run studio   # preview and edit in the browser (scenes still waiting for a recording are marked)
npm run sample   # out/campus-connect-sample.mp4, 7 seconds
npm run render   # out/campus-connect-film.mp4, the 30-second master (1920x1080, 30 fps)
npm run render:web  # out/campus-connect-film-web.mp4, smaller file for the website
npm run poster   # out/film-poster.jpg
npm run share    # ../website/assets/share.jpg, the 1200x630 link preview
```

## Storyboard and recordings
See STORYBOARD.md for the 30-second plan, the eight recordings it needs and how to record them. Put recordings in `public/recordings/` and set the matching entry in `R` in `src/Film.tsx`; until then the scene uses a screenshot.

## Putting the film on the website
Copy `out/campus-connect-film.mp4` and `out/film-poster.jpg` into `website/assets/film/` (and captions as `.vtt` if you have them), then set in `website/site-config.js`:
`filmUrl: '/assets/film/campus-connect-film.mp4'` and `filmPoster: '/assets/film/film-poster.jpg'`.

Remotion is free for individuals and teams of up to three people; check remotion.dev/license if the team grows.
