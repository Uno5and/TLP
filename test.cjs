// node test.cjs，输入回放按 120 Hz 固定步长，不依赖渲染器。
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const scripts=Array.from(fs.readFileSync(__dirname+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g),m=>m[1])
const src=scripts.slice(0,scripts.indexOf('game.js')+1).map(f=>fs.readFileSync(__dirname+'/'+f,'utf8')).join('\n')
const [Protocol,c,cables]=vm.runInNewContext(src+';[Protocol,CONFIG,cables]')
const explore=process.argv.includes('--explore')
const events=[],inputs=[]
let g=new Protocol(type=>events.push(type))
function hold(keys,n=1,until=()=>false){
  const set=new Set(keys.split(' ').filter(Boolean).map(k=>k.length===1?'Key'+k:k))
  let frames=0
  for(;frames<n&&!until();frames++){
    const before=g.wave&&[g.wave.x,g.wave.y]
    g.step(1/120,set,frames===0?set:new Set())
    if(g.wave){
      const {x,y}=g.wave
      assert.ok(cables.some(({a,b})=>x>=Math.min(a.x,b.x)&&x<=Math.max(a.x,b.x)&&
        y>=Math.min(a.y,b.y)&&y<=Math.max(a.y,b.y)),'波离开电磁线路')
      if(before)assert.ok(x===before[0]||y===before[1],'波斜向穿越了拐角')
    }
  }
  if(frames)inputs.push([[...set],frames])
}
function go(x,k='D'){
  hold(k,800,()=>g.focus.x>=x||g.dead||g.ride)
  assert.ok(g.focus.x>=x,'无法抵达 '+x+'，实际位置 '+g.focus.x)
}
function launch(wait,slot,run=false){
  hold('',wait)
  hold(run?'D':'D Space',260,()=>g.dead||g.p.slot===slot)
  assert.equal(g.p.slot,slot)
}
function exitRail(wait,x){
  if(explore&&g.slots[g.p.slot]?.type==='wheel'){
    hold('',960,()=>{const a=g.slots[g.p.slot].a;return Math.cos(a)>.62&&Math.sin(a)>.72})
  }else hold('',wait)
  hold('D Space',260,()=>g.dead||g.p.x>=x)
  assert.ok(!g.dead&&g.p.x>=x)
}
// 01 开门、升降台、压板、绕行、接管

go(213);go(338,'D Space')
hold('',30)
go(535,'D Q');hold('W',50);hold('E');hold('Q')
go(741)
hold('D',520,()=>g.p.x>=890);hold('',30)
go(1170,'D Q');hold('W',64);hold('E');hold('Q')
if(explore){
  // 回到苏醒室，利用机体导通触点，然后经地下干线返回。
  go(1300);hold('',28)
  hold('Q S',55);hold('A',180);hold('E')
  assert.equal(g.p.x,140)
  go(200);hold('',32)
  hold('Q D',45);hold('W',85);hold('E');hold('Q')
  assert.ok(g.found.has(0))
  hold('A',60);hold('',22)
  hold('Q S',55);hold('D',180);hold('E')
  assert.equal(g.p.x,1310)
}
go(1400);hold('',25);go(1590,'D Q');hold('W',54);go(1690);hold('S',53);hold('E');hold('',160)
go(1880);go(2110,'D ShiftLeft');go(2910);assert.equal(g.p.slot,0)
if(explore){
  hold('Q W',65);hold('D',70);hold('W',8);hold('E');hold('Q')
  assert.ok(g.found.has(1))
  // 让横轨回到同一相位。
  hold('',Math.round((30.77+2*c.railPeriod-g.time)*120))
}
hold('D Space',110);go(3200)

// 02 升降槽 → 横轨，随后两组巨轮
go(3285);hold('',40)
launch(648,1,true);launch(492,2);exitRail(336,3940)
go(4110);hold('',40)
launch(540,explore?5:6,true);exitRail(432,4460)
go(4650);hold('',40)
launch(explore?((Math.round((64.77-g.time)*120)%696)+696)%696:480,7,true);launch(372,8);launch(468,explore?11:9);exitRail(264,5480)
// 03 留尸、搭阶梯、遮光、双压力锁与握手

if(explore){
  go(5790);hold('',25)
  hold('Q D',90);hold('W',70);hold('E');hold('Q')
  go(6130)
  walkUpperRoute()
  hold('Q')
}else{
go(5788);hold('',30);hold('R');hold('',135)
go(6351);hold('R');hold('',135)
go(6351);hold('Space',100);hold('R');hold('',135)
go(6351);hold('Space',100);hold('D Space',130);go(6733)
hold('D Space',94);hold('R');hold('',135)
go(6799);hold('E',168)
}
go(7230);hold('',30)
go(7495,'D Q');hold('W',63);hold('E');hold('S',67);go(7580);hold('E');hold('',160)
go(7690);hold('',30)
if(explore){
  hold('Q W',70);hold('D',60);hold('E');hold('Q')
}else{
  hold('R');hold('',135)
}
go(8150);hold('E');hold('',980)

assert.equal(g.terminal,c.handshakeSeconds)
assert.equal(events.filter(e=>e==='checkpoint').length,12)
assert.equal(g.logs.filter(s=>s==='DISCONNECTED').length,2)
if(explore){
  assert.equal(g.logs.filter(s=>s==='DESTROYED').length,0)
  assert.equal(g.found.size,3)
}else assert.equal(g.serial,8)
assert.ok(g.flags.B&&g.flags.C&&g.flags.laser&&g.flags.link)
if(process.argv.includes('--trace')){console.log(JSON.stringify(inputs));return}
else console.log('13 个空间完成，载体 '+g.serial+' 完成握手。')

function walkUpperRoute(){
  go(6220);hold('',30)
  hold('Q W',65);hold('E');hold('Q')
  go(6290)
  hold('Space D',96)
  assert.equal(g.p.y,99)
  go(6445);hold('D Space',70)
  assert.equal(g.p.y,121)
  go(6535);hold('D Space',70)
  assert.equal(g.p.y,137)
  hold('',25)
  hold('Q D',120);hold('S',45);hold('E')
  assert.ok(g.fields.some(f=>f.x===6740))
  hold('Q');go(6800);hold('E',165)
  assert.ok(g.flags.laser)
  go(6840);hold('',26)
  hold('Q D',60);hold('W',96);hold('E')
  assert.equal(g.found.size,3)
}
// 接入前验证，直线上垂直输入不能生效。斜向输入也不能切角。
g=new Protocol()
hold('D',240)
assert.equal(g.p.x,246)
hold('Q')
assert.equal(g.wave,null)
g.check=1;g.spawn()
hold('Q D',57)
assert.equal(g.wave.y,9)
assert.ok(g.wave.x>370&&g.wave.x<458)
const anchor=g.wave.x
hold('W',60)
assert.equal(g.wave.x,anchor)
assert.equal(g.wave.y,9)
hold('D W',65)
assert.equal(g.wave.y,9)
hold('Q')
assert.ok(!g.wave&&g.p.x===331)
// 未曾到访的中继点不可达。正常到访 01-D 后可双向折返。
g=new Protocol()
hold('S Q',60);hold('D',100)
assert.equal(g.wave.x,140)
hold('Q')
g.check=3;g.spawn()
hold('S Q',60);hold('A',210);hold('E')
assert.equal(g.p.x,140)
assert.ok(!g.wave)
// 身体和遗骸均可接通断口，获取第一段回声。
hold('D Q',90);hold('W',90)
assert.equal(g.wave.x,209)
assert.equal(g.wave.y,9)
hold('Q');go(200);hold('',30);hold('R');hold('',140)
hold('Q D',90);hold('W',90);hold('E')
assert.ok(g.found.has(0))
hold('Q');hold('S Q',60);hold('D',205);hold('E')
assert.equal(g.p.x,1310)
assert.ok(g.found.has(0))
// 绕经下层供电，不使用压力板。
g.check=2;g.spawn();go(855);hold('',30)
hold('Q D',50);hold('S',35);hold('D',46);hold('E')
assert.equal(g.fields.length,1)
hold('W',40);hold('D',160);hold('W',68);hold('E')
assert.ok(g.flags.C)
hold('Q')
// 固定槽既能藏身，也能读取回声和干扰巡逻机。
g.check=5;g.spawn()
go(2910)
hold('Q W',65);hold('D',74);hold('W',10);hold('E')
assert.ok(g.found.has(1))
hold('S',10);hold('A',120);hold('E')
assert.ok(g.enemies[0].off)
hold('Q')
assert.ok(g.ride)
hold('',1000)
assert.ok(!g.enemies[0].off&&g.ride)
// 以脉冲代替残骸，完成 03-A 的压力门。
g.check=9;g.spawn();go(5790);hold('',25)
hold('Q D',90);hold('W',70);hold('E');hold('Q')
go(6130)
assert.ok(g.p.x>=6130)
walkUpperRoute()
// 流体阻力、高速反弹和高处坠落
g=new Protocol();g.check=4;g.spawn()
hold('D',240,()=>g.p.inertia>0)
assert.ok(g.p.vx<0&&g.p.vy>0)
g.spawn()
hold('D ShiftLeft',400,()=>g.p.wet===0)
assert.equal(g.p.vx,c.dragSpeed)
g.spawn()
Object.assign(g.p,{x:2460,y:93,ground:false})
hold('',120,()=>g.p.inertia>0)
assert.ok(g.p.vy>300)
// 原载体被击毁时，意识会在限时结束后重生
g=new Protocol();g.p.x=6810
hold('Q',110)
assert.ok(g.destroyed&&g.emergency>0)
hold('',800)
assert.ok(!g.destroyed&&g.serial===2)
for(let i=0;i<c.wreckLimit+2;i++){hold('R');hold('',130)}
assert.equal(g.bodies.length,c.wreckLimit)
g.reset()
assert.equal(g.bodies.length,0)


// 低位扫描摧毁原身体后，限时内可接管应急载体。
g=new Protocol();g.check=11;g.spawn();g.p.x=6810
hold('Q',95)
assert.ok(g.backup)
hold('A',78);hold('E')
assert.equal(g.p.x,6690)
assert.ok(!g.wave&&!g.destroyed&&g.serial===2&&g.logs.length===1)
// 门前断电时拒绝接通，普通巡逻扫描不能摧毁拟态。
g=new Protocol();g.check=2;g.spawn()
hold('D Q',217);hold('W',63);hold('E')
assert.ok(!g.flags.C)
g=new Protocol();g.check=6;g.spawn();g.p.slot=2
hold('',960)
assert.ok(g.ride&&!g.destroyed&&g.p.scan===0)
if(!process.argv.includes('--trace'))console.log('信号限制、流体冲击、应急接管、供电条件、残骸上限及拟态免检通过。')
