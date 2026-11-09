# Campus Connect film: edit decision list

Master: `out/campus-connect-film.mp4`, 1920 × 1080, 30 fps, 2026 frames (67.53 s), with sound (AUDIO.md); silent fallback `out/campus-connect-film-silent.mp4`.
Machine-readable source of truth: `edl.json` (read by `scripts/make-clips.py`). Scene timing: `src/Film.tsx`.

**Source times are true presentation timestamps.** The recordings are variable frame rate (about 31 to 39 fps
average). Seeking in them lands on the wrong frame (asking for 9.5 s returned 11.6 s), so every in and out point
was chosen from contact sheets made by reading each file from the start (`scripts/contact-sheet.py`), and the
clips are cut the same way. Each clip is resampled to constant 30 fps and written as numbered stills
(`public/frames/<id>/`), which the film shows one per frame.

Every clip has the phone's status bar (top 54 px, with the recorder's icons) cropped off, and the screen
recorder's floating timer bubble found and filled in frame by frame. Audio from the recordings is not used; the film's sound is mixed separately (AUDIO.md).

## Film timeline
Record times are where the clip plays in the film (frames at 30 fps). Each scene's background fades in over 10
frames, then its words and phone arrive; after its clip ends, the phone holds on the clip's last frame.

| Film frames | Film time | Scene | Source file | Source in → out (s) | Speed | What it shows |
|---|---|---|---|---|---|---|
| 0–105 | 0:00.00–0:03.50 | Opening | none | | | "There's a lot happening at SGT. / It shouldn't be hard to find." |
| 105–180 | 0:03.50–0:06.00 | One app for campus | Camous connect opening from home screen and swipe to bottom.mp4 | 1.50 → 4.00 | 1× | App icon on the phone, tap, Campus Connect opens on Home |
| 180–300 | 0:06.00–0:10.00 | | same | 7.00 → 11.00 | 1× | Scroll Home: shortcuts, clubs recruiting, latest notices |
| 320–386 | 0:10.67–0:12.87 | Know what's on | notices.mp4 | 0.00 → 2.20 | 1× | Notices list |
| 386–500 | 0:12.87–0:16.67 | | notices.mp4 | 7.40 → 11.20 | 1× | Open SGT Synergy 2026, Where is this?, New Synergy Ground |
| 500–554 | 0:16.67–0:18.47 | | notices.mp4 | 11.80 → 13.60 | 1× | Back on the notice, I'm going |
| 574–655 | 0:19.13–0:21.83 | Find your club | clubs.mp4 | 4.30 → 7.00 | 1× | Scroll up the Clubs list (what each club does, hours a week), tap Open now |
| 655–769 | 0:21.83–0:25.63 | | clubs.mp4 | 18.80 → 22.60 | 1× | Open now: Swarsidhhi, open it, Follow → Following |
| 789–898 | 0:26.30–0:29.93 | Ask like you'd ask a senior | ask-me.mp4 | 47.90 → 53.70 | 1.6× | Typing "Synergy kha pr hoga" |
| 898–920 | 0:29.93–0:30.67 | | ask-me.mp4 | 53.70 → 54.45 | 1× | Sent: Checking campus info |
| 920–977 | 0:30.67–0:32.57 | | ask-me.mp4 | 55.85 → 57.75 | 1× | The app's real answer with Show location (held to 0:34.1) |
| 1032–1143 | 0:34.40–0:38.10 | Know where to go | places.mp4 | 12.85 → 16.55 | 1× | Block A open, then B, C, D, E, each with how to get there |
| 1173–1257 | 0:39.10–0:41.90 | Find your team | find-teammates.mp4 | 6.00 → 8.80 | 1× | Find teammates, Create a post |
| 1257–1316 | 0:41.90–0:43.87 | | find-teammates.mp4 | 70.60 → 72.55 | 1× | The published Hackathon post |
| 1316–1372 | 0:43.87–0:45.73 | | find-teammates.mp4 | 131.95 → 133.80 | 1× | Notifications: "Atul is interested: Hackathon" |
| 1372–1447 | 0:45.73–0:48.23 | | find-teammates.mp4 | 134.50 → 137.00 | 1× | The interest request with Accept request |
| 1467–1545 | 0:48.90–0:51.50 | Have a say (left) | polls.mp4 | 47.30 → 49.90 | 1× | Vote, the result (held) |
| 1467–1545 | 0:48.90–0:51.50 | Have a say (right) | campus-voice.mp4 | 1.40 → 4.00 | 1× | Campus Voice, About: the topics |
| 1545–1655 | 0:51.50–0:55.17 | | campus-voice.mp4 | 19.95 → 23.60 | 1× | Send to the team, "Sent. The team will read it" |
| 1679–1761 | 0:55.97–0:58.70 | Lost it? Found it? | lost-found.mp4 | 1.30 → 4.03 | 1× | Lost & Found, I lost something: the form (held) |
| 1786–1906 | 0:59.53–1:03.53 | Statement | none | | | "Built by three SGT students." Atul, Ishan and Jatin; independent, not an official SGT University app |
| 1896–2026 | 1:03.20–1:07.53 | Close | none | | | "Find your people. Find your way." / "Campus Connect for Android" |

Close-ups (STORYBOARD.md) use the same clips and frames, so they add no source times.
Find teammates, Polls and Lost & Found are marked for replacement (RECORDINGS-NEEDED.md).

## Not used, and why
| Source | Time (s) | Why it is out |
|---|---|---|
| Camous connect opening… | 4.5 → 7.0 | Refresh spinner on Home |
| notices.mp4 | 2.2 → 7.4 | The same list, held still before the tap |
| clubs.mp4 | 0 → 4.3 | Scrolling down the list (the scroll back up, 4.3–7.0, shows the same clubs and ends on the Open now tap) |
| clubs.mp4 | 7.0 → 18.8 | The Following tab and the Alankar club page; Open now → Swarsidhhi → Follow says the same in less time |
| places.mp4 | 5.0 → 12.8 | The first view of Find a place: the recorder bubble sits on the Nearby filter chip and filling it in leaves a visible smear. From 7.5 s the campus map PDF opens in a browser. |
| places.mp4 | from 16.65 | An accidental pull-to-refresh circle at the top, then a scroll |
| ask-me.mp4 | 0 → 47.9 | Earlier test questions; one real question is enough |
| ask-me.mp4 | 54.45 → 55.85 | After sending, the keyboard is hidden and returns, and the chat jumps to older messages and back |
| ask-me.mp4 | from 57.8 | A second question starts being typed; recorder controls at 61.5 |
| find-teammates.mp4 | 8.8 → 70.6 | Filling in the form (long; it would need a speed-up that makes it unreadable) |
| find-teammates.mp4 | 72.6 → 131.95 | Delete post pressed and a pull-to-refresh circle; then the recorder controls and a report sheet (until 131.908) |
| find-teammates.mp4 | 133.85 → 134.5 | The recorder bubble fades from dark to see-through and cannot be found reliably; a screen change |
| find-teammates.mp4 | after 137.0 | The contact field of the request |
| polls.mp4 | 0 → 47.3, from 50.5 | Creating the poll (typing the question and answers), recorder controls at 42 s, and switching the answer Hi → Hello → Hi; recorder controls again at 50.5 |
| campus-voice.mp4 | 4.0 → 19.95 | Picking a topic and typing; the keyboard closing (to 19.93) |
| campus-voice.mp4 | from 26.0 | Recorder controls |
| lost-found.mp4 | 0.9 → 1.3 | The recorder bubble sits on the intro text and cannot be filled cleanly |
| lost-found.mp4 | from 4.04 | Android back-gesture arrow at the right edge |
| all | everywhere | Status bar (recorder and notification icons), recorder bubble, audio |

## Recorder bubble: how it is removed
`scripts/make-clips.py`, per frame, at the right edge of the screen:
1. Find a disc of flat grey: see-through over a light screen (about 146) or over a dimmed backdrop (about 102),
   anywhere along the edge (it was dragged up in Campus Voice), or opaque for a few seconds after it was touched
   (about 45), at its usual height only (dark keyboard keys look the same). A blob counts only if it is disc
   sized, disc shaped (fills about π/4 of its box less the timer text) and at the edge.
2. Fill only the disc, preferring real pixels: where the rows just above and below match and nothing crosses the
   mask sideways (plain background, or a straight vertical edge such as a dialog's side), each column is blended top
   to bottom; while the page scrolls, the hidden pixels are copied from a nearby frame where that part of the page is
   in view (scroll offset found by phase correlation, checked against the pixels beside the bubble); where the layout
   is symmetric (full-width buttons and cards), the mirror image of the other end is used; otherwise OpenCV inpainting.
3. Opening clip, frames 28 to 40: while the app zooms open, the bubble sits on the strip of dark home screen at the
   edge, so a fixed corner (x 630–720, y 722–832) is filled for those 13 frames (`repair` in `edl.json`).

Checked with contact sheets of every clip (every 6th frame), the right-edge strip of every 3rd frame, a full-height
scan for bubble-shaped discs, and three rounds of review of the render.

## Private information
Only the team's own demo account appears (Atul, BCA year 2). No phone numbers, registration numbers, OTPs, private
messages or personal notifications are on screen: the teammates request stops before its contact field, and the
status bar (with notification icons) is cropped from every clip. The keyboard's clipboard chip in Ask Me shows text
copied from the app itself ("Hey there! How can I h…").
