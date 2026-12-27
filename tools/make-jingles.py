# Makes the end-of-round jingle choices from recorded instruments.
# Needs: apt install fluidsynth musescore-general-soundfont; pip install mido numpy scipy lameenc
# Instruments: MuseScore General soundfont (MIT licence). Melodies written for this game.
import subprocess, sys, numpy as np, mido, lameenc
from concurrent.futures import ThreadPoolExecutor
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
SF='/usr/share/sounds/sf3/MuseScore_General_Full.sf3'; FS=44100
PIANO,VIBES,MARIMBA,GUITAR,BASS,STRINGS,TIMP,TRUMPET,TROMB,TUBA,HORN,CLAR,DRUMS=0,11,12,24,32,48,47,56,57,58,60,71,'drums'
# note names -> numbers, middle C = C4 = 60
def N(s): return 12*(int(s[-1])+1)+{'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}[s[0]]+s.count('#')-s[1:].count('b')
def chord(t,d,names,v,roll=0): return [(t+i*roll,d-i*roll,N(n),v) for i,n in enumerate(names.split())]

def big_top():      # brass band "ba, ba, ba-BAAA" climbing to a held chord
    a,b,c,z=0,.2,.4,.78; q=.15; L=1.5
    return 3.3,[(TRUMPET,58,[(a,q,N('F4'),92),(b,q,N('G4'),94),(c,.3,N('A4'),100),(z,L,N('Bb4'),108)]),
     (TRUMPET,74,[(a,q,N('D4'),84),(b,q,N('Eb4'),86),(c,.3,N('Eb4'),92),(z,L,N('F4'),98)]),
     (HORN,40,chord(a,q,'Bb3 D4',88)+chord(b,q,'Bb3 Eb4',88)+chord(c,.3,'C4 Eb4',94)+chord(z,L,'Bb3 D4',102)),
     (TROMB,84,chord(a,q,'F3 Bb3',90)+chord(b,q,'G3 Bb3',90)+chord(c,.3,'F3 A3',96)+chord(z,L,'F3 Bb3',104)),
     (TUBA,64,[(a,q,N('Bb2'),96),(b,q,N('Eb2'),96),(c,.3,N('F2'),102),(z,L,N('Bb1'),112)]),
     (TIMP,64,[(c,.12,N('F2'),70),(c+.12,.12,N('F2'),76),(c+.24,.14,N('F2'),84),(z,1.4,N('Bb2'),112)]),
     (DRUMS,64,[(z,1.5,49,74),(z,.5,36,96),(a,.1,38,58),(b,.1,38,60),(c,.1,38,66)])]
def curtain():      # warm piano and strings settling downward
    z=1.36
    return 4.0,[(PIANO,60,chord(0,.7,'Bb2 F3 D4',74,.02)+[(0,.36,N('D5'),88),(.34,.36,N('C5'),84)]+chord(.68,.68,'C3 G3 E4',76,.02)+[(.68,.36,N('Bb4'),88),(1.02,.36,N('G4'),84)]+chord(z,2.2,'F2 C3 A3 C4 F4 A4',88,.022)),
     (STRINGS,68,chord(0,.7,'Bb3 D4',62)+chord(.68,.68,'Bb3 E4',66)+chord(z,1.7,'F3 A3 C4 F4',74)),
     (BASS,64,[(0,.66,N('Bb1'),92),(.68,.64,N('C2'),92),(z,1.9,N('F1'),100)])]
def cafe():         # jazz trio sign-off: walking bass, three chords, done
    b=.40
    return 3.4,[(BASS,64,[(0,.36,N('G2'),100),(b,.36,N('A2'),100),(2*b,.36,N('B2'),104),(3*b,.36,N('C3'),108),(4*b,.36,N('F#2'),102),(5*b,.36,N('G2'),102),(6*b,.95,N('C2'),112)]),
     (PIANO,50,chord(3*b,.22,'E4 G4 A4 C5',90)+chord(4*b,.22,'Eb4 F#4 A4 C5',88)+chord(5*b,.22,'E4 G4 C5',90)+chord(6*b,.9,'C3 G3 E4 A4 D5',84,.012)),
     (CLAR,80,[(0,.18,N('G4'),76),(.27,.12,N('A4'),72),(b,.2,N('C5'),80),(b+.27,.12,N('A4'),74),(2*b,.34,N('G4'),80)]),
     (DRUMS,64,[(i*b,.3,51,60) for i in range(6)]+[(b+.27,.1,51,44),(6*b,.9,49,50),(6*b,.3,36,80),(3*b,.1,38,56),(5*b,.1,38,56)])]
def front_porch():  # marimba, vibraphone and nylon guitar: mellow, woody
    z=1.05
    n=[(0,.24,'D4'),(.24,.24,'G4'),(.48,.42,'A4'),(z,1.4,'B4')]
    return 3.5,[(MARIMBA,50,[(t,d,N(p),98) for t,d,p in n]+[(t,d,N(p)-12,84) for t,d,p in n]+chord(z,1,'G3 D4',84)),
     (VIBES,80,[(t,d+.3,N(p),70) for t,d,p in n]+chord(z,1.9,'D4 G4',62)),
     (GUITAR,60,chord(0,.46,'G2 D3 G3 B3',82,.014)+chord(.48,.5,'C3 E3 G3 D4',86,.014)+chord(z,2.0,'G2 D3 G3 B3 D4 G4',92,.022)),
     (BASS,64,[(0,.44,N('G1'),94),(.48,.5,N('C2'),96),(z,1.6,N('G1'),104)])]
ALL={'big-top':big_top,'curtain':curtain,'cafe':cafe,'front-porch':front_porch}

def make(item):
    name,fn=item; dur,parts=fn(); rng=np.random.default_rng(3); T=mido.second2tick
    mid=mido.MidiFile(ticks_per_beat=960); chans=iter([0,1,2,3,4,5,6,7,8])
    for prog,pan,notes in parts:
        tr=mido.MidiTrack(); mid.tracks.append(tr); ch=9 if prog==DRUMS else next(chans); ev=[]
        if prog!=DRUMS: tr.append(mido.Message('program_change',channel=ch,program=prog))
        for c,v in((7,{BASS:66,TUBA:92,TIMP:92,STRINGS:112}.get(prog,118)),(10,pan),(91,48),(93,0)): tr.append(mido.Message('control_change',channel=ch,control=c,value=v))
        for t,d,p,v in notes:                       # tiny human looseness
            t=.05+max(0,t+rng.normal(0,.004)); v=int(np.clip(v+rng.normal(0,2),1,127))
            ev+=[(t,1,p,v),(t+d,0,p,0)]
        last=0
        for t,on,p,v in sorted(ev):
            k=round(T(t,960,500000)); tr.append(mido.Message('note_on' if on else 'note_off',channel=ch,note=p,velocity=v,time=k-last)); last=k
        tr.append(mido.MetaMessage('end_of_track',time=9000))
    mid.save(name+'.mid')
    subprocess.run(['fluidsynth','-niq','-g','.5','-r',str(FS),'-o','synth.reverb.active=1','-o','synth.reverb.room-size=.45','-o','synth.reverb.damp=.35','-o','synth.reverb.level=.45','-F',name+'.raw.wav',SF,name+'.mid'],check=True,capture_output=True)
    _,x=wavfile.read(name+'.raw.wav'); x=x.T.astype(float)/32768; raw=np.abs(x).max()
    first=np.argmax(np.abs(x).max(0)>.004); x=x[:,max(0,first-60):][:,:int(dur*FS)]
    x=sosfilt(butter(2,55,'high',fs=FS,output='sos'),x)
    n=int(.7*FS); x[:,-n:]*=np.cos(np.linspace(0,np.pi/2,n))**2; x[:,:40]*=np.linspace(0,1,40)
    x/=np.abs(x).max()                               # soft limiter: louder without harshness
    g=1.9; x=np.where(np.abs(g*x)<.6,g*x,np.sign(x)*(.6+.36*np.tanh((np.abs(g*x)-.6)/.36))); x*=10**(-1/20)/np.abs(x).max()
    pcm=(x.T*32767).astype('<i2'); wavfile.write(name+'.wav',FS,pcm)
    e=lameenc.Encoder(); e.set_bit_rate(192); e.set_in_sample_rate(FS); e.set_channels(2); e.set_quality(2); e.silence()
    b=bytes(e.encode(pcm.tobytes())+e.flush()); open(name+'.mp3','wb').write(b)
    m=x.mean(0); P=np.abs(np.fft.rfft(m))**2; F=np.fft.rfftfreq(len(m),1/FS); ph=sosfilt(butter(3,350,'high',fs=FS,output='sos'),m)
    r=lambda v:20*np.log10(np.sqrt((v[:int(2*FS)]**2).mean()))
    return f"{name}: {m.size/FS:.1f}s {len(b)//1024}KB raw peak {raw:.2f} centre {(F*P).sum()/P.sum():.0f}Hz >3kHz {P[F>3000].sum()/P.sum()*100:.1f}% loud {r(m):.1f}dB small speaker {r(ph):.1f}dB end {np.abs(m[-50:]).max():.4f}"
if __name__=='__main__':
    with ThreadPoolExecutor(4) as ex: print(*ex.map(make,ALL.items()),sep='\n')
