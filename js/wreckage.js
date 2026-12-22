function addWreck(g){
  const p=g.p
  g.bodies.push({x:p.x,y:p.y,vy:Math.min(0,p.vy),life:g.time})
  if(g.bodies.length>CONFIG.wreckLimit)g.bodies.shift()
}
function support(g,p,oldY,body=false){
  let floor=0
  for(const [a,b,h] of blocks)
    if(p.x+9>a&&p.x-9<b&&oldY>=h-.01)floor=Math.max(floor,h)
  for(const [a,b,h] of catwalks){
    if(p.x+8>a&&p.x-8<b&&oldY>=h-.01&&p.vy<=0)floor=Math.max(floor,h)
  }
  if(near(p.x,686,58)&&(oldY>=g.lift-1||p.onLift))floor=Math.max(floor,g.lift)
  for(const b of g.bodies){
    const top=b.y+CONFIG.wreckHeight
    if(b!==p&&near(b.x,p.x,21)&&oldY>=top-.01)floor=Math.max(floor,top)
  }
  p.onLift=floor===g.lift&&p.y<=floor+1
  if(p.y<=floor||p.onLift){
    p.y=floor;p.vy=0
    if(!body)p.ground=true
  }else p.ground=false
}
function wreckPhysics(g,dt){
  for(const b of g.bodies){
    const prev=b.y
    b.vy-=CONFIG.gravity*dt
    const submerged=fluids.some(([a,r])=>b.x>=a&&b.x<=r&&b.y<19)
    if(submerged)b.vy=Math.max(b.vy,-8)
    b.y+=b.vy*dt
    support(g,b,prev,true)
    // 下降的闸柱将废机身推离门底。
    for(const [x,,gap] of gates){
      if(!gap&&near(b.x,x+44,44)&&g.walls.some(([a,,lo])=>a===x&&lo<b.y+CONFIG.wreckHeight))
        b.x=b.x<x+44?x-14:x+102
    }
  }
}

