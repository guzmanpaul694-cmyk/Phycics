"""Synthesize a short nails-on-chalkboard screech (no samples): 2-5 kHz scraping + rough noise."""
import sys, wave
import numpy as np

sr = 44100
dur = 0.6
t = np.arange(int(sr * dur)) / sr
rng = np.random.default_rng(7)

# wobbling, slightly rising main pitch (~3.2 kHz) with stick-slip jitter
f0 = 3000 + 500 * t / dur + 260 * np.sin(2 * np.pi * 9 * t) + 90 * np.sin(2 * np.pi * 23 * t)
phase = 2 * np.pi * np.cumsum(f0) / sr
tone = (np.sin(phase) + 0.55 * np.sin(1.41 * phase + 0.7) + 0.4 * np.sin(0.72 * phase + 1.3)
        + 0.25 * np.sin(1.63 * phase))

# roughness: fast irregular amplitude modulation (stick-slip ~45 Hz)
am_rate = 45 + 15 * np.sin(2 * np.pi * 3 * t)
am = 0.55 + 0.45 * np.abs(np.sin(np.pi * np.cumsum(am_rate) / sr)) ** 0.5
am *= 0.85 + 0.15 * rng.standard_normal(t.size).clip(-2, 2) / 2

# band-limited noise 2-5 kHz
noise = rng.standard_normal(t.size)
spec = np.fft.rfft(noise)
freqs = np.fft.rfftfreq(t.size, 1 / sr)
spec[(freqs < 2000) | (freqs > 5000)] = 0
noise = np.fft.irfft(spec, t.size)
noise /= np.abs(noise).max()

sig = tone * am / 2.2 + 0.35 * noise
# envelope: quick attack, short tail
env = np.minimum(1, t / 0.02) * np.minimum(1, (dur - t) / 0.12)
sig *= env
sig = sig / np.abs(sig).max() * 0.7  # leave headroom; Remotion plays it at ~25%

with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(sr)
    w.writeframes((sig * 32767).astype(np.int16).tobytes())
