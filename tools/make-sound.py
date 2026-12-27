# Makes the last-ten-seconds music from recorded instruments. The game plays sounds/pencils-down.mp3.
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
def last_ten():
    """Ten seconds of ticking that grows louder, then the band lands on zero."""
    beats=[0,1,2,3,4,5]+[5+i/2 for i in range(1,8)]   # twice as fast for the second half
    ticks=[(t,.1,76 if i%2==0 else 77,int(66+44*t/9)) for i,t in enumerate(beats)]
    run=[(9+i/4,N(p)) for i,p in enumerate(['F4','D4','C4','A3'])]      # plucked strings walk down to the hit
    ticks+=[(t,.1,76 if i%2==0 else 77,127) for i,(t,_) in enumerate(run)]
    z=10
    return 11.5,z,[(DRUMS,64,ticks+[(z,.4,36,104),(z,.7,49,62)]),
     (PIZZ,64,[(t,.2,p,127) for t,p in run]+[(t,.2,p-12,120) for t,p in run])]+hit(z,.42,92)
def count_in():
    """3, 2, 1 from low brass and timpani, a snare roll, then the whole band on GO."""
    z=3; parts=[(DRUMS,64,[(i,.2,36,88) for i in range(3)]+[(i,.1,38,74) for i in range(3)]+
        [(2.4+i*.05,.05,38,40+4*i) for i in range(12)]+[(z,.3,36,112),(z,.3,38,104),(z,1.2,49,92)])]
    for i in range(3):
        parts+=[(TROMB,84,chord(i,.26,'F3 C4',98)),(HORN,40,chord(i,.26,'F3 A3',90)),(TUBA,64,[(i,.26,N('F2'),104)]),(TIMP,64,[(i,.5,N('F2'),100)])] if i==0 else []
        if i: [parts[k][2].extend(x) for k,x in ((1,chord(i,.26,'F3 C4',98)),(2,chord(i,.26,'F3 A3',90)),(3,[(i,.26,N('F2'),104)]),(4,[(i,.5,N('F2'),100)]))]
    parts+=[(TRUMPET,58,chord(z,.62,'F4 Bb4 D5',110)),(TRUMPET,74,chord(z,.62,'D4 F4',100))]
    parts[1][2].extend(chord(z,.62,'F3 Bb3 D4',106)); parts[2][2].extend(chord(z,.62,'Bb3 F4',100)); parts[3][2].append((z,.62,N('Bb1'),114)); parts[4][2].append((z,.9,N('Bb2'),114))
    return 4.4,z,parts
def count_in_drums():
    """The same count on woodblock and drums only, then the band on GO."""
    n,z,parts=count_in()
    parts=[(pr,pan,[x for x in notes if x[0]>=z or pr in(DRUMS,TIMP)]) for pr,pan,notes in parts]
    parts[0][2].extend((i,.1,76,120) for i in range(3))
    return n,z,parts
ALL={'pencils-down':last_ten,'count-in':count_in,'count-in-drums':count_in_drums}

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
    subprocess.run(['fluidsynth','-niq','-g','.5' if name=='pencils-down' else '.33','-r',str(FS),'-o','synth.reverb.active=1','-o','synth.reverb.room-size=.45','-o','synth.reverb.damp=.35','-o','synth.reverb.level=.45','-F',name+'.raw.wav',SF,name+'.mid'],check=True,capture_output=True)
    _,x=wavfile.read(name+'.raw.wav'); x=x.T.astype(float)/32768; raw=np.abs(x).max()
    first=np.argmax(np.abs(x).max(0)>.004); x=x[:,max(0,first-60):][:,:int(dur*FS)]
    x=sosfilt(butter(2,55,'high',fs=FS,output='sos'),x)
    n=int(.5*FS); x[:,-n:]*=np.cos(np.linspace(0,np.pi/2,n))**2; x[:,:40]*=np.linspace(0,1,40)
    x/=np.abs(x).max()                               # soft limiter: louder without harshness
    g=1.9; x=np.where(np.abs(g*x)<.6,g*x,np.sign(x)*(.6+.36*np.tanh((np.abs(g*x)-.6)/.36))); x*=10**(-1/20)/np.abs(x).max()
    pcm=(x.T*32767).astype('<i2'); wavfile.write(name+'.wav',FS,pcm)
    e=lameenc.Encoder(); e.set_bit_rate(128); e.set_in_sample_rate(FS); e.set_channels(2); e.set_quality(2); e.silence()
    b=bytes(e.encode(pcm.tobytes())+e.flush()); open(name+'.mp3','wb').write(b)
    m=x.mean(0); P=np.abs(np.fft.rfft(m))**2; F=np.fft.rfftfreq(len(m),1/FS); ph=sosfilt(butter(3,350,'high',fs=FS,output='sos'),m)
    r=lambda v:20*np.log10(np.sqrt((v[:int(2*FS)]**2).mean()))
    return f"{name}: lands at {lead:.2f}s {m.size/FS:.1f}s {len(b)//1024}KB raw peak {raw:.2f} centre {(F*P).sum()/P.sum():.0f}Hz >3kHz {P[F>3000].sum()/P.sum()*100:.1f}% loud {r(m):.1f}dB small speaker {r(ph):.1f}dB end {np.abs(m[-50:]).max():.4f}"
if __name__=='__main__':
    with ThreadPoolExecutor(4) as ex: print(*ex.map(make,ALL.items()),sep='\n')
