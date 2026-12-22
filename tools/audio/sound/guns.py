"""Every gun's own voice: python3 guns.py <folder with guns/, amb/ and gear/>
guns.ogg: g0..g49 (close, several takes) and g0f..g49f (the same gun from far off).
fx.ogg: what the special guns' powers do. kit.ogg: rifle handling and rattles.
All fifty start from real firearms; the legendary and mythic ones add their own
layer on top. Sources are in SOURCES.md. Gun numbers follow propNames."""
import sys, os, glob
from concurrent.futures import ThreadPoolExecutor
from dsp import *

RAW = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../Canopy/Source/assets')
# The recordings: close microphone, distant microphone.
MIC = dict(m1911='A_42 A_34', m1917='B_24 B_16', ak='C_28 C_31', ar='D_32 D_24', arisaka='E_25 E_18', bersa='F_47 F_41',
           carl='G_31 G_20', daly='H_21 H_16', marlin='I_22 I_17', m12='K_22 K_17', m1894='L_23 L_17', mosin='M_21 M_26',
           mossberg='N_30 N_26', nova='O_21 O_17', ppsh='P_30 P_16', mk3='R_35 R_30', single6='S_14 S_11', savage='T_27 T_17',
           sks='U_14 U_19', sw='V_27 V_22', tikka='W_29 W_24', ppq='X_39 X_31')
# The thump each cartridge gives your chest: start pitch (Hz) and how long (s).
BORE = dict(m1911=(175, .1), m1917=(120, .16), ak=(150, .11), ar=(178, .085), arisaka=(126, .15), bersa=(250, .06), carl=(235, .06), daly=(104, .19),
            marlin=(140, .14), m12=(110, .18), m1894=(146, .14), mosin=(115, .17), mossberg=(98, .2), nova=(114, .17), ppsh=(215, .055), mk3=(330, .03),
            single6=(300, .035), savage=(160, .1), sks=(158, .11), sw=(190, .1), tikka=(122, .16), ppq=(220, .07))
cache = {}


def shots(name, far=False):
    """Each separate shot in a recording, from its first instant."""
    key = name, far
    if key not in cache:
        code = MIC[name].split()[far]
        x = load(glob.glob(f'{RAW}/guns/**/{code}P.wav', recursive=True)[0], channels=2)[:, 0]
        e = db(envelope(x, 10)[::480])
        top, last, at = e.max(), -999, []
        for i in range(1, len(e)):
            if e[i] > top - 14 and e[i] - e[max(0, i - 12):i].max() > 6 and i - last > 60:
                at.append(i)
                last = i
        got = []
        for i in at:
            a = max(0, (i - 4) * 480)
            peak = np.abs(x[a:a + 4800])
            first = a + np.nonzero(peak > .12 * peak.max())[0][0]
            got.append(x[max(0, first - 60):first + int(2.6 * SR)])
        cache[key] = got
    return cache[key]


def press(x, squash=.5, drive=1.3):
    """A gunshot is 60 dB from peak to tail. Bring the body up as film mixers do,
    keeping the front edge."""
    e = envelope(x, 6)
    ref = e.max()
    y = x / ref * np.maximum(e / ref, 10 ** -3.2) ** -squash
    y /= np.abs(y).max()
    return np.tanh(y * drive * 1.6) / np.tanh(drive * 1.6)


# ---------- tools for the special guns
def t_(s):
    return np.arange(int(s * SR)) / SR


def hiss(s, seed=1):
    return np.random.default_rng(seed).standard_normal(int(s * SR))


def glide(hz, wave='sine'):
    p = TAU * np.cumsum(hz) / SR
    return np.sin(p) if wave == 'sine' else 2 * ((p / TAU) % 1) - 1 if wave == 'saw' else np.sign(np.sin(p))


def drop(a, b, s, bend=.25, decay=None):
    t = t_(s)
    return glide(b + (a - b) * np.exp(-t / (s * bend))) * np.exp(-t / (decay or s * .35)) * np.minimum(1, t / .003)


def ring(hz, s, decay, seed=0):
    """Struck metal or glass: a set of partials, the high ones dying first."""
    r = np.random.default_rng(seed)
    t = t_(s)
    return sum(np.sin(TAU * f * t + r.uniform(0, 6)) * np.exp(-t / (decay * (hz[0] / f) ** .6)) / (1 + .5 * i) for i, f in enumerate(hz)) * np.minimum(1, t / .0008)


def back(x):
    return fade(x[::-1], .05, .004)


def swell(s, k=3):
    t = t_(s) / s
    return t ** k


def zap(s, seed=3, low=1800, high=9000):
    """An electric arc: hiss chopped by a jittery mains buzz."""
    r = np.random.default_rng(seed)
    t = t_(s)
    gate = np.interp(t, np.linspace(0, s, int(s * 90) + 2), r.uniform(0, 1, int(s * 90) + 2) ** 3)
    buzz = np.sign(np.sin(TAU * 118 * t + 2.5 * np.cumsum(r.standard_normal(len(t))) / 180))
    y = band(hiss(s, seed + 1) * (.4 + .6 * buzz) * gate, low, high)
    return y / np.abs(y).max()


def amb(code, start, length, low=40, clean=.6):
    p = glob.glob(f'{RAW}/*/{code}*.flac')[0]
    x = band(load(p), low)
    x = denoise(x, hiss_profile(x, .08), clean, .1)[int(start * SR):int((start + length) * SR)]
    return x / (np.abs(x).max() + 1e-9)


def loudest(code, length, low=40, nth=0):
    """The strongest stretch of a recording."""
    p = glob.glob(f'{RAW}/*/{code}*.flac')[0]
    x = band(load(p), low)
    x = denoise(x, hiss_profile(x, .08), .7, .08)
    e = envelope(x, 60)
    for _ in range(nth + 1):
        i = int(np.argmax(e))
        e[max(0, i - SR):i + int(length * SR)] = 0
    y = x[max(0, i - int(.06 * SR)):i + int(length * SR)]
    return y / (np.abs(y).max() + 1e-9)


def echo(x, gap, keep, n=4, dark=.7):
    y = x
    parts = [(x, 1, 0)]
    for i in range(1, n):
        y = band(y, 0, 9000 * dark ** i)
        parts.append((y, keep ** i, gap * i))
    return mix(*parts)


GLASS = [2093, 3322, 4490, 5870, 7411]
COIN = [1245, 2010, 3118, 4405, 6120]
BELL = [523, 1046, 1318, 1975, 2637]
IRON = [317, 742, 1240, 2075, 3390]


# ---------- the special guns' own layers, on top of the shot
def signature(i):
    if i == 10:   # Midas: a gold bell under a hand cannon
        return mix((ring(COIN, 1.3, .55, 1), .3, .012), (ring([c * 1.007 for c in COIN], 1.3, .5, 2), .2, .03))
    if i == 11:   # Tempest: the shot arcs
        return mix((zap(.34, 5), .5, .004), (drop(2400, 300, .2), .14, 0))
    if i == 12:   # Dragonbreath: a lick of flame after the blast
        return mix((fade(loudest('R28-08', .9), .03, .5), .75, .03))
    if i == 13:   # Eclipse: the light goes out: a long dark fall
        return mix((drop(190, 38, 1.5, .3, .6), .75, .02), (band(drop(380, 60, 1.2, .3, .4), 90), .3, .02), (back(band(hiss(.7, 9), 200, 1800) * np.exp(-t_(.7) / .2)), .16, .35))
    if i == 14:   # Wraith: a breath, not a bang
        t = t_(.55)
        return mix((band(hiss(.55, 4) * np.exp(-t / .16) * (1 + .5 * np.sin(TAU * 7 * t)), 900, 4200), .16, .01), (glide(820 - 420 * t / .55) * np.exp(-t / .14), .07, .01))
    if i == 15:   # Leviathan: a sonar ping from deep water
        ping = glide(np.full(int(.5 * SR), 742.)) * np.exp(-t_(.5) / .13) * np.minimum(1, t_(.5) / .004)
        return mix((echo(ping, .23, .5, 4, .6), .32, .05), (drop(110, 42, .9), .5, 0), (fade(loudest('R23-30', .9, 80), .05, .4), .3, .1))
    if i == 32:   # Frostbite: ice cracking
        return mix((ring(GLASS, .5, .1, 3), .22, .003), (ring([g * 1.19 for g in GLASS], .4, .07, 4), .16, .035), (band(hiss(.12, 6) * np.exp(-t_(.12) / .02), 5000, 14000), .1, 0))
    if i == 33:   # Bloodmoon: a heartbeat in the shot
        return mix((drop(130, 48, .3, .2, .1), .8, .0), (drop(115, 44, .3, .2, .09), .55, .12), (np.tanh(3 * glide(np.full(int(.35 * SR), 73.), 'saw')) * np.exp(-t_(.35) / .1), .13, 0))
    if i == 34:   # Stormcaller: a small thunderclap every round
        return mix((zap(.12, 11, 2500, 12000), .5, 0), (fade(loudest('R11-54', .9), .005, .6), .5, .02))
    if i == 35:   # Singularity: the air is pulled in, everything bends down, and it is gone
        t = t_(1.9)
        bend = 46 + 700 * np.exp(-t / .2)
        warp = sum(glide(bend * m) * w for m, w in [(1, 1), (1.5, .5), (2.02, .45), (3.01, .3), (4.03, .18)]) * np.exp(-t / .62) * (1 + .35 * np.sin(TAU * (3 + 9 * np.exp(-t / .5)) * t))
        suck = back(band(hiss(.6, 21) * np.exp(-t_(.6) / .13), 250, 6000))
        drag = speed(loudest('R18-02', 1.3), .55)
        return mix((np.tanh(warp * 1.3), .62, .0), (suck / np.abs(suck).max(), .5, .25), (fade(drag, .2, .8), .3, .3), (drop(95, 24, 1.8, .4, .8), .8, .02))
    if i == 36:   # Rivet Gun: compressed air and a struck nail
        return mix((fade(band(loudest('R28-07', .2), 700), .001, .12), .6, 0), (ring([2300, 3870, 5210, 7300], .22, .05, 8), .4, .012))
    if i == 37:   # Flare Pistol: a thump and a fizzing tail
        t = t_(1.5)
        return mix((band(hiss(1.5, 31) * np.exp(-t / .55) * (.6 + .4 * np.abs(np.sin(TAU * 23 * t + 3 * np.sin(TAU * 5 * t)))), 1800, 11000), .24, .03), (glide(2600 - 1500 * t / 1.5) * np.exp(-t / .4), .06, .05), (fade(loudest('R09-74', 1.2), .05, .6), .5, .05))
    if i == 38:   # Brush Cutter: a blade going round
        t = t_(.2)
        return mix((band(glide(340 + 60 * np.sin(TAU * 31 * t), 'saw') * np.exp(-t / .07), 600, 9000), .2, 0), (ring([3150, 4720, 6900], .2, .06, 9), .16, .004))
    if i == 39:   # Harpoon: gas, iron, and the line running out
        t = t_(1.1)
        line = band(hiss(1.1, 41), 1400, 7000) * (np.sin(TAU * np.cumsum(95 * np.exp(-t / .8)) / SR) > .55) * np.exp(-t / .5)
        return mix((fade(loudest('R28-07', .5), .001, .3), .8, 0), (ring(IRON, .6, .2, 5), .35, .01), (line, .16, .08))
    if i == 40:   # Yellowjacket: a wasp in every round
        t = t_(.24)
        return mix((band(glide(232 + 22 * np.sin(TAU * 27 * t), 'saw') + .7 * glide(239 + 16 * np.sin(TAU * 19 * t), 'saw'), 300, 6000) * np.exp(-t / .09), .2, 0))
    if i == 41:   # Ricochet: it is already whining when it leaves
        t = t_(.7)
        w = glide(1350 + 2500 * np.exp(-t / .22) + 60 * np.sin(TAU * 34 * t)) * np.exp(-t / .2) * np.minimum(1, t / .02)
        return mix((w, .22, .02), (glide(2 * (1350 + 2500 * np.exp(-t / .22))) * np.exp(-t / .1), .06, .02))
    if i == 42:   # Ironwood: a heavy trunk struck
        return mix((ring([172, 405, 716, 1190], .3, .07, 6), .55, .002))
    if i == 43:   # Mirage: the shot, and the shot that was not there
        t = t_(.5)
        return mix((glide(1180 + 90 * np.sin(TAU * 6 * t)) * np.exp(-t / .12), .08, .02), (glide(1770 + 120 * np.sin(TAU * 7 * t + 1)) * np.exp(-t / .1), .06, .05))
    if i == 44:   # Tidecaller: a wave breaking out of the barrel
        return mix((fade(loudest('R10-46', .5, 80), .01, .3), .8, .03), (fade(loudest('R23-40', 1.4, 80), .1, .8), .8, .06), (drop(120, 45, .7), .5, 0))
    if i == 45:   # Lantern: a warm glass chime
        return mix((ring(BELL, .5, .2, 7), .42, .002))
    if i == 46:   # Bramble: wood splitting
        return mix((fade(speed(loudest('R04-51', .3), 1.7), .002, .1), .5, .004), (fade(loudest('R10-44', .2, 200), .002, .1), .4, .01))
    if i == 47:   # Hydra: three heads, one after another
        t = t_(.8)
        return mix((band(hiss(.8, 51) * np.exp(-((t - .3) / .2) ** 2), 3000, 9000), .1, .05))
    if i == 48:   # Storm Crown: lightning, then the sky answering
        return mix((zap(.5, 17, 1500, 13000), .6, .0), (drop(5200, 200, .25, .2), .16, 0), (fade(loudest('R11-54', 2.0, nth=1), .01, 1), .75, .12))
    if i == 49:   # Starfall: thrown upward, trailing glitter
        t = t_(1.4)
        r = np.random.default_rng(60)
        stars = mix(*[(ring([f, f * 2.01], .4, .12, k), .5 * np.exp(-k / 9), .05 + k * .055) for k, f in enumerate(r.choice([1568, 1976, 2349, 2637, 3136, 3951], 16))])
        return mix((glide(260 + 900 * (t / 1.4) ** .5) * np.exp(-t / .4), .22, 0), (stars, .22, .02), (drop(140, 40, .9), .7, 0), (band(hiss(1.4, 61) * np.exp(-t / .35), 600, 5000), .12, 0))
    return None


# gun: [(recording, speed, weight, delay)], close seconds, squash, drive, EQ
F = lambda *a: a
GUNS = {
 0: F([('ar', 1, 1, 0)], .62, .5, 1.3, [(120, 2), (500, 0)]),
 1: F([('ppq', 1, 1, 0)], .75, .45, 1.2, []),
 2: F([('carl', 1.08, 1, 0)], .42, .45, 1.1, [(180, 3), (600, 4), (1600, -4), (3500, 1)]),
 3: F([('mosin', .9, 1, 0)], 2.0, .55, 1.6, [(80, 4), (300, 0), (2500, 5), (6000, 9)]),
 4: F([('sw', .74, 1, 0), ('m1911', .8, .5, .001)], 1.3, .5, 1.6, [(90, 4), (400, 0)]),
 5: F([('m12', 1, 1, 0)], 1.4, .5, 1.9, [(90, 4), (400, 1), (3500, -4)]),
 6: F([('daly', .84, 1, 0), ('m12', .78, .7, .009)], 1.7, .5, 2.2, [(80, 4), (400, 2), (1500, 3), (4000, 3)]),
 7: F([('ak', 1, 1, 0)], .62, .5, 1.5, [(150, 3), (900, 0), (2500, 2)]),
 8: F([('m1917', 1.14, 1, 0), ('ak', .82, .6, 0)], .55, .45, 1.8, [(100, 5), (500, 0), (6000, -3)]),
 9: F([('savage', .95, 1, 0)], 1.5, .5, 1.3, [(90, 3), (400, 0), (1600, 2)]),
 10: F([('sw', .64, 1, 0), ('m1917', .8, .6, 0)], 1.6, .5, 1.8, [(80, 5), (400, 0)]),
 11: F([('ar', .92, 1, 0)], .6, .5, 1.4, [(120, -4), (500, -5), (2500, 4), (7000, 9)]),
 12: F([('nova', .92, 1, 0)], 1.2, .5, 1.8, [(90, 4), (500, 0)]),
 13: F([('m1917', .72, 1, 0)], 2.2, .55, 1.8, [(70, 6), (300, 1), (5000, -4)]),
 14: F([('savage', 1.12, 1, 0)], .5, .6, .8, [(100, 0), (700, 2), (1800, -4), (4000, -17), (9000, -26)]),
 15: F([('tikka', .8, 1, 0)], 2.0, .55, 1.4, [(80, 5), (400, 0), (4000, -7)]),
 16: F([('ppq', 1.24, 1, 0), ('mk3', .85, .5, 0)], .4, .4, 1.1, [(150, -3), (2500, 2)]),
 17: F([('m1911', .7, 1, 0), ('mossberg', .95, .55, 0)], 1.4, .5, 1.9, [(85, 3), (300, 0), (900, 6), (3000, -2)]),
 18: F([('single6', 1.12, 1, 0), ('bersa', 1.5, .5, 0)], .27, .35, 1, [(300, -9), (900, -2), (2200, 6), (6000, 6)]),
 19: F([('ppsh', 1.1, 1, 0)], .4, .45, 1.2, [(150, -6), (450, -3), (1100, 7), (2400, 3), (6000, -5)]),
 20: F([('m1911', .96, 1, 0), ('carl', .88, .5, 0)], .52, .5, 1.5, [(120, 8), (450, 6), (1800, -6), (5000, -10)]),
 21: F([('sks', 1, 1, 0)], 1.2, .5, 1.2, [(130, 0), (380, 6), (1000, 2), (3000, -5), (7000, -6)]),
 22: F([('ar', 1.17, 1, 0), ('ppsh', .95, .35, 0)], .46, .4, 1.3, [(150, -4), (500, -3), (1300, 6), (2600, 2), (6000, -3)]),
 23: F([('savage', 1.22, 1, 0)], .48, .45, 1.1, [(150, -2), (700, 3), (2500, 0)]),
 24: F([('tikka', 1.12, 1, 0), ('ak', .9, .4, 0)], .7, .5, 1.7, [(110, 4), (500, 0)]),
 25: F([('m1894', 1, 1, 0), ('marlin', .94, .5, .001)], 1.7, .5, 1.1, [(90, -4), (300, 0), (800, 5), (2800, 4)]),
 26: F([('nova', 1.08, 1, 0)], 1, .45, 1.4, [(100, 2), (500, 0), (3000, 2)]),
 27: F([('mossberg', .84, 1, 0)], 1.7, .55, 1.7, [(80, 9), (300, 4), (1200, -5), (3500, -7)]),
 28: F([('ak', .84, 1, 0), ('mosin', 1.2, .4, 0)], .56, .45, 1.9, [(90, 5), (500, 0), (5000, -4)]),
 29: F([('arisaka', 1.12, 1, 0)], 1.6, .5, 1.2, [(100, 0), (3000, 3)]),
 30: F([('arisaka', .86, 1, 0), ('tikka', .92, .5, 0)], 1.8, .5, 1.6, [(80, 5), (400, 0)]),
 31: F([('sks', 1.15, 1, 0)], .55, .45, 1.3, [(150, 1), (900, 2)]),
 32: F([('ppsh', 1.22, 1, 0)], .5, .45, 1, [(200, -5), (4000, 3)]),
 33: F([('ak', .9, 1, 0)], .62, .5, 1.6, [(90, 5), (500, 0), (4000, -4)]),
 34: F([('arisaka', 1.02, 1, 0)], .95, .5, 1.5, [(100, 2), (500, 0), (4000, 3)]),
 35: F([('mossberg', .5, .55, 0)], 2.1, .4, 1.6, [(60, 5), (200, 2), (900, -6), (4000, -14)]),
 36: F([('mk3', .72, .55, 0)], .45, .4, 1, [(200, -8), (2000, 0)]),
 37: F([('bersa', .6, .7, 0)], 1.5, .4, 1.1, [(90, 3), (900, 0), (4000, -10)]),
 38: F([('mk3', 1.08, 1, 0)], .34, .4, 1, [(200, -10), (900, -6), (2800, 5), (6000, 9)]),
 39: F([('daly', 1.3, .35, 0)], 1.3, .4, 1, [(120, 0), (1500, -6), (5000, -16)]),
 40: F([('carl', 1.26, 1, 0)], .38, .4, 1, [(200, -4), (3000, 1)]),
 41: F([('ppq', .88, 1, 0)], .9, .45, 1.2, [(150, 1), (600, 0)]),
 42: F([('mosin', 1.18, 1, 0)], .5, .45, 1.6, [(100, 4), (400, 2), (5000, -5)]),
 43: F([('ar', 1.06, 1, 0), ('ar', 1.17, .5, .068), ('ar', .97, .28, .136)], .62, .4, 1.1, [(150, 0), (600, 0)]),
 44: F([('m12', .88, 1, 0)], 1.8, .5, 1.5, [(80, 5), (400, 0), (4000, -6)]),
 45: F([('carl', .96, 1, 0)], .5, .45, 1.1, [(150, 1), (3000, -2)]),
 46: F([('m1917', 1.05, 1, 0)], .52, .45, 1.7, [(110, 0), (500, 0), (1400, 6), (5000, 2)]),
 47: F([('daly', 1.12, 1, 0), ('nova', .95, .85, .034), ('mossberg', .82, .8, .074)], 1.7, .5, 1.7, [(90, 4), (500, 0)]),
 48: F([('tikka', .86, 1, 0)], 2.4, .55, 1.6, [(80, 4), (400, 0), (4000, 3)]),
 49: F([('nova', .55, .5, 0)], 2.0, .4, 1.3, [(70, 5), (400, 0), (3000, -9)]),
}


def shoot(parts, take, far):
    out = []
    for name, rate, weight, delay in parts:
        s = shots(name, far)
        out.append((speed(s[take % len(s)], rate * (1 + .012 * ((take * 7) % 3 - 1))) / np.abs(s[take % len(s)]).max(), weight, delay))
    return mix(*out)


def body(x, i, parts, secs):
    """What you hear when it is in your own hands. The microphones stood off from
    the gun, so between the crack and the range's echo there is a hole: fill it
    with the gun's own crack, blown out into a short burst, and its thump."""
    name, rate = parts[0][0], parts[0][1]
    hz, long = BORE[name]
    long = min(long / rate, secs * .3)
    n = len(x)
    r = np.random.default_rng(400 + i)
    burst = r.standard_normal(int(long * 6 * SR)) * np.exp(-np.arange(int(long * 6 * SR)) / SR / (long * (.5 + .25 * r.random())))
    crack = x[:int(.03 * SR)] * np.linspace(1, 0, int(.03 * SR))
    m = len(burst) + len(crack)
    blown = np.fft.irfft(np.fft.rfft(burst, m) * np.fft.rfft(crack, m), m)[:n]
    blown = eq(blown, (60, -8), (220, 0), (1200, 3), (5000, 6))
    blown *= .6 * envelope(x, 20)[:int(.03 * SR)].max() / envelope(blown, 20).max()
    punch = drop(hz * rate * 1.5, hz * rate * .36, long * 3.2, .16, long * .8)[:n]
    tail = np.ones(n)
    a, b = int(.09 * SR), int(.13 * SR)
    tail[b:] = .5
    tail[a:b] = np.linspace(1, .5, b - a)
    y = x * tail
    y[:len(blown)] += blown
    y[:len(punch)] += punch * .5 * envelope(x, 20)[:int(.03 * SR)].max()
    return y


def heard(x, target, lows=1.5):
    """Set a shot's level by what ears and small speakers pick up (above 250 Hz),
    and keep the bass under it in proportion, so weight never costs loudness."""
    top = band(x, 250)
    low = x - top
    a, b = envelope(top, 40).max(), envelope(low, 40).max()
    return level(top * amp(target) / a + low * min(1, lows * a / b) * amp(target) / a, db(envelope(top * amp(target) / a + low * min(1, lows * a / b) * amp(target) / a, 40).max()), 40, .97)


def gun(i):
    parts, secs, squash, drive, points = GUNS[i]
    sig = signature(i)
    close = []
    for take in range(3):
        x = press(shoot(parts, take, False)[:int(secs * SR)], squash, drive)
        x = body(x, i, parts, secs)
        x = eq(x, *points) if points else x
        x = x / envelope(x, 40).max()
        if sig is not None:
            s = speed(sig, 1 + .02 * (take - 1))
            share = 1.5 if i in (35, 36, 37, 39, 44, 49) else 1.0
            x = mix((x, 1, 0), (s, share * 1.35, 0))
        x = x[:int(max(secs, min(2.4, len(sig) / SR if sig is not None else 0) if secs > .8 else secs) * SR)]
        close.append(heard(fade(x, .0003, min(.45, secs * .4)), -11.5))
    # Far off: the distant microphone, and what is left of the special layer.
    x = press(shoot(parts, 0, True)[:int(2 * SR)], .6, 1)
    x = eq(x, *points) if points else x
    x = x / envelope(x, 60).max()
    if sig is not None:
        x = mix((x, 1, 0), (band(sig, 80, 3500), 1.0, 0))
    far = heard(fade(x[:int(max(1.1, min(1.9, secs * 1.5)) * SR)], .001, .6), -15)
    return i, close, far


def powers():
    t = t_(2.9)
    # A black hole, open for 2.6 s: a beating low chord, matter torn past it, and
    # everything rising as it feeds.
    pull = 52 * 2 ** (t / 2.9 * .9)
    core = sum(glide(pull * m * (1 + d)) * w for m, d, w in [(1, 0, 1), (1, .011, 1), (2, .004, .7), (3, -.006, .5), (4.98, .003, .35), (8.03, 0, .2)])
    orbit = np.zeros(len(t))
    for k, (hz, turns) in enumerate([(900, 2.2), (1500, 3.1), (2600, 4.3)]):
        orbit += band(hiss(2.9, 70 + k), hz * .7, hz * 1.4) * (.5 + .5 * np.sin(TAU * turns * t * (1 + t / 2.9) + k * 2)) ** 3
    drag = np.resize(speed(loudest('R18-02', 2.0), .6), len(t))
    env = np.minimum(1, t / .18) * np.minimum(1, (2.9 - t) / .1)
    hole = (np.tanh(core * .5) * .75 + orbit * .55 + drag * .35 * swell(2.9, 1.2)) * env * (.55 + .45 * swell(2.9, 1.5))
    # In the last instant it is all pulled in, and there is nothing.
    hole = hole[:int(2.6 * SR)]
    g = back(band(hiss(.42, 80) * np.exp(-t_(.42) / .1), 200, 7000))
    hole[-int(.3 * SR):] *= np.linspace(1, .2, int(.3 * SR))
    hole[-int(.46 * SR):-int(.04 * SR)] += .9 * g / np.abs(g).max() * envelope(hole, 100).max() * 1.6
    hole[-int(.04 * SR):] = 0
    # It shuts: a gulp, a beat of nothing, then the blow.
    gulp = back(band(hiss(.42, 80) * np.exp(-t_(.42) / .1), 200, 7000))
    shut = mix((gulp / np.abs(gulp).max(), .55, 0), (drop(520, 40, .4, .3, .3)[::-1], .4, 0), (fade(loudest('R30-06', 1.5), .002, .8), 1.1, .45), (drop(130, 26, 1.7, .25, .6), 1.1, .45), (zap(.2, 90, 400, 5000), .3, .45))
    bolt = lambda n: mix((zap(.32, 100 + n, 1500, 14000), .9, 0), (drop(6500, 150, .2, .15), .3, 0), (fade(loudest('R11-54', 1.9, nth=n), .003, 1.1), 1, .03))
    fall = t_(.95)
    burn = lambda s: fade(loudest('R28-08', s), .04, s * .5)
    whine = lambda a, b, s, k: mix((glide(b + (a - b) * np.exp(-t_(s) / (s * .3)) + 45 * np.sin(TAU * k * t_(s))) * np.exp(-t_(s) / (s * .35)) * np.minimum(1, t_(s) / .004), .7, 0), (ring([a * .9, a * 1.7], .12, .03, k), .5, 0))
    ghost = lambda up: mix((back(band(hiss(.8, 111) * np.exp(-t_(.8) / .25), 500, 5000)) if up else band(hiss(.8, 112) * np.exp(-t_(.8) / .2), 500, 5000), .35, 0),
                           (sum(glide(f * (1 + (.12 if up else -.12) * t_(.8))) for f in (440, 523, 659)) * np.sin(np.pi * t_(.8) / .8) ** 2, .12, 0))
    glitter = mix(*[(ring([f, 2.01 * f], .5, .14, k), .4, k * .06) for k, f in enumerate([3136, 2637, 3951, 2349, 1976, 3136, 1568, 2349])])
    fx = {
     'hole': [level(hole, -13, 300)], 'blow': [level(fade(shut[int(.4 * SR):], .002, .7), -10, 60, .97)],
     'lightning': [level(fade(bolt(n), .0005, .9), -11, 60, .96) for n in range(3)],
     'flame': [level(burn(1.4), -13, 120)], 'flare': [level(mix((burn(.9), .8, 0), (band(hiss(.9, 120) * np.exp(-t_(.9) / .3), 2500, 11000), .25, 0)), -14, 120)],
     'fall': [level(mix((glide(1900 - 1500 * (fall / .95)) * swell(.95, 1.5), .4, 0), (band(hiss(.95, 130), 300, 4000) * swell(.95, 2), .5, 0), (glitter[:len(fall)], .4, 0)), -15, 120)],
     'star': [level(fade(mix((loudest('R30-06', 1.9, nth=1), 1, 0), (drop(120, 25, 1.9, .25, .7), 1, 0), (glitter, .35, .1)), .001, 1), -10, 60, .97)],
     'ghostOn': [level(ghost(True), -19, 100)], 'ghostOff': [level(ghost(False), -20, 100)],
     'tide': [level(fade(mix((loudest('R23-40', 1.8, 80), 1, .08), (loudest('R10-46', .6, 80), .8, 0), (drop(90, 40, 1), .6, 0)), .02, .9), -12, 150)],
     'whine': [level(whine(3600, 1300, .5, 31), -17, 40), level(whine(3000, 900, .6, 24), -17, 40), level(whine(4200, 1900, .42, 38), -17, 40)],
     'nail': [level(mix((ring([2300, 3870, 5210], .25, .06, 8), .6, 0), (fade(loudest('R16-35', .1) if glob.glob(f'{RAW}/*/R16-35*') else drop(300, 120, .1), .001, .05), .6, 0)), -15, 40)],
     'hook': [level(mix((ring(IRON, .5, .16, 5), .5, 0), (fade(loudest('R16-33', .8), .01, .4), .7, .03)), -14, 80)],
     'thorn': [level(fade(speed(loudest('R04-51', .5), 1.3), .005, .2), -18, 80)],
     'frost': [level(mix((ring(GLASS, .6, .14, 3), .5, 0), (ring([g * .84 for g in GLASS], .6, .12, 5), .4, .05)), -19, 60)],
     'decoy': [level(mix(*[(glide(f + 40 * np.sin(TAU * 6 * t_(.5))) * np.sin(np.pi * t_(.5) / .5) ** 2, .3, .07 * k) for k, f in enumerate([523, 784, 1046])]), -20, 100)],
     'charge': [level(sum(glide((180 + 620 * (t_(1.05) / 1.05) ** 1.6) * m) * w for m, w in [(1, 1), (1.502, .5), (2.01, .4), (3.02, .2)]) * np.minimum(1, t_(1.05) / .1) * swell(1.05, .7), -19, 100)],
    }
    return fx


def handling():
    def clicks(code, keep, longest, target, low=150):
        x = band(load(glob.glob(f'{RAW}/gear/{code}*.flac')[0]), low)
        x = denoise(x, hiss_profile(x, .1), .9, .06)
        e = db(envelope(x, 15)[::480])
        on = np.nonzero(e > max(np.percentile(e, 25) + 10, e.max() - 22))[0]
        runs = np.split(on, np.nonzero(np.diff(on) > 9)[0] + 1)
        got = sorted(sorted(runs, key=lambda r: -e[r].max())[:keep], key=lambda r: r[0])
        out = []
        for r in got:
            a = max(0, r[0] - 1) * 480
            y = x[a:a + min(int(longest * SR), (r[-1] - r[0] + 6) * 480)]
            out.append(level(fade(air(y, .3), .001, len(y) / SR * .4), target, 30))
        print(code, len(runs), 'found', [round(len(y) / SR, 2) for y in out])
        return out
    return {'gear': clicks('R28-36', 8, .34, -19) + clicks('R17-14', 3, .3, -22),
            'bolt': clicks('R12-24', 2, .5, -14) + clicks('R12-25', 1, .5, -14) + clicks('R11-50', 4, .5, -14),
            'magOut': clicks('R12-26', 4, .22, -16), 'magIn': clicks('R11-50', 3, .2, -14)}


if __name__ == '__main__':
    [shots(n, f) for n in MIC for f in (False, True)]
    with ThreadPoolExecutor(8) as pool:
        fx, kit = pool.submit(powers), pool.submit(handling)
        made = list(pool.map(gun, GUNS))
        bank = {}
        for i, close, far in made:
            bank[f'g{i}'], bank[f'g{i}f'] = close, [far]
        for job in [pool.submit(sprite, bank, f'{OUT}/guns.ogg', 88), pool.submit(sprite, fx.result(), f'{OUT}/fx.ogg', 88), pool.submit(sprite, kit.result(), f'{OUT}/kit.ogg', 80)]:
            job.result()
    # No two guns may sound alike: compare them by how their sound is spread over
    # pitch and time.
    def print_of(x):
        x = np.pad(x, (0, SR * 2))[:SR * 2]
        S = np.abs(np.fft.rfft(x[:int(.768 * SR)].reshape(18, -1)[:, :2048] * np.hanning(2048), axis=1))
        b = np.unique(np.geomspace(3, 700, 21).astype(int))
        return np.array([[db(np.sqrt((s[p:q] ** 2).mean())) for p, q in zip(b, b[1:])] for s in S[[0, 1, 2, 4, 7, 11]]]).clip(-40)
    P = [print_of(c[0]) for _, c, _ in made]
    D = np.array([[np.sqrt(((a - b) ** 2).mean()) for b in P] for a in P]) + 99 * np.eye(50)
    order = np.dstack(np.unravel_index(np.argsort(D, None), D.shape))[0][:16:2]
    print('closest pairs (dB apart):', [(int(a), int(b), round(float(D[a, b]), 1)) for a, b in order])
