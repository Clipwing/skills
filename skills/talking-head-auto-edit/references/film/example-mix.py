import json, subprocess, numpy as np, random
SR=48000; S='/home/claude/o56/snd/'
def load(p, pitch=1.0):
    af=f'asetrate={int(SR*pitch)},aresample={SR}' if pitch!=1 else 'anull'
    r=subprocess.run(['ffmpeg','-v','error','-i',p,'-af',f'aresample={SR},'+af,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(r,np.float32).reshape(-1,2).copy()
def trim(x):
    e=np.abs(x).max(1); i=np.argmax(e>e.max()*.04); return x[max(0,i-60):]
voice=load('/home/claude/o56/edit/voice.wav'); n=len(voice)
M={'whoosh':(['whoosh-fast.wav','whoosh-fast-hand.wav','whoosh-medium-hand.wav'],-17,1.2),'whoosh-soft':(['whoosh-soft.wav'],-21,1.5),'whoosh-quiet':(['whoosh-quiet-wind.wav'],-23,.9),
 'whoosh-fast':(['whoosh-very-fast.wav'],-17,.8),'whoosh-long':(['whoosh-towel-light.wav'],-18,1.6),'pop':(['pop-plop-2.wav','pop-plop-5.wav','pop-plop-6.wav','pop-plop-7.wav','pop-plop-8.wav','pop-plop-9.wav'],-19,.5),
 'pop-big':(['pop-big-casual.wav'],-17,.9),'click':(['click-mouse.wav'],-20,.3),'tick':(['toggle-click.mp3','rotate-click.mp3'],-22,.25),'plug':(['block-place-pop-b.mp3','block-place-pop-c.mp3'],-19,.35),
 'slam':(['block-place-pop-a.mp3','block-place-pop-d.mp3'],-15,.4),'scroll':(['menu-scroll.wav'],-23,2.2),'typing':(['typing-long.wav'],-23,2.1),'chime':(['chime-star.wav'],-22,1.6),'rip':(['whoosh-very-fast.wav'],-16,.8)}
fx=np.zeros((n+SR*3,2),np.float32); random.seed(5); cnt={}
for c in json.load(open('/home/claude/o56/cues.json')):
    fs,db,ln=M[c['name']]; i=cnt.get(c['name'],0); cnt[c['name']]=i+1
    x=trim(load(S+fs[i%len(fs)],1+random.uniform(-.06,.06)))[:int(ln*SR)]; k=min(len(x),int(.12*SR)); x[-k:]*=np.linspace(1,0,k)[:,None]
    x*=10**(db/20)*c['g']/max(1e-4,np.abs(x).max())*3.2; a=int(c['t']*SR); fx[a:a+len(x)]+=x[:len(fx)-a]
fx=fx[:n]
mus=load('/mnt/user-data/uploads/cf-worker-staging/skill/motion-studio/library/music/MA_RingSound_DustyBeats_Main.mp3')[:n]
rms=lambda x: 20*np.log10(np.sqrt((x**2).mean())+1e-9)
env=np.sqrt(np.convolve((voice**2).mean(1),np.ones(4800)/4800,'same')); act=np.clip(env/(env.max()*.18),0,1); act=np.convolve(act,np.ones(9600)/9600,'same')[:,None]
mus*=10**((rms(voice)-15-rms(mus))/20)*10**(-6*act/20); f=int(.9*SR); mus[-f:]*=np.linspace(1,0,f)[:,None]
fx*=10**(-3*act/20)
g=.84/np.abs(voice).max(); out=(voice+fx+mus)*g
pk=np.abs(out).max(); print('voice gain dB',20*np.log10(g),'peak',pk,'fx rms rel',rms(fx)-rms(voice)); out*=min(1,.84/pk) if pk>.98 else 1
out=np.clip(out,-.9,.9)
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','/home/claude/o56/mix.wav'],input=out.astype(np.float32).tobytes())
