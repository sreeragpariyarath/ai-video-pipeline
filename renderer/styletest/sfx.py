"""Synthesized sound effects with no beeps: swooshes, impacts, plucks, clicks and glitches.

Everything is generated from noise and simple oscillators, so there is nothing to license.
All functions return mono float samples at 48 kHz.
"""

from __future__ import annotations

import math
import random

RATE = 48_000
TAU = 2 * math.pi


def lowpass(x: list[float], cutoff: float) -> list[float]:
    alpha = 1 - math.exp(-TAU * cutoff / RATE)
    out, state = [], 0.0
    for value in x:
        state += alpha * (value - state)
        out.append(state)
    return out


def highpass(x: list[float], cutoff: float) -> list[float]:
    low = lowpass(x, cutoff)
    return [value - base for value, base in zip(x, low)]


def mix_into(target: list[float], start: float, source: list[float], gain: float = 1.0) -> None:
    offset = int(start * RATE)
    for index, value in enumerate(source):
        position = offset + index
        if 0 <= position < len(target):
            target[position] += value * gain


def normalize(x: list[float], peak: float = 1.0) -> list[float]:
    top = max((abs(value) for value in x), default=0.0)
    return [value * peak / top for value in x] if top else x


def sweep_noise(rng: random.Random, seconds: float, f0: float, f1: float, resonance: float = 0.35,
                shape: str = "swell") -> list[float]:
    """Band-passed noise whose centre frequency glides from f0 to f1 (a whoosh)."""
    total = int(seconds * RATE)
    low = band = 0.0
    out = []
    for index in range(total):
        t = index / total
        centre = f0 * (f1 / f0) ** t
        f = 2 * math.sin(math.pi * min(centre, RATE / 6) / RATE)
        noise = rng.uniform(-1, 1)
        low += f * band
        high = noise - low - resonance * band
        band += f * high
        if shape == "swell":
            envelope = math.sin(math.pi * t) ** 1.6
        elif shape == "rise":
            envelope = t ** 2.2 * min(1.0, (total - index) / 300)
        else:  # fall
            envelope = (1 - t) ** 1.8 * min(1.0, index / 120)
        out.append(band * envelope)
    return normalize(out, 0.9)


def thump(seconds: float = 0.55, f0: float = 110, f1: float = 38, decay: float = 7.0) -> list[float]:
    phase, out = 0.0, []
    for index in range(int(seconds * RATE)):
        t = index / RATE
        phase += TAU * (f1 + (f0 - f1) * math.exp(-t * 28)) / RATE
        out.append(math.sin(phase) * math.exp(-t * decay) * min(1.0, t * 600))
    return out


def reverb(x: list[float], tail: float = 1.0, wet: float = 0.35) -> list[float]:
    """A small Schroeder reverb: four combs and two all-pass stages."""
    length = len(x) + int(tail * RATE)
    dry = x + [0.0] * (length - len(x))
    combs = [(1557, 0.80), (1617, 0.79), (1491, 0.78), (1422, 0.77)]
    wet_sum = [0.0] * length
    for delay, gain in combs:
        delay = int(delay * RATE / 44100)
        buffer = [0.0] * length
        for index in range(length):
            feedback = buffer[index - delay] if index >= delay else 0.0
            buffer[index] = dry[index] + feedback * gain
        for index in range(length):
            wet_sum[index] += buffer[index] * 0.25
    for delay, gain in ((225, 0.5), (556, 0.5)):
        delay = int(delay * RATE / 44100)
        buffer = list(wet_sum)
        for index in range(delay, length):
            buffer[index] = -gain * wet_sum[index] + wet_sum[index - delay] + gain * buffer[index - delay]
        wet_sum = buffer
    return [dry[i] + wet * wet_sum[i] for i in range(length)]


def impact(rng: random.Random, size: float = 1.0) -> list[float]:
    """A cinematic hit: sub thump, a burst of air and a short room tail."""
    body = thump(0.8 * size + 0.3, 120, 34, 5.0)
    air = highpass(lowpass([rng.uniform(-1, 1) * math.exp(-i / RATE * 28) for i in range(int(0.4 * RATE))], 5000), 600)
    hit = [0.0] * len(body)
    for index, value in enumerate(body):
        hit[index] += value * 0.95
    for index, value in enumerate(air):
        hit[index] += value * 0.5
    return reverb(hit, 0.9 * size, 0.28)


def click(rng: random.Random, tone: float = 1.0) -> list[float]:
    """A soft key click: a tiny burst of noise over a short, dull knock."""
    total = int(0.05 * RATE)
    noise = highpass([rng.uniform(-1, 1) * math.exp(-i / RATE * 220) for i in range(total)], 1800)
    knock = [math.sin(TAU * 170 * tone * i / RATE) * math.exp(-i / RATE * 120) for i in range(total)]
    return [a * 0.8 + b * 0.5 for a, b in zip(noise, knock)]


def pop(tone: float = 1.0) -> list[float]:
    """A bubbly pop for things appearing: a quick downward pitch bend."""
    phase, out = 0.0, []
    for index in range(int(0.14 * RATE)):
        t = index / RATE
        phase += TAU * (300 * tone + 700 * tone * math.exp(-t * 50)) / RATE
        out.append(math.sin(phase) * math.exp(-t * 32) * min(1.0, t * 800))
    return out


def pluck(freq: float, seconds: float = 0.9, brightness: float = 0.5, seed: int = 1) -> list[float]:
    """Karplus-Strong plucked string, a warm marimba-like note rather than a beep."""
    rng = random.Random(seed)
    period = max(2, int(RATE / freq))
    buffer = [rng.uniform(-1, 1) for _ in range(period)]
    out = []
    previous = 0.0
    for index in range(int(seconds * RATE)):
        position = index % period
        value = buffer[position]
        buffer[position] = (value * (1 - brightness) + previous * brightness) * 0.997
        previous = value
        out.append(value * min(1.0, index / 80))
    return lowpass(out, 5200)


def shimmer(freq: float = 880, seconds: float = 1.4) -> list[float]:
    """A soft bell-like sparkle."""
    partials = ((1.0, 1.0, 3.2), (2.76, 0.5, 4.5), (5.4, 0.28, 6.5), (8.93, 0.12, 8.0))
    out = []
    for index in range(int(seconds * RATE)):
        t = index / RATE
        value = sum(math.sin(TAU * freq * ratio * t) * amp * math.exp(-t * decay) for ratio, amp, decay in partials)
        out.append(value * min(1.0, t * 400))
    return normalize(out, 0.8)


def glitch(rng: random.Random, seconds: float = 0.32) -> list[float]:
    """Stuttering, bit-crushed digital noise."""
    out: list[float] = []
    total = int(seconds * RATE)
    while len(out) < total:
        length = rng.choice((600, 1200, 1800, 2600))
        steps = rng.choice((4, 6, 10))
        pitch = rng.uniform(300, 1800)
        for index in range(length):
            tone = 1.0 if math.sin(TAU * pitch * index / RATE) > 0 else -1.0
            sample = (tone * 0.5 + rng.uniform(-1, 1) * 0.5) * (1 - index / length)
            out.append(round(sample * steps) / steps)
        out.extend([0.0] * rng.choice((0, 0, 400)))
    return normalize(out[:total], 0.7)


def riser(rng: random.Random, seconds: float) -> list[float]:
    noise = sweep_noise(rng, seconds, 250, 7000, 0.5, "rise")
    phase, out = 0.0, []
    for index, value in enumerate(noise):
        t = index / len(noise)
        phase += TAU * (140 + 700 * t * t) / RATE
        out.append(value * 0.8 + math.sin(phase) * t ** 2 * 0.25)
    return out


def zip_down(rng: random.Random, seconds: float = 0.4) -> list[float]:
    return sweep_noise(rng, seconds, 8000, 500, 0.3, "fall")


def music_bed(seconds: float, rng: random.Random, bpm: float = 108) -> list[float]:
    """A mellow pad with a soft kick and shaker, no melody line to beep over the voice."""
    beat = 60 / bpm
    out = [0.0] * int(seconds * RATE)
    chords = [(110.0, 130.81, 164.81), (87.31, 110.0, 130.81), (130.81, 164.81, 196.0), (98.0, 123.47, 146.83)]
    bar = beat * 4
    for index in range(int(seconds / bar) + 1):
        chord = chords[index % len(chords)]
        length = int(bar * RATE * 1.05)
        pad = [0.0] * length
        for note in chord:
            for detune in (-0.004, 0.0, 0.004):
                freq = note * (1 + detune)
                phase = rng.uniform(0, TAU)
                for sample in range(length):
                    phase += TAU * freq / RATE
                    pad[sample] += math.sin(phase) + 0.3 * math.sin(2 * phase)
        pad = lowpass(pad, 1400)
        fade = [min(1.0, sample / (RATE * 0.4)) * min(1.0, (length - sample) / (RATE * 0.4)) for sample in range(length)]
        mix_into(out, index * bar, [p * f * 0.045 for p, f in zip(pad, fade)])
    return out  # pad only: no kick or shaker
    kick = thump(0.28, 90, 45, 14)
    for number in range(int(seconds / beat) + 1):
        at = number * beat
        mix_into(out, at, kick, 0.55 if number % 2 == 0 else 0.3)
        mix_into(out, at + beat / 2, highpass([rng.uniform(-1, 1) * math.exp(-i / RATE * 70) for i in range(int(0.06 * RATE))], 5000), 0.05)
    return out
