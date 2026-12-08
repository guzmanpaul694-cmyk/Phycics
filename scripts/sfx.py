"""Synthesize the series sound effects (no downloads).

Usage: python3 scripts/sfx.py  -> public/sfx/whoosh.wav, public/sfx/pop.wav
"""
import wave
import numpy as np

SR = 44100
rng = np.random.default_rng(7)


def save(path, x, peak=0.8):
    x = x / np.max(np.abs(x)) * peak
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())


def whoosh(dur=0.42):
    n = int(SR * dur)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    # Band-pass that sweeps up then down: a resonant filter on white noise.
    out = np.zeros(n)
    y1 = y2 = 0.0
    for i in range(n):
        p = t[i] / dur
        fc = 300 + 2600 * np.sin(np.pi * p) ** 1.5
        r = 0.97
        th = 2 * np.pi * fc / SR
        y = noise[i] * (1 - r) + 2 * r * np.cos(th) * y1 - r * r * y2
        y2, y1 = y1, y
        out[i] = y
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    return out * env


def pop(dur=0.09):
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = 900 * np.exp(-t * 28) + 380  # quick downward chirp: a bubble pop
    phase = 2 * np.pi * np.cumsum(f) / SR
    env = (1 - np.exp(-t * 900)) * np.exp(-t * 55)
    click = rng.standard_normal(n) * np.exp(-t * 900) * 0.25
    return np.sin(phase) * env + click


save("public/sfx/whoosh.wav", whoosh(), 0.8)
save("public/sfx/pop.wav", pop(), 0.8)
print("ok")
