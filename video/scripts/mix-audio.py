"""Mix the film's sound and put it on the silent renders, following audio.json.

Run from video/:  python scripts/mix-audio.py
Needs numpy and scipy. Reads out/campus-connect-film-silent.mp4 and out/campus-connect-film-web-silent.mp4
(rendered by `npm run render:silent` / `render:web:silent`) and writes out/campus-connect-film.mp4 and
out/campus-connect-film-web.mp4 with AAC sound. The video stream is copied, never re-encoded, so every frame
stays exactly as rendered; the silent files remain as the fallback.

The mix: the licensed track from `music.offset`, a gentle high-pass and low-shelf (the master is very bass
heavy), set to `music.loudness_lufs` (ITU-R BS.1770), an equal-power fade-in, the track's own ending plus a
short safety fade, the UI sounds at their cue frames with the music ducked a little under each, and a
look-ahead limiter so true peaks stay under `true_peak_ceiling_db`.
"""
import json
import os
import subprocess
import sys

import numpy as np
from scipy import signal
from scipy.io import wavfile
from scipy.ndimage import maximum_filter1d

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CFG = json.load(open(os.path.join(HERE, 'audio.json'), encoding='utf-8'))
BIN = os.path.join(HERE, 'node_modules', '@remotion', 'compositor-win32-x64-msvc')
FFMPEG, FFPROBE = os.path.join(BIN, 'ffmpeg.exe'), os.path.join(BIN, 'ffprobe.exe')
SR = 48000
WORK = os.path.join(HERE, 'out', 'audio')


def path(p):
    return os.path.join(HERE, p)


def load(src):
    """Any audio file -> float stereo at 48 kHz (decoded by ffmpeg)."""
    os.makedirs(WORK, exist_ok=True)
    tmp = os.path.join(WORK, 'decode.wav')
    subprocess.run([FFMPEG, '-hide_banner', '-v', 'error', '-y', '-i', src, '-ar', str(SR), '-ac', '2', '-c:a', 'pcm_s16le', tmp], check=True)
    _, x = wavfile.read(tmp)
    return x.astype(np.float64) / 32768


def biquad(kind, f0, sr, q=0.7071, gain_db=0.0):
    """RBJ audio-EQ-cookbook coefficients."""
    w = 2 * np.pi * f0 / sr
    cw, sw = np.cos(w), np.sin(w)
    if kind == 'highpass':
        al = sw / (2 * q)
        b = [(1 + cw) / 2, -(1 + cw), (1 + cw) / 2]
        a = [1 + al, -2 * cw, 1 - al]
    else:  # low shelf, slope 1
        A = 10 ** (gain_db / 40)
        al = sw / 2 * np.sqrt(2)
        sa = 2 * np.sqrt(A) * al
        b = [A * ((A + 1) - (A - 1) * cw + sa), 2 * A * ((A - 1) - (A + 1) * cw), A * ((A + 1) - (A - 1) * cw - sa)]
        a = [(A + 1) + (A - 1) * cw + sa, -2 * ((A - 1) + (A + 1) * cw), (A + 1) + (A - 1) * cw - sa]
    return np.array(b) / a[0], np.array(a) / a[0]


def loudness(x):
    """Integrated loudness, LUFS (BS.1770-4: K-weighting, 400 ms blocks, absolute and relative gates)."""
    k = signal.lfilter(*biquad('highpass', 38.13, SR, q=0.5003), signal.lfilter(
        [1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585], x, axis=0), axis=0)
    blk, hop = int(0.4 * SR), int(0.1 * SR)
    ms = np.array([(k[i:i + blk] ** 2).mean(axis=0).sum() for i in range(0, len(k) - blk, hop)])
    lk = -0.691 + 10 * np.log10(ms + 1e-15)
    gated = ms[lk > -70]
    rel = -0.691 + 10 * np.log10(gated.mean()) - 10
    return -0.691 + 10 * np.log10(ms[(lk > -70) & (lk > rel)].mean())


def true_peak_db(x):
    return 20 * np.log10(np.abs(signal.resample_poly(x, 4, 1, axis=0)).max() + 1e-15)


def limit(x, ceiling_db):
    """Look-ahead peak limiter: 5 ms look-ahead, 80 ms release. Untouched where the signal is below the ceiling."""
    c = 10 ** (ceiling_db / 20)
    peak = np.abs(signal.resample_poly(x, 4, 1, axis=0)).max(axis=1)[::4][:len(x)]  # inter-sample peaks
    look = int(0.005 * SR)
    ahead = maximum_filter1d(peak, size=look, origin=-(look // 2))  # max over the next `look` samples
    want = np.minimum(1.0, c / np.maximum(ahead, 1e-9))
    g = np.empty_like(want)
    rel = np.exp(-1 / (0.08 * SR))
    cur = 1.0
    for i, w in enumerate(want):  # instant attack (already looked ahead), smooth release
        cur = w if w < cur else w + (cur - w) * rel
        g[i] = cur
    return x * g[:, None], g


def fade(n, kind):
    t = np.linspace(0, 1, n)
    return np.sin(t * np.pi / 2) if kind == 'in' else np.cos(t * np.pi / 2)


def mix(frames):
    fps = CFG['fps']
    n = int(round(frames / fps * SR))
    m = CFG['music']
    music = load(path(m['file']))
    start = int(round(m['offset'] * SR))
    bed = np.zeros((n, 2))
    piece = music[start:start + n]
    bed[:len(piece)] = piece
    bed = signal.lfilter(*biquad('highpass', m['highpass_hz'], SR), bed, axis=0)
    bed = signal.lfilter(*biquad('shelf', m['low_shelf']['hz'], SR, gain_db=m['low_shelf']['db']), bed, axis=0)
    bed *= 10 ** ((m['loudness_lufs'] - loudness(bed)) / 20)
    fi, fo = int(m['fade_in'] * SR), int(m['fade_out'] * SR)
    bed[:fi] *= fade(fi, 'in')[:, None]
    bed[n - fo:] *= fade(fo, 'out')[:, None]

    # Duck the music a little under each sound, so it reads without being loud.
    d = CFG['duck']
    duck = np.ones(n)
    g = 10 ** (d['db'] / 20)
    ramp_in = int(0.03 * SR)
    ats = [int(round(cue['at'] / fps * SR)) for cue in CFG['sfx']]
    for at in ats:
        a, b = at - int(d['before'] * SR), at + int(d['hold'] * SR)
        r = int(d['release'] * SR)
        env = np.ones(n)
        env[max(0, a - ramp_in):a] = np.linspace(1, g, len(env[max(0, a - ramp_in):a]))
        env[a:b] = g
        env[b:b + r] = np.linspace(g, 1, len(env[b:b + r]))
        duck = np.minimum(duck, env)
    ducked = bed * duck[:, None]

    # Each sound is set against the music where it plays: `lead_db` above it in the band a click lives in
    # (0.8-8 kHz, over the click's first 80 ms), but never above `max_peak_db`.
    band = signal.butter(4, [800, 8000], 'bandpass', fs=SR, output='sos')
    rms = lambda y: np.sqrt((signal.sosfilt(band, y.mean(axis=1)) ** 2).mean()) + 1e-12
    fx = np.zeros((n, 2))
    placed = []
    win = int(0.08 * SR)
    for cue, at in zip(CFG['sfx'], ats):
        s = load(path(cue['file']))
        mono = np.abs(s).max(axis=1)
        s = s[int(np.argmax(mono > mono.max() * 0.05)):]  # skip the file's leading silence
        s[:int(0.002 * SR)] *= np.linspace(0, 1, int(0.002 * SR))[:, None]  # no step where it was trimmed
        gain = 10 ** (cue['lead_db'] / 20) * rms(ducked[at:at + win]) / rms(s[:win])
        gain = min(gain, 10 ** (cue['max_peak_db'] / 20) / np.abs(s).max())
        s = s * gain
        end = min(n, at + len(s))
        fx[at:end] += s[:end - at]
        placed.append((cue['at'], at / SR))
    bed = ducked
    out, g = limit(bed + fx, CFG['true_peak_ceiling_db'])
    return out, placed, g, bed, fx


def frames_of(video):
    r = subprocess.run([FFPROBE, '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=nb_frames',
                        '-of', 'csv=p=0', video], capture_output=True, text=True, check=True)
    return int(r.stdout.strip())


def main():
    first = path(CFG['outputs'][0]['video'])
    if not os.path.exists(first):
        sys.exit(f'{first} is missing: render the silent film first (npm run render:silent).')
    frames = frames_of(first)
    out, placed, g, bed, fx = mix(frames)
    assert len(out) == int(round(frames / CFG['fps'] * SR)), 'mix length must match the film exactly'
    lufs, tp = loudness(out), true_peak_db(out)
    assert tp <= CFG['true_peak_ceiling_db'] + 0.1, f'true peak {tp:.2f} dBTP over the ceiling'
    rng = np.random.default_rng(0)  # TPDF dither to 16 bit
    dith = (rng.random(out.shape) - rng.random(out.shape)) / 32768
    pcm = np.clip(np.round((out + dith) * 32767), -32768, 32767).astype(np.int16)
    wav = os.path.join(WORK, 'mix.wav')
    wavfile.write(wav, SR, pcm)
    busy = (g < 10 ** (-0.5 / 20)).mean() * 100
    print(f'mix: {len(out) / SR:.3f} s, {lufs:.1f} LUFS integrated, true peak {tp:.2f} dBTP; '
          f'limiter: deepest {20 * np.log10(g.min()):.2f} dB, more than 0.5 dB on {busy:.1f}% of the film')
    for at, t in placed:  # how far each sound stands above the music right there (peak over the next 80 ms)
        i, j = int(t * SR), int((t + 0.08) * SR)
        band = signal.butter(4, [800, 8000], 'bandpass', fs=SR, output='sos')
        r = lambda y: np.sqrt((signal.sosfilt(band, y.mean(axis=1)) ** 2).mean()) + 1e-12
        print(f'  sound at film frame {at} = {t:.3f} s: {20 * np.log10(r(fx[i:j]) / r(bed[i:j])):+.1f} dB over the music '
              f'(0.8-8 kHz), peak {20 * np.log10(np.abs(fx[i:j]).max()):.1f} dBFS')
    for o in CFG['outputs']:
        video = path(o['video'])
        if not os.path.exists(video):
            print(f'skipped {o["out"]}: {o["video"]} is missing')
            continue
        if frames_of(video) != frames:
            sys.exit(f'{o["video"]} has a different length from {CFG["outputs"][0]["video"]}')
        subprocess.run([FFMPEG, '-hide_banner', '-v', 'error', '-y', '-i', video, '-i', wav,
                        '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'libfdk_aac', '-b:a', f'{o["aac_kbps"]}k',
                        '-ar', str(SR), '-movflags', '+faststart', path(o['out'])], check=True)
        print(f'wrote {o["out"]}')


main()
