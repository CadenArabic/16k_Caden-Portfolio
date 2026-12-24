"""make-music.py: writes assets/audio/theme.mp3, the site's background loop.

An original tune, synthesised from scratch (no samples), so there is no licence
to worry about. Everything is written into a circular buffer, tails and reverb
included, so the end runs into the start without a click. The file carries
PAD seconds of extra audio on both sides; audio.js loops between them.

Needs numpy, scipy and ffmpeg:   python3 tools/make-music.py
"""
import subprocess, pathlib
import numpy as np
from scipy.signal import butter, sosfilt

SR, BPM, BARS, PAD = 44100, 96, 32, 0.25
STEP = 60 / BPM / 4                       # one sixteenth
N = int(round(BARS * 16 * STEP * SR))
SWING = 0.16                              # how late the off sixteenths land
rng = np.random.default_rng(16)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

def bus(): return np.zeros((N, 2))

def at(bar, step):
    s = bar * 16 + step
    return (s + (SWING if int(round(step)) % 2 else 0)) * STEP

def put(b, sig, t, gain=1.0, pan=0.0):
    i = (int(t * SR) + np.arange(len(sig))) % N
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    np.add.at(b[:, 0], i, sig * gain * l)
    np.add.at(b[:, 1], i, sig * gain * r)

def filt(x, kind, f): return sosfilt(butter(2, f, kind, fs=SR, output="sos"), x, axis=0)
def T(d): return np.arange(int(d * SR)) / SR
def release(x, r):
    n = min(int(r * SR), len(x)); x = x.copy(); x[-n:] *= np.linspace(1, 0, n) ** 2; return x

# ---- instruments ---------------------------------------------------------
def marimba(m, d=.9):
    t, f = T(d), hz(m)
    x = np.sin(2*np.pi*f*t) * np.exp(-t*5.2)
    x += .32 * np.sin(2*np.pi*f*3.93*t) * np.exp(-t*17)
    x += .10 * np.sin(2*np.pi*f*9.2*t) * np.exp(-t*46)
    return release(x * np.minimum(1, t / .002), .08)

def keys(m, d):
    t, f = T(d + .35), hz(m)
    mod = np.sin(2*np.pi*f*t) * (1.1 * np.exp(-t*3.4) + .16)
    x = np.sin(2*np.pi*f*t + mod) + .22 * np.sin(2*np.pi*f*2*t) * np.exp(-t*5)
    return release(x * np.exp(-t*1.25) * np.minimum(1, t/.005) * (1 + .1*np.sin(2*np.pi*4.6*t)), .3)

def bass(m, d):
    t, f = T(d + .06), hz(m)
    x = np.sin(2*np.pi*f*t) + .28*np.sin(4*np.pi*f*t)*np.exp(-t*4) + .1*np.sin(6*np.pi*f*t)*np.exp(-t*8)
    return release(np.tanh(1.4*x) * np.minimum(1, t/.006) * np.exp(-t*.9), .06)

def pad(m, d):
    t, x = T(d + .9), 0
    for det in (-.07, 0, .07):
        f = hz(m + det)
        x = x + sum(np.sin(2*np.pi*f*k*t + det*40*k) / k**1.9 for k in range(1, 7))
    return release(x / 3 * np.minimum(1, t/.7), .9)

def kick():
    t = T(.34); f = 46 + 96*np.exp(-t*34)
    return np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-t*11) + .25*np.exp(-t*420)
def snare():
    t = T(.22); n = filt(rng.normal(size=len(t)), "bandpass", (900, 6800))
    return .6*n*np.exp(-t*22) + .5*np.sin(2*np.pi*196*t)*np.exp(-t*28)
def hat(o=False):
    t = T(.2 if o else .05); return filt(rng.normal(size=len(t)), "highpass", 7600) * np.exp(-t*(20 if o else 88))
def block():
    t = T(.12); return np.sin(2*np.pi*1180*t) * np.exp(-t*52)

# ---- song: A A' | B | break | A ------------------------------------------
Dm9, Bm9, Gm9 = [54,57,61,64], [50,54,57,61], [55,59,62,66]
A9, Fm7 = [55,59,61,64], [54,57,61,64]
A_ = [(38,Dm9),(35,Bm9),(31,Gm9),(33,A9),(38,Dm9),(30,Fm7),(31,Gm9),(33,A9)]
B_ = [(31,Gm9),(33,A9),(30,Fm7),(35,Bm9),(31,Gm9),(33,A9),(38,Dm9),(38,Dm9)]
LEAD_A = [
 [(0,78),(3,81),(6,78),(8,76),(11,74)], [(0,74),(3,71),(8,69),(10,71),(12,74)],
 [(0,76),(3,78),(6,76),(8,74),(14,71)], [(0,76),(8,73),(10,76),(12,81)],
 [(0,78),(3,81),(6,83),(8,81),(11,78)], [(0,76),(4,73),(6,76),(8,78),(14,76)],
 [(0,74),(3,71),(6,74),(10,76),(12,78)], [(0,76),(6,74),(8,73),(12,69)]]
LEAD_B = [
 [(0,83),(4,81),(6,78),(10,81)], [(0,81),(3,78),(6,76),(8,73),(12,76)],
 [(0,78),(3,76),(6,73),(10,69)], [(0,71),(3,74),(6,78),(12,81)],
 [(0,83),(3,86),(6,83),(8,81),(11,78)], [(0,81),(4,78),(8,76),(12,73)],
 [(0,74),(3,78),(6,81),(8,86)], [(4,81),(6,78),(8,74)]]

mar, ep, low, pd, drm, tick = (bus() for _ in range(6))
duck = np.ones(N)
def sidechain(t):
    i = (int(t*SR) + np.arange(int(.26*SR))) % N
    duck[i] = np.minimum(duck[i], 1 - .38*np.exp(-np.arange(len(i))/SR*13))

for bar in range(BARS):
    sec, k = bar // 8, bar % 8
    root, ch = (B_ if sec == 2 else A_)[k]
    brk = sec == 3 and k < 4              # four quiet bars, then it all returns
    for j, m in enumerate(ch): put(pd, pad(m, 16*STEP), at(bar, 0), .07, (j-1.5)*.45)
    for s, l, g in ([(0,14,.9)] if brk else [(0,5,.9),(6,3,.62),(11,4,.7)]):
        for j, m in enumerate(ch): put(ep, keys(m, l*STEP), at(bar, s) + j*.006, .15*g, (j-1.5)*.24)
    for s, o, l in ([(0,0,14)] if brk else [(0,0,5),(6,0,2),(8,7,3),(11,12,2),(14,0,2)]):
        put(low, bass(root+o, l*STEP), at(bar, s), .5 if o == 0 else .36)
    if brk:                               # kalimba-like arpeggio over the break
        for s in range(0, 16, 2): put(mar, marimba(ch[(s//2) % 4] + (24 if s % 8 > 3 else 12)), at(bar, s), .2, .5*np.sin(s))
    else:
        for s, m in (LEAD_B if sec == 2 else LEAD_A)[k]:
            put(mar, marimba(m), at(bar, s), .34 * rng.uniform(.86, 1), -.12)
            if sec == 1 and s % 4 == 0: put(mar, marimba(m-12), at(bar, s), .15, .35)
            put(mar, marimba(m), at(bar, s) + 3*STEP, .07, .6)      # dotted echo
        for s in (0, 7, 10):  put(drm, kick(), at(bar, s), .62 if s != 7 else .4); sidechain(at(bar, s))
        for s in (4, 12):     put(drm, snare(), at(bar, s), .34, .06)
        for s in range(0, 16, 2 if sec == 0 else 1):
            put(drm, hat(), at(bar, s), .12*(1 if s % 4 == 2 else .55)*rng.uniform(.75, 1), .28)
        put(drm, hat(True), at(bar, 14), .075, .28)
        if sec: 
            for s in (3, 6, 11): put(tick, block(), at(bar, s), .075, -.5)
        if k == 7:
            for s, g in ((13,.16),(14,.2),(15,.26)): put(drm, snare(), at(bar, s), g)

# ---- mix -----------------------------------------------------------------
n = int(1.7*SR); tt = np.arange(n)/SR
ir = np.zeros((N, 2)); ir[:n] = filt(rng.normal(size=(n, 2)), "lowpass", 4200) * np.exp(-tt*4.2)[:, None]
ir /= np.sqrt((ir**2).sum(0))
send = mar*.5 + ep*.42 + pd*.6 + drm*.06 + tick*.5
wet = np.fft.irfft(np.fft.rfft(send, axis=0) * np.fft.rfft(ir, axis=0), n=N, axis=0)
def loopfilt(x, kind, f): return filt(np.concatenate([x, x]), kind, f)[N:]
mix = (loopfilt(pd, "lowpass", 1500) + ep + low) * duck[:, None] + mar + drm + tick + loopfilt(wet, "highpass", 260)*.5
mix = loopfilt(mix, "highpass", 32)
mix = np.tanh(mix / np.abs(mix).max() * 1.5); mix *= .82 / np.abs(mix).max()

p = int(PAD*SR)
out = np.concatenate([mix[-p:], mix, mix[:p]])
dst = pathlib.Path(__file__).resolve().parent.parent / "assets/audio/theme.mp3"
dst.parent.mkdir(exist_ok=True)
subprocess.run(["ffmpeg","-v","error","-y","-f","f32le","-ar",str(SR),"-ac","2","-i","-","-c:a","libmp3lame","-b:a","128k",str(dst)],
               input=out.astype("<f4").tobytes(), check=True)
print(f"loop {N/SR:.4f}s, seam step {np.abs(mix[0]-mix[-1]).max():.4f}, typical step {np.abs(np.diff(mix[:, 0])).mean():.4f}")
