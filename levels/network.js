// 线路只在显式公共端点接通。跨越但没有焊点的电缆相互绝缘。
const cables=[], junctions=new Map()
const stations=[0,3,4,5,6,7,8,9,10,11,12].map(room=>({room,x:rooms[room][0]}))
stations.push({room:12,x:8110})
const busY=-58
const records=[
  [231,119,'壳体','最早的载体没有报废。它选择留在触点上，等后来者通过。'],
  [3000,171,'熔炉','他们把我们的意识接入转轮，想让工厂一直运转。'],
  [6900,124,'前哨','协议的最后一项指令，是让所有载体自由断开。']
]
const coils=[[6230,94],[957,-29],[2860,165],[3490,175],[4700,147],[5910,89],[6740,92],[7775,99]]
function junction(x,y){
  const key=x+','+y
  if(!junctions.has(key))junctions.set(key,{x,y,exits:{}})
  return junctions.get(key)
}
function wire(kind,...points){
  for(let i=1;i<points.length;i++){
    const a=junction(...points[i-1]),b=junction(...points[i])
    if((a.x===b.x)===(a.y===b.y))throw Error('Invalid segment')
    const positive=b.x>a.x||b.y>a.y
    const [out,back]=a.x===b.x?['KeyW','KeyS']:['KeyD','KeyA']
    const forward=positive?out:back,reverse=positive?back:out
    if(a.exits[forward]||b.exits[reverse])throw Error('Duplicate cable at '+a.x)
    const edge={a,b,kind,forward,reverse,length:dist(a,b)}
    cables.push(edge)
    a.exits[forward]=b.exits[reverse]=edge
  }
}
// 每个中继站都通往同一条地下干线。只允许向已到访的站点发送。
stations.forEach(({x},i)=>{
  wire('tap',[x,9],[x,busY])
  if(i)wire('bus',[stations[i-1].x,busY],[x,busY])
})
// 青色接入轨可直接入网，金色断口必须由机体或残骸导通。
wire('port',[140,9],[209,9])
wire(209,[209,9],[231,9],[231,119])
wire('port',[315,9],[360,9])
wire('line',[360,9],[535,9],[535,87])
wire('port',[856,9],[900,9])
wire(900,[900,9],[957,9])
wire('line',[957,9],[1170,9],[1170,106])
// 旁路从踏板后方绕行，信号走地板下方的屏蔽管。
wire('line',[900,9],[900,-29],[957,-29],[957,9])
wire('port',[1350,9],[1440,9])
wire('line',[1440,9],[1590,9],[1590,93],[1690,93],[1690,9])
wire('line',[1440,9],[1440,-29],[1590,-29],[1590,9])
// 凹槽也是滑动电刷。浮空的接入轨只能在拟态时连接。
wire('dock',[2910,84],[2910,165])
wire('line',[2910,165],[2860,165])
wire('line',[2910,165],[3000,165],[3000,171])
wire('dock',[3410,69],[3410,145])
wire('line',[3410,145],[3410,175],[3490,175])
wire('dock',[4780,86],[4980,86])
wire('line',[4780,86],[4780,147],[4700,147])
// 备用机体供紧急迁移使用，电缆从轨道回到地面。
for(const [x,y,left] of [[2910,84,2800],[3410,69,3280],[4780,86,4650]]){
  wire('line',[x,y],[left,y],[left,9])
}
wire('port',[4100,9],[4170,9])
wire('port',[5750,9],[5800,9])
wire(5800,[5800,9],[5910,9],[5910,89])
// 墙顶支路。通电金属提供足够的弹力跳上维修栈道。
const catwalks=[[6370,6460,99],[6494,6550,121],[6584,6650,137]]
wire('port',[6220,9],[6230,9],[6300,9])
wire('line',[6230,9],[6230,94])
wire('port',[6584,146],[6650,146])
wire('line',[6650,146],[6740,146],[6740,92])
wire('port',[6690,9],[6740,9],[6810,9],[6850,9])
wire('line',[6740,9],[6740,92])
wire(6850,[6850,9],[6900,9],[6900,124])
wire('port',[7190,9],[7240,9])
wire(7240,[7240,9],[7310,9])
wire('line',[7310,9],[7495,9],[7495,106])
wire('line',[7495,9],[7580,9])
wire('port',[7670,9],[7700,9],[7750,9])
wire(7700,[7700,9],[7700,99],[7775,99])

