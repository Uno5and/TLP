function carrier(x){
  return {x,y:0,vx:0,vy:0,face:1,ground:true,coyote:0,buffer:0,inertia:0,
    release:0,slot:-1,scan:0,wet:-1,armed:false}
}
function live(g,e){
  if(e.kind==='bus')return g.visited.has(e.a.x)&&g.visited.has(e.b.x)
  if(e.kind==='tap')return g.visited.has(e.a.x)&&near(e.a.x,g.p.x,40)
  if(typeof e.kind!=='number')return true
  return hasWeight(g,e.kind)
}
function port(g){
  const p=g.p
  if(!p.ground&&!g.ride)return null
  if(!g.ride)for(const {x} of stations){
    if(p.y<2&&near(p.x,x,22)&&g.visited.has(x))return {at:junction(x,9)}
  }
  for(const e of cables){
    if(e.kind!==(g.ride?'dock':'port'))continue
    const x=clamp(p.x,Math.min(e.a.x,e.b.x),Math.max(e.a.x,e.b.x))
    const y=clamp(p.y+(g.ride?13:9),Math.min(e.a.y,e.b.y),Math.max(e.a.y,e.b.y))
    if(!near(x,p.x,CONFIG.coupling)||!near(y,p.y+(g.ride?13:9),3))continue
    const at=dist(e.a,{x,y})<dist(e.b,{x,y})?e.a:e.b
    if(dist(at,{x,y})<=CONFIG.coupling)return {at}
    return {edge:e,s:dist(e.a,{x,y}),x,y}
  }
  return null
}
function bind(w,at){
  Object.assign(w,{x:at.x,y:at.y,at,edge:null,s:0})
}
function recall(g,reason){
  g.wave=null;g.ttl=0
  if(reason)g.say(reason)
  g.event(reason?'deny':'switch',g.p.x,g.p.y+9)
}
function moveSignal(g,dt,input,taps){
  const p=g.p
  if(taps.has('KeyQ')){
    if(g.destroyed)return g.say('原载体已损毁')
    if(g.wave)return recall(g)
    const start=port(g)
    if(!start){
      g.event('deny',p.x,p.y+10)
      return g.say('未接入  /  寻找青色接入轨或蓝色中继站')
    }
    g.wave=start
    if(start.at)bind(start,start.at)
    g.ttl=p.buffer=0
    g.event('switch',p.x,p.y+9)
  }
  const w=g.wave
  if(!w)return
  // 坐标只能由当前边和一个标量位移导出。交点处停下等待转向。
  if(w.stop){
    if(input.has(w.stop))return
    w.stop=null
  }
  if(w.at){
    const key=['KeyW','KeyS','KeyA','KeyD'].find(k=>input.has(k)&&w.at.exits[k])
    if(!key)return
    const e=w.at.exits[key]
    if(!live(g,e)){
      if(g.ttl<=0)g.say(e.kind==='tap'?'按 E 接管本站载体':e.kind==='bus'?'中继站尚未到访':'触点断开  /  需要导体',.8)
      return
    }
    w.edge=e;w.s=w.at===e.a?0:e.length;w.at=null
  }
  const e=w.edge
  if(!live(g,e))return recall(g,'接触中断  /  已召回')
  const dir=Number(input.has(e.forward))-Number(input.has(e.reverse))
  const speed=e.kind==='bus'?CONFIG.busSpeed:CONFIG.waveSpeed*(g.jammed?CONFIG.interference:1)
  w.s=clamp(w.s+dir*speed*dt,0,e.length)
  if(!w.s||w.s===e.length){
    const at=w.s?e.b:e.a
    if(e.kind==='bus'||coils.some(([x,y])=>x===at.x&&y===at.y))w.stop=w.s?e.forward:e.reverse
    bind(w,at)
    return
  }
  w.x=e.a.x+(e.b.x-e.a.x)*w.s/e.length
  w.y=e.a.y+(e.b.y-e.a.y)*w.s/e.length
  if(!dir){
    for(const at of [e.a,e.b]){
      if(dist(w,at)<CONFIG.turnAssist&&Object.keys(at.exits).some(k=>input.has(k))){
        bind(w,at)
        break
      }
    }
  }
}

