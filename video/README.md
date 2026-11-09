# Campus Connect product film (Remotion)

Separate from the app: its own `package.json` and `node_modules`. The app's `tsconfig.json` excludes this folder.

```bash
cd video
npm install
python scripts/make-clips.py   # public/recordings -> public/clips, following edl.json (needs opencv-python, numpy)
npm run studio      # preview and edit in the browser
npm run render      # out/campus-connect-film.mp4, the master (1920x1080, 30 fps, about 70 s, silent)
npm run render:web  # out/campus-connect-film-web.mp4, smaller file for the website
npm run poster      # out/film-poster.jpg
npm run share       # ../website/assets/share.jpg, the 1200x630 link preview
```

- `STORYBOARD.md`: the cut, scene by scene, and the motion language.
- `EDL.md`: every shot with its exact source times, what was left out and why, and how the recorder bubble is removed.
- `RECORDINGS-NEEDED.md`: the three scenes waiting for new recordings, and exactly what to record.
- `edl.json`: the same list for the script. Source times are true timestamps; read them with
  `python scripts/contact-sheet.py <recording> <out.jpg> <step> <from>-<to>`, never by seeking (the recordings are
  variable frame rate and seeking lands on the wrong frame).
- `public/recordings/` (originals, never modified), `public/clips/` and `public/frames/` are not in git.

The film shows each clip as numbered stills (`public/frames/`, written by `make-clips.py`), not as video:
`Html5Video` seeking drifted by up to 3 frames, and `OffthreadVideo` needs Remotion's unsigned compositor
(`remotion.exe`), which Windows Application Control blocks on the main dev PC.

## Putting the film on the website
Copy `out/campus-connect-film-web.mp4` and `out/film-poster.jpg` into `website/assets/film/`, then set in
`website/site-config.js`: `filmUrl: '/assets/film/campus-connect-film-web.mp4'` and
`filmPoster: '/assets/film/film-poster.jpg'`. (Not done yet: the website is frozen until the film is approved.)

Remotion is free for individuals and teams of up to three people; check remotion.dev/license if the team grows.
