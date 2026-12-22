const $=id=>document.getElementById(id)
const num=n=>String(n).padStart(2,'0')
$('max').textContent='/ '+num(CONFIG.wreckLimit)
let prevMode='',prevBeat=-1
function hud(game,pos){
  const g=game,p=g.p
  const field=g.fields.at(-1)
  $('charge').hidden=!field||!!g.terminal
  if(field)$('charge').textContent='脉冲  '+Math.max(0,field.end-g.time).toFixed(1)+' s'
  $('zone').textContent='ZONE '+num(g.zone+1)+'-'+rooms[g.room][2]
  $('location').textContent=['外层壳体','流变熔炉','前哨残骸区'][g.zone]+' · '+rooms[g.room][3]
  $('serial').textContent=g.wave?'SIGNAL '+g.signal+'%':'CARRIER '+idText(g.serial)
  $('vertical').hidden=!g.wave&&!g.ride
  $('action').textContent=g.wave?'召回':'离体'
  $('jump').textContent=g.ride?'弹射':'跳跃'
  $('count').textContent=num(g.bodies.length)
  const mode=g.wave?'WAVE':g.ride?'MIMIC':'PARTICLE'
  if(mode!==prevMode){
    $('motion').innerHTML=g.wave?'<kbd>W</kbd><kbd>S</kbd> 转向':'<kbd>Space</kbd> '+(g.ride?'弹射':'跳跃')
    $('mode').textContent=g.wave?'电磁波':g.ride?'凹槽拟态':'粒子形态'
    $('english').textContent=mode
    $('cube').setAttribute('d',g.ride&&!g.wave?'M7 12v18h28V12M12 18h18v6H12z':g.wave?'M5 21q4 0 6-7t5 7 5 0 5 0 5 7 6-7':'M21 7l13 7v14l-13 7-13-7V14zM8 14l13 7 13-7m-13 7v14')
    prevMode=mode
  }
  let hint=g.hint()
  if(hint&&matchMedia('(pointer:coarse), (max-width:760px)').matches){
    hint=hint.replace('[Q] ','').replace('[R] ','').replace('[E] ','')
      .replace('[Shift] ','').replaceAll('Shift','缓行').replaceAll('Tab','地图').replaceAll('S +','▼ +').replaceAll('D ','▶ ').replaceAll('Space','跳跃').replaceAll('W / S','▲ / ▼').replaceAll('Q ','离体 / 召回 ').replaceAll('E ','交互 ').replaceAll('按 Q','按离体').replaceAll('按 E','按交互').replaceAll(' R',' 重生')
  }
  $('hint').hidden=!hint||g.terminal>0
  if(hint){
    $('hint').textContent=hint
    $('hint').style.left=clamp(pos.x*100,innerWidth<600?50:24,76)+'%'
    $('hint').style.top=(pos.y<.45?65:clamp(pos.y*100-19,25,54))+'%'
  }
  if(g.terminal){
    const progress=g.terminal/CONFIG.handshakeSeconds,done=progress>=1
    $('handshake').hidden=false
    $('progress').style.width=progress*100+'%'
    $('result').textContent=done?'THE LAST PROTOCOL — ACCESS GRANTED':'HANDSHAKE PROTOCOL'
    $('message').textContent=done?'最终协议已确认，核心区入口已解锁':'正在验证握手协议  '+Math.floor(progress*100)+'%'
    $('again').hidden=!done
    const history=[...g.logs,'ACTIVE']
    const n=Math.ceil(history.length*clamp(progress*1.36,0,1))
    $('history').textContent=done?'CONSCIOUSNESS VERIFIED   /   CARRIER '+idText(g.serial):
      history.slice(Math.max(0,n-4),n).map((v,i)=>'CARRIER '+idText(Math.max(0,n-4)+i+1)+'     '+v).join('\n')
    if(done&&g.found.size===records.length)$('history').textContent='回声已复原   /   所有载体均可自由断开'
    const beat=Math.floor(8*progress)
    if(beat!==prevBeat){
      tone(420+beat*65,440+beat*65,.22)
      if(done)[440,660,880].forEach((f,i)=>tone(f,f,1.4,'sine',i*.18))
      prevBeat=beat
    }
  }
}


function drawAtlas(g){
  const routes=$('routes'),echoes=$('echoes')
  routes.replaceChildren()
  const current=stationTarget(g)?.room??g.room
  const select=i=>{
    for(const btn of routes.querySelectorAll('button'))btn.setAttribute('aria-pressed',String(+btn.dataset.room===i))
    drawDiagram(g,i)
  }
  for(let z=0;z<3;z++){
    const row=document.createElement('div')
    const label=document.createElement('b')
    label.textContent=['01  外层壳体','02  流变熔炉','03  前哨残骸'][z]
    row.append(label)
    rooms.forEach(([,zone,tag,name],i)=>{
      if(zone!==z)return
      const cell=document.createElement('button')
      cell.disabled=!g.seen.has(i)
      cell.dataset.room=i
      cell.onclick=()=>select(i)
      const hub=stations.some(s=>s.room===i&&g.visited.has(s.x))
      cell.className=i===g.room?'here':hub?'visited':''
      cell.textContent=(hub?'◆ ':g.seen.has(i)?'● ':'◇ ')+tag+'\n'+(g.seen.has(i)?name:'···')
      row.append(cell)
    })
    routes.append(row)
  }
  select(current)
  echoes.replaceChildren()
  records.forEach(([, ,place,note],i)=>{
    const entry=document.createElement('p')
    entry.textContent='0'+(i+1)+'  '+place+'   /   '+(g.found.has(i)?note:'信号未复原')
    if(g.found.has(i))entry.className='recovered'
    echoes.append(entry)
  })
}

// 示意图按房间的实际坐标绘制。保留跨房间的半段导线，便于观察相邻通路。
function drawDiagram(g,i){
  const [x,z,tag,name]=rooms[i],left=x-22,right=rooms[i+1]?.[0]??CONFIG.end
  $('diagramTitle').textContent='0'+(z+1)+'-'+tag+'  /  '+name
  const ctx=$('diagram').getContext('2d')
  const X=x=>Math.round(12+596*(x-left)/(right-left))
  const Y=y=>Math.round(83-.4*y)
  const dot=(x,y,col,size=4)=>{
    ctx.fillStyle=col
    ctx.fillRect(X(x)-size/2,Y(y)-size/2,size,size)
  }
  ctx.fillStyle='#07111b';ctx.fillRect(0,0,620,112)
  ctx.fillStyle='#102632'
  for(let y=4;y<112;y+=10)for(let x=4;x<620;x+=10)ctx.fillRect(x,y,2,2)
  for(const [a,b,h] of [...blocks,...catwalks]){
    ctx.fillStyle='#384757'
    ctx.fillRect(X(a),Y(h),X(b)-X(a),3)
  }
  for(const e of cables){
    const {a,b}=e
    if(Math.max(a.x,b.x)<left||Math.min(a.x,b.x)>right)continue
    const enabled=live(g,e),trunk=e.kind==='bus'||e.kind==='tap'
    const color=trunk?enabled?'#779fff':'#405878':enabled?'#58e2e5':'#eea34a'
    ctx.strokeStyle=color
    ctx.setLineDash(enabled?[]:[4,4])
    ctx.lineWidth=e.kind==='port'?5:2
    ctx.beginPath();ctx.moveTo(X(a.x),Y(a.y));ctx.lineTo(X(b.x),Y(b.y));ctx.stroke()
    dot(a.x,a.y,color,6);dot(b.x,b.y,color,6)
  }
  ctx.setLineDash([])
  for(const [x,y] of coils){
    ctx.lineWidth=3;ctx.strokeStyle='#ffb44b';ctx.fillStyle='#0a141a'
    ctx.beginPath();ctx.arc(X(x),Y(y),6,0,Math.PI*2);ctx.fill();ctx.stroke()
  }
  for(const [x,y,key] of nodes)dot(x,y,g.flags[key]?'#5bd7dc':'#f9d07a',9)
  records.forEach(([x,y],n)=>dot(x,y,g.found.has(n)?'#c2edff':'#d582ff',10))
  if(g.focus.x>=left&&g.focus.x<=right){
    dot(g.focus.x,g.focus.y+3,'#122231',12)
    dot(g.focus.x,g.focus.y+3,'#fff',8)
  }
}
