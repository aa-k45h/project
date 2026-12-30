const get = selector => document.querySelector(selector)
const canvas = get('canvas'), ctx = canvas.getContext('2d')
function sky() {
  canvas.width = innerWidth
  canvas.height = innerHeight
  for(let i=0;i<innerWidth*innerHeight/2300;i++){
    ctx.fillStyle = 'rgba(188,255,252,' + Math.random()*.68 + ')'
    ctx.beginPath()
    ctx.arc(Math.random()*innerWidth,Math.random()*innerHeight,Math.random()**3*1.5+.35,0,7)
    ctx.fill()
  }
}
sky()
addEventListener('resize',sky)

const sound = get('#sound'), ball = get('#ball'), shake = get('#shake')
let audio, master, noise, audible = true
function unlock(){
  if(!audible || !window.AudioContext) return
  if(!audio){
    audio = new AudioContext()
    master = audio.createGain()
    master.gain.value = .45
    master.connect(audio.destination)
    noise = audio.createBuffer(1,audio.sampleRate,audio.sampleRate)
    const data = noise.getChannelData(0)
    for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1
  }
  if(audio.state !== 'running') audio.resume()
}
sound.onclick = () => {
  audible = !audible
  sound.setAttribute('aria-pressed',audible)
  sound.querySelector('span').textContent = audible?'Sound on':'Sound off'
  unlock()
  if(master) master.gain.setTargetAtTime(audible?.45:0,audio.currentTime,.012)
}
function play(hz,end,volume,length,pan,swish=false){
  if(!audio || !audible) return
  const t = audio.currentTime, gain = audio.createGain(), stereo = audio.createStereoPanner()
  const source = swish ? audio.createBufferSource() : audio.createOscillator()
  const tone = swish ? audio.createBiquadFilter() : source
  if(swish){
    source.buffer = noise
    source.connect(tone)
    tone.type = 'bandpass'
    tone.Q.value = .72
  }
  tone.frequency.setValueAtTime(hz,t)
  tone.frequency.exponentialRampToValueAtTime(end,t+length*.75)
  stereo.pan.value = pan
  tone.connect(gain).connect(stereo).connect(master)
  gain.gain.setValueAtTime(0,t)
  gain.gain.linearRampToValueAtTime(volume,t+(swish?.053:.006))
  gain.gain.exponentialRampToValueAtTime(.0001,t+length)
  source.start(t)
  source.stop(t+length)
}

const answers = ['Yes','For sure','Count on it','Likely','Ask later','Unclear','Try again','No','Doubtful','No way']
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let active=false, previous=-1, lastKick=0, started=0, lastFrame=0
let x=0,y=0,vx=0,vy=0,angle=0,spin=0
function kick(dx,dy){
  const now=performance.now()
  if(!active){
    active=true
    started=lastFrame=now
    document.body.classList.remove('answered')
    document.body.classList.add('busy')
    get('#shake span').textContent='Shaking…'
    requestAnimationFrame(frame)
  }
  lastKick=now
  vx+=dx*3.6
  vy+=dy*3.6
  spin+=dx*1.25-dy*.45
  const pan=Math.max(-.7,Math.min(.7,dx/24))
  play(380+Math.random()*300,145,.34,.42,pan,true)
  play(158+Math.random()*32,74,.19,.15,pan)
  play(810,420,.037,.085,pan)
}
function frame(now){
  // Integrate a damped spring in small steps. Position is in percent of ball diameter.
  let remaining=Math.min(.06,(now-lastFrame)/1000)
  lastFrame=now
  while(remaining>0){
    const dt=Math.min(.008,remaining)
    vx-=(145*x+8*vx)*dt
    vy-=(145*y+8*vy)*dt
    spin-=(98*angle+7*spin)*dt
    x+=vx*dt
    y+=vy*dt
    angle+=spin*dt
    remaining-=dt
  }
  if(!reduced.matches) ball.style.transform='translate('+x+'%,'+y+'%) rotate('+angle+'deg)'
  if(now-lastKick>290) document.body.classList.remove('busy')
  if(now-lastKick<830 || now-started<1050) return requestAnimationFrame(frame)
  active=false
  ball.style.transform=''
  x=y=vx=vy=angle=spin=0
  let index
  do index=Math.floor(Math.random()*answers.length)
  while(index===previous)
  previous=index
  get('strong').textContent=answers[index]
  document.body.classList.add('answered')
  get('#shake span').textContent='Shake again'
  play(720,715,.113,1.2,0)
  play(1742,1730,.032,.65,.15)
  play(320,105,.13,.48,0,true)
}
function simulate(){
  if(active) return
  unlock()
  const direction=Math.random()<.5?-1:1
  for(let i=0;i<6;i++){
    setTimeout(()=>kick(direction*(i%2?1:-1)*(17+Math.random()*8),Math.random()*26-13),i*148)
  }
}
ball.onclick=shake.onclick=simulate
addEventListener('keydown',event=>{
  if(event.code==='Space' && event.target!==sound && event.target!==motion){
    event.preventDefault()
    if(!event.repeat) simulate()
  }
})

const motion = get('#motion')
let listening=false, lastSample=0, baseline, firstImpulse
function accelerate(event){
  const a=event.acceleration ?? event.accelerationIncludingGravity
  if(a?.x==null || a.y==null) return
  const now=performance.now()
  if(!baseline || now-lastSample>500) baseline=[a.x,a.y,a.z||0]
  lastSample=now
  const force=[a.x,a.y,a.z||0].map((value,i)=>{
    const delta=value-baseline[i]
    baseline[i]+=delta*.18
    return delta
  })
  if(Math.hypot(...force)<11 || (active && now-lastKick<98)) return
  // Require two distinct impulses to reject a single bump.
  if(!active){
    if(!firstImpulse || now-firstImpulse>470){
      firstImpulse=now
      return
    }
    if(now-firstImpulse<80) return
    firstImpulse=0
  }
  const r=(screen.orientation?.angle ?? window.orientation ?? 0)*Math.PI/180
  const clamp=n=>Math.max(-26,Math.min(26,n))
  kick(clamp(-force[0]*Math.cos(r)+force[1]*Math.sin(r)),
       clamp(force[1]*Math.cos(r)+force[0]*Math.sin(r)+force[2]*.5))
}
if(navigator.maxTouchPoints > 0 && window.isSecureContext && window.DeviceMotionEvent) motion.hidden=false
motion.onclick=async()=>{
  unlock()
  if(listening){
    removeEventListener('devicemotion',accelerate)
    listening=false
    baseline=firstImpulse=null
  }else{
    try{
      if(DeviceMotionEvent.requestPermission && await DeviceMotionEvent.requestPermission()!=='granted') throw Error()
      addEventListener('devicemotion',accelerate)
      listening=true
    }catch{
      motion.textContent='Motion blocked · tap the ball'
      return
    }
  }
  motion.setAttribute('aria-pressed',listening)
  motion.textContent=listening?'Phone shake on':'Enable phone shake'
}

// The title's real typeface comes with Apple devices. Everywhere else this fails and nothing changes.
if(window.FontFace) new FontFace('Futura Title','local("Futura-CondensedExtraBold"), local("Futura Condensed ExtraBold")').load()
  .then(face=>{document.fonts.add(face);document.documentElement.classList.add('futura')}).catch(()=>{})
