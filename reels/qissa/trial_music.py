# Original calm ambient bed for silent trial reels (no third-party audio). usage: python3 trial_music.py <out.mp3> [duration]
import numpy as np, subprocess, sys
OUTF = sys.argv[1]; DUR = float(sys.argv[2]) if len(sys.argv) > 2 else 23.0
SR = 44100; N = int(SR * DUR); t = np.arange(N) / SR
note = lambda m: 440 * 2 ** ((m - 69) / 12)
out = np.zeros(N)
def add(sig, at, g=1.0):
    i = int(at * SR); j = min(N, i + len(sig))
    if i < N: out[i:j] += g * sig[:j - i]
def pad(m, at, d, g):
    n = int(d * SR); tt = np.arange(n) / SR; f = note(m)
    y = (np.sin(2*np.pi*f*tt) + .35*np.sin(2*np.pi*2*f*tt + .3) + .15*np.sin(2*np.pi*3*f*tt))
    y += .6 * (np.sin(2*np.pi*f*1.003*tt) + .3*np.sin(2*np.pi*2*f*1.003*tt))
    a = int(1.6*SR); r = int(2.0*SR); e = np.ones(n)
    e[:a] = np.linspace(0, 1, a)**2; e[-r:] = np.minimum(e[-r:], np.linspace(1, 0, r)**2)
    add(y * e, at, g)
def bell(m, at, g=1.0, d=3.2):
    n = int(d*SR); tt = np.arange(n)/SR; f = note(m)
    y = np.sin(2*np.pi*f*tt) + .4*np.sin(2*np.pi*2.01*f*tt)*np.exp(-tt*2.4) + .2*np.sin(2*np.pi*3.99*f*tt)*np.exp(-tt*5)
    add(y * np.exp(-tt*1.5) * np.minimum(1, tt*60), at, g)
step = DUR / 4.1
for k, ms in enumerate([[50,57,62,65],[46,53,58,62],[53,60,65,69],[45,52,57,62],[50,57,62,65]]):
    for m in ms: pad(m, k*step, step*1.1, .07)
pent = [74, 77, 79, 81, 84, 86]
for i in range(int(DUR/1.35)): bell(pent[(i*2+1) % 6], 1.2 + i*1.35, .16)
out += np.sin(2*np.pi*note(38)*t) * 0.05 * (0.6 + 0.4*np.sin(2*np.pi*t/7.0))
y = out.copy()
for d, g in ((0.113,.32),(0.197,.26),(0.331,.2),(0.487,.14)):
    k = int(d*SR); y[k:] += g * out[:-k]
y *= np.clip((DUR - t)/1.2, 0, 1) * np.clip(t/1.0, 0, 1)
y = y / np.max(np.abs(y)) * 0.55
open('/tmp/_tm.raw', 'wb').write((y*32767).astype('<i2').tobytes())
subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','1','-i','/tmp/_tm.raw','-ac','2','-b:a','192k',OUTF], check=True)
