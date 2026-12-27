# Makes the end-of-round sound choices. Needs: pip install numpy scipy lameenc. The game uses pencils-down.mp3.
import numpy as np, lameenc
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
FS=44100; rng=np.random.default_rng(7)
def lp(x,f,o=2): return sosfilt(butter(o,f,fs=FS,output='sos'),x)
def hp(x,f,o=2): return sosfilt(butter(o,f,'high',fs=FS,output='sos'),x)

def strike(parts, dur, attack=.006, thump=.12, thump_f=420):
    """parts: (Hz, level, seconds to fade by 60 dB). Each is a slightly split pair, as in real cast metal."""
    t=np.arange(int(dur*FS))/FS; L=np.zeros_like(t); R=np.zeros_like(t)
    for f,a,t60 in parts:
        env=np.exp(-6.91*t/t60); split=.35+f*.0006
        for s,pan in((-.5,.42),(.5,.58)):
            w=a*.5*env*np.sin(2*np.pi*(f+s*split)*t+rng.uniform(0,.6)); L+=w*np.cos(pan*np.pi/2)*1.41; R+=w*np.sin(pan*np.pi/2)*1.41
    ramp=np.clip(t/attack,0,1); ramp=.5-.5*np.cos(np.pi*ramp); L*=ramp; R*=ramp
    n=lp(rng.standard_normal(len(t)),thump_f)*np.exp(-t/.018)*np.clip(t/.002,0,1); n*=thump/np.abs(n).max()   # felt mallet contact
    return np.stack([L+n,R+n])

def room(x, secs=1.7, wet=.2, bright=2600):
    n=int(secs*FS); t=np.arange(n)/FS; pre=np.zeros((2,int(.016*FS))); out=[]
    for c in (0,1):
        ir=hp(lp(rng.standard_normal(n),bright),160)*np.exp(-6.91*t/secs)*np.clip(t/.01,0,1); ir/=np.sqrt((ir**2).sum())
        out.append(np.concatenate([pre[c],fftconvolve(x[c],ir)])[:x.shape[1]])
    return x+wet*np.array(out)

def place(total,*hits):
    y=np.zeros((2,int(total*FS)))
    for at,gain,s in hits:
        i=int(at*FS); m=min(s.shape[1],y.shape[1]-i); y[:,i:i+m]+=gain*s[:,:m]
    return y
def finish(y, fade=1.2):
    n=int(fade*FS); y[:,-n:]*=np.cos(np.linspace(0,np.pi/2,n))**2
    y=y/np.abs(y).max(); y=np.tanh(1.25*y)/np.tanh(1.25)          # gentle warmth, no clipping
    return y*(10**(-1/20))/np.abs(y).max()

f=293.66 # D4. Overtones tuned to a major chord, so it rings friendly instead of mournful.
bell=[(f*.5,.42,6.0),(f,1.0,4.6),(f*1.26,.30,3.2),(f*1.5,.50,2.9),(f*2,1.0,2.7),(f*2.52,.26,1.6),(f*3.01,.20,1.1),(f*4.03,.07,.6)]
A=finish(room(place(5.6,(0,.92,strike(bell,5.6)),(1.3,1,strike(bell,4.3)))))
g=[(98,.7,6),(147,.8,5.5),(196.5,.9,5),(247,.6,4.4),(311,.75,4),(392,.7,3.4),(466,.5,2.8),(554,.42,2.2),(659,.3,1.7),(790,.2,1.2)]
B=finish(room(strike(g,5.6,attack=.028,thump=.25,thump_f=260),2.2,.3,1900))
chord=[]
for n,a in((146.83,.5),(293.66,1),(440,.62),(587.33,.55),(739.99,.28)): chord+=[(n,a,4.2*(293/n)**.35),(n*2,a*.12,1.3)]
C=finish(room(strike(chord,4.6,attack=.009,thump=.07),2.0,.28,2400))

def save(y,name):
    pcm=(y.T*32767).astype('<i2'); wavfile.write(name+'.wav',FS,pcm)
    e=lameenc.Encoder(); e.set_bit_rate(160); e.set_in_sample_rate(FS); e.set_channels(2); e.set_quality(2); e.silence()
    b=bytes(e.encode(pcm.tobytes())+e.flush()); open(name+'.mp3','wb').write(b); return len(b)
def report(y,name,size):
    m=y.mean(0); P=np.abs(np.fft.rfft(m))**2; F=np.fft.rfftfreq(len(m),1/FS)
    cen=(F*P).sum()/P.sum(); above=P[F>2000].sum()/P.sum()
    phone=hp(m,350,3); rms=lambda v:20*np.log10(np.sqrt((v[:int(.8*FS)]**2).mean()))
    print(f"{name}: {len(m)/FS:.1f}s {size//1024}KB  brightness centre {cen:.0f}Hz  above 2kHz {above*100:.2f}%  peak {20*np.log10(np.abs(y).max()):.1f}dB  first .8s {rms(m):.1f}dB, small speaker {rms(phone):.1f}dB  start {np.abs(m[:20]).max():.4f} end {np.abs(m[-20:]).max():.5f}")
for y,n in((A,'pencils-down'),(B,'option-gong'),(C,'option-chime')): report(y,n,save(y,n))
D=finish(room(strike(bell,4.6)))
report(D,'option-single',save(D,'option-single'))
