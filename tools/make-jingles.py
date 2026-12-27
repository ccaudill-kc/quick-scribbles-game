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

PIZZ=45
def hit(z,d,v,root='Bb'):   # full band landing on one chord, then stopping dead
    return [(TRUMPET,58,chord(z,d,'D4 F4 Bb4',v)),(HORN,40,chord(z,d,'Bb3 D4',v)),(TROMB,84,chord(z,d,'Bb2 F3 Bb3',v)),
     (TUBA,64,[(z,d,N('Bb1'),v+6)]),(TIMP,64,[(z,.9,N('Bb2'),v+4)])]
def clock():        # tick, tock, tick, tock... BUM
    g=.27; z=4*g
    return 2.6,z,[(DRUMS,64,[(i*g,.1,76 if i%2==0 else 77,127) for i in range(4)]+[(z,.4,36,104),(z,.7,49,62)]),
     (PIZZ,64,[(i*g,.2,N(p),127) for i,p in enumerate(['F4','D4','C4','A3'])]+[(i*g,.2,N(p)-12,120) for i,p in enumerate(['F4','D4','C4','A3'])])]+hit(z,.42,92)
def two_bits():     # the oldest "that's all" in the book, for brass band
    g=.21; T=[(0,'Bb4',1.7),(2,'F4',.8),(3,'F4',.8),(4,'G4',1.7),(6,'F4',1.7),(10,'A4',1.2)]
    z=12*g; B=[(0,'Bb1'),(2,'F2'),(4,'Eb2'),(6,'F2'),(10,'F2')]; H=[(0,'D4 F4'),(2,'C4 Eb4'),(4,'Bb3 Eb4'),(6,'C4 Eb4'),(10,'C4 Eb4')]
    band=hit(z,.34,88); band[0][2].extend((t*g,l*g*.85,N(p),116) for t,p,l in T); band[1][2].extend(x for t,p in H for x in chord(t*g,.2,p,104)); band[3][2].extend((t*g,.22,N(p),112) for t,p in B)
    return 3.7,0,band+[(DRUMS,64,[(t*g,.1,38,60) for t in (0,2,4,6)]+[(10*g,.1,38,84),(z,.3,36,90),(z,.6,49,56)])]
def wind_down():    # the band steps down the stairs and stops
    g=.2; z=4*g+.1
    band=hit(z,.5,104)
    band[0]=(TRUMPET,58,[(i*g,.16,N(p),96) for i,p in enumerate(['Bb4','A4','G4','F4'])]+[(i*g,.16,N(p),84) for i,p in enumerate(['F4','F4','Eb4','C4'])]+chord(z,.5,'Bb3 D4 F4',102))
    band[1][2].extend(x for i,p in enumerate(['Bb3 D4','C4','Bb3','A3']) for x in chord(i*g,.16,p,84))
    band[3][2].extend((i*g,.17,N(p),96) for i,p in enumerate(['Bb2','F2','Eb2','F2']))
    return 2.5,0,band+[(DRUMS,64,[(i*g,.1,38,66) for i in range(4)]+[(z,.3,36,104),(z,.5,49,58)])]
def drum_roll():    # circus snare roll, then crash and stop
    z=1.15; n=26
    return 2.6,z,[(DRUMS,64,[(i*z/n,.05,38,int(34+58*(i/n)**1.3)+(5 if i%2 else 0)) for i in range(n)]+[(z,.3,38,112),(z,.3,36,108),(z,.8,49,84)])]+hit(z,.42,110)
ALL={'clock':clock,'wind-down':wind_down,'drum-roll':drum_roll,'two-bits':two_bits}

def make(item):
    name,fn=item; dur,lead,parts=fn(); rng=np.random.default_rng(3); T=mido.second2tick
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
    n=int(.5*FS); x[:,-n:]*=np.cos(np.linspace(0,np.pi/2,n))**2; x[:,:40]*=np.linspace(0,1,40)
    x/=np.abs(x).max()                               # soft limiter: louder without harshness
    g=1.9; x=np.where(np.abs(g*x)<.6,g*x,np.sign(x)*(.6+.36*np.tanh((np.abs(g*x)-.6)/.36))); x*=10**(-1/20)/np.abs(x).max()
    pcm=(x.T*32767).astype('<i2'); wavfile.write(name+'.wav',FS,pcm)
    e=lameenc.Encoder(); e.set_bit_rate(192); e.set_in_sample_rate(FS); e.set_channels(2); e.set_quality(2); e.silence()
    b=bytes(e.encode(pcm.tobytes())+e.flush()); open(name+'.mp3','wb').write(b)
    m=x.mean(0); P=np.abs(np.fft.rfft(m))**2; F=np.fft.rfftfreq(len(m),1/FS); ph=sosfilt(butter(3,350,'high',fs=FS,output='sos'),m)
    r=lambda v:20*np.log10(np.sqrt((v[:int(2*FS)]**2).mean()))
    return f"{name}: lands at {lead:.2f}s {m.size/FS:.1f}s {len(b)//1024}KB raw peak {raw:.2f} centre {(F*P).sum()/P.sum():.0f}Hz >3kHz {P[F>3000].sum()/P.sum()*100:.1f}% loud {r(m):.1f}dB small speaker {r(ph):.1f}dB end {np.abs(m[-50:]).max():.4f}"
if __name__=='__main__':
    with ThreadPoolExecutor(4) as ex: print(*ex.map(make,ALL.items()),sep='\n')
