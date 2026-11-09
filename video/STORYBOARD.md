# Campus Connect film: 30-second storyboard

1920 × 1080, 30 fps, 900 frames. Code: `src/Film.tsx` (timing), `src/scenes.tsx` (scenes), `src/Phone.tsx` (screen frame), `src/theme.ts` (colour, type, motion).

## Motion language (matches the frozen website)
- Palette: white `#FFFFFF`, mist `#EEF3F8` behind app screens, navy `#163B5E` for type, night `#0E2A45` for the one dark moment, logo blue (`#006FBD` as text) only for the part-of-app label and the address.
- Type: Newsreader 600 for headlines (84 to 132 px), General Sans 500/600 for labels and short lines (32 to 38 px). One idea per scene; every line stays on screen at least 2.5 s.
- Movement: the website's curve, cubic-bezier(.2, .7, .2, 1). Text rises 24 to 30 px while fading in over 18 frames, staggered 4 to 6 frames. Screens rise 60 px. Scenes cross-fade over 10 frames. No zooms, spins, parallax, glows or particles.
- Screens: real recordings in the website's phone frame (white border, soft navy shadow, no fake device). Stills get a 2.5 % push-in only so the frame is not dead; recordings play untouched. The app is never animated in ways it does not move.

## Scenes
| # | Time | Frames | Scene | On-screen text | Screen |
|---|------|--------|-------|----------------|--------|
| 1 | 0.0–3.2 s | 0–96 | Opening, white | Logo + "Campus Connect"; "There's a lot happening at SGT." / "It shouldn't be hard to find." | none |
| 2 | 3.2–6.7 s | 96–201 | Feature, mist | Notices / "Know what's on." / "University and club notices, with the dates that matter." | R1 Notices |
| 3 | 6.7–10.2 s | 201–306 | Feature | Clubs / "Find your club." / "What each club does, and who is taking members." | R2 Clubs |
| 4 | 10.2–14.2 s | 306–426 | Feature | Ask Me / "Ask like you'd ask a senior." / "In English, Hindi or Hinglish." | R3 Ask Me |
| 5 | 14.2–17.7 s | 426–531 | Feature | Places / "Find your way." / "Blocks, offices, food and study spots." | R4 Places |
| 6 | 17.7–21.2 s | 531–636 | Feature | Find teammates / "Find your team." / "For the hackathon, the project, the idea." | R5 Find teammates |
| 7 | 21.2–23.8 s | 636–714 | Montage, white | "And the everyday things." Lost & Found, Polls, Campus Voice | R6, R7, R8 |
| 8 | 23.8–26.8 s | 714–804 | Statement, night | "Built by three SGT students." / "An independent student project. Not an official SGT University app." | none |
| 9 | 26.8–30.0 s | 804–900 | Close, white | Logo; "Find your people. Find your way."; "Download for Android"; the download address | none; still for the last second |

Transitions: every cut is a 10-frame cross-fade (the next scene starts 10 frames early on top).

## Audio direction (no audio file yet)
- No voice-over. A licensed, calm instrumental bed (warm keys or soft plucks, about 96 to 104 BPM), mixed around −18 LUFS integrated, peaks under −1 dBTP.
- Scene changes land on the beat: at 100 BPM a bar is 2.4 s; the cuts at 3.2, 6.7, 10.2 s can be nudged by a few frames to the nearest beat once the track is chosen.
- One soft, low "tick" (no louder than the bed) as each phone arrives; nothing on text.
- The music resolves by 29.0 s and leaves the last second quiet over the end card.
- The website player starts only when pressed and has its own mute control; the film must still make sense with the sound off, which the on-screen text ensures.

## Recordings needed (none exist yet)
Put them in `public/recordings/` with these names, then set the matching entry in `R` in `src/Film.tsx`.

| ID | File | Length | What to record |
|----|------|--------|----------------|
| R1 | notices.mp4 | 5 s | Notices tab: slow scroll from the top past SGT Synergy, then tap one notice to open it. |
| R2 | clubs.mp4 | 5 s | Clubs tab: tap "Open now", scroll a little, open one club page. |
| R3 | ask-me.mp4 | 6 s | Ask Me: type a short Hinglish question the app already answers (for example "library kidhar hai?"), send, and let the real answer appear. |
| R4 | places.mp4 | 5 s | Find a place: tap a block chip, open one place. |
| R5 | teammates.mp4 | 5 s | Find teammates: Explore list, open a post or "Create a post" (team's own demo post only). |
| R6 | lost-found.mp4 | 3 s | Lost & Found list, tap "I found something" (do not submit). |
| R7 | polls.mp4 | 3 s | Polls: open a poll and vote (a team demo poll). |
| R8 | voice.mp4 | 3 s | Campus Voice: the screen with the category list (do not send). |

Recording rules:
- Android phone, portrait, the phone's own screen recorder, 1080 px wide or more, 30 or 60 fps. No touch dots.
- Status bar clean: Do Not Disturb on, no notifications, decent battery and signal.
- Use a team demo account. No real student names, phone numbers, registration numbers or private messages on screen.
- Real app data only. Nothing staged that the app cannot do.
- Slow, steady scrolls; pause half a second before and after each tap.

## Still missing
1. All eight recordings (R1 to R8). Until then each scene uses a screenshot; Polls and Campus Voice have no screenshot at all and show the home screen as a stand-in.
2. A licensed music track and its licence text (for example from a royalty-free library that allows use in promotional video).
3. The confirmed download address for the end card (`DOWNLOAD_URL` in `src/Film.tsx`, currently `campusconnets.in/download`, not yet live).

## Outputs
- `npm run sample`: the 7-second sample (opening into Ask Me), `out/campus-connect-sample.mp4`.
- `npm run render`: master, H.264 CRF 18, `out/campus-connect-film.mp4`.
- `npm run render:web`: website version, H.264 CRF 26, `out/campus-connect-film-web.mp4` (target under 6 MB).
- All renders use `--color-space=bt709` (yuv420p, TV range) so colours match in browsers, and Remotion writes the index at the start of the file, so the website player can start before the file finishes downloading.
