"""Real recorded footsteps, cut one step at a time: python3 steps.py <folder of recordings>
Writes Canopy/Source/assets/steps.ogg and steps.json. Sources are in SOURCES.md."""
import sys, os
from concurrent.futures import ThreadPoolExecutor
from dsp import *

RAW = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../Canopy/Source/assets/steps.ogg')
# surface: (recording, how many to keep, longest step in seconds, EQ)
PLAN = {
 'stone': [('R10-50', 5, .34, []), ('R27-45', 5, .32, []), ('R11-13', 4, .3, [])],
 'tile': [('R10-22', 9, .34, []), ('R10-05', 4, .32, [])],
 'wood': [('R10-09', 7, .4, [(300, 0), (900, 7), (2500, 15), (6000, 15)]), ('R19-07', 5, .4, [(90, 5), (300, 0)])],
 'metal': [('R11-41', 8, .5, []), ('R10-56', 4, .5, [])],
 'gravel': [('R11-01', 8, .42, [])],
 'gravelRun': [('R10-17', 7, .32, [])],
 'dirt': [('R19-19', 8, .42, [])],
 'dirtRun': [('R11-11', 6, .3, []), ('R10-18', 3, .3, [])],
 'leaves': [('R10-44', 10, .5, [])],
 'water': [('R10-31', 8, .55, [])],
 'waterRun': [('R10-46', 7, .42, [])],
 'cloth': [('R10-42', 8, .34, [(300, 0), (1500, 6), (4000, 8)])],
 'rubber': [('R10-40', 6, .3, []), ('R10-49', 3, .3, [])],
}


def find(code):
    return next((os.path.join(RAW, f) for f in sorted(os.listdir(RAW)) if f.startswith(code)), None)


def cut(code, keep, longest, points):
    path = find(code)
    if not path or not keep:
        return []
    x = band(load(path), 45)
    clean = denoise(x, hiss_profile(x), 1.0, .05)
    fast, slow = envelope(clean, 8), envelope(clean, 90)
    hop = SR // 500
    f, s = db(fast[::hop]), db(slow[::hop])
    base = np.percentile(f, 15)
    top = np.percentile(f, 99)
    # A step starts where the sound jumps well clear of the 90 ms before it.
    rise = f - np.concatenate([np.full(20, base), s[:-20]])
    starts, last = [], -1e9
    for i in range(3, len(f) - 3):
        if f[i] > max(base + 10, top - 20) and rise[i] > 7 and f[i] >= f[i - 1] and i - last > 90:
            j = i
            while j > i - 18 and j > 0 and f[j] > f[i] - 22:
                j -= 1
            starts.append(j * hop)
            last = i
    steps = []
    for k, a in enumerate(starts):
        end = starts[k + 1] if k + 1 < len(starts) else len(clean)
        n = min(int(longest * SR), end - a - int(.012 * SR))
        if n < .13 * SR:
            continue
        a = max(0, a - int(.004 * SR))
        y = clean[a:a + n]
        e = envelope(y, 12)
        loud = np.nonzero(e > e.max() * amp(-34))[0]
        y = y[:min(n, loud[-1] + int(.02 * SR))]
        spec = np.abs(np.fft.rfft(y, SR)) ** 2
        hz = np.exp((np.log(np.arange(20, SR // 2)) * spec[20:SR // 2]).sum() / spec[20:SR // 2].sum())
        steps.append((y, hz, db(e.max()), np.argmax(e) / SR))
    if not steps:
        return []
    # Keep the ones most like the rest of the walk: no scuffs, bumps or doors.
    hz, loud = np.array([np.log2(s[1]) for s in steps]), np.array([s[2] for s in steps])
    odd = np.abs(hz - np.median(hz)) / (.12 + hz.std()) + np.abs(loud - np.quantile(loud, .65)) / (1 + loud.std()) + np.array([4 * max(0, s[3] - .1) / .1 for s in steps])
    best = sorted(np.argsort(odd)[:keep])
    out = []
    for i in best:
        y = steps[i][0]
        y = eq(y, *points) if points else y
        out.append(level(fade(air(y), .002, min(.08, len(y) / SR * .35)), -15, 40))
    print(f'{code}: {len(starts)} steps found, {len(best)} kept, {np.median(2 ** hz):.0f} Hz')
    return out


if __name__ == '__main__':
    jobs = [(k, *p) for k, ps in PLAN.items() for p in ps]
    with ThreadPoolExecutor(6) as pool:
        got = list(pool.map(lambda j: (j[0], cut(*j[1:])), jobs))
    groups = {k: [] for k in PLAN}
    for k, s in got:
        groups[k] += s
    sprite(groups, OUT, 80)
