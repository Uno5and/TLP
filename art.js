// 像素画的局部坐标从左上角向下，地面在第 260 行。
function createScene(T,canvas) {
  const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false})
  const scene=new T.Scene(),camera=new T.OrthographicCamera(0,640,0,-360,1,2000)
  camera.position.z=100
  scene.background=new T.Color(0x799499)
  scene.fog=new T.FogExp2(0x93afb2,.00128)
  scene.add(new T.HemisphereLight(0xf4ffff,0x697486,1.75))
  const sun=new T.DirectionalLight(0xf0fcff,2)
  sun.position.set(-200,300,330)
  scene.add(sun)
  const lamp=new T.PointLight(0x50eaff,5800,70)
  scene.add(lamp)
  let seed=45173,ctx,viewW,viewH,scroll=0
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const int=(min,max)=>Math.floor(min+rnd()*(max-min+1))
  const pick=arr=>arr[int(0,arr.length-1)]
  const rect=(x,y,w,h,col)=>{
    ctx.fillStyle=col
    ctx.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))
  }
  const line=(x,y,u,v,col,w=1)=>{
    const steps=Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y),1))
    for(let i=0;i<=steps;i++) rect(x+(u-x)*i/steps,y+(v-y)*i/steps,w,w,col)
  }
  function cable(x,y,u,v,sag,col,w=1){
    for(let i=x;i<=u;i++){
      const t=(i-x)/(u-x)
      rect(i,y+(v-y)*t+sag*4*t*(1-t),w,w,col)
    }
  }
  function disk(x,y,r,color){
    for(let i=-r;i<=r;i++){
      const dx=Math.round(Math.sqrt(r*r-i*i))
      rect(x-dx,y+i,dx*2+1,1,color)
    }
  }
  function glow(x,y,r,col,amount=1){
    const g=ctx.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,col);g.addColorStop(1,col+'00')
    ctx.save();ctx.globalAlpha=amount;ctx.globalCompositeOperation='lighter'
    rect(x-r,y-r,r*2,r*2,g);ctx.restore()
  }
  function gradient(y,h,...colors){
    const g=ctx.createLinearGradient(0,y,0,y+h)
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c))
    return g
  }
  function grit(x,y,w,h,n,colors=['#000c1726','#f0ffff14','#08142030'],size=4){
    for(let i=0;i<n;i++){
      const a=int(0,w-1),b=int(0,h-1)
      rect(x+a,y+b,Math.min(w-a,int(1,size)),Math.min(h-b,int(1,Math.ceil(size/2))),pick(colors))
    }
  }
  function texture(w,h,paint){
    const c=document.createElement('canvas')
    c.width=w;c.height=h
    const old=ctx
    ctx=c.getContext('2d')
    ctx.imageSmoothingEnabled=false
    paint(ctx)
    ctx=old
    const map=new T.CanvasTexture(c)
    map.minFilter=map.magFilter=T.NearestFilter
    map.generateMipmaps=false
    map.colorSpace=T.SRGBColorSpace
    return map
  }
  const layers=[]
  function panel(map,x,y,z,rate=1,lit=false){
    const {width:w,height:h}=map.image
    const Mat=lit?T.MeshLambertMaterial:T.MeshBasicMaterial
    const material=new Mat({map,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material)
    mesh.position.set(x+w/2,-y-h/2,z)
    mesh.renderOrder=z
    scene.add(mesh)
    // 大幅背景按相机位置循环，所有副本共享纹理与几何体。
    if(w>850||rate!==1){
      const span=w>850?w:2150
      const next=mesh.clone()
      scene.add(next)
      layers.push({mesh,next,rate,span,x:mesh.position.x,w})
    }
    return mesh
  }
  const ink='#0c161f', steel='#44525a', edge='#819297', amber='#f7a530', light='#ffe6a2', cyan='#6dfbff'
  function girder(x,y,w,h,col){
    rect(x,y,w,3,col);rect(x,y+h-3,w,3,col)
    for(let i=0;i<w-h+2;i+=h){
      line(x+i,y,x+i+h-3,y+h-3,col,2)
      line(x+i,y+h-3,x+i+h-3,y,col,2)
    }
  }
  function fence(x,y,w,h,col){
    for(let i=0;i<w;i+=16) rect(x+i,y-h,2,h,col)
    rect(x,y-h,w,2,col);rect(x,y-h/2,w,1,col)
  }
  function pipe(x,y,w,h,base,shine,vertical=true){
    const band=(a,b,c)=>vertical?rect(x+a,y,b,h,c):rect(x,y+a,w,b,c)
    const d=vertical?w:h
    band(0,d,ink);band(1,d-2,base);band(1,Math.ceil(d/4),shine)
    band(d-3,2,'#00071570')
    for(let i=12;i<(vertical?h:w)-2;i+=39){
      if(vertical){rect(x-1,y+i,w+2,4,ink);rect(x-1,y+i,w+2,2,base)}
      else{rect(x+i,y-1,4,h+2,ink);rect(x+i,y-1,2,h+2,base)}
    }
  }
  function warning(x,y,w,h){
    rect(x,y,w,h,'#151c1e')
    for(let i=0;i<h;i++)for(let j=0;j<w;j++){
      if((i+j)%(h*2)<h) rect(x+j,y+i,1,1,'#df922e')
    }
    grit(x,y,w,h,w*.55,['#20140a85','#ffdb781c'],2)
  }
  function bolt(x,y){
    rect(x,y,3,3,ink);rect(x,y,2,2,'#738086');rect(x,y,2,1,'#a3a7a0')
  }
  function plate(x,y,w,h,color){
    rect(x,y,w,h,ink);rect(x+1,y+1,w-2,h-3,color)
    rect(x+1,y+1,w-2,1,'#d7efe842');rect(x+1,y+1,1,h-3,'#d7efe825')
    grit(x+1,y+1,w-2,h-3,w*h/20)
    for(let a of [x+3,x+w-6]) for(let b of [y+3,y+h-7]) bolt(a,b)
  }
  // 远处的光、积云与工厂群
  const sky=panel(texture(960,620,()=>{
    rect(0,0,960,620,gradient(0,620,'#102335','#36576a','#7b9fAD','#dee1cc','#7296a0','#1a3446'))
    glow(265,247,147,'#ffe2a7',.49)
    disk(266,241,25,'#fffce0')
    for(let i=0;i<220;i++){
      const x=int(0,960),y=int(72,315)
      const col=pick(['#cfe2dd12','#4167740d','#f5fff616','#29455c0b'])
      for(let j=0;j<12;j++) rect(x+int(-25,25),y+int(-5,5),int(8,67),int(1,6),col)
    }
    grit(0,0,960,490,19000,['#a9d9ef0a','#33596c0b'],2)
  }),-40,-145,-850,.055)
  sky.material.fog=false
  function skyline(w,count,col,accent,base){
    for(let i=0;i<count;i++){
      const x=int(-20,w),y=base+int(-88,55),b=int(12,52)
      rect(x,y,b,410-y,col)
      for(let j=0;j<9;j++){
        const u=x+int(0,b-3),h=int(1,33)
        rect(u,y-h,int(1,7),h,col)
        if(j%3===0) rect(u,y-h-7,1,8,col)
      }
      for(let j=0;j<23;j++) rect(x+int(0,b-3),y+int(2,106),2,int(1,12),accent)
      if(i%3===0){
        girder(x,y+14,144,9,col)
        rect(x+132,y-9,3,32,col)
        cable(x,y-16,x+133,y-8,32,col)
      }
    }
  }
  panel(texture(1240,420,()=>{
    skyline(1240,46,'#687f8b','#a2b8b7',245)
    for(let x of [62,177,349,518,682,739,987,1123]){
      const y=int(84,148)
      rect(x,y,15,246,'#5c737c');rect(x-3,y,21,5,'#5c737c')
      for(let j=0;j<50;j++){
        rect(x+j*.85+int(-7,6),y-2-j,int(4,20),int(2,8),'#52697613')
      }
      for(let j=0;j<6;j++)rect(x-2,y+20+j*16,19,3,'#485d66')
      fence(x-3,y,21,6,'#495f6e')
    }
  }),0,0,-605,.19)
  panel(texture(1660,440,()=>{
    skyline(1660,36,'#344b59','#506674',298)
    const supports=[100,355,618,813,1056,1345,1500]
    let lastY
    for(let x of supports){
      const col='#344956',y=int(42,116)
      for(let j=0;j<3;j++){
        rect(x+j*18,y+int(-10,14),14,308,col)
        rect(x+j*18+8,y+14,7,290,'#263d4c')
      }
      for(let j=0;j<10;j++)rect(x-4,y+j*29,57,6,col)
      for(let j=0;j<14;j++)rect(x+int(0,50),y-int(0,43),int(1,3),48,col)
      if(lastY){
        const prev=supports[supports.indexOf(x)-1]
        cable(prev+14,lastY,x+14,y+14,55,col,2)
        cable(prev+14,lastY+1,x+14,y+3,51,col)
      }
      lastY=y
      girder(x-52,y+85,236,13,col)
      rect(x-3,y-1,3,2,'#ff9530')
    }
  }),0,0,-425,.365)
  // 齿轮以离散像素采样齿面、轮辐与轴承
  function gear(r){
    return texture(2*r+2,2*r+2,()=>{
      for(let y=-r;y<=r;y++) for(let x=-r;x<=r;x++){
        const d=Math.hypot(x,y)/r,a=Math.atan2(y,x)
        const tooth=Math.cos(a*26)>.02,arm=Math.abs(Math.sin(4*a))*d<.175
        if(d>1||d>.886&&!tooth||d<.72&&d>.28&&!arm||d<.097) continue
        let color=d>.79||d<.22?'#152935':'#263c44'
        if(d>.85&&d<.875||d>.71&&d<.75||d>.245&&d<.27) color='#0d1d28'
        if(d>.974||d>.88&&d<.89||d>.765&&d<.78||arm&&Math.abs(Math.sin(4*a))*d>.15&&d<.72) color='#43535a'
        if(rnd()<.115) color=pick(['#182932','#4d4945','#372f2a'])
        rect(x+r+1,y+r+1,1,1,color)
      }
    })
  }
  const gears=[ [244,208,102,-244],[561,187,64,-282],[885,145,123,-247],
    [1180,244,90,-183],[1560,180,106,-254],[1930,150,144,-258],[2160,236,80,-222] ]
    .map(([x,y,r,z])=>panel(gear(r),x-r-1,y-r-1,z,.68))
  // 被夕阳照亮的悬尘和断裂的混凝土高架
  panel(texture(2080,398,()=>{
    const seedBefore=seed
    glow(387,246,127,'#ffe5a5',.26)
    glow(1205,263,166,'#54c7dc',.25)
    glow(1770,175,221,'#fb8e54',.34)
    for(const x of [794,1136,1680,2010]){
      ctx.save()
      ctx.translate(x,374)
      ctx.rotate(.24)
      rect(-23,-323,47,323,'#343f45')
      rect(-23,-323,5,323,'#677073')
      for(let i=0;i<28;i++)rect(int(-21,20),-343,int(1,3),37,ink)
      grit(-22,-323,44,323,1260,['#1c202b38','#f4e1c014','#21121530'])
      for(let j=0;j<7;j++)rect(-23,-j*48,47,2,ink)
      for(let j=0;j<5;j++)rect(-23+j*10,-170,10,int(1,42),ink)
      for(let j=0;j<9;j++)line(-22+j*5,-171,-23+j*4,int(-167,-128),ink)
      ctx.restore()
    }
    seed=seedBefore
  }),-135,-67,-164,.6)
  // 近景高架桥与竖向管道
  panel(texture(2530,470,()=>{
    const dark='#182935'
    for(let x=0;x<2530;x+=310){
      girder(x,223,315,19,dark)
      fence(x+4,223,161,11,dark)
      rect(x,243,310,3,dark)
      for(let i=0;i<10;i++) rect(x+int(0,310),244,int(2,11),int(8,32),dark)
      rect(x+8,221,3,2,amber)
      cable(x,238,x+295,232,45,dark,2)
    }
    for(let x of [45,394,701,1030,1570,1850,2270]){
      rect(x,0,37,470,dark)
      pipe(x+3,0,13,446,'#39454d','#525e61')
      pipe(x+21,0,6,446,'#563b30','#88593a')
      rect(x-7,121,53,14,dark)
      rect(x-9,140,61,3,dark)
      girder(x,40,105,17,dark)
      line(x,134,x+69,53,dark,7)
      for(let j=0;j<9;j++)rect(x+int(39,89),53,1,int(10,81),dark)
      cable(x,61,x+112,15,46,dark,2)
      cable(x,68,x+113,19,44,dark)
      rect(x+110,-2,6,25,dark)
    }
  }),0,0,-131,.81)
  const c=CONFIG
  // 断梁与悬索
  panel(texture(2920,500,()=>{
    for(const x of [0,668,1430,2170,2670]){
      const a=x===0?0:x-20
      for(let j=0;j<5;j++) cable(a,93+j*7,a+400,68+j*6,int(43,79),ink,j%2+1)
      for(let j=0;j<4;j++) cable(a,122+j*3,a+144,106+j*4,int(23,46),ink,2)
      rect(a+135,93,3,38,ink)
      for(let j=0;j<7;j++){
        rect(a+133,114+j*5,7,2,ink)
        rect(a+136,115+j*5,1,5,ink)
      }
      rect(a+130,149,12,4,ink);rect(a+132,153,8,2,amber)
      glow(a+136,155,18,'#ff9724',.36)
      rect(a,0,70,350,ink)
      pipe(a+30,0,18,335,'#37414a','#596062')
      pipe(a+60,0,8,335,'#70432b','#ac693c')
      for(let i=0;i<6;i++){
        plate(a-3,i*67,31,65,'#28353b')
        rect(a+24,i*67,52,9,ink)
        rect(a+26,i*67+1,51,2,steel)
      }
      girder(a,110,102,17,ink);line(a+62,165,a+101,118,ink,5)
      girder(a,86,157,13,ink)
      for(let i=0;i<7;i++) rect(a+int(78,136),97,2,int(3,25),ink)
      plate(a+21,225,56,76,'#334047')
      for(let k=0;k<7;k++)rect(a+31,238+k*4,35,2,ink)
      rect(a+51,272,18,3,amber);glow(a+61,273,24,'#ff8a17',.43)
    }
  }),0,-100,-70,.95)
  // 桥面，分离的钢筋与碎石
  panel(texture(2760,190,()=>{
    for(let x=0;x<2740;x+=190){
      fence(x,146,int(65,182),int(17,29),'#25313a')
      if(x%380===0){
        for(let j=0;j<8;j++) line(x+14,150,x+int(1,55),int(87,136),ink,int(1,3))
        for(let i=0;i<60;i++){
          const dx=int(-40,90)
          rect(x+dx,145-rnd()*Math.max(5,41-Math.abs(dx-8)*.54),int(4,17),44,pick([ink,'#26323c','#34424b','#1b252e']))
        }
      }
      for(let j=0;j<110;j++)rect(x+int(0,189),int(140,147),int(2,7),10,pick([ink,steel,'#29383e']))
    }
    for(const x of [206,560,861,1120,1348,1740,1950,2340]){
      rect(x,113,3,34,ink);rect(x-2,111,7,5,ink)
      rect(x,111,3,2,light);glow(x+1,112,13,'#ffa320',.58)
    }
  }),0,113,-42)
  panel(texture(2730,190,()=>{
    rect(0,0,2730,190,'#0c131d')
    for(let x=0;x<2730;x+=152){
      plate(x,39,148,75,'#233039')
      pipe(x,45,152,10,'#533e34','#8a5841',false)
      pipe(x,57,152,6,'#3c4a52','#596568',false)
      pipe(x+107,18,17,101,steel,'#586461')
      for(let i=0;i<3;i++) cable(x-16,32+i*4,x+131,21+i*4,int(26,69),ink,3)
      line(x+5,31,x+68,108,ink,11)
      line(x+6,31,x+69,108,'#394449',2)
      plate(x+3,28,22,78,'#303a41')
      plate(x+51,32,44,14,'#3a4343')
      rect(x+61,36,24,4,ink)
      rect(x+63,37,20,2,amber)
      glow(x+73,39,22,'#ff6a00',.39)
      for(let i=0;i<2;i++){
        const a=x+i*76
        plate(a,7,76,22,'#3b4549')
        grit(a+1,9,72,18,48,['#30130469','#a35a3030','#060d1b40'],6)
        rect(a+10,14,56,8,ink)
        for(let j=0;j<11;j++) rect(a+11+j*5,15,3,7,'#263036')
        if((x/152+i)%3===0) warning(a+9,13,57,8)
      }
    }
    rect(0,0,2730,7,'#19232a')
    for(let x=0;x<2730;x+=38){
      rect(x,0,37,4,'#869599');rect(x,0,37,1,'#d6e2de')
      rect(x+1,4,35,1,'#4a5350')
      grit(x,0,36,5,16,['#17233360','#73350e85'],3)
    }
    rect(0,27,2730,163,gradient(27,110,'#060d1600','#070e18ad','#070d15'))
  }),0,260,-3,1,true)
  function digits(x,y,s,n,color){
    const glyphs=['01110/11011/11011/11011/11011/11011/01110','00110/01110/00110/00110/00110/00110/01111','11110/00011/00011/01110/11000/11000/11111','11110/00011/00011/01110/00011/00011/11110']
    for(let j=0;j<2;j++)glyphs[j?n:0].split('/').forEach((row,k)=>{
      for(let i=0;i<5;i++)if(row[i]==='1')rect(x+(i+j*6)*s,y+k*s,s,s,color)
    })
  }
  // 大型液压闸柱
  const press=n=>texture(118,370,()=>{
    rect(15,0,88,368,ink)
    for(const x of [7,92]) pipe(x,0,17,332,steel,'#727b7a')
    pipe(26,0,18,180,'#624732','#a5794e')
    pipe(49,0,38,190,'#414d52','#798384')
    for(let i=0;i<3;i++)plate(2,45+i*53,113,18,'#31383a')
    for(let i=0;i<3;i++)cable(2,163+i*5,111,117,43+i*5,ink,3)
    plate(11,193,96,141,'#3f4645')
    for(let i=0;i<2;i++){
      const a=9+i*90
      pipe(a,197,10,128,'#784c37','#ae7750')
      plate(a-3,216,16,46,'#303b40')
      plate(a-2,278,14,37,'#39484c')
    }
    plate(21,202,76,112,'#525657')
    for(let i=0;i<100;i++){
      const x=int(22,94)
      rect(x,203,int(1,3),int(3,95),pick(['#201c1a0e','#fd79300d','#040d1720']))
    }
    for(let i=0;i<5;i++) rect(33,213+i*4,51,2,ink)
    rect(30,240,5,1,light);rect(82,240,5,1,light)
    digits(32,246,5,n,'#e7dbc1')
    grit(30,245,57,38,132,['#48352641','#65361b52','#14222e60'],2)
    rect(38,292,42,2,'#292a26');rect(43,298,32,1,'#b7af98')
    for(let i=0;i<130;i++){
      const x=pick([int(22,31),int(86,94)])
      rect(x,int(204,301),int(1,3),int(1,12),pick(['#b0532245','#70290860','#22282c70']))
    }
    plate(6,315,106,23,'#475055')
    warning(13,320,92,11)
    plate(14,338,90,24,'#263238')
    for(const x of [23,81]){
      rect(x-1,344,16,7,ink);rect(x,345,14,4,amber);rect(x,345,14,1,light)
      glow(x+7,346,19,'#ff7407',.52)
    }
    rect(15,360,88,10,ink);rect(19,363,80,2,steel)
    rect(16,368,86,2,cyan)
  })
  const skins=[1,2,3].map(press)
  const doors=gates.map(([x,,gap])=>panel(skins[x<1800?0:2],x-15,260-gap-370,3,1,true))
  for(const [a,b,h] of blocks){
    const w=b-a
    panel(texture(w,h,()=>{
      plate(0,0,w,h,'#36404a')
      if(h>36){
        for(let x=6;x<w-9;x+=19)pipe(x,13,9,h-13,'#6d4d37','#9b7353')
        for(let y=22;y<h;y+=35)plate(0,y,w,10,'#354550')
      }
      warning(3,4,w-6,7)
      rect(0,0,w,2,'#cbdade')
    }),a,260-h,1)
  }
  const wheels=tracks.filter(a=>a[0]==='wheel').map(([,x,y,r])=>{
    const m=panel(gear(r+10),x-r-11,260-y-r-11,-6)
    m.material.color.set(0xc2a888)
    return m
  })
  const coreDoor=panel(texture(67,330,()=>{
    for(let j=0;j<7;j++)plate(3,j*47,61,47,steel)
    rect(4,0,3,330,cyan)
    warning(5,301,57,15)
  }),c.terminal+44,-70,3)
  // 炉区活塞、压力管道和前哨废弃机体
  const pistons=[]
  const ram=texture(61,306,()=>{
    pipe(12,0,37,275,steel,edge)
    plate(0,248,61,58,'#45525c')
    warning(2,289,57,11)
  })
  for(let x=1870;x<5520;x+=395)pistons.push(panel(ram,x,-248,-88))
  const debris=texture(366,66,()=>{
    for(let j=0;j<14;j++){
      const x=int(0,349),y=int(25,53)
      rect(x,y,17,37,ink)
      plate(x-2,y-6,21,14,'#535457')
      rect(x+2,y-3,13,7,ink)
      rect(x+7,y,4,2,'#b23c31')
      glow(x+9,y+1,9,'#cf2406',.49)
      line(x+6,y+10,x-10,y+26,steel,4)
    }
  })
  for(let x of [-235,5560,6040,6470,7080,7430,7790])panel(debris,x,205,-21)
  let fx,map,needsFrame=true
  function resize(){
    const aspect=innerWidth/innerHeight
    viewW=Math.round(aspect>=1.68?Math.min(840,360*aspect):604)
    viewH=Math.round(viewW/aspect)
    if(viewH<316){viewH=316;viewW=Math.round(viewH*aspect)}
    if(viewH>510){viewH=510;viewW=Math.round(viewH*aspect)}
    renderer.setSize(viewW,viewH,false)
    camera.right=viewW
    camera.bottom=-viewH
    camera.updateProjectionMatrix()
    if(fx){fx.geometry.dispose();fx.material.dispose();scene.remove(fx);map.dispose()}
    map=texture(viewW,viewH,()=>{})
    fx=panel(map,0,0,15)
    needsFrame=true
  }
  resize()
  window.addEventListener('resize',resize)
  const dust=Array.from({length:105},()=>[rnd()*860,rnd()*440,rnd()*1.7+.2])
  let ripple=null,sparks=[],trail=[],shake=0,trackedPlayer
  function burst(type,x,y){
    if(type==='impact')ripple={x,y:260-y,life:.36}
    if(type==='alarm')return
    if(type==='impact'||type==='death')shake=type==='impact'?6:4
    const color={impact:'#99fff6',death:'#ff6840',deny:'#ff4840',jump:'#dce9e6'}[type]||cyan
    for(let i=0;i<(type==='jump'?6:24);i++)
      sparks.push({x,y,vx:int(-105,105),vy:int(8,139),life:rnd()*.54+.13,color})
  }
  // 粒子机体逐像素分件绘制，脚、手臂及天线随速度摆动。
  function bot(x,y,f,t,run,air){
    ctx.save()
    ctx.translate(Math.round(x),Math.round(y));ctx.scale(f,1)
    const white='#f6f8e9',gray='#9fb3bc',black='#081522'
    const stride=run?Math.round(Math.sin(t*20)*3):0
    for(const j of [-1,1]){
      const dx=j*(4+stride),lift=air?(j===1?4:1):j*stride>0?2:0
      rect(dx-2,-9-lift,5,8,black)
      rect(dx-3,-5-lift,7,5,black)
      rect(dx-2,-5-lift,5,3,gray)
      rect(dx-1,-5-lift,4,1,white)
    }
    ctx.translate(0,run?Math.abs(stride)>.9?-1:0:Math.round(Math.sin(t*3)*.55))
    rect(-10,-16,7,10,black);rect(-9,-15,4,7,gray)
    rect(-10,-13,2,4,amber)
    rect(-6,-17,13,11,black)
    rect(-3,-14,9,6,gray);rect(-2,-14,7,4,white)
    rect(2,-13,3,2,black);rect(3,-13,1,1,cyan)
    rect(-8-stride,-14,6,8,black)
    rect(-7-stride,-14,4,5,white);rect(-7-stride,-10,4,2,gray)
    rect(-7,-18,14,3,'#df6124')
    rect(-8,-18,13,1,'#ffbd56')
    for(let i=0;i<11;i++)rect(-8-i,-18+Math.sin(t*7-i*.55)+(run?0:i/4),1,3,i<7?'#f47c28':'#dc5623')
    rect(-6,-34,2,6,black);rect(-7,-35,4,3,black)
    rect(-6,-35,2,2,light);glow(-5,-34,6,'#ffaf21',.7)
    rect(-8,-31,16,14,black);rect(-10,-29,21,10,black)
    rect(-7,-30,14,12,white);rect(-9,-28,18,8,white)
    rect(-9,-23,3,4,gray);rect(-6,-19,13,1,gray)
    rect(-4,-28,12,1,gray);rect(-4,-27,14,7,'#0c2330')
    rect(-2,-28,10,9,black)
    rect(-1,-26,3,5,cyan);rect(6,-26,2,5,cyan)
    rect(-1,-26,2,4,'#edffff');rect(6,-26,1,4,'#edffff')
    glow(3,-24,9,'#00dfff',.3)
    rect(-10,-26,4,6,black);rect(-9,-25,3,4,gray)
    ctx.restore()
  }

  function chevron(x,y,col,angle=0){
    ctx.save();ctx.translate(x,y);ctx.rotate(angle)
    line(-3,-5,2,0,col,2);line(2,0,-3,5,col,2)
    ctx.restore()
  }
  function diamond(x,y,col){
    for(let j=0;j<4;j++){
      const a=j*Math.PI/2
      line(x+Math.sin(a)*6,y+Math.cos(a)*6,x+Math.cos(a)*6,y-Math.sin(a)*6,col,2)
    }
    rect(x-1,y-1,4,4,light)
  }
  // 线路的画面和碰撞共用同一张图。移动光点在断口处停止。
  function drawNetwork(g,visible,left,t){
    const w=g.wave,blue='#779fff',violet='#dfa0ff'
    const showBus=w&&(w.y===busY||w.edge?.kind==='tap')
    const tone=e=>e.kind==='bus'||e.kind==='tap'?blue:live(g,e)?cyan:amber
    for(const e of cables){
      const {a,b,kind}=e
      const trunk=kind==='bus'
      if(trunk&&!showBus)continue
      if(!visible((a.x+b.x)/2,Math.abs(a.x-b.x)/2+20))continue
      const on=live(g,e),col=tone(e),pad=kind==='port'||kind==='dock'
      const v=a.x===b.x,thick=pad?7:5
      if(kind==='port'&&charged(g,(a.x+b.x)/2)){
        for(let x=a.x+9;x<b.x;x+=20)chevron(x,244-a.y+Math.sin(t*7)*2,light,-Math.PI/2)
      }
      const x=Math.max(left-2,Math.min(a.x,b.x)),y=260-Math.max(a.y,b.y)
      const len=v?e.length:Math.min(left+viewW+2,Math.max(a.x,b.x))-x
      if(len<0)continue
      const band=(off,width,color,pos=0,size=len)=>v?rect(x+off,y+pos,width,size,color):rect(x+pos,y+off,size,width,color)
      if(kind==='tap'&&!showBus){
        rect(x-2,y+2,5,18,ink)
        rect(x-1,y+2,2,19,blue)
        chevron(x,y+19,blue,Math.PI/2)
        continue
      }
      band(-Math.floor(thick/2),thick,'#091929de')
      band(-1,3,on?(kind==='tap'||trunk?'#324a91':'#146375'):'#623b23')
      if(on){
        band(0,1,w||pad?col:'#58cacc')
        const dir=v?Math.sign(a.y-b.y):Math.sign(b.x-a.x)
        for(let i=(t*36*dir%22+22)%22;i<len;i+=22)band(-1,2,'#dbffff',i,Math.min(4,len-i))
        if(pad)for(let i=0;i<len;i+=9)band(3,1,cyan,i,3)
      }else{
        for(let i=0;i<len;i+=8)band(0,1,trunk?'#708399':amber,i,3)
      }
    }
    for(const j of junctions.values()){
      if(!visible(j.x)||j.y===busY&&!showBus)continue
      const {x}=j,y=260-j.y
      const exits=Object.values(j.exits)
      const bus=j.y===busY||exits.some(e=>e.kind==='tap')
      const contact=exits.find(e=>e.kind===x)
      const active=contact?live(g,contact):true
      const col=bus?blue:active?cyan:amber
      const r=bus?6:contact?5:3
      rect(x-r-1,y-r-1,r*2+3,r*2+3,ink)
      rect(x-r,y-r,r*2+1,r*2+1,col)
      rect(x-r+1,y-r+1,r*2-1,r*2-1,ink)
      if(bus){
        rect(x-3,y-2,7,1,col);rect(x-3,y+2,7,1,col)
        if(showBus&&j.y===busY){
          const station=stations.find(s=>s.x===x)
          if(station&&g.visited.has(x)){
            ctx.font='bold 10px monospace';ctx.fillStyle=light
            ctx.fillText(x===8110?'END':'0'+(rooms[station.room][1]+1)+rooms[station.room][2],x-9,y+20)
          }
        }
      }else if(!active){
        rect(x-3,y-2,2,5,col);rect(x+2,y-2,2,5,col)
      }else rect(x-1,y-1,3,3,col)
      if(w?.at===j){
        for(const [key,e] of Object.entries(j.exits)){
          const delta={KeyA:[-1,0],KeyD:[1,0],KeyW:[0,-1],KeyS:[0,1]}[key]
          const d=18+2*Math.sin(t*6)
          chevron(x+d*delta[0],y+d*delta[1],live(g,e)?light:amber,Math.atan2(delta[1],delta[0]))
        }
      }
    }
    for(const [x,h] of coils){
      if(!visible(x))continue
      const y=260-h,field=g.fields.find(f=>f.x===x)
      const col=field?cyan:amber
      disk(x,y,11,ink);disk(x,y,9,col);disk(x,y,8,ink)
      for(let k=-4;k<=4;k+=4)rect(x+k-1,y-4,2,9,col)
      glow(x,y,22,field?'#42ffff':'#ff9140',.36)
      if(field){
        const r=(1-(field.end-t)%1)*38
        for(let j=0;j<70;j++)rect(x+r*Math.sin(j*.09),y+r*Math.cos(j*.09),1,1,cyan)
      }
    }
    records.forEach(([x,h],i)=>{
      if(!visible(x))return
      const y=260-h,col=g.found.has(i)?cyan:violet
      rect(x-10,y-10,21,21,ink)
      for(const off of [-5,0,5]){
        const a=off===0?6:3
        rect(x+off-1,y-a,3,2*a+1,col)
      }
      glow(x,y,25,g.found.has(i)?'#41faff':'#d269ff',.49)
    })
  }
  let rise=0
  function render(g,dt,keys){
    const {p,time:t,focus:u}=g
    const pan=g.migration?clamp((g.migration.time-.15)/.73,0,1):0
    const target=u.x-(u.x-(g.migration?.x??u.x))*pan-viewW*(g.wave ? .42:.326)
    if(trackedPlayer!==u){
      if(!g.wave||Math.abs(scroll-target)>viewW*.5)scroll=target
      trackedPlayer=u;trail=[]
    }
    scroll=clamp(approach(scroll,target,dt*(u.y===busY?CONFIG.busSpeed+150:g.migration?810:400)),0,c.end+115-viewW)
    rise=approach(rise,u.y<0?u.y*.9:clamp(u.y-viewH*.36,0,105),dt*240)
    const left=Math.round(scroll+shake*(rnd()-.5)),top=Math.round(260-viewH*.72-rise+shake*(rnd()-.5))
    const visible=(x,d=100)=>x>left-d&&x<left+viewW+d
    shake=Math.max(0,shake-dt*19)
    camera.position.set(left,-top,100)
    for(const l of layers){
      const n=Math.floor((left*l.rate-l.x+l.w/2)/l.span)
      l.mesh.position.x=l.x+Math.round(left*(1-l.rate))+l.span*n
      l.next.position.x=l.mesh.position.x+l.span
    }
    gears.forEach((m,i)=>m.rotation.z=t*(i%2?.029:-.023))
    wheels.forEach(m=>m.rotation.z=-t*c.wheelSpeed)
    pistons.forEach((m,i)=>m.position.y=75+Math.sin(2*t+i)*35)
    doors.forEach((m,i)=>m.position.y=-75+gates[i][2]+g.doors[i]*195)
    const complete=clamp((g.terminal/c.handshakeSeconds-.84)/.16,0,1)
    coreDoor.position.y=-95+180*complete
    lamp.position.set(u.x,u.y-250,22)
    lamp.intensity=g.wave?4100:1350
    fx.position.set(left+viewW/2,-top-viewH/2,15)
    ctx=map.image.getContext('2d')
    ctx.clearRect(0,0,viewW,viewH)
    ctx.save();ctx.translate(-left,-top)
    needsFrame=false
    const pulse=.73+.25*Math.sin(4*t)
    if(g.zone===1)rect(left,top,viewW,viewH,'#021e41a1')
    if(g.zone===2)rect(left,top,viewW,viewH,'#19192391')
    if(g.zone===1){
      for(let vent=2150;vent<5520;vent+=436){
        if(!visible(vent))continue
        for(let k=0;k<34;k++){
          const v=(t*52+k*5)%170
          const x=vent+Math.sin(k*45+t)*v*.22
          rect(x,257-v,3+v*.11,4+v*.05,'#b5f4ff0d')
        }
      }
    }
    for(const [x,y,r] of dust){
      const a=left+((x+t*4*r+8600-left*r*.32)%860),b=(y+44000-t*r*5%440)%440-68
      rect(a,b,r>.95?2:1,1,r>1.6?'#ffb355':'#ffffdd9a')
      if(r>1.6)glow(a,b,6,'#ff8600',.4)
    }
    for(const [x,,tag] of rooms){
      if(!visible(x)||x<600)continue
      const a=x-36
      rect(a-2,198,4,62,ink)
      rect(a-12,188,24,20,ink)
      rect(a-11,189,22,2,amber)
      ctx.font='bold 12px monospace';ctx.fillStyle=light;ctx.fillText(tag,a-3,203)
    }
    if(visible(686)){
      pipe(684,182,7,78,steel,edge)
      const y=260-g.lift
      rect(631,y,111,12,ink);warning(635,y+3,103,6)
      rect(632,y,109,2,cyan)
    }
    for(const [i,[x,id,gap]] of gates.entries()){
      if(!visible(x,155)||g.doors[i]>.05)continue
      if(gap){
        rect(x,260-gap,88,gap,'#0a2f39')
        for(let k=0;k<7;k++)glow(x+3+k*13,252,24,'#0aa1cb',.4)
        for(let k=0;k<18;k++)rect(x+(k*47+t*39)%82,248+k%9,2+k%4,1,cyan)
        for(let j=0;j<3;j++)chevron(x-27+j*9,251,cyan)
        rect(x,260,88,2,cyan)
      }else{
        rect(x,257,88,3,'#fa4732')
      }
      if(!id)for(let j=0;j<2;j++)line(x+30,172+j*24,x+57,196-j*24,amber,3)
    }
    for(const [x,id] of plates){
      if(!visible(x))continue
      const on=weighted(g,id),y=on?259:254
      rect(x-30,y,60,20,ink);warning(x-28,265,56,9)
      rect(x-26,y,52,3,on?cyan:amber)
      if(!on)chevron(x,236+Math.sin(t*4)*3,amber,Math.PI/2)
      if(id==='L'||id==='R'){
        ctx.font='bold 13px monospace';ctx.fillStyle=light
        ctx.fillText(id==='L'?'A':'B',x-4,225)
      }
    }
    for(const [x,h,id] of [...nodes,[c.terminal,73,'end']]){
      if(!visible(x))continue
      const y=260-h,on=g.flags[id]||id==='end',col=on?cyan:amber
      const color=on?'#04faff':'#ff951a'
      pipe(x-7,y+6,14,h-6,'#885431',edge)
      plate(x-21,y-15,42,31,'#454f54')
      rect(x-17,y-10,34,20,ink)
      warning(x-15,y+10,30,4)
      for(let i=0;i<5;i++)rect(x-12+i*5,y-5,4,10,col)
      glow(x,y,29,color,pulse*.56)
      if(!on||id==='end')diamond(x,y-28+Math.sin(t*3)*3,col)
      if(!on&&id!=='laser'){
        for(let i=0;i<h-16;i+=9)rect(x-23,260-i,2,4,'#8deaea')
        chevron(x-23,y+19,cyan,-Math.PI/2)
      }
    }
    if(visible(1607)){
      for(let i=0;i<4;i++)chevron(1590,228-i*16,cyan,-Math.PI/2)
      chevron(1616,161,cyan)
      if(g.jammed){
        rect(left,top,viewW,viewH,'#08223355')
        for(let j=0;j<42;j++)rect(left+rnd()*viewW,top+rnd()*viewH,32,1,'#58fff668')
      }
    }
    for(const [x,id] of g.backup?[g.backup,...hosts]:hosts){
      if(!visible(x)||g.used[id])continue
      plate(x-22,213,44,47,'#293943')
      bot(x,260,1,0,false,false)
      rect(x-4,233,13,7,ink);rect(x-1,236,8,1,amber)
      diamond(x,198+Math.sin(t*3)*2,cyan)
      glow(x,229,38,'#15f2ef',pulse*.29)
    }
    for(const [a,b,type] of fluids){
      if(!visible(a,160))continue
      const hard=p.inertia&&near(p.x,a,80)
      rect(a,242,b-a,20,gradient(242,20,'#6cfaffb0','#136c8fea','#122d53'))
      for(let i=a;i<b;i++){
        const y=242+Math.sin(i*.21+t*4)*1.5
        rect(i,y,1,3,hard?'#ffffff':cyan)
        if(i%5===0)rect(i,259-(i*73+t*19)%16,2,2,'#8eebfc90')
      }
      for(let i=a;i<b;i+=20)glow(i,243,24,'#4fcfff',hard ? .7:.22)
      if(type!=='slow')for(let i=0;i<3;i++)
        chevron(a+14+(type==='slope'?i*7:0),232-i*10,cyan,type==='slope'?-1:-Math.PI/2)
    }
    if(visible(fluidWall.x)){
      rect(fluidWall.x,128,9,66,'#186592')
      for(let i=0;i<66;i++)rect(fluidWall.x+2*Math.sin(t*4+i*.2),128+i,2,1,cyan)
    }
    for(const [a,b] of danger){
      if(!visible(a,b-a))continue
      rect(a,226,b-a,35,gradient(226,35,'#ff000000','#ff292980'))
      warning(a,271,b-a,9)
      rect(a,260,b-a,11,ink)
      for(let i=a;i<b;i+=6)rect(i,261,3,7,'#ec3829')
    }
    for(const [kind,x,y,end] of tracks){
      if(!visible(x,330))continue
      if(kind==='rail')pipe(x,256-y,end-x,8,steel,edge,false)
      if(kind==='lift')pipe(x-4,260-end,8,end-y,steel,edge)
      if(kind==='wheel'){
        disk(x,260-y,17,ink);disk(x,260-y,10,'#804932')
        disk(x,260-y,5,amber);glow(x,260-y,28,'#ff9f30',.48)
        for(let k=0;k<32;k++){
          const a=k*Math.PI/16-t*c.wheelSpeed
          rect(x+end*Math.cos(a),260-y-end*Math.sin(a),3,3,amber)
        }
      }
    }
    for(const [i,s] of g.slots.entries()){
      if(!visible(s.x))continue
      const x=Math.round(s.x),y=Math.round(260-s.y)
      const on=i===p.slot&&!g.destroyed
      ctx.save();ctx.translate(x,y)
      if(s.type==='wheel')ctx.rotate(Math.PI/2-s.a)
      plate(-24,-10,48,22,steel)
      rect(-17,-7,34,14,ink)
      rect(-18,6,36,2,cyan)
      if(on){
        const fold=clamp((t-(p.fold??0))/.17,0,1)
        if(fold<1){
          ctx.save();ctx.scale(1-fold*.2,1-fold*.9)
          bot(0,19,p.face,t,false,false)
          ctx.restore()
        }
        rect(-15*fold,-5,30*fold,10,'#ecefe3');rect(-9,-4,18,7,ink)
        rect(-6,-2,12,3,cyan)
      }else{
        for(let k=-1;k<=1;k++)rect(k*8-2,-2,5,4,cyan)
      }
      glow(0,0,31,'#10daf9',on ? .62:.25*pulse)
      ctx.restore()
      if(on&&!g.wave){
        const dir=Number(keys?.has('KeyD'))-Number(keys?.has('KeyA'))
        const {vx,vy}=eject(s,dir,keys?.has('KeyS'))
        for(let k=1;k<14;k++){
          const dt=k*.05
          rect(x+vx*dt,y-vy*dt+.5*c.gravity*dt*dt,2,2,k<9?light:amber)
        }
      }
    }

    for(const [a,b,h] of catwalks){
      if(!visible(a,140))continue
      const y=260-h
      girder(a,y,b-a,13,ink)
      fence(a,y,b-a-2,16,'#354858')
      rect(a,y,b-a,3,'#b8dbdf');rect(a,y+3,b-a,2,steel)
      for(const x of [a,b-5]){
        rect(x,y,5,3,amber)
        glow(x,y,11,'#ffad23',.6)
      }
    }
    drawNetwork(g,visible,left,t)
    for(const e of g.enemies){
      if(!visible(e.x,250))continue
      const dx=Math.round(e.x),dy=Math.round(260-e.y)
      for(let i=0;i<e.y&&!e.off;i++){
        const w=9+i*e.spread,x=dx+e.angle*i
        rect(x-w,dy+i,w*2,1,e.sees?'#ff181883':'#ff28283a')
        rect(x-w,dy+i,1,1,'#ff4237af');rect(x+w,dy+i,1,1,'#ff4237af')
        rect(x+w*Math.sin(t*4),dy+i,2,1,'#ff4237dc')
      }
      const tower=e.def[0]==='tower',heavy=e.def[0]==='heavy'
      if(tower)pipe(dx-8,-160,16,Math.max(1,dy+160),steel,edge)
      plate(dx-23,dy-23,46,23,'#373f48')
      if(heavy)warning(dx-30,dy-27,60,8)
      if(!tower)for(const a of [-34,20]){
        plate(dx+a,dy-17,15,19,steel)
        rect(dx+a+3,dy+1,9,2,'#ff753a')
      }
      if(e.off){disk(dx,dy-7,6,ink);rect(dx-4,dy-7,9,2,cyan);continue}
      disk(dx,dy-7,10,ink);disk(dx,dy-7,6,'#ec2322');disk(dx,dy-7,3,'#ffdbc0')
      glow(dx,dy-7,e.sees?48:32,'#ff1810',e.alert ? .99:.7)
    }
    if(!g.flags.laser&&!charged(g,beam.from)&&visible(beam.from,260)){
      const y=260-beam.y
      rect(g.beamEnd,y,beam.from-g.beamEnd,2,'#ff2920')
      for(let j=g.beamEnd;j<beam.from;j+=8)glow(j,y,10,'#ff1300',.48)
    }
    for(const b of g.bodies){
      const x=Math.round(b.x),y=Math.round(260-b.y)
      rect(x-14,y-9,28,9,ink);rect(x-9,y-13,19,6,ink)
      rect(x-11,y-8,9,6,'#52545b')
      rect(x-5,y-12,7,9,'#777677')
      rect(x+3,y-11,10,9,'#6e7478')
      rect(x+5,y-8,8,5,ink)
      if(charged(g,x)){
        rect(x-10,y-13,20,2,light);glow(x,y-11,21,'#ffc046',.58)
        chevron(x,y-24,amber,-Math.PI/2)
      }else{
        rect(x+6,y-7,4,2,'#cb332f');glow(x+8,y-6,10,'#ff1a0a',pulse)
      }
    }
    const x=Math.round(p.x),y=Math.round(260-p.y)
    if(!g.destroyed&&!g.ride){
      if(p.scan>0){
        rect(x-15,y-44,30,4,ink)
        rect(x-14,y-43,28*p.scan/c.scanTime,2,'#ff4d34')
      }
      rect(x-13,259,26,2,'#07111fa8')

      bot(x,y,p.face,t,Math.abs(p.vx)>5,!p.ground)
      if(g.wave){
        rect(x-3,y-27,12,7,ink);rect(x,y-24,6,1,amber)
        rect(x-13,y-39,26,2,amber)
      }
      if(p.wet!==-1){
        const [a,b]=fluids[p.wet]
        for(let i=Math.max(a,x-17);i<Math.min(b,x+17);i++){
          const crest=241+Math.sin(i*.21+t*4)*1.5-Math.abs(p.vx)*.11*Math.sin((i-x)*.33)
          rect(i,crest,1,261-crest,'#219ab94a')
          rect(i,crest,1,1,'#bffaff')
        }
      }
    }

    if(g.wave){
      const x=Math.round(u.x),y=265-Math.round(u.y)

        if(dt>0) trail.push([x,y])
        if(trail.length>13)trail.shift()
        trail.forEach(([u,v],i)=>rect(u-3,v-5,7,2,'#30f6ff40'))
        const color=(g.jammed||g.emergency)&&Math.floor(t*15)%2?'#ff5744':cyan
        glow(x,y-5,25,color,.6)
        ctx.save();ctx.translate(x,y-5)
        if(u.edge&&u.edge.a.x===u.edge.b.x)ctx.rotate(Math.PI/2)
        for(let i=-12;i<13;i++){
          const amp=1-Math.abs(i)/13
          for(let j=0;j<2;j++)rect(i,Math.sin(i*.42+t*10+j*Math.PI)*amp*6,1,2,color)
          if(i%3===0)rect(i,1+Math.sin(i*9+t*8)*5,1,1,'#faefda')
        }
        rect(-5,-1,11,3,'#ffffff');ctx.restore()

    }
    if(g.migration){
      const m=g.migration
      glow(m.x,254-m.y,21,'#fe5432',m.time*.53)
      glow(p.x,242,50,'#63eeff',(1-pan)*.7)
    }
    if(complete)glow(c.terminal+108,202,134,'#feffff',complete)
    if(ripple){
      ripple.life-=dt
      const r=(.36-ripple.life)*157
      for(let j=0;j<130;j++){
        const a=j*Math.PI/65
        rect(ripple.x+Math.cos(a)*r,ripple.y+Math.sin(a)*r*.34,2,1,'#caffffba')
      }
      glow(ripple.x,ripple.y,48,'#a0faff',clamp(ripple.life*2,0,1))
      if(ripple.life<=0)ripple=null
    }
    for(const a of sparks){
      a.x+=a.vx*dt;a.y+=a.vy*dt;a.vy-=dt*325;a.life-=dt
      rect(a.x,260-a.y,2,2,a.color)
    }
    sparks=sparks.filter(a=>a.life>0&&a.y>=-5)
    if(g.terminal){
      if(g.found.size===records.length){
        const progress=g.terminal/c.handshakeSeconds
        for(let k=0;k<3;k++){
          const a=t*1.7+k*2.094,r=26+Math.max(0,1-progress*1.6)*70
          const x=c.terminal+Math.sin(a)*r,y=203+Math.cos(a)*r*.73
          glow(x,y,26,'#a83cff',.64)
          for(let j=-1;j<2;j++)rect(x+4*j,y-6+Math.abs(j)*3,2,j?6:12,'#f3b5ff')
        }
      }
      const v=226+Math.sin(t*6)*32
      rect(c.terminal-55,v-23,110,24,gradient(v-23,24,'#26ffff00','#58ffff90'))
      rect(c.terminal-55,v,110,2,cyan)
      glow(c.terminal,v,66,'#00faff',pulse*.6)
    }
    ctx.restore()
    map.needsUpdate=true
    renderer.render(scene,camera)
    return {x:g.migration ? .5 : (u.x-left)/viewW,y:(260-u.y-top)/viewH}
  }
  return {render,burst,get needsFrame(){return needsFrame}}
}
