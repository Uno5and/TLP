// 单位为像素、秒。逻辑坐标 y 向上，地面为 0。
const CONFIG={
  gravity:790,speed:150,walk:49,acceleration:1100,jump:246,width:18,height:30,
  waveSpeed:185,busSpeed:840,coupling:16,turnAssist:10,chargedJump:433,discharge:8,field:225,signalRange:890,emergency:5,interference:.46,
  fluidThreshold:112,dragSpeed:35,bounce:350,captureSpeed:85,magnet:29,
  ejectX:180,ejectY:281,inherit:.58,railPeriod:5.8,wheelSpeed:.82,
  wreckLimit:8,wreckHeight:15,scanTime:.67,respawn:1,handshakeSeconds:8,
  terminal:8160,end:8245
}
const clamp=(x,l,r)=>Math.min(r,Math.max(l,x))
const approach=(v,to,d)=>v+clamp(to-v,-d,d)
const near=(a,b,r)=>Math.abs(a-b)<=r
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const idText=n=>String(n).padStart(3,'0')
const rooms=[],blocks=[],gates=[],plates=[],nodes=[],hosts=[],fluids=[],tracks=[],danger=[],guards=[]

