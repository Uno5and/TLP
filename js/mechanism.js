function weighted(g,key){
  const pos=plates.find(a=>a[1]===key)
  if(!pos)return false
  return hasWeight(g,pos[0])||charged(g,pos[0])
}
function hasWeight(g,x){
  const on=b=>near(b.x,x,26)&&b.y<1
  return (!g.destroyed&&on(g.p))||g.bodies.some(on)
}
function charged(g,x){
  return g.fields.some(f=>Math.abs(f.x-x)<=CONFIG.field)
}
function spring(g){
  const p=g.p
  if(!charged(g,p.x)||!p.ground)return false
  const conductor=cables.some(e=>e.kind==='port'&&near(e.a.y,p.y+9,2)&&p.x>=e.a.x-5&&p.x<=e.b.x+5)
  return conductor||g.bodies.some(b=>near(p.x,b.x,21)&&near(p.y,b.y+CONFIG.wreckHeight,1))
}
function pulse(g,x,y){
  g.fields=g.fields.filter(f=>f.x!==x)
  g.fields.push({x,end:g.time+CONFIG.discharge})
  g.event('activate',x,y)
  g.say('脉冲释放  /  供电与扫描干扰 '+CONFIG.discharge+' s')
}
function powered(g,id){
  if(id==='both')return g.flags.link&&weighted(g,'L')&&weighted(g,'R')
  return id==='A'?weighted(g,id):!!g.flags[id]
}
function machinery(g,dt){
  g.fields=g.fields.filter(f=>f.end>g.time)
  g.lift=33+33*Math.sin(g.time*1.9)
  g.slots=socketsAt(g.time)
  g.walls=blocks.map(([a,b,h])=>[a,b,0,h])
  gates.forEach(([x,id,gap],i)=>{
    const close=near(g.p.x,x+44,56)||g.wave&&near(g.wave.x,x+44,54)
    const dest=powered(g,id)?1:close?g.doors[i]:0
    g.doors[i]=approach(g.doors[i],dest,dt*1.46)
    g.walls.push([x,x+88,gap+g.doors[i]*195,450])
  })
}
function interact(g,dt,input,taps){
  const u=g.wave||g.p
  if(!g.wave&&!g.flags.laser&&near(u.x,6810,27)&&u.y<30&&input.has('KeyE')){
    g.auth+=dt
    if(g.auth>=beam.hold){
      g.flags.laser=true
      g.event('activate',6810,24)
    }
  }else g.auth=0
  if(!taps.has('KeyE'))return
  if(!g.wave){
    if(near(u.x,CONFIG.terminal,36)&&u.y<30){
      g.terminal=.001;u.vx=0
      g.event('activate',u.x,20)
    }
    return
  }
  const destination=stationTarget(g)
  if(destination)return g.relay(destination)
  const device=signalDevice(g)
  if(!device)return
  const [x,y,id]=device
  if(id==='record'){
    const i=records.findIndex(([a])=>a===x)
    g.found.add(i)
    g.say('回声 0'+(i+1)+'  /  '+records[i][2]+'  ·  Tab 查看记录',2.4)
    g.event('activate',x,y)
    return
  }
  if(id==='coil')return pulse(g,x,y)
  for(const [x,y,key] of nodes){
    if(id!==key)continue
    const required=key==='link'?'L':key==='C'?'C':null
    if(required&&!weighted(g,required))return g.say('供电中断  /  踏板未受压')
    g.flags[key]=true
    g.event('activate',x,y)
    g.say(key==='link'?'载体已接入  /  沿原路返回分岔向右':'闸门已解锁  /  Q 召回')
    return
  }
  for(const [x,id] of g.backup?[g.backup,...hosts]:hosts){
    if(x!==device[0]||id!==device[2])continue
    if(id==='D'&&!g.flags.C)return g.say('先恢复外层供电')
    if(id==='final'&&(!g.flags.link||!weighted(g,'L')))return g.say('接管失败  /  检查天线和 A 板')
    g.transfer(x,id)
    return
  }
}


function stationTarget(g){
  if(!g.wave||g.destroyed||g.wave.y!==busY)return null
  return stations.find(s=>s.x===g.wave.x&&g.visited.has(s.x)&&!near(s.x,g.p.x,40))
}
// 交互与提示共享节点判定，不能在相邻电线隔空操作。
function signalDevice(g){
  const w=g.wave
  if(!w)return null
  if(!g.destroyed){
    for(const [x,y] of coils)if(near(w.x,x,12)&&near(w.y,y,12))return [x,y,'coil']
    for(const [x,y] of records)if(near(w.x,x,12)&&near(w.y,y,12))return [x,y,'record']
    for(const n of nodes)if(n[2]!=='laser'&&near(w.x,n[0],18)&&near(w.y,n[1],18))return n
  }
  for(const [x,id] of g.backup?[g.backup,...hosts]:hosts)
    if(!g.used[id]&&near(w.x,x,16)&&near(w.y,9,12))return [x,9,id]
  return null
}

