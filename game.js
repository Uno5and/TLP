// CONFIG 在 js/config.js 顶部。Protocol 只处理模拟状态，渲染与输入独立。
class Protocol {
  constructor(event=()=>{}){
    this.event=event
    this.time=0;this.terminal=0;this.auth=0
    this.check=0;this.serial=1;this.logs=[]
    this.clues=new Set()
    this.fields=[];this.found=new Set();this.visited=new Set([140]);this.seen=new Set([0])
    this.flags={};this.used={};this.bodies=[]
    this.doors=gates.map(()=>0)
    this.enemies=guards.map(def=>({def,alert:0,chase:0}))
    this.spawn()
    machinery(this,0)
    updateGuards(this,0)
  }
  get backup(){
    if(!this.emergency)return null
    const x=({5:2800,6:3280,7:4100,8:4650,11:6690,12:7750})[this.check]
    return x?[x,'backup']:null
  }
  get focus(){return this.wave||this.p}
  get zone(){return rooms[this.room][1]}
  get room(){return Math.max(0,rooms.findLastIndex(([x])=>x<=this.p.x+1))}
  get jammed(){return this.wave&&this.wave.x>jammer[0]&&this.wave.x<jammer[1]&&this.wave.y===9}
  get signal(){if(this.wave?.y===busY||this.wave?.edge?.kind==='tap')return 100;return Math.max(0,Math.round(100*(1-dist(this.focus,this.p)/CONFIG.signalRange)))}
  get ride(){return this.p.slot>=0}
  spawn(){
    const x=this.check===3&&this.used.D?1690:this.check===12&&this.used.final?7580:rooms[this.check][0]
    this.p=carrier(x)
    this.wave=null
    this.migration=null
    this.emergency=this.dead=this.ttl=this.auth=0
    this.destroyed=false
    this.roomStart=this.time
    this.event('spawn',x,9)
  }
  reset(){
    if(this.destroyed&&this.logs.length===this.serial)this.serial++
    this.bodies=[]
    this.fields=[]
    if(this.check===12){
      this.used.final=false
      this.flags.link=false
    }
    this.spawn()
  }
  say(message,duration=1.65){this.notice=message;this.ttl=duration}
  transfer(x,id){
    const old=this.p
    if(!this.destroyed){
      addWreck(this)
      this.logs.push('DISCONNECTED')
    }
    if(id!=='backup'){
      this.used[id]=true
      this.check=id==='D'?3:12
    }
    this.serial++
    this.spawn()
    this.event('activate',x,14)
    if(id==='backup')this.p=carrier(x)
    this.migration={x:old.x,y:old.y,time:1.3}
    this.say('载体 '+idText(this.serial)+'  /  接管完成',2.6)
  }
  relay(station){
    if(station.x===7100)this.used.final=false
    this.logs.push('RELAYED')
    this.serial++
    this.check=station.room
    this.spawn()
    this.p=carrier(station.x)
    this.say('中继接管  /  载体 '+idText(this.serial))
    this.event('activate',station.x,18)
  }
  kill(force=false){
    if(this.dead||this.terminal)return
    if(!this.destroyed){
      addWreck(this)
      this.logs.push('DESTROYED')
      this.destroyed=true
      this.event('death',this.p.x,this.p.y+12)
      if(this.wave&&!force){this.emergency=CONFIG.emergency;return}
    }
    this.dead=CONFIG.respawn
    this.wave=null
  }
  step(dt,input,taps){
    this.time+=dt
    this.ttl-=dt
    if(this.terminal){
      this.terminal=Math.min(CONFIG.handshakeSeconds,this.terminal+dt)
      return
    }
    machinery(this,dt)
    wreckPhysics(this,dt)
    if(this.dead){
      this.dead-=dt
      if(this.dead<=0){
        this.serial++
        if(this.check===12&&this.used.final&&!weighted(this,'L'))this.reset()
        else this.spawn()
      }
      return
    }
    if(this.migration){
      this.migration.time-=dt
      if(this.migration.time<=0)this.migration=null
      return
    }
    if(taps.has('KeyR'))return this.kill(true)
    if(this.emergency){
      this.emergency-=dt
      if(this.emergency<=0)return this.kill(true)
    }
    for(const s of stations)if(near(this.p.x,s.x,46))this.visited.add(s.x)
    this.seen.add(this.room)
    moveSignal(this,dt,input,taps)
    if(!this.destroyed)physics(this,dt,input,taps)
    if(this.wave&&!this.destroyed&&!this.signal)recall(this,'信号超出范围  /  已召回')
    interact(this,dt,input,taps)
    updateGuards(this,dt)
    if(this.room>this.check&&this.p.ground&&!this.dead&&!this.destroyed){
      this.check=this.room
      this.roomStart=this.time
      this.event('checkpoint',this.p.x,this.p.y)
    }
    if(taps.has('KeyF')){
      this.say(rooms[this.room][this.clues.has(this.room)?5:4],5)
      this.clues.add(this.room)
    }
  }
  hint(){
    const u=this.focus,p=this.p
    if(this.dead)return '信号丢失  /  正在重构'
    if(this.emergency){
      const dx=this.backup?this.backup[0]-u.x:0
      const target=this.backup?(Math.abs(dx)>33?(dx>0?'备用机体 →':'← 备用机体'):u.y>48?'向下靠近机体':'[E] 接管'):'寻找载体'
      return '紧急迁移  /  '+Math.ceil(this.emergency)+' s  /  '+target
    }
    if(this.migration)return '载体 '+idText(this.serial-1)+'  /  已断开连接'
    if(this.ttl>0)return this.notice
    if(!this.wave&&spring(this))return '[Space] 电磁弹射'
    if(this.wave){
      const station=stationTarget(this)
      if(station)return '[E] 中继接管  /  '+(station.x===8110?'协议终端':rooms[station.room][3])
      if(u.y===busY&&u.at)return this.visited.size>1?'左右选择已到访站点':'到访下一站后开放回路'
      const device=signalDevice(this)
      if(device){
        const id=device[2]
        if(id==='record')return '[E] 读取回声'
        if(id==='coil')return '[E] 释放脉冲'
        if(['D','final','backup'].includes(id))return '[E] 接管休眠载体'
        if(!this.flags[id])return '[E] 接通电路'
        return id==='link'?'沿原路返回分岔':'[Q] 召回'
      }
      if(this.jammed)return '电磁干扰'
      if(u.at&&this.room===1)return '方向键  /  沿线路移动'
    }else{
      if(!this.ride&&port(this)&&stations.some(s=>near(s.x,p.x,22))&&this.visited.size>1)
        return '[Q] 接入中继  /  ↓ 进入干线'
      if(this.ride&&this.check<7)return '拟态锁定  /  方向 + Space 弹出'
      if(near(p.x,CONFIG.terminal,36))return '[E] 发起握手协议'
      if(near(p.x,6810,27)&&!this.flags.laser)return '按住 E  /  '+Math.round(this.auth/beam.hold*100)+'%'
      if(!this.ride&&p.x>6200&&p.x<6320&&!charged(this,p.x))return '[Q] 接入  /  ↑ 通往脉冲线圈'
      if(this.room===1&&!this.flags.B)return '[Q] 接入电磁轨'
      if(this.room===4&&p.x<2070)return '[Shift] 缓行'
      if(this.room===9&&near(p.x,5800,26))return '[Q] 接入  /  [R] 留下机体'
    }
    if(this.room===12&&p.x>7920&&p.x<8124)return '前方  /  协议终端'
    if(this.time-this.roomStart<2.4&&this.room>1&&this.room===this.check)return rooms[this.check][4]
    return ''
  }
}
