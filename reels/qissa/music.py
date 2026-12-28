import numpy as np, subprocess, sys
SR=44100; DUR=float(sys.argv[1]) if len(sys.argv)>1 else 40.0
N=int(SR*DUR); t=np.arange(N)/SR
rng=np.random.default_rng(7)
def env(n,a,r):
    e=np.ones(n); na=int(a*SR); nr=int(r*SR)
    e[:na]=np.linspace(0,1,na)**2; e[-nr:]=np.minimum(e[-nr:],np.linspace(1,0,nr)**2); return e
def tone(f,d,harm,vib=0.0,vibf=5.2,a=0.4,r=0.8,bright=1.0):
    n=int(d*SR); tt=np.arange(n)/SR
    ph=2*np.pi*f*tt+ (vib*np.sin(2*np.pi*vibf*tt)*(tt/(tt+0.6)) if vib else 0)
    y=sum(h*np.sin(k*ph) for k,h in harm)
    return y*env(n,a,r)
def lp(x,fc):
    a=np.exp(-2*np.pi*fc/SR); y=np.zeros_like(x); s=0.0
    for i in range(len(x)): s=(1-a)*x[i]+a*s; y[i]=s
    return y
out=np.zeros(N)
def add(sig,at,g=1.0):
    i=int(at*SR); j=min(N,i+len(sig)); 
    if i<N: out[i:j]+=g*sig[:j-i]
note=lambda m:440*2**((m-69)/12)
CELLO=[(1,1),(2,.55),(3,.4),(4,.25),(5,.15),(6,.1)]
STR=[(1,1),(2,.4),(3,.25),(4,.12)]
TENSE=14.0  # resolution moment
# drone (D2 + A2) whole piece, swelling
d=tone(note(38),DUR,CELLO,a=3,r=3,vib=0.0)*0.5+tone(note(45),DUR,STR,a=4,r=3)*0.25
out+=d*(0.5+0.5*np.sin(2*np.pi*t/16-1.2)**2)*0.5
# tense cello line (D minor, chromatic Eb) 0..14
seq=[(50,0.0,3.6),(51,3.6,3.2),(50,6.8,3.2),(48,10.0,2.4),(47,12.4,1.6)]
for m,s,d_ in seq: add(tone(note(m),d_+1.0,CELLO,vib=0.9,a=0.5,r=1.0),s,0.55)
# rising tremolo strings 4..14
tr=np.zeros(N)
for m in (62,65,68):
    f=note(m); y=sum(h*np.sin(2*np.pi*k*f*t) for k,h in STR)
    tr+=y
trm=(0.55+0.45*np.sin(2*np.pi*7.0*t))
ramp=np.clip((t-3)/(TENSE-3),0,1)**2*(t<TENSE)
tr*=trm*ramp*0.09
out+=tr
# low rumble riser 9..14
nz=lp(rng.standard_normal(N),180)*np.clip((t-9)/(TENSE-9),0,1)**2*(t<TENSE)
out+=nz*1.6
# resolution: pad D major, warm, from TENSE
def pad(ms,at,d,g):
    for m in ms: add(tone(note(m),d,STR,a=2.0,r=2.5,vib=0.15,vibf=4.0),at,g)
gap=0.35
pad([50,57,62,66],TENSE+gap,DUR-TENSE-gap,0.11)
pad([38,45],TENSE+gap,DUR-TENSE-gap,0.18)
# ney-like flute melody (D major pentatonic), soft breath
fl=[(74,0.0,2.6),(73,2.8,1.8),(71,4.8,2.4),(69,7.4,2.0),(71,9.6,2.2),(74,12.0,3.0),(78,15.2,3.5),(76,19.0,3.0)]
for m,s,d_ in fl:
    f=note(m); n=int((d_+0.8)*SR); tt=np.arange(n)/SR
    y=np.sin(2*np.pi*f*tt+0.25*np.sin(2*np.pi*5*tt)*(tt/(tt+0.4)))+0.18*np.sin(4*np.pi*f*tt)
    br=lp(rng.standard_normal(n),3500)*0.06
    add((y+br)*env(n,0.35,0.9),TENSE+1.2+s,0.2)
# soft high bells after 24
for k,(m,s) in enumerate([(86,22.0),(81,24.5),(78,27.0),(74,29.5),(81,32.0)]):
    f=note(m); n=int(3.5*SR); tt=np.arange(n)/SR
    y=np.sin(2*np.pi*f*tt)*np.exp(-tt*1.3)+0.3*np.sin(2*np.pi*2.01*f*tt)*np.exp(-tt*2.2)
    add(y,TENSE+s-6+6,0.07)
# reverb
ir=rng.standard_normal(int(3.2*SR))*np.exp(-np.linspace(0,7.5,int(3.2*SR)))
ir=lp(ir,6000); ir/=np.abs(ir).sum()**0.5
wet=np.fft.irfft(np.fft.rfft(out,N+len(ir))*np.fft.rfft(ir,N+len(ir)))[:N]
wet/=np.abs(wet).max()+1e-9; dry=out/(np.abs(out).max()+1e-9)
mix=0.55*dry+0.55*wet
mix*=np.minimum(1,t/1.5)*np.minimum(1,(DUR-t)/2.5)
mix=lp(mix,9000)
mix/=np.abs(mix).max(); mix*=0.8
st=np.stack([mix, np.roll(mix,int(0.012*SR))],1)
pcm=(st*32767).astype('<i2').tobytes()
open('music.raw','wb').write(pcm)
subprocess.run(['ffmpeg','-y','-v','error','-f','s16le','-ar',str(SR),'-ac','2','-i','music.raw','-b:a','192k','music.mp3'])
print('ok',DUR)
