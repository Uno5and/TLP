// 轨道位置及解析速度用于吸附与脱离。轮缘有四个独立接口。
function socketsAt(t){
  const out=[],w=2*Math.PI/CONFIG.railPeriod
  tracks.forEach(([type,x,y,end],i)=>{
    if(type==='wheel'){
      for(let k=0;k<4;k++){
        const a=k*Math.PI/2-CONFIG.wheelSpeed*t
        const u=end*Math.cos(a),v=end*Math.sin(a)
        out.push({type,x:x+u,y:y+v,vx:v*CONFIG.wheelSpeed,vy:-u*CONFIG.wheelSpeed,a})
      }
    }else{
      const range=(end-(type==='lift'?y:x))||0
      const phase=w*t+i
      const d=range*(1-Math.cos(phase))/2,v=range*w*Math.sin(phase)/2
      const h=type==='rail'
      out.push({type,x:x+(h?d:0),y:y+(h?0:d),vx:h?v:0,vy:h?0:v,a:Math.PI/2})
    }
  })
  return out
}
function eject(s,dir,down=false){
  const c=CONFIG
  return {
    vx:s.vx*c.inherit+(dir?dir*c.ejectX:Math.cos(s.a)*c.ejectX),
    vy:s.vy*c.inherit+(down?-65:dir?c.ejectY:Math.sin(s.a)*c.ejectY)
  }
}
function updateSocket(g,dt,input,taps){
  const p=g.p
  p.release=Math.max(0,p.release-dt)
  if(p.slot<0)return false
  const s=g.slots[p.slot]
  p.x=s.x;p.y=s.y-13;p.vx=p.vy=0
  if(taps.has('Space')&&!g.wave){
    const dir=Number(input.has('KeyD'))-Number(input.has('KeyA'))
    Object.assign(p,eject(s,dir,input.has('KeyS')))
    p.slot=-1;p.release=.29;p.inertia=.53;p.ground=false;p.armed=true
    g.event('jump',p.x,p.y)
  }
  return true
}
function capture(g){
  const p=g.p
  if(!p.armed||p.release||p.ground||p.slot>=0)return
  const i=g.slots.findIndex(s=>Math.abs(s.x-p.x)<CONFIG.magnet&&
    Math.abs(s.y-p.y-13)<CONFIG.magnet&&Math.hypot(s.vx-p.vx,s.vy-p.vy)>=CONFIG.captureSpeed)
  if(i<0)return
  p.fold=g.time;p.slot=i;p.armed=false;p.scan=p.inertia=p.vx=p.vy=0
  p.x=g.slots[i].x;p.y=g.slots[i].y-13
  g.event('activate',p.x,p.y)
}

