"""Shared helpers for building Canopy's recorded sounds (numpy and ffmpeg only)."""
import json, os, subprocess, tempfile, wave
import numpy as np

SR = 48000
TAU = 2 * np.pi


def load(path, start=0.0, length=None, channels=1):
    cmd = ['ffmpeg', '-v', 'error', '-ss', str(start)] + (['-t', str(length)] if length else [])
    cmd += ['-i', path, '-ac', str(channels), '-ar', str(SR), '-f', 'f32le', '-']
    x = np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, 'f4').astype('f8')
    return x if channels == 1 else x.reshape(-1, channels)


def db(x):
    return 20 * np.log10(np.maximum(1e-9, x))


def amp(d):
    return 10 ** (d / 20)


def eq(x, *points):
    """Zero-phase EQ. points are (Hz, dB), joined up on a log scale."""
    n = len(x)
    size = int(2 ** np.ceil(np.log2(n + SR // 4)))
    f = np.fft.rfftfreq(size, 1 / SR)
    hz, gain = zip(*sorted(points))
    curve = np.interp(np.log10(np.maximum(f, 1)), np.log10(hz), gain)
    return np.fft.irfft(np.fft.rfft(x, size) * amp(curve), size)[:n]


def band(x, low=0, high=SR):
    """Keep low..high Hz, with half-octave skirts."""
    p = []
    if low:
        p += [(low / 2.2, -60), (low, 0)]
    if high < SR / 2:
        p += [(high, 0), (high * 1.9, -60)]
    return eq(x, *(p or [(1, 0)]))


def envelope(x, ms=5):
    n = max(1, int(SR * ms / 1000))
    c = np.cumsum(np.concatenate([np.zeros(n // 2 + 1), x * x, np.zeros(n - n // 2)]))
    return np.sqrt(np.maximum(0, c[n:n + len(x)] - c[:len(x)]) / n + 1e-14)


def frames(x, n=1024, hop=256):
    x = np.pad(x, (n, n + hop))
    idx = np.arange(0, len(x) - n, hop)
    return np.stack([x[i:i + n] for i in idx]), len(x)


def denoise(x, profile, strength=1.0, floor=.06, n=1024, hop=256):
    """Spectral gate: `profile` is the recording's own hiss, per bin."""
    win = np.hanning(n + 1)[:-1]
    F, total = frames(x, n, hop)
    S = np.fft.rfft(F * win, axis=1)
    P = np.abs(S)
    gain = np.clip(1 - strength * 1.6 * profile / np.maximum(P, 1e-9), floor, 1)
    k = np.array([.25, .5, .25])
    gain = np.apply_along_axis(lambda g: np.convolve(g, k, 'same'), 1, gain)
    out = np.zeros(total)
    norm = np.zeros(total)
    for i, y in enumerate(np.fft.irfft(S * gain, n, axis=1) * win):
        out[i * hop:i * hop + n] += y
        norm[i * hop:i * hop + n] += win * win
    return (out / np.maximum(norm, 1e-3))[n:n + len(x)]


def hiss_profile(x, share=.12, n=1024, hop=256):
    """The average spectrum of the quietest moments."""
    F, _ = frames(x, n, hop)
    F = F[4:-8]
    e = (F ** 2).sum(1)
    quiet = F[e <= np.quantile(e[e > 0], share)]
    return np.abs(np.fft.rfft(quiet * np.hanning(n + 1)[:-1], axis=1)).mean(0)


def air(x, amount=.35, start=4500):
    """Old film stops near 6 kHz. Grow the missing top out of what is there."""
    up = band(x, start * .5, start)
    grown = np.abs(up) - envelope(up, 1.5) * .9 + .6 * np.tanh(up * 14) * envelope(up, 1)
    grown = band(grown, start * 1.15, 14000)
    return x + amount * grown * envelope(up, 4).max() / max(1e-9, envelope(grown, 4).max())


def fade(x, a=.002, b=.03):
    x = x.copy()
    i, o = min(len(x), int(a * SR)), min(len(x), int(b * SR))
    x[:i] *= np.sin(np.linspace(0, np.pi / 2, i)) ** 2
    if o:
        x[-o:] *= np.cos(np.linspace(0, np.pi / 2, o)) ** 2
    return x


def level(x, target=-14, ms=40, ceiling=.93):
    """Set the loudest `ms` to `target` dB, rounding off anything over the ceiling."""
    x = x * amp(target) / max(1e-9, envelope(x, ms).max())
    over = np.abs(x) > ceiling * .7
    y = x.copy()
    k = ceiling * .7
    y[over] = np.sign(x[over]) * (k + (ceiling - k) * np.tanh((np.abs(x[over]) - k) / (ceiling - k)))
    return y


def speed(x, rate):
    """Play faster or slower, pitch and all."""
    n = int(len(x) / rate)
    return np.interp(np.arange(n) * rate, np.arange(len(x)), x)


def mix(*parts):
    """parts are (sound, gain, delay seconds)."""
    n = max(len(s) + int(d * SR) for s, _, d in parts)
    out = np.zeros(n)
    for s, g, d in parts:
        i = int(d * SR)
        out[i:i + len(s)] += s * g
    return out


def encode(x, path, kbps):
    x = np.atleast_2d(x.T).T
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as t:
        name = t.name
    with wave.open(name, 'wb') as w:
        w.setnchannels(x.shape[1]); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).round().astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', name, '-c:a', 'libopus', '-b:a', f'{kbps}k', path], check=True)
    os.unlink(name)


def sprite(groups, path, kbps=80, gap=.06):
    """One file with every sound in it, and where each starts and how long it is."""
    out, index, at = [], {}, 0
    for name, sounds in groups.items():
        index[name] = []
        for s in sounds:
            index[name].append([round(at / SR, 4), round(len(s) / SR, 4)])
            pad = np.zeros(int(gap * SR))
            out += [s, pad]
            at += len(s) + len(pad)
    encode(np.concatenate(out), path, kbps)
    json.dump(index, open(os.path.splitext(path)[0] + '.json', 'w'), separators=(',', ':'))
    print(os.path.basename(path), f'{at / SR:.1f}s', os.path.getsize(path) // 1000, 'KB', {k: len(v) for k, v in index.items()} if len(index) < 30 else len(index))
