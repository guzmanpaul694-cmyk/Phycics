"""Synthesize the TRUE OR FALSE? format sounds (no downloads).

Usage: python3 scripts/sfx_trueorfalse.py
  -> public/sfx/heartbeat.wav   soft low "lub-dub" (one beat; the video re-triggers it faster and faster)
     public/sfx/reveal-hit.wav  big hit for the reveal: sub boom + snap + bright shimmer
     public/sfx/stamp.wav       clue stamp: short thump + paper slap
     public/sfx/buzz.wav        soft "damaged" buzz
     public/sfx/scan.wav        scanner sweep (rising filtered tone, ~3.3 s)
"""
import wave
import numpy as np

SR = 44100
rng = np.random.default_rng(8)


def save(path, x, peak=0.8):
    x = x / np.max(np.abs(x)) * peak
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())


def t_(sec):
    return np.arange(int(sec * SR)) / SR


def env(t, a, d):
    return np.minimum(1, t / a) * np.exp(-t / d)


def smooth(x, n):
    k = np.ones(n) / n
    return np.convolve(x, k, mode="same")


# heartbeat: two low thumps
t = t_(0.5)
def thump(t0, f0, amp):
    tt = np.clip(t - t0, 0, None)
    on = (t >= t0).astype(float)
    f = f0 * (1 + 0.6 * np.exp(-tt / 0.02))
    ph = 2 * np.pi * np.cumsum(f) / SR
    return on * amp * np.sin(ph) * env(tt, 0.004, 0.06)
hb = thump(0.0, 55, 1.0) + thump(0.17, 48, 0.7)
hb += 0.15 * smooth(rng.standard_normal(len(t)), 60) * env(t, 0.002, 0.03)
save("public/sfx/heartbeat.wav", hb, 0.85)

# reveal hit
t = t_(1.8)
boom_f = 42 + 60 * np.exp(-t / 0.08)
boom = np.sin(2 * np.pi * np.cumsum(boom_f) / SR) * env(t, 0.003, 0.45)
snap = smooth(rng.standard_normal(len(t)), 3) * env(t, 0.001, 0.035)
shimmer = sum(np.sin(2 * np.pi * f * t + i) for i, f in enumerate([1318.5, 1567.98, 2093.0, 2637.0])) * env(t, 0.01, 0.5) * 0.12
hit = 1.0 * boom + 0.45 * snap + shimmer
save("public/sfx/reveal-hit.wav", hit, 0.9)

# clue stamp
t = t_(0.35)
st = np.sin(2 * np.pi * np.cumsum(90 + 120 * np.exp(-t / 0.02)) / SR) * env(t, 0.002, 0.07)
st += 0.5 * smooth(rng.standard_normal(len(t)), 4) * env(t, 0.001, 0.025)
save("public/sfx/stamp.wav", st, 0.8)

# damage buzz
t = t_(0.4)
saw = 2 * ((t * 110) % 1) - 1
bz = smooth(saw, 30) * env(t, 0.01, 0.15) * (0.7 + 0.3 * np.sin(2 * np.pi * 18 * t))
save("public/sfx/buzz.wav", bz, 0.6)

# scanner sweep
t = t_(3.3)
f = 300 + 900 * (t / t[-1]) ** 1.3
ph = 2 * np.pi * np.cumsum(f) / SR
sc = (np.sin(ph) * 0.6 + 0.3 * np.sin(2 * ph)) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t))
sc *= np.minimum(1, t / 0.2) * np.minimum(1, (t[-1] - t) / 0.4)
sc += 0.15 * smooth(rng.standard_normal(len(t)), 8) * np.minimum(1, t / 0.2) * np.minimum(1, (t[-1] - t) / 0.4)
save("public/sfx/scan.wav", sc, 0.6)
print("ok")
