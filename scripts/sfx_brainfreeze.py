"""Synthesize the extra sound effects for SCIENCE LIES #3 (no downloads).

Usage: python3 scripts/sfx_brainfreeze.py
  -> public/sfx/squeak.wav  rubbery squeak (vessels squeezing tight)
     public/sfx/alarm.wav   soft cartoon alarm beeps (nerves panic)
     public/sfx/sparkle.wav bright chime sparkle ("pain gone")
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


def squeak(dur=0.55):
    n = int(SR * dur)
    t = np.arange(n) / SR
    # two rubbery chirps: pitch glides up with a fast wobble
    out = np.zeros(n)
    for t0, f0, f1, d in [(0.0, 700, 1500, 0.22), (0.25, 900, 1900, 0.28)]:
        m = (t >= t0) & (t < t0 + d)
        tt = t[m] - t0
        f = f0 + (f1 - f0) * (tt / d) ** 0.7 + 60 * np.sin(2 * np.pi * 38 * tt)
        ph = 2 * np.pi * np.cumsum(f) / SR
        env = np.sin(np.pi * tt / d) ** 0.6
        out[m] += (np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)) * env
    return out


def alarm(dur=1.6):
    n = int(SR * dur)
    t = np.arange(n) / SR
    out = np.zeros(n)
    beep = 0.16
    for k in range(int(dur / (beep * 1.25))):
        t0 = k * beep * 1.25
        f = 1180 if k % 2 == 0 else 880
        m = (t >= t0) & (t < t0 + beep)
        tt = t[m] - t0
        env = np.minimum(1, tt / 0.008) * np.minimum(1, (beep - tt) / 0.02)
        out[m] += (np.sign(np.sin(2 * np.pi * f * tt)) * 0.35 + np.sin(2 * np.pi * f * tt)) * env
    return out * np.linspace(1, 0.6, n)


def sparkle(dur=1.2):
    n = int(SR * dur)
    t = np.arange(n) / SR
    out = np.zeros(n)
    notes = [2093, 2637, 3136, 4186, 3520, 5274]
    for k, f in enumerate(notes):
        t0 = k * 0.06
        m = t >= t0
        tt = t[m] - t0
        out[m] += np.sin(2 * np.pi * f * tt) * np.exp(-tt * 6) * (0.9 - k * 0.08)
    out += rng.standard_normal(n) * np.exp(-t * 14) * 0.05
    return out


save("public/sfx/squeak.wav", squeak(), 0.8)
save("public/sfx/alarm.wav", alarm(), 0.7)
save("public/sfx/sparkle.wav", sparkle(), 0.7)
print("ok")
