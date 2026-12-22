function updateGuards(g,dt){
  const p=g.p
  let seen=false
  for(const e of g.enemies){
    const [type,x,y,range,offset]=e.def
    const a=g.time*1.42+offset
    e.x=x+range*Math.sin(a)
    e.y=y+Math.sin(a*1.6)*5
    if(type==='heavy'){
      e.chase=approach(e.chase,e.alert>0?clamp(p.x-x,-86,86):0,75*dt)
      e.x+=e.chase
    }
    e.angle=type==='tower'?Math.sin(a)*.46:Math.sin(a)*.09
    e.spread=type==='heavy' ? .23:.165
    const target=type==='heavy'&&g.wave&&near(g.wave.x,e.x,95)?g.wave:p
    const h=e.y-target.y-10
    e.off=charged(g,e.x)
    e.sees=!e.off&&h>0&&Math.abs(target.x-e.x-e.angle*h)<9+h*e.spread&&
      (target===g.wave||p.slot<0)&&!g.destroyed&&!g.dead
    // 射线与实心台阶和残骸相交时被截断。
    if(e.sees){
      for(const [l,r,t] of [...blocks,...g.bodies.map(b=>[b.x-13,b.x+13,b.y+CONFIG.wreckHeight])]){
        if(t<=target.y+10||t>=e.y)continue
        const u=e.x+(target.x-e.x)*(e.y-t)/h
        if(u>=l&&u<=r){e.sees=false;break}
      }
    }
    e.alert=e.sees?1.4:Math.max(0,e.alert-dt)
    if(e.sees)seen=true
  }
  g.beamEnd=beam.to
  for(const b of g.bodies)if(b.x<beam.from&&b.x>beam.to&&b.y<=beam.y&&b.y+CONFIG.wreckHeight>=beam.y)
    g.beamEnd=Math.max(g.beamEnd,b.x+12)
  const low=!g.flags.laser&&!charged(g,beam.from)&&p.x>g.beamEnd&&p.x<beam.from&&p.y<beam.y
  const was=p.scan
  p.scan=clamp(p.scan+dt*(seen||low?1:-2),0,CONFIG.scanTime)
  if(!was&&p.scan)g.event('alarm',p.x,p.y+15)
  const electric=danger.some(([a,b])=>p.x>a&&p.x<b&&p.y<6)
  if((p.scan>=CONFIG.scanTime||electric)&&!g.dead&&!g.destroyed)g.kill()
}

