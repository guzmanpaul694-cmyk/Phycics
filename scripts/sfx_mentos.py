"""Synthesize the extra sound effects for SCIENCE LIES #4 (no downloads).

Usage: python3 scripts/sfx_mentos.py
  -> public/sfx/fizz.wav  rising fizz that gets denser (bubble factory)
     public/sfx/boom.wav  soft cartoon boom + foam whoosh (geyser)
"""
import wave
import numpy as np

SR = 44100
rng = np.random.default_rng(21)


def save(path, x, peak=0.8):
    x = x / np.max(np.abs(x)) * peak
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())


def fizz(dur=4.6):
    n = int(SR * dur)
    t = np.arange(n) / SR
    p = t / dur
    out = np.zeros(n)
    # crackle: many tiny bubble pops, more and higher as it builds
    count = int(400 + 2600 * 1)
    for _ in range(count):
        t0 = dur * np.sqrt(rng.random())  # denser towards the end
        f0 = 1800 + 4500 * (t0 / dur) + rng.random() * 1500
        d = 0.012
        i0 = int(t0 * SR)
        m = min(n - i0, int(d * SR))
        if m <= 0:
            continue
        tt = np.arange(m) / SR
        out[i0:i0 + m] += np.sin(2 * np.pi * (f0 + 8000 * tt) * tt) * np.exp(-tt * 400) * (0.3 + 0.7 * t0 / dur)
    hiss = rng.standard_normal(n)
    hiss = np.convolve(hiss, np.ones(3) / 3, mode="same") - np.convolve(hiss, np.ones(40) / 40, mode="same")
    out += hiss * 0.25 * p ** 1.5
    env = np.minimum(1, t / 0.3) * (0.3 + 0.7 * p) * np.minimum(1, (dur - t) / 0.08)
    return out * env


def boom(dur=1.8):
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = 120 * np.exp(-t * 6) + 42
    low = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 3.2) * np.minimum(1, t / 0.004)
    noise = rng.standard_normal(n)
    noise = np.convolve(noise, np.ones(12) / 12, mode="same")
    spray = noise * np.exp(-t * 2.2) * np.minimum(1, t / 0.02) * 0.9
    return low * 1.2 + spray


save("public/sfx/fizz.wav", fizz(), 0.7)
save("public/sfx/boom.wav", boom(), 0.85)
print("ok")
