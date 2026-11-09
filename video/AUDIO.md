# Campus Connect film: sound

The film's sound is mixed by `scripts/mix-audio.py` from `audio.json` and put on the silent renders with the
video stream copied, so the picture is bit-for-bit the silent render. The silent files stay as the fallback.

```bash
npm run render   # silent master + silent web (Remotion), then the mix → the two files with sound
npm run mix      # only the mix, when the silent renders already exist
```

| File | What it is |
|---|---|
| `out/campus-connect-film.mp4` | master, H.264 + AAC 256 kb/s, 48 kHz stereo |
| `out/campus-connect-film-web.mp4` | website version, H.264 + AAC 160 kb/s, 48 kHz stereo |
| `out/campus-connect-film-silent.mp4`, `out/campus-connect-film-web-silent.mp4` | the same pictures without sound (fallback) |

The audio files are not in git (`public/audio/` is ignored): the licences below allow use in the film, not
redistributing the files on their own. Re-download them from the sources listed.

## Licences (checked 10 Nov 2026 on mixkit.co)

**Music**: `public/audio/bg-music-of-mp4.mp3`, supplied by Atul as a Mixkit track.
- 95.1 s, MP3 256 kb/s, 44.1 kHz stereo; mastered loud (−16 LUFS, peaks at 0 dBFS); 105 BPM.
- The file carries no title or source tags. **Record the track's Mixkit page URL here** so the licence can be
  traced: ____________________
- Mixkit Stock Music Free License (https://mixkit.co/license/#musicFree): "Items under the Mixkit Stock Music Free
  License can be used in your commercial and non-commercial projects for free." Allowed uses listed include
  online marketing ads and social media video. You may "publicly perform the Music Items on any web or social
  media platform". Not allowed: CDs and DVDs, TV and radio broadcast, video games, remixing into a music-only
  track, claiming the music or registering it with a rights management service (Content ID). No attribution is
  required. The film is a web promotional video, which is allowed; do not use this cut in a TV ad or a game.

**Sound effects**: Mixkit Sound Effects Free License (https://mixkit.co/license/#sfxFree): "can be used in your
commercial and non-commercial projects for free", in an End Product "larger in scope and different in nature
than the Item". You "can't redistribute the Item on its own". No attribution required.

| File | Mixkit item | Source |
|---|---|---|
| `public/audio/sfx-mixkit/mixkit-1120-modern-click-box-check.wav` | Modern click box check (#1120) | https://assets.mixkit.co/active_storage/sfx/1120/1120.wav |
| `public/audio/sfx-mixkit/mixkit-1109-select-click.wav` | Select click (#1109) | https://assets.mixkit.co/active_storage/sfx/1109/1109.wav |
| (downloaded, not used) #2577 Interface device click, #2568 Cool interface click tone, #3124 Modern technology select | | same pattern |

## The mix
- **Music placement.** Film 0 s plays the track from 26.4 s (an onset). The track ends with a stop at 91.5 s and a
  2.3 s tail, which then lands on the closing card: the stop at film 65.1 s, just after "Find your people. Find
  your way." settles, and the tail dies away by 67.4 s. The ending is the music's own, not a fade in the middle of a
  phrase. The track's quieter middle sits under Notices to Find teammates; its fuller last section carries Have a
  say, Lost & Found, the team and the close. Phrase starts happen to fall near the Clubs (19.4 s vs 19.13 s),
  Ask Me (26.3 s vs 26.30 s) and Have a say (48.6 s vs 48.57 s) scene changes.
- **Tone.** High-pass at 35 Hz and a −4 dB low shelf at 150 Hz: the master put 66 % of its energy under 120 Hz;
  the mix has 47 %.
- **Level.** Music set to −17 LUFS integrated (ITU-R BS.1770). Equal-power fade-in over 1.5 s; a 0.4 s safety fade
  at the very end, where the tail is already below −50 dB.
- **UI sounds.** Four, one per real tap the viewer sees up close. Each is set against the music where it plays:
  3 to 4 dB above it between 0.8 and 8 kHz (where a click is heard), peak at most −6 dBFS. The music dips 2.5 dB for
  0.3 s under each, with a 30 ms ramp down and 0.3 s back.
- **Ceiling.** Look-ahead limiter (5 ms, 80 ms release) on inter-sample peaks, ceiling −1.5 dBTP. It works on 0.5 %
  of the film, by 2 dB at most (the drum hits of the loud master).

| Film frame | Time | What happens on screen | Sound |
|---|---|---|---|
| 133 | 0:04.43 | The Campus Connect icon is tapped on the phone's home screen | Modern click box check |
| 514 | 0:17.13 | I'm going is tapped (close-up) | Modern click box check |
| 745 | 0:24.83 | Follow is tapped and turns to Following (close-up) | Modern click box check |
| 897 | 0:29.90 | The Hinglish question is sent (close-up) | Select click |

Each time is the frame where the app's screen changes in response to the tap (found from the screen recording
itself), so the sound lands with what the viewer sees. If the film is re-cut, update `at` in `audio.json`.

## Checks (last mix)
- −17.1 LUFS integrated, true peak −1.44 dBTP, no clipping.
- Mix length = film length to the sample (67.533 s); AAC start time 0, and decoding it back lines up with the mix
  at 0 ms offset (the encoder delay is compensated).
- Video packets of both files identical to the silent renders (md5 of every packet).
- No discontinuities: the only sharp sample steps are the track's own drum transients, at the same places as in the
  untouched track. First 10 ms below −49 dBFS; last 100 ms below −90 dBFS.
- Chrome: both files play with sound (audio decoded), 0 dropped frames, seeks exact, play to the end.
