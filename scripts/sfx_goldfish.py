"""Synthesize the SCIENCE LIES #6 (goldfish) sound effects (no downloads).

Usage: python3 scripts/sfx_goldfish.py
  -> public/sfx/ding.wav  (bell), click.wav (lever / light switch), blub.wav (gulp / bubble),
     flip.wav (calendar page), ring.wav (alarm clock), sparkle.wav (payoff)
"""
import wave
import numpy as np

SR = 44100
rng = np.random.default_rng(11)


def save(path, x, peak=0.8):
    x = x / np.max(np.abs(x)) * peak
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())


def t_(dur):
    return np.arange(int(SR * dur)) / SR


def ding(dur=1.3):
    t = t_(dur)
    f0 = 1318.5
    partials = [(1, 1.0, 1.6), (2.76, 0.45, 2.6), (5.4, 0.25, 4.0), (0.5, 0.3, 1.2)]
    x = sum(a * np.sin(2 * np.pi * f0 * m * t) * np.exp(-t * d) for m, a, d in partials)
    return x * (1 - np.exp(-t * 400))


def click(dur=0.06):
    t = t_(dur)
    return (rng.standard_normal(len(t)) * 0.5 + np.sin(2 * np.pi * 1800 * t)) * np.exp(-t * 90)


def blub(dur=0.22):
    t = t_(dur)
    f = 260 + 900 * (t / dur) ** 1.4  # rising "bloop"
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.sin(np.pi * t / dur) ** 1.5


def flip(dur=0.14):
    t = t_(dur)
    n = rng.standard_normal(len(t))
    n = np.convolve(n, np.ones(6) / 6, mode="same")
    return n * np.exp(-((t - 0.03) ** 2) / 0.0008)


def ring(dur=0.8):
    t = t_(dur)
    hammer = (np.sin(2 * np.pi * 22 * t) > 0).astype(float)
    tone = np.sin(2 * np.pi * 2100 * t) + 0.6 * np.sin(2 * np.pi * 2650 * t)
    return tone * (0.5 + 0.5 * hammer) * np.minimum(1, (dur - t) * 8)


def sparkle(dur=0.9):
    t = t_(dur)
    x = np.zeros(len(t))
    for i, f in enumerate([1568, 2093, 2637, 3136, 4186]):
        st = int(i * 0.07 * SR)
        tt = t[: len(t) - st]
        x[st:] += np.sin(2 * np.pi * f * tt) * np.exp(-tt * 7)
    return x


save("public/sfx/ding.wav", ding())
save("public/sfx/click.wav", click())
save("public/sfx/blub.wav", blub())
save("public/sfx/flip.wav", flip())
save("public/sfx/ring.wav", ring(), 0.6)
save("public/sfx/sparkle.wav", sparkle(), 0.7)
print("ok")
