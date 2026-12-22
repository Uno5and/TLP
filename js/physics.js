// 法线反射 r = v - 2(v·n)n。斜泵为反射后的速度补充压力冲量。
const fluidWall={x:5205,y:66,h:66}
function reflect(vx,vy,nx,ny){
  const k=2*(vx*nx+vy*ny)
  return [vx-k*nx,vy-k*ny]
}
function harden(g,type){
  const c=CONFIG,p=g.p,speed=Math.hypot(p.vx,p.vy)
  const slope=type==='slope'&&Math.abs(p.vx)>-p.vy,drop=type==='drop'||type==='slope'&&!slope
  let [vx,vy]=slope?reflect(Math.abs(p.vx),p.vy,-.537,.844):
    type==='wall'?reflect(p.vx,p.vy,-1,0):drop?reflect(p.vx,p.vy,0,1):reflect(p.vx,p.vy,-1,0)
  if(slope){
    const force=clamp(speed/c.speed,.88,1.08)
    vx=vx/Math.max(1,speed)*c.bounce*force
    vy=Math.max(.8,vy/Math.max(1,speed))*c.bounce*force
  }else if(drop){
    vy=clamp(vy*1.42,358,395)
  }else{
    vx=type==='wall'?-171:Math.sign(vx||-1)*154
    vy=type==='wall'?290:172
  }
  Object.assign(p,{vx,vy,ground:false,coyote:0,inertia:slope ? .47 : drop ? .28 : .36,armed:true,wet:-1})
  if(type!=='wall')p.y=18
  g.event('impact',p.x,p.y)
}
function physics(g,dt,input,taps){
  const c=CONFIG,p=g.p
  if(updateSocket(g,dt,input,taps))return
  const dir=g.wave?0:Number(input.has('KeyD'))-Number(input.has('KeyA'))
  const speed=p.wet>=0?c.dragSpeed:input.has('ShiftLeft')?c.walk:c.speed
  p.inertia=Math.max(0,p.inertia-dt)
  if(dir)p.face=dir
  if(taps.has('Space')&&!g.wave)p.buffer=.14
  p.buffer-=dt
  p.coyote=p.ground ? .085:p.coyote-dt
  if(!p.inertia){
    p.vx=approach(p.vx,dir*speed,dt*c.acceleration*(p.ground?1:.47))
    if(p.buffer>0&&p.coyote>0&&p.wet<0&&!g.wave){
      if(p.x>=3591&&p.x<=3679&&p.y>=68)p.armed=true
      const boosted=spring(g)
      p.vy=boosted?c.chargedJump:c.jump;p.buffer=p.coyote=0;p.onLift=false
      g.event(boosted?'impact':'jump',p.x,p.y)
    }
  }
  const oldX=p.x,oldY=p.y
  p.x=clamp(p.x+dt*p.vx,18,c.end)
  for(const [a,b,lo,hi] of g.walls){
    if(p.y+c.height<=lo||p.y>=hi||p.x+c.width/2<=a||p.x-c.width/2>=b)continue
    p.x=oldX<(a+b)/2?a-c.width/2:b+c.width/2
    p.vx=0
  }
  p.vy-=dt*c.gravity
  p.y+=dt*p.vy
  support(g,p,oldY)
  if(p.ground)p.armed=false
  const wet=fluids.findIndex(([a,b])=>p.x>=a&&p.x<=b&&p.y<18)
  if(wet>=0&&p.wet<0&&!p.inertia){
    const [,,type]=fluids[wet]
    const approachSpeed=Math.max(Math.abs(p.vx),-p.vy)
    if(approachSpeed>=c.fluidThreshold){
      harden(g,type)
      return
    }
    if(approachSpeed>c.dragSpeed*2){
      p.vx*=-.3;p.vy=46
      g.event(boosted?'impact':'jump',p.x,p.y)
    }else p.vx=clamp(p.vx,-c.dragSpeed,c.dragSpeed)
  }
  p.wet=wet
  if(p.vx>=c.fluidThreshold&&p.x>=fluidWall.x-9&&oldX<fluidWall.x-9&&p.y<fluidWall.y+fluidWall.h&&p.y+30>fluidWall.y)
    harden(g,'wall')
  capture(g)
}

