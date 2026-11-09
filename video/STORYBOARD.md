# Campus Connect film: final cut

1920 × 1080, 30 fps, 2026 frames (67.5 s), with music and four UI sounds (AUDIO.md); a silent version is kept. Code: `src/Film.tsx` (scene order and timing), `src/scenes.tsx`
(scenes), `src/Phone.tsx` (screen frame), `src/theme.ts` (colour, type, motion). Shot list with exact source
times: `EDL.md`.

Why 67.5 s: each part of the app gets the time its real recording needs to show one complete action (open,
tap, result) plus enough hold to read the line beside it; nothing is sped up except the typing in Ask Me (1.6×).
Polls and Campus Voice share one scene so that "Have a say" is one idea rather than two rushed ones.

## Motion language (matches the frozen website)
- Palette: white `#FFFFFF` and mist `#EEF3F8` backgrounds, navy `#163B5E` for type, night `#0E2A45` for the one
  dark moment, logo blue (`#006FBD` as text) only for the part-of-app label, the real question and the last line.
- Type: Newsreader 600 for headlines (100 to 132 px), General Sans 500/600 for labels and short lines.
  One idea per scene.
- Movement: the website's curve, cubic-bezier(.2, .7, .2, 1). Text rises 16 to 30 px while fading in over
  18 frames, staggered. Phones rise 60 px. Each scene's background fades in over 10 frames before its content
  arrives. No zooms, spins, parallax or glows.
- Screens: real recordings in the website's phone frame (white border, soft navy shadow, no fake device), shown
  whole (no crop, no stretch). Each holds on its last frame until the next scene has faded in. The phone moves
  side from scene to scene so the cut does not read as a slideshow.

## Scenes
| # | Time | Scene | On-screen text | Recording |
|---|------|-------|----------------|-----------|
| 1 | 0:00–0:03.5 | Opening, white | Logo + "Campus Connect"; "There's a lot happening at SGT." / "It shouldn't be hard to find." | none |
| 2 | 0:03.2–0:10.7 | Feature, white | Campus Connect / "One app for campus." / "Notices, clubs, places and people at SGT, in one Android app." | launch from the phone's home screen, scroll Home |
| 3 | 0:10.3–0:19.1 | Feature, mist, phone left | Notices / "Know what's on." / "University and club notices, with the dates and the place." | Notices, SGT Synergy 2026, Where is this?, I'm going |
| 4 | 0:18.8–0:26.3 | Feature, mist | Clubs / "Find your club." / "What each club does, the time it takes, and who is open now." | Clubs, Open now, Follow |
| 5 | 0:26.0–0:34.4 | Feature, white, phone left, two close-ups | Ask Me / "Ask like you'd ask a senior." / "In English or Hinglish." | the question typed, sent, the real answer |
| 6 | 0:34.1–0:39.1 | Feature, mist | Places / "Know where to go." / "Find the block, then the place you need." | blocks A to E |
| 7 | 0:38.8–0:48.9 | Feature, mist, phone left (to be replaced) | Find teammates / "Find your team." / "Post what you are building. See who wants in." | create a post, the post, the interest notification, the request |
| 8 | 0:48.6–0:56.0 | Pair, white (Polls to be replaced) | "Have a say." Polls: "Vote, and see the result." Campus Voice: "Tell the team what should get better." | both, side by side |
| 9 | 0:55.6–0:59.9 | Feature, mist (to be replaced) | Lost & Found / "Lost it? Found it?" / "Post what you lost, or what you found." | I lost something |
| 10 | 0:59.5–1:03.5 | Statement, night | "Built by three SGT students." / "Atul, Ishan and Jatin. An independent student project, not an official SGT University app." | none |
| 11 | 1:03.2–1:07.5 | Close, white | Logo; "Find your people. Find your way."; "Campus Connect for Android" | none |

Transitions: each scene's background fades in over 10 frames on top of the last one, then its words and phone arrive,
so two scenes' words and screens are never on screen together.

## Close-ups (v2)
Within a feature scene the film hard-cuts from the phone to a close-up of the same moment (same footage,
same frame, a band of the screen shown about 1.4 to 1.7 times larger in the same white frame) with one line
saying what is happening. It breaks the phone-and-words pattern, puts the eye on the real interaction, and keeps
it readable in a small website player.

| Scene | Clip frames | Shows | Line |
|---|---|---|---|
| Notices | 144–178 | The New Synergy Ground page | "Where is this? opens the place." |
| Notices | 178–end | The notice's date card and I'm going → "1 student is going" | "I'm going adds you to the count." |
| Clubs | 150–end | Swarsidhhi's page: Follow → Following | "Follow a club to see its news first." |
| Ask Me | 50–109 | The question being typed | "A real question, typed in Hinglish." |
| Ask Me | 131–end | The answer with Show location | "Answered from campus info, with Show location." |
| Places | 40–end | Block buttons and About Block A to E | "Pick a block: where it is, and what is inside." |

## Scenes marked for replacement
Find teammates, Polls and Lost & Found use demo data that reads as test data. They stay in the cut until new
recordings arrive; what to record is in `RECORDINGS-NEEDED.md`.

No web address is shown: `campusconnets.in` is not confirmed live. Add it to `Closing` in `src/scenes.tsx`
once it is.

## Audio
One licensed instrumental track (Mixkit) whose own ending lands on the closing card, and four soft UI sounds, one
per real tap seen up close (the app icon, I'm going, Follow, sending the question). No voice-over. Details, licences
and the cue list: AUDIO.md. The film still makes sense with the sound off; a silent version is kept as a fallback.

## Outputs
- `npm run render`: silent master (H.264 CRF 18) and silent web version (CRF 26), then the sound mix: `out/campus-connect-film.mp4` (AAC 256 kb/s) and `out/campus-connect-film-web.mp4` (AAC 160 kb/s). The silent files end in `-silent.mp4`.
- `npm run poster`: `out/film-poster.jpg`.
- All renders use `--color-space=bt709` (yuv420p, TV range, BT.709) so colours match in browsers, and the index
  is at the start of the file, so a web player can start before the download finishes.
