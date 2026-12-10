"""Synthesize a seamless-looping background track in code (no downloads).

Usage:
  python3 scripts/music.py <frames> <fps> <narration.mp3> <out.wav> [seed]

The track is exactly <frames>/<fps> seconds long and holds a whole number of
bars, so when the video loops the music loops with it. Note tails, delays and
reverb wrap around the end (circular), so there is no click or gap at the
seam. It ducks itself under the narration so the voice stays on top.

Style: bright, bouncy "kitchen" groove: marimba melody, ukulele-like offbeat
chords, round bass, soft kick/clap/shaker and bubbly blips.
"""
import subprocess
import sys
import wave

import numpy as np

SR = 44100
frames, fps, narration, out = int(sys.argv[1]), float(sys.argv[2]), sys.argv[3], sys.argv[4]
seed = int(sys.argv[5]) if len(sys.argv) > 5 else 3
rng = np.random.default_rng(seed)

DUR = frames / fps
N = int(round(DUR * SR))
BARS = 12
BAR = DUR / BARS
BEAT = BAR / 4
print(f"{DUR:.3f}s, {BARS} bars, {60 / BEAT:.2f} BPM")

L = np.zeros(N)
R = np.zeros(N)


def add(sig, t0, pan=0.0, gain=1.0):
    """Add a mono signal at time t0, wrapping around the end (seamless loop)."""
    i0 = int(round(t0 * SR)) % N
    idx = (i0 + np.arange(len(sig))) % N
    l = gain * np.sqrt(0.5 * (1 - pan))
    r = gain * np.sqrt(0.5 * (1 + pan))
    np.add.at(L, idx, sig * l)
    np.add.at(R, idx, sig * r)


def midi(n):
    return 440.0 * 2 ** ((n - 69) / 12)


def env(n, a=0.004, d=4.0):
    t = np.arange(n) / SR
    return np.minimum(1, t / a) * np.exp(-t * d)


def marimba(note, dur=0.5):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = midi(note)
    s = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t * 30)
    return s * env(n, 0.002, 7)


def pluck(note, dur=0.35):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = midi(note)
    s = sum(np.sin(2 * np.pi * f * k * t) / k ** 1.6 for k in range(1, 6))
    return s * env(n, 0.003, 11)


def bass(note, dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = midi(note)
    s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t) + 0.1 * np.sin(2 * np.pi * 3 * f * t)
    e = np.minimum(1, t / 0.01) * np.minimum(1, (dur - t) / 0.04) * (0.6 + 0.4 * np.exp(-t * 5))
    return s * e


def kick():
    n = int(0.28 * SR)
    t = np.arange(n) / SR
    f = 48 + 90 * np.exp(-t * 35)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.001, 13)


def clap():
    n = int(0.18 * SR)
    t = np.arange(n) / SR
    s = rng.standard_normal(n)
    s = s - np.convolve(s, np.ones(6) / 6, "same")  # crude high-pass
    bursts = sum(np.exp(-np.maximum(0, t - k * 0.011) * 140) * (t >= k * 0.011) for k in range(3))
    return s * (0.5 * bursts + np.exp(-t * 22))


def shaker():
    n = int(0.06 * SR)
    s = rng.standard_normal(n)
    s = s - np.convolve(s, np.ones(4) / 4, "same")
    return s * env(n, 0.004, 60)


def blip(note):
    n = int(0.12 * SR)
    t = np.arange(n) / SR
    f = midi(note) * (1 + 0.6 * np.exp(-t * 40))  # bubbly pitch drop
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 30)


# C - G - Am - F, three times. Chord tones as MIDI notes.
CHORDS = [
    (48, [60, 64, 67]),
    (43, [59, 62, 67]),
    (45, [57, 60, 64]),
    (41, [57, 60, 65]),
]
PENTA = [72, 74, 76, 79, 81, 84]
# 8th-note melody rhythms (1 = play), varied per phrase.
RHYTHMS = [
    [1, 0, 1, 1, 0, 1, 0, 1],
    [1, 1, 0, 1, 0, 1, 1, 0],
    [1, 0, 1, 0, 1, 1, 0, 1],
]

for bar in range(BARS):
    t0 = bar * BAR
    root, chord = CHORDS[bar % 4]
    phrase = bar // 4
    # bass: 1, and-of-2, 3, 4-and pickup
    for beat, length, step in [(0, 1.4, 0), (1.5, 0.45, 0), (2, 1.0, 7), (3.5, 0.45, 12)]:
        add(bass(root + step - 12 + 12, BEAT * length), t0 + beat * BEAT, 0, 0.42)
    # ukulele-ish offbeat chord stabs
    for beat in [0.5, 1.5, 2.5, 3.5]:
        for k, n in enumerate(chord):
            add(pluck(n), t0 + beat * BEAT + k * 0.008, -0.35, 0.13)
    # drums
    for beat in [0, 2] + ([2.75] if bar % 2 else []):
        add(kick(), t0 + beat * BEAT, 0, 0.55)
    for beat in [1, 3]:
        add(clap(), t0 + beat * BEAT, 0.1, 0.16)
    for e in range(8):
        add(shaker(), t0 + e * BEAT / 2 + (0.012 if e % 2 else 0), 0.45, 0.09 if e % 2 else 0.05)
    # marimba melody
    rhythm = RHYTHMS[phrase % 3]
    for e, on in enumerate(rhythm):
        if not on:
            continue
        if e == 0:
            note = chord[(bar + phrase) % 3] + 12
        else:
            note = PENTA[int(rng.integers(0, len(PENTA)))]
        add(marimba(note), t0 + e * BEAT / 2, 0.3, 0.3)
    # bubbly blips (microwave bubbles) at the end of every other bar
    if bar % 2 == 1:
        for k, n in enumerate([84, 88, 91]):
            add(blip(n), t0 + 3.5 * BEAT + k * BEAT / 6, 0.5 - k * 0.4, 0.12)


def circular_reverb(x, seconds=1.1, mix=0.18):
    """Reverb by circular FFT convolution: tails wrap to the start."""
    n = int(seconds * SR)
    t = np.arange(n) / SR
    ir = rng.standard_normal(n) * np.exp(-t * 5.5)
    ir[0] = 0
    ir /= np.sqrt(np.sum(ir ** 2))
    h = np.zeros(N)
    h[:n] = ir
    wet = np.fft.irfft(np.fft.rfft(x) * np.fft.rfft(h), N)
    return x + mix * wet


L = circular_reverb(L)
R = circular_reverb(R)

# Duck under the narration (smooth envelope of the voice).
pcm = subprocess.run(
    ["ffmpeg", "-loglevel", "error", "-i", narration, "-f", "s16le", "-ac", "1", "-ar", str(SR), "-"],
    capture_output=True,
    check=True,
).stdout
voice = np.frombuffer(pcm, dtype=np.int16).astype(np.float64) / 32768
voice = np.pad(voice, (0, max(0, N - len(voice))))[:N]
win = int(0.12 * SR)
rms = np.sqrt(np.convolve(voice ** 2, np.ones(win) / win, "same"))
level = np.clip(rms / (np.percentile(rms, 90) + 1e-9), 0, 1)
smooth = np.convolve(level, np.ones(int(0.25 * SR)) / int(0.25 * SR), "same")
duck = 1 - 0.45 * np.clip(smooth * 1.4, 0, 1)  # about -5 dB while speaking
L *= duck
R *= duck

peak = max(np.max(np.abs(L)), np.max(np.abs(R)))
L, R = L / peak * 0.9, R / peak * 0.9
st = np.empty(2 * N)
st[0::2], st[1::2] = L, R
with wave.open(out, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((st * 32767).astype(np.int16).tobytes())
print("wrote", out)
