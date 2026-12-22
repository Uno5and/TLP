let audio,volume,bed,sound=true
function enableAudio(){
  if(!sound||!window.AudioContext)return
  if(!audio){
    audio=new AudioContext()
    volume=audio.createGain()
    volume.gain.value=.16
    volume.connect(audio.destination)
    bed=audio.createGain();bed.connect(volume)
    for(const hz of [48,72.3,96.5]){
      const o=audio.createOscillator(),gain=audio.createGain()
      o.frequency.value=hz;gain.gain.value=.12
      o.connect(gain).connect(bed);o.start()
    }
  }
  if(audio.state==='suspended')audio.resume()
}
function tone(hz,end,duration,type='sine',delay=0){
  if(!sound||!audio)return
  const o=audio.createOscillator(),env=audio.createGain(),at=audio.currentTime+delay
  o.type=type
  o.frequency.setValueAtTime(hz,at)
  o.frequency.exponentialRampToValueAtTime(end,at+duration)
  env.gain.setValueAtTime(.7,at);env.gain.exponentialRampToValueAtTime(.001,at+duration)
  o.connect(env).connect(volume)
  o.start(at);o.stop(at+duration)
}
let lastPulse=0
function ambience(g){
  if(!audio||!sound)return
  const now=audio.currentTime
  if(now<lastPulse)return
  bed.gain.setTargetAtTime([.85,1.5,.25][g.zone],now,.4)
  lastPulse=now+[4,1.1,5][g.zone]
  if(g.terminal)return
  if(g.zone===1){
    tone(97,31,.51,'triangle')
    tone(345,45,.16,'triangle',.46)
  }else tone(g.zone===2?108:144,87,2.9)
}
