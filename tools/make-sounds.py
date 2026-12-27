# Makes the end-of-round sound choices. Needs: pip install numpy scipy lameenc. The chosen one becomes sounds/pencils-down.mp3.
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
    y=y/np.abs(y).max(); y=np.tanh(1.9*y)/np.tanh(1.9)          # gentle warmth, no clipping
    return y*(10**(-1/20))/np.abs(y).max()

def cast(f,bright=1.0,ring=1.0):
    """A cast bell: hum, prime, minor-third tierce, quint, nominal, then the short bright clang."""
    low=[(.5,.38,5.5),(1,.80,4.2),(1.19,.42,3.4),(1.5,.24,2.3),(2,1.0,3.0)]
    clang=[(2.52,.30,1.7),(2.67,.24,1.4),(3.01,.42,1.5),(4.17,.27,.9),(5.43,.16,.6),(6.8,.09,.4)]
    return [(f*r,a,t*ring) for r,a,t in low]+[(f*r,a*bright,t*ring) for r,a,t in clang]
def rings(parts,n,gap,total,fade=1.4,tail=1.8,**kw):
    level=[.94,.97,1.0]
    return finish(room(place(total,*[(i*gap,level[i],strike(parts,total-i*gap,attack=.0025,thump=.06,thump_f=1500,**kw)) for i in range(n)]),tail,.17,4800),fade)

def save(y,name):
    pcm=(y.T*32767).astype('<i2'); wavfile.write(name+'.wav',FS,pcm)
    e=lameenc.Encoder(); e.set_bit_rate(160); e.set_in_sample_rate(FS); e.set_channels(2); e.set_quality(2); e.silence()
    b=bytes(e.encode(pcm.tobytes())+e.flush()); open(name+'.mp3','wb').write(b); return len(b)
def report(y,name,size):
    m=y.mean(0); P=np.abs(np.fft.rfft(m))**2; F=np.fft.rfftfreq(len(m),1/FS)
    cen=(F*P).sum()/P.sum(); above=P[F>2000].sum()/P.sum()
    phone=hp(m,350,3); rms=lambda v:20*np.log10(np.sqrt((v[:int(.8*FS)]**2).mean()))
    print(f"{name}: {len(m)/FS:.1f}s {size//1024}KB  brightness centre {cen:.0f}Hz  above 2kHz {above*100:.2f}%  peak {20*np.log10(np.abs(y).max()):.1f}dB  first .8s {rms(m):.1f}dB, small speaker {rms(phone):.1f}dB  start {np.abs(m[:20]).max():.4f} end {np.abs(m[-20:]).max():.5f}")
hand=cast(659.26,.85,.45)   # quick fade
for y,n in((rings(hand,3,.62,3.1,.7,1.0),'hand-quick'),(rings(hand,3,.46,2.7,.7,1.0),'hand-quicker'),(rings(hand,3,.33,2.3,.7,1.0),'hand-quickest'),(rings(cast(659.26,.85,.85),3,.95,5.2),'hand-3')): report(y,n,save(y,n))
