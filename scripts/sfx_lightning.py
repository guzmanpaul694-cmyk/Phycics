"""Synthesize the SCIENCE LIES #7 (lightning) sounds (no downloads).

Usage: python3 scripts/sfx_lightning.py <frames> <fps>
  -> public/sfx/thunder1..3.wav (low rumbles with a soft crack), public/sfx/rain-loop.wav
     (rain hiss exactly <frames>/<fps> s long, seamless when the video loops)
"""
import sys
import wave
import numpy as np

SR = 44100
frames, fps = int(sys.argv[1]), float(sys.argv[2])


def save(path, x, peak=0.8):
    x = x / np.max(np.abs(x)) * peak
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())


def lowpass(x, fc):
    # one-pole low-pass, applied twice
    a = np.exp(-2 * np.pi * fc / SR)
    for _ in range(2):
        y = np.zeros_like(x)
        acc = 0.0
        for i in range(len(x)):
            acc = (1 - a) * x[i] + a * acc
            y[i] = acc
        x = y
    return x


def thunder(seed, dur=2.4):
    rng = np.random.default_rng(seed)
    n = int(SR * dur)
    t = np.arange(n) / SR
    rumble = lowpass(rng.standard_normal(n), 90 + 30 * rng.random())
    # a few rolling swells
    env = np.zeros(n)
    for k in range(4):
        c = 0.05 + k * (0.25 + 0.2 * rng.random())
        env += (0.9 ** k) * np.exp(-((t - c) ** 2) / (2 * (0.12 + 0.1 * k) ** 2))
    env += np.exp(-t / 0.9) * 0.6
    crack = lowpass(rng.standard_normal(n), 1800) * np.exp(-t / 0.05) * 0.35
    x = rumble * env * 3 + crack
    return x * np.minimum(1, (dur - t) * 3) * np.minimum(1, t * 400)


for i in range(3):
    save(f"public/sfx/thunder{i + 1}.wav", thunder(i + 5), 0.85)

# Rain: circular filtering so the end flows into the start.
rng = np.random.default_rng(3)
n = int(round(frames / fps * SR))
noise = rng.standard_normal(n)
spec = np.fft.rfft(noise)
freqs = np.fft.rfftfreq(n, 1 / SR)
shape = np.exp(-((np.log((freqs + 1) / 3500)) ** 2) / 1.2)
rain = np.fft.irfft(spec * shape, n)
# random drops
for k in range(int(n / SR * 40)):
    p = rng.integers(0, n)
    L = 600
    idx = (p + np.arange(L)) % n
    rain[idx] += rng.standard_normal(L) * np.exp(-np.arange(L) / 80) * 3 * rng.random()
save("public/sfx/rain-loop.wav", rain, 0.5)
print("ok")
