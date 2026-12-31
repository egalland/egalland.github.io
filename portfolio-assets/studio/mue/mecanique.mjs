// MUE · egalland/mue-robot, 12f05d4 · Géométrie articulée du prototype.
import "./three.min.js";
/* MUE — Géométrie en millimètres. X vers l'avant, Y vers la gauche, Z vertical. */
'use strict';
export const Mecanique=(()=>{
 const T=THREE,pi=Math.PI,rad=pi/180,V=(...a)=>new T.Vector3(...a),ZERO=[0,0,0],Z=V(0,0,1);
 const mats=new Map(),geos=new Map(),extras=new Set();
 function mat(color,metalness=.1,roughness=.53,emissive=0){
  if(color?.isMaterial)return color;
  const k=[color,metalness,roughness,emissive].join(':');
  if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color,metalness,roughness,emissive}));
  return mats.get(k)
 }
 const ink=mat(0x1d282c,.33,.41),black=mat(0x10181e,.2,.39),iron=mat(0x45535b,.6,.36),mid=mat(0x61727b,.65,.36),steel=mat(0xb7c4c6,.7,.27),silver=mat(0xe4e9e9,.55,.31),ivory=mat(0xf4f3e8,.17,.48),white=mat(0xfbf9ed,.1,.41),orange=mat(0xfa7a29,.33,.32),gold=mat(0xd38c46,.68,.38),bronze=mat(0xb96a38,.76,.35),teal=mat(0x118978,.38,.35),teal2=mat(0x47d7b4,.3,.34,0x12675b),rubber=mat(0x1c2429,.06,.87),tyre=mat(0x101619,.03,.87),pcb=mat(0x087059,.25,.48),pcb2=mat(0x176288,.33,.39),pcb3=mat(0x194743,.34,.4),lens=mat(0x05151d,.48,.12),led=mat(0x64ffe6,.15,.23,0x27e4db),amber=mat(0xff9a0b,.53,.23,0x853303);
 const paint={ink,black,iron,mid,steel,silver,ivory,white,orange,gold,bronze,teal,teal2,rubber,tyre,pcb,pcb2,pcb3,lens,led,amber};
 function cache(key,fn){if(!geos.has(key))geos.set(key,fn());return geos.get(key)}
 function group(parent,pos=ZERO,name=''){let g=new T.Group();g.position.set(...pos);if(parent)parent.add(g);g.name=name;return g}
 function place(p,g,m,pos=ZERO,sh=true){
  const n=new T.Mesh(g,mat(m));p.add(n);n.position.set(...pos);n.castShadow=sh;n.receiveShadow=sh;return n
 }
 function bevel(x,y,z,r){
  if(r<=.05)return new T.BoxGeometry(x,y,z);
  r=Math.min(r,x*.49,y*.49,z*.49);
  const a=[x,y,z],N=r>=3?6:r>=1?4:2;
  const b=new T.BoxGeometry(2,2,2,N+1,N+1,N+1),p=b.attributes.position,n=b.attributes.normal;
  for(let i=0;i<p.count;i++){
   let c=[p.getX(i),p.getY(i),p.getZ(i)],u=c.map(t=>Math.sign(t)*Math.max(0,(Math.abs(t)*(N+1)-1)/N)),len=Math.hypot(...u)||1;
   u=u.map(v=>v/len);
   p.setXYZ(i,...c.map((v,k)=>Math.sign(v)*(a[k]/2-r)+r*u[k]));n.setXYZ(i,...u)
  }
  return b
 }
 function box(p,pos,d,m,r=.6,sh=true){return place(p,cache('b'+[...d,r],()=>bevel(...d,r)),m,pos,sh)}
 function cyl(p,pos,r,h,m,axis='z',k=32,sh=true){
  const b=place(p,cache('c'+[r,h,k],()=>new T.CylinderGeometry(r,r,h,k,1).rotateX(pi/2)),m,pos,sh);
  if(axis==='x')b.rotation.y=pi/2;if(axis==='y')b.rotation.x=-pi/2;
  return b
 }
 function tor(p,pos,r,b,m,axis='z',arc=2*pi){
  const obj=place(p,cache('r'+[r,b,arc],()=>new T.TorusGeometry(r,b,9,Math.max(32,Math.ceil(r*1.6)),arc)),m,pos,false);
  if(axis==='x')obj.rotation.y=pi/2;if(axis==='y')obj.rotation.x=-pi/2;return obj
 }
 function sphere(p,pos,r,m,k=32){return place(p,cache('s'+[r,k],()=>new T.SphereGeometry(r,k,Math.round(k*.68))),m,pos)}
 function beam(p,a,b,r,m,sh=true){
  const s=V(...a),e=V(...b),v=e.clone().sub(s),p0=s.clone().lerp(e,.5);
  const mesh=cyl(p,p0.toArray(),r,1,m,'z',14,sh);mesh.scale.z=v.length();mesh.quaternion.setFromUnitVectors(Z,v.normalize());return mesh
 }
 function hose(p,arr,r=1.6,m=black){
  let k='h'+arr.flat()+','+r;
  return place(p,cache(k,()=>new T.TubeGeometry(new T.CatmullRomCurve3(arr.map(a=>V(...a))),20,r,7,false)),m,ZERO,false)
 }
 function screw(p,x,y,z,sz=2.2,axis='z',s=1){
  const q=[x,y,z];cyl(p,q,sz,sz*.52,steel,axis,14,false);q['xyz'.indexOf(axis)]+=s*sz*.29;cyl(p,q,.48*sz,.28,black,axis,6,false)
 }
 function grille(p,pos,count,dy,axis='x',w=1.7,h=12,m=black){
  for(let i=0;i<count;i++){
   const q=pos.slice();q[1]+=(i-(count-1)/2)*dy;box(p,q,axis==='x'?[.75,w,h]:[h,w,.8],m,Math.min(w/2,.35),false)
  }
 }
 function pcbModule(p,pos,x,y,mode='board',angle=0,col=pcb){
  let b=group(p,pos,mode);b.rotation.z=angle*rad;
  box(b,ZERO,[x,y,1.9],col,.7);
  for(let sx of [-1,1])for(let sy of [-1,1]){
    let a=sx*(x/2-3.4),c=sy*(y/2-3.4);cyl(b,[a,c,-3.3],1.7,5.1,gold,'z',8);
    cyl(b,[a,c,1],2.35,.24,gold,'z',12,false);screw(b,a,c,1.48,1.5)
  }
  if(mode==='pi'){
    box(b,[-9,0,3.8],[36,31,5.5],ink,1.2);
    for(let i=0;i<14;i++)box(b,[-27+i*1.7,0,8],[.9,28,5],mid,.1,false);
    cyl(b,[-4,0,8.5],14,6,black,'z',28);
    cyl(b,[-4,0,11.8],5,1.3,iron);
    for(let a=0;a<8;a++){let d=group(b,[-4,0,12]);d.rotation.z=a*pi*.25;box(d,[8,0,0],[7.6,3,.6],mid,.2,false).rotation.z=.5}
    for(let j=0;j<3;j++){
     let yy=-17+17*j;box(b,[36,yy,8.6],[18,14.4,15.2],steel,1);
     for(let k=0;k<(j===2?1:2);k++)box(b,[45.1,yy,j===2?8.6:5+7*k],[.4,11,j===2?9:4.7],j===0?pcb2:black,.15,false);
    }
    for(let yy of [-1,1]){
      box(b,[-11,yy*23.2,3],[51,4,4],black);
      for(let j=0;j<20;j++)cyl(b,[-35+j*2.52,yy*23.3,6.8],.55,5,gold,'z',5,false)
    }
    box(b,[-38,0,3.2],[6,22,4],ivory,.25);
    for(let j=0;j<4;j++)box(b,[16.5,(j-1.5)*9,2],[4.5,6.6,2],black,.15,false)
  }else if(mode==='power'){
    box(b,[0,0,4.5],[x*.5,y*.55,6],black,1);
    for(let j=-4;j<=4;j++)box(b,[x*j*.05,0,11],[1.55,y*.54,10],iron,.2);
    for(let j of [-1,1]){
     for(let yy of [-1,0,1]){
      let c=yy*y*.275;
      box(b,[x*.41*j,c,5.5],[8,11,10],teal,.5);for(let n of [-1,1])cyl(b,[x*.41*j,c+n*2.6,10.6],1.8,.5,steel,'z',12,false)
     }
     for(let k=0;k<2;k++){cyl(b,[j*x*.18,y*.37+k*0,8.5],4.7,14,black);cyl(b,[j*x*.18,y*.37,15.6],4.2,.5,steel)}
    }
  }else{
    box(b,[0,0,2.4],[x*.39,y*.52,2.6],black,.4);
    for(let j of [-1,1]){
     const n=Math.max(2,Math.floor((x-8)/2.54));
     for(let k=0;k<n;k++)cyl(b,[(k-(n-1)/2)*2.54,j*(y/2-1.6),1.2],.72,.35,gold,'z',8,false)
    }
    box(b,[x/2-2,0,2.8],[6,9,3.7],silver,.3);
    box(b,[-x*.36,0,2],[x*.165,y*.43,2.1],mid,.3)
  }
  return b
 }
 function motorBody(p,pos,kind='mini',axis='z'){
   const b=group(p,pos);if(axis==='y')b.rotation.x=-pi/2;if(axis==='x')b.rotation.y=pi/2;
   let k=kind==='mini'?1:kind==='nema'?1.5:2;
   if(kind==='nema'){
    box(b,ZERO,[35,35,29],ink,3);for(let s of [-1,1])box(b,[0,0,s*12],[35.5,35.5,5],mid,1);
    cyl(b,[0,0,-20],2.5,13,steel);for(let x of [-13,13])for(let y of [-13,13])screw(b,x,y,14.7,1.6)
   }else{
    box(b,ZERO,[23,12.2,24],black,1.55);box(b,[0,0,8],[32,12.4,2],ink,.6);
    cyl(b,[5,0,12.8],6,3,iron);cyl(b,[5,0,16.5],2.6,5.5,gold,'z',14);
    for(let x of [-13.6,13.6])screw(b,x,0,9.3,1.35)
   }
   return b
 }
 function powerPack(p,w,d,h){
  box(p,ZERO,[w,d,h],ink,5);
  for(let i of [-1,1]){
   box(p,[0,i*d*.3,0],[w+1.6,d*.09,h+2],black,2);
   box(p,[0,i*d*.3,h/2+1],[w*.66,d*.035,1],iron,.4);
  }
  box(p,ZERO.map((v,i)=>i===2?h/2+.1:0),[w*.64,d*.31,1.2],teal,.4);
  for(let i=0;i<5;i++)box(p,[-w*.19+i*w*.095,0,h/2+1],[w*.05,d*.115,.8],teal2,.2,false)
  box(p,[w*.49,0,2],[5,18,11],orange,.8)
 }
 function tof(p,pos,a=0){
  let t=group(p,pos);t.rotation.z=a*rad;
  box(t,ZERO,[4,19,12],black,1.75);box(t,[2,0,0],[1.5,14,8],pcb2,.35);
  for(let s of [-1,1]){cyl(t,[3,s*3.1,0],2.9,2,lens,'x',18);cyl(t,[4.3,s*3.1,0],1.4,.4,s===1?led:steel,'x',12,false)}
  return t
 }
 function optics(p,pos,wide=false){
  let g=group(p,pos);box(g,[-6,0,0],[16,wide?29:27,25],ink,4);
  box(g,[2.5,0,0],[1.8,24,24],pcb,.7);cyl(g,[6.5,0,0],10,8,black,'x');
  tor(g,[10.6,0,0],8.3,.83,mid,'x');sphere(g,[9.1,0,0],7.5,lens).scale.x=.54;
  sphere(g,[12.3,-2.1,3],.95,silver,10);
  return g
 }
 /* Le même axe en laiton porte les sept lamelles. Les ouvertures sont liées. */
 function shell(key,pts,w,th=4.5){
  return cache('lame:'+key,()=>{
    const p=[],ix=[],N=38,S=16;
    const curve=new T.CubicBezierCurve3(...pts.map(v=>V(0,...v)));
    for(let i=0;i<=N;i++){
      const t=i/N,c=curve.getPoint(t),d=curve.getTangent(t);
      const width=(w*(.44+.56*Math.sin(t*2.15)))*Math.sqrt(Math.min(1,(1-t)*7)*(1+.01*t));
      for(let j=0;j<S;j++){
       let a=j*2*pi/S,side=Math.cos(a),lv=width*side,x=th*.5*Math.sin(a)*Math.min(1,width*.65)+2.4*(1-side*side)*Math.sin(t*pi);
       p.push(x,c.y+lv*d.z,c.z-lv*d.y);
       if(i<N){const k=i*S+j,l=i*S+(j+1)%S;ix.push(k,l,k+S,k+S,l,l+S)}
      }
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);
    g.computeVertexNormals();return g
  })
 }
 function opticalHead(p){
   const h=group(p),r=group(h,[0,0,-82],'rotation'),body=group(r,[0,0,82],'bascule');
   const a=group(h,[0,0,-88]);
   cyl(a,[0,0,-15],34,10,iron);cyl(a,[0,0,-9],31,6,silver);cyl(a,[0,0,-4],31,5,black);
   cyl(r,[0,0,-5],32,12,ink);cyl(r,[0,0,-7],32.5,2.4,bronze);tor(r,[0,0,-2],32,.9,teal2);
   motorBody(r,[-5,0,16]);cyl(r,[0,0,11],19.7,28,iron);cyl(r,[0,0,18],20.5,4,mid);
   for(let j=0;j<20;j++){const h=group(r);h.rotation.z=j*pi/10;box(h,[19.2,0,9],[1.7,1.8,12],black,.52)}
   box(r,[0,0,29],[46,104,10],iron,4);
   for(let s of [-1,1]){
     box(r,[0,49*s,55],[23,7,60],mid,3);
     box(r,[1,52*s,60],[16,5.1,43],silver,2);
     cyl(r,[0,49*s,82],13,13,iron,'y');cyl(r,[0,56*s,82],10,3,gold,'y');
     screw(r,0,s*58,82,3.8,'y',s);
   }
   motorBody(r,[0,-53,73],'mini','y');
   const face=group(body);
   const podium=sphere(face,[-4,0,-5],42,ink);podium.scale.set(.88,1.08,.82);
   box(face,[11,0,0],[35,52,43],black,11);
   const card=pcbModule(face,[21,0,0],25,25,'csi',0,pcb);
   card.rotation.y=pi/2;
   let fan=group(body,[0,40,-9],'éventail');
   const panels=[];
   let layers=[ivory,ink,white,amber,ivory,iron,ivory];
   for(let i=0;i<7;i++){
    let b=group(fan,[24-i*6.05,0,0]);
    const L=104+i*3.7;
    let blade=shell('a'+i,[[0,0],[6,22],[-21-i*4,55+i*2.6],[-L,36+i*2]],11.7+i*.62,4.0);
    const mm=layers[i].clone();mm.side=T.DoubleSide;extras.add(mm);
    const panel=place(b,blade,mm);panels.push(b);
    cyl(b,ZERO,8.6,5.65,bronze,'x');
   }
   cyl(fan,[7,0,0],6.1,55,gold,'x');cyl(fan,[30,0,0],12.2,6,bronze,'x');tor(fan,[33.1,0,0],10.7,.7,gold,'x');
   for(let s of [-1,1])screw(fan,34,s*5.7,-s*4,1.85,'x',1);
   motorBody(fan,[-24,-5,0],'mini','x');
   const lower=group(body,[19,40,-8]);
   for(let j=0;j<4;j++){
    const mm=(j===1?silver:white).clone();mm.side=T.DoubleSide;extras.add(mm);
    const blade=shell('b'+j,[[0,0],[-13,-34-j*2],[-61,-34],[-92-j*1.6,2-j*2]],12,6);
    place(lower,blade,mm,[9-8*j,0,0])
   }
   const eye=group(body,[23,-3,0]);
   cyl(eye,[8,0,0],24,15,black,'x',56);cyl(eye,[15,0,0],22,5,iron,'x',48);
   sphere(eye,[15,0,0],20,lens,44).scale.x=.69;
   let irisM=mat(0x36f9d1,.08,.28,0x24ceb5).clone();extras.add(irisM);
   const iris=group(eye,[24.3,0,0]);iris.rotation.x=1.8;
   tor(iris,ZERO,14.4,1.55,irisM,'x',4.98);
   cyl(eye,[25,0,0],10,2.2,black,'x',42);
   sphere(eye,[27,0,0],9,lens).scale.x=.67;
   sphere(eye,[32.7,-2.3,3.55],1.45,white,14);sphere(eye,[32.4,4,-2],.83,teal2,12);
   // Volet courbe, axe horizontal en retrait de la pupille.
   const lid=group(eye,[15,0,0]);
   const dome=cache('volet',()=>new T.SphereGeometry(25,40,16,0,pi*2,0,1.31).rotateZ(-pi/2));
   place(lid,dome,ivory);motorBody(body,[-22,-19,-10],'mini','y');
   const camera=group(eye,[35,0,0]);
   function act(pan,tilt,spread,blink,tint){
    r.rotation.z=rad*pan;body.rotation.y=-rad*tilt;
    panels.forEach((g,i)=>{g.rotation.x=-(-.045+i*.117*spread)});
    lid.rotation.y=-1.945*(1-blink);
    irisM.color.set(tint);irisM.emissive.set(tint);irisM.emissiveIntensity=blink>.85?0:.75;
    iris.visible=blink<.93
   }
   return {g:h,act,camera,panels,eye,iris}
 }
 function wheel(parent,wide=true){
  let b=group(parent),R=wide?68:40,w=wide?24:10;
  cyl(b,ZERO,R-1.6,w-.4,tyre,'y',64);
  for(let i=0;i<36;i++){
   let c=group(b);c.rotation.y=i*2*pi/36;
   const tr=box(c,[0,0,R-1.6],[wide?7.3:4.7,w+.45,3.2],rubber,.85);tr.rotation.z=i%2?.15:-.15
  }
  for(let s of [-1,1]){
    let f=w/2*s;
    tor(b,[0,f,0],R*.865,R*.053,rubber,'y');
    cyl(b,[0,f,0],.72*R,2,iron,'y',52);
    cyl(b,[0,f+s,0],.635*R,2,black,'y',52);
    tor(b,[0,f+s,0],R*.666,1.8,silver,'y');tor(b,[0,f+2*s,0],R*.52,.7,mid,'y');
    for(let i=0;i<8;i++){
      let sp=group(b);sp.rotation.y=i*pi/4;
      box(sp,[0,f+2*s,R*.396],[R*.16,3,R*.49],iron,1);
      if(wide&&i%2===0)screw(sp,0,f+4*s,R*.43,2.25,'y',s)
    }
    cyl(b,[0,f+3*s,0],R*.32,5,mid,'y');
    cyl(b,[0,f+6*s,0],R*.246,3,bronze,'y');
    cyl(b,[0,f+8*s,0],R*.134,3,ink,'y',6);screw(b,0,f+10*s,0,R*.065,'y',s);
  }
  return b
 }
 function gear(p,pos,s,wide){
  const g=group(p,pos),h=wide?79:66,r=wide?18.5:12.5;
  cyl(g,ZERO,r*.95,h,mid,'y');cyl(g,[0,s*h*.21,0],r,h*.56,steel,'y');
  cyl(g,[0,s*(h*.5+6),0],wide?3:2,18,silver,'y');
  cyl(g,[0,s*h*.49,0],r+1,3.4,black,'y');
  for(let i=0;i<3;i++)tor(g,[0,s*(h*.19+i*3.5),0],r,.48,mid,'y');
  cyl(g,[0,-s*h*.47,0],r,6,pcb,'y');cyl(g,[0,-s*h*.52,0],r*.6,5,black,'y');
  box(g,[0,-s*h*.40,r*.85],[18,10,7],black,1.2);
  return g
 }
 function fingerModule(p,big){
  let g=group(p);
  const x=big?318:214,bx=x-60;
  box(g,[bx,0,0],[24,100,23],mid,2.4);
  box(g,[bx+11,0,0],[6,102,18],iron,1.1);
  motorBody(g,[bx,0,25]);
  cyl(g,[bx,0,12.6],9,4,gold);
  for(let s of [-1,1]){
    cyl(g,[bx-6,s*46,0],4.6,8,ink,'y');
    cyl(g,[bx+15,0,s*7.7],2.28,92,steel,'y');
    screw(g,bx+15,s*43,0,2,'x',1)
  }
  let fingers=[];
  for(let s of [-1,1]){
    let f=group(g,[x,38*s,0]);
    box(f,[-18,1*s,0],[78,8,22],ink,2.4);
    box(f,[-34,1*s,0],[36,9.3,20],iron,2.6);
    box(f,[-41,0,0],[18,11,22],silver,1.2);
    box(f,[-10,5.45*s,0],[32,1,7],mid,.45);
    for(let i=0;i<5;i++)box(f,[14-i*4,5.1*s,0],[1.7,.64,9],black,.25,false);
    box(f,[0,-4.5*s,0],[38,3,22],teal,1.2);
    box(f,[0,-2.67*s,0],[33,1.2,17],gold,.26);
    for(let j=0;j<7;j++)box(f,[-15+5*j,-5.56*s,0],[2.65,.85,19],teal2,.3,false);
    screw(f,-31,5.9*s,0,2.1,'y',s);
    fingers.push(f)
  }
  let y=big?328:170,z=big?113:123;
  let unit=group(g,[y,0,z]);
  const o=optics(unit,ZERO,true);unit.rotation.y=rad*(big?94:70);
  const cam=group(o,[14,0,0]);
  if(big){
    for(let s of [-1,1]){
      box(g,[321,25*s,83],[8,6,75],silver,2);
      box(g,[309,25*s,48],[32,8,7],iron,1);
      box(g,[322,15*s,118],[15,26,6],ink,1)
    }
    box(g,[328,0,123],[24,52,5],ink,1)
  }else{
    // Sur la petite pince la caméra reste sur le haut du guide.
    g.remove(unit)
  }
  return {g,cam,unit,fingers,pose:gap=>fingers.forEach((f,i)=>f.position.y=(i?1:-1)*(gap*.5+6))}
 }
 function legs(p,n){
   const parts=[];
   for(let j=0;j<n;j++){
     let count=n/2,i=j%count,s=j<count?1:-1;
     const x=90-i*180/(count-1),y=68*s,X=(i===0?161:i===count-1?-161:count===3?0:i===1?56:-56),Y=(i===0||i===count-1?170:194)*s;
     const base=group(p,[x,y,101]);const a=group(base),f=group(a,[49,0,-11]),t=group(f,[70,0,0]);
     box(base,[0,-s*13,-31],[25,46,35],black,2);cyl(base,[0,0,-11],5,11,gold);
     cyl(a,[0,0,-3],11,8,bronze);box(a,[24,0,4.5],[67,17,7],silver,2);box(a,[49,0,-22],[25,35,46],ink,2.6);
     for(let q of [-1,1]){
      box(f,[35,22*q,0],[78,4,16],ivory,1.8);
      box(t,[22,29*q,0],[47,4,14],silver,1.45);
      screw(f,0,25*q,0,3.8,'y',q);screw(t,0,32*q,0,4,'y',q)
     }
     box(f,[59,0,0],[46,35,25],ink,3);cyl(f,ZERO,9,49,bronze,'y');cyl(t,ZERO,9,62,gold,'y');
     box(t,[43,0,0],[10,54,13],steel,1.65);box(t,[76,0,0],[64,14,14],iron,3);
     box(t,[82,0,0],[4,15,15],teal2,1.4);sphere(t,[107,0,0],10,rubber,20);
     hose(a,[[0,0,11],[14,2,17],[34,0,16],[49,0,9]],1.35,black);
     parts.push({x,y,X,Y,s,a,f,t});
   }
   function gait(progress=0,mode='stop'){
    const count=n/2;
    parts.forEach(({x,y,X,Y,s,a,f,t},j)=>{
     const cycle=(progress+1-(s>0?j:count-1-(j%count))/count)%1;
     const k=1/count,v=Math.min(1,cycle/k);
     const smooth=v-Math.sin(v*2*pi)/(2*pi);
     const raised=Math.sin(v*pi)**2;
     let amplitude=mode==='stop'?0:Math.min(1,Math.min(progress,3-progress)*2.5);
     const swing=(cycle<=k?smooth-.5:.5-(cycle-k)/(1-k))*amplitude;
     const q=mode==='turn'?.137*swing:0;
     const xx=X*Math.cos(q)-Y*Math.sin(q)-x+(mode==='walk'?36*swing:0);
     const yy=X*Math.sin(q)+Y*Math.cos(q)-y;
     let l=Math.hypot(xx,yy)-49,h=-80+18*raised*amplitude;
     const bend=-Math.acos(Math.max(-1,Math.min(1,(l*l+h*h-70*70-107*107)/(2*70*107))));
     const up=Math.atan2(h,l)-Math.atan2(107*Math.sin(bend),70+107*Math.cos(bend));
     a.rotation.z=Math.atan2(yy,xx);f.rotation.y=-up;t.rotation.y=-bend
    })
   }
   gait();return gait
 }
 function chassis(kind,options){
  let root=group(),parts={},list=[],drive=[],susp=[],steering=[],gait,grip,arm,extension,top,primary,upper,lower,backCam,lidar,receiver;
  const big=kind==='poly',stand=kind==='socle',spider=kind==='hex'||kind==='oct',compact=kind==='compact';
  function module(id,pos=ZERO,e=ZERO){
    const g=group(root,pos,id);
    list.push({g,pos:V(...pos),offset:V(...e),id});parts[id]=g;return g
  }
  let frame=module('structure',ZERO,big?[-104,0,35]:[-78,0,0]),motion=module('moteurs',ZERO,big?[0,-99,-16]:[0,-54,0]);
  let battery=module('batterie',ZERO,big?[-152,0,135]:[-128,0,55]);
  let board=module('cartes',ZERO,big?[-122,0,234]:[-102,0,138]);
  let sensing=module('capteurs',ZERO,big?[-123,0,274]:[18,-63,98]);
  let high=module('mat',ZERO,big?[57,0,70]:[55,0,20]);
  let hand=module('pince',ZERO,big?[132,0,50]:[83,0,52]);
  let eye=module('tete',ZERO,big?[0,0,252]:[0,0,157]);
  let head=opticalHead(eye);
  if(big){
    box(frame,[-6,0,43],[303,228,7],iron,3);
    box(frame,[-6,0,122],[303,228,6],mid,2.7);
    for(let y of [-1,1]){
     box(frame,[-6,y*115,118],[308,7,28],ink,3);box(frame,[-6,y*119,122],[272,2,4],teal2,1);
     box(frame,[0,y*112,83],[85,8,66],ivory,3);
     for(let j=-3;j<=3;j++)box(frame,[j*9,y*116.1,83],[4,2,35],iron,.85).rotation.y=-.23;
     box(frame,[0,y*109,49],[242,13,16],black,3);
     for(let x of [-145,-66,66,136]){
      cyl(frame,[x,y*101,83],4.85,73,steel);
      screw(frame,x,y*101,126.5,3.2)
     }
     box(frame,[-96,y*104,153],[110,7,53],iron,2.8);
     for(let k=0;k<8;k++)box(frame,[-138+k*11,y*108,153],[6,1,31],black,.5);
    }
    box(frame,[-157,0,87],[12,224,79],ink,5.4);box(frame,[154,0,77],[15,226,54],black,6);
    box(frame,[162,0,83],[2,207,14],iron,1);
    for(let s of [-1,1]){
      box(frame,[163,84*s,89],[3.3,32,8],teal2,1.6);
      box(frame,[-164,81*s,92],[3,34,10],orange,1.5)
    }
    for(let i=0;i<4;i++){
      const s=i%2?-1:1,x=i<2?113:-113;
      const oriented=!!options.direction,Y=oriented?177:0;
      const armature=group(motion,[x,s*Y,68]),knuckle=group(armature);
      if(oriented){
        const bracket=group(motion,[x,s*Y,68]);
        box(bracket,[0,-31*s,65],[36,92,28],iron,4);
        box(bracket,[0,-31*s,79],[37,94,5],silver,2);
        for(let z of [0,1])screw(bracket,-10+20*z,-62*s,82,2.4);
        for(let i=0;i<5;i++)tor(bracket,[0,-40*s,35+i*4.5],8.4,1.3,bronze);
        for(let d of [-1,1])beam(bracket,[d*13,-40*s,17],[d*13,-40*s,61],3.1,steel);
        box(bracket,[0,0,87],[40,22,17],black,2.6);
        box(bracket,[0,0,96],[27,21,3],mid,1);
        cyl(bracket,[0,0,98],7.5,2.3,bronze);
        cyl(armature,[0,0,46],18,19,ink);cyl(armature,[0,0,35],16,8,silver);
        cyl(knuckle,[0,0,27],13,15,bronze);
        box(knuckle,[0,-3*s,19],[38,54,10],iron,2.5);
        hose(bracket,[[0,-63*s,83],[13,-50*s,89],[17,-27*s,82],[15,-14*s,83]],1.6,black);
        steering.push(knuckle);
      }
      const axle=group(knuckle,[0,(oriented?53:143)*s,0]);
      gear(axle,[0,-s*55,0],s,true);
      cyl(axle,[0,-15*s,0],16,8,iron,'y');
      box(axle,[0,-28*s,0],[44,11,45],iron,3);
      beam(axle,[0,-18*s,0],[0,0,0],4.2,steel);
      if(!oriented){
        box(armature,[-Math.sign(x)*31,s*103,19],[15,18,40],black,3);
        for(let j=0;j<6;j++)tor(armature,[-Math.sign(x)*31,s*103,4+j*5.6],8.3,1.32,gold)
      }
      drive.push(wheel(axle));susp.push(armature);
      const near=tof(sensing,[x>0?161:-163,s*80,65],x>0?s*19:180-s*19);
      near.scale.setScalar(1.38);
      box(sensing,[x*1.14,s*101,38],[18,20,6],ink,2);
      cyl(sensing,[x*1.14,s*101,35],5,3,lens);
      if(!oriented)hose(frame,[[x,43*s,81],[x-10,52*s,102],[x-10,77*s,116],[x*.65,75*s,129]],2.25,black)
    }
    const pack=group(battery,[-21,0,77]);powerPack(pack,123,196,58);
    hose(battery,[[44,0,79],[53,0,79],[57,-31,97],[36,-25,115]],3.3,orange);
    pcbModule(board,[-100,44,132],85,56,'pi');
    pcbModule(board,[-85,-47,132],51,21,'pico',0,pcb);
    pcbModule(board,[-99,-6,132],67,28,'alimentation',0,pcb2);
    for(let y of [-1,1]){
      pcbModule(board,[-4,y*54,134],84.5,62,'power',0,pcb3);
      box(sensing,[84,y*85,138],[62,29,25],iron,2.4);
      grille(sensing,[84,y*85,151],6,3,'z',1.65,46)
    }
    pcbModule(board,[-88,-78,134],36,21,'imu',0,pcb2);
    for(let i=0;i<3;i++)hose(board,[[-38,i*4,141],[-18,8+i*4,160],[18,33+i*4,157],[42,37+i*3,146]],1.55,[black,orange,teal][i]);
    for(let s of [-1,1]){
      box(sensing,[-98,66*s,170],[104,6,6],steel,2);
      for(let x of [-141,-54])cyl(sensing,[x,66*s,147],2.3,44,mid)
    }
    box(sensing,[-95,0,170],[106,136,3],iron,1.4);
    if(options.lidar){
      lidar=group(sensing,[-93,0,174]);box(lidar,[0,0,7],[66,99,15],ink,3);
      cyl(lidar,[0,0,17],27,9,mid);cyl(lidar,[0,0,29],25,20,black);cyl(lidar,[0,0,39],25,5,ink);
      cyl(lidar,[0,0,42],19,1,iron);tor(lidar,[0,0,42.6],16,.72,teal2);
      box(lidar,[0,-24,28],[19,3,9],lens,1)
    }
    if(options.rear){backCam=optics(sensing,[-153,0,145]);backCam.rotation.z=pi}
    const fixed=group(high);lower=group(high);upper=group(high);arm=group(high);extension=group(high);primary=group(hand);
    box(fixed,[77,0,205],[66,105,82],iron,8);
    cyl(fixed,[77,0,213],32,111,ink,'y');cyl(fixed,[77,0,213],24,116,mid,'y');
    for(let y of [-1,1]){cyl(fixed,[77,59*y,213],16,4,bronze,'y');screw(fixed,77,62*y,213,5,'y',y)}
    for(let j=0;j<3;j++){
     let g=[fixed,lower,upper][j],x=129+22*j,y=58-5*j;
     for(let s of [-1,1]){
       box(g,[x,s*y,220],[17,14,354],j===1?mid:iron,2.2);
       box(g,[x+1,s*(y+6.6),220],[11,2,332],silver,.7);
       cyl(g,[x+7,s*(y-8.5),220],3.2,347,steel);
       box(g,[x+9,s*y,220],[2.1,4,300],black,.75);
       for(let z of [59,375]){
        box(g,[x,s*y,z],[19.4,17,32],ink,2.4);
        screw(g,x,s*(y+9),z,2.7,'y',s)
       }
     }
     for(let z of [52,386]){
      box(g,[x,0,z],[18,y*2,17],mid,2.2);cyl(g,[x,0,z],9,y*.75,bronze,'y')
     }
     for(let s of [-1,1]){
       box(g,[x,s*17,219],[5,7,331],rubber,1);
       box(g,[x,s*20,219],[1,1,331],steel,.1);
     }
    }
    // La console est au-dessus des traverses quand le mât est replié.
    box(upper,[86,0,405],[200,100,15],ink,4);
    box(upper,[84,0,413],[196,98,4],silver,2);
    cyl(upper,[0,0,409],49,16,iron);
    for(let s of [-1,1]){
      box(upper,[86,s*49,407],[192,6,18],iron,2);
      for(let x of [38,83,128,172])screw(upper,x,42*s,415,2.8);
      box(upper,[172,s*43,399],[18,10,9],mid,1)
    }
    box(arm,[192,0,48],[11,104,84],ink,2.2);
    for(let s of [-1,1]){
     box(arm,[255,46*s,82],[112,14,14],iron,2);
     box(arm,[256,53*s,82],[106,1.6,4],silver,.65);
     box(extension,[255,41*s,65],[112,14,14],steel,2);
     box(extension,[256,48*s,65],[102,2,5],black,.65);
     box(primary,[255,37*s,48],[112,14,14],mid,2);
     box(primary,[258,36*s,23],[16,8.5,44],iron,2);
    }
    box(arm,[236,0,82],[72,70,12],ink,3);
    motorBody(arm,[230,0,100],'mini','x');
    box(extension,[258,0,65],[100,69,7],mid,1);
    box(primary,[257,0,48],[105,76,6],iron,1);
    grip=fingerModule(primary,true);
  }
  if(stand){
    cyl(frame,[0,0,9],76,18,ink,'z',80);cyl(frame,[0,0,21],74,23,iron,'z',80);
    cyl(frame,[0,0,32],71,7,black,'z',80);cyl(frame,[0,0,38],68,7,ivory,'z',80);
    cyl(frame,[0,0,43],61,5,mid,'z',80);
    tor(frame,[0,0,12],75,1,bronze);
    for(let i=0;i<17;i++){const a=group(frame);a.rotation.z=(i-8)*.081;box(a,[74,0,22],[2.65,2.4,10],black,1)}
    box(frame,[76,0,7],[1.2,21,2.25],teal2,.5);
    pcbModule(board,[0,16,24],85,56,'pi');
    pcbModule(board,[0,-31,22],51,21,'pico');
    powerPack(group(battery,[0,0,12]),78,52,15);
    cyl(frame,[0,0,53],26,17,iron);tor(frame,[0,0,56],26,.88,bronze);
    for(let s of [-1,1]){box(sensing,[0,s*58,28],[20,12,10],ink);cyl(sensing,[0,s*58,34],3,1,gold)}
  }
  if(compact||spider){
    let h=spider?46:23;
    box(frame,[0,0,h],[230,168,4],iron,2);
    box(frame,[0,0,spider?91:70],[230,168,5],ink,2.4);
    for(let s of [-1,1]){
     box(frame,[-33,s*80,h+25],[125,6,36],iron,2);
     for(let k=0;k<8;k++)box(frame,[-79+12*k,s*83,h+25],[4,2,20],black,.8).rotation.y=-.23;
     for(let x of [-106,-16,99]){
      cyl(frame,[x,s*74,h+23],3.4,46,mid);screw(frame,x,74*s,h+50,2)
     }
     if(compact){
      gear(motion,[60,54*s,40],s,false);
      const wg=group(motion,[60,94*s,40]);drive.push(wheel(wg,false));
      box(motion,[-94,63*s,20],[27,27,8],black,2);sphere(motion,[-94,63*s,12],12,steel);
     }
     tof(sensing,[115,65*s,h+23],s*21);tof(sensing,[-115,65*s,h+22],180-s*21);
     box(sensing,[62,62*s,h+58],[42,26,10],ink,2);grille(sensing,[62,62*s,h+63],6,3,'z',1.45,31);
    }
    const dp=group(battery,[-24,0,spider?70:45]);powerPack(dp,...(spider?[132,56,35]:[66,134,36]));
    pcbModule(board,[-66,0,h+55],85,56,'pi',90);
    pcbModule(board,[-57,-62,h+55],51,21,'pico');
    pcbModule(board,[-56,60,h+55],33,19,'imu',0,pcb2);
    pcbModule(board,[72,0,h+56],spider?48:84.5,spider?34:62,spider?'bus':'power',90,pcb3);
    box(frame,[0,0,h+66],[63,66,34],iron,4);
    box(frame,[0,0,h+86],[65,72,8],silver,2);
    if(spider)gait=legs(motion,kind==='hex'?6:8);
    if(compact){
      for(let s of [-1,1]){
        box(high,[129,42*s,82],[34,14,39],iron,2);cyl(high,[139,42*s,64],4,110,steel,'z',24);
        box(high,[139,42*s,14],[18,14,8],ink,1)
      }
      box(high,[139,0,113],[28,100,10],ink,2);
      box(high,[139,0,13],[15,96,7],mid,1);
      cyl(high,[139,0,60],4,96,mid);
      for(let k=0;k<28;k++)tor(high,[139,0,19+3.1*k],4,.48,steel);
      motorBody(high,[139,0,137],'nema');
      primary=group(hand);
      grip=fingerModule(primary,false);
      high.add(grip.unit);grip.unit.position.set(170,0,143);
      box(high,[156,0,148],[25,24,10],iron,2);
      for(let s of [-1,1]){box(primary,[145,41*s,2],[15,14,22],mid);cyl(primary,[139,42*s,2],7,26,iron)}
    }
    if(compact&&options.rear){backCam=optics(sensing,[-107,0,h+62]);backCam.rotation.z=pi}
  }
  if(options.induction){
   const z=big?36:stand?2:spider?41:18;
   receiver=group(battery,[compact?-17:0,0,z]);
   cyl(receiver,ZERO,big?46:33,6,black);
   for(let i=0;i<8;i++)tor(receiver,[0,0,-3.3],(big?36:29)-i*1.5,.65,bronze)
  }
  // Les poignées d'explosion déplacent des ensembles cohérents pour en faciliter la lecture.
  function set(s){
    const e=s.explode||0;
    for(let a of list)a.g.position.copy(a.pos).addScaledVector(a.offset,e);
    let z=stand?165:spider?245:218;
    if(big){
      const ext=s.reach||0, lift=s.lift||0;
      lower.position.z=s.a1??lift/3;upper.position.z=lower.position.z+(s.a2??lift/3);
      arm.position.z=primary.position.z=extension.position.z=lift+18;
      extension.position.x=ext/2;primary.position.x=ext;
      z=521+upper.position.z;
      susp.forEach((g,i)=>g.position.z=68+(s.susp?.[i]||0));
      steering.forEach((g,i)=>g.rotation.z=s.steer?.[i]||0)
    }else if(compact)primary.position.z=(s.lift||0)+20;
    head.g.position.z=z;
    head.act(s.pan,s.tilt,s.fan,s.blink,s.tint);
    if(grip)grip.pose(s.gap);
    if(gait)gait(s.cycle||0,s.gait);
    drive.forEach((d,i)=>d.rotation.y=s.angles?.[i]||0);
    root.position.set(s.x||0,s.y||0,s.z||0);
    if(s.quat)root.quaternion.set(s.quat[1],s.quat[2],s.quat[3],s.quat[0]).normalize();else root.rotation.set(0,0,(s.heading||0)*rad);
    return z
  }
  return {root,head,parts,list,grip,backCam,big,kind,stand,spider,compact,set}
 }
 function free(root){
  if(!root)return;
  root.removeFromParent();
  root.traverse(o=>{if(o.isMesh&&extras.has(o.material)){extras.delete(o.material);o.material.dispose()}if(o.userData.compiled)o.geometry.dispose()});
 }
 return {chassis,free,group,place,box,cyl,beam,tor,sphere,V,mat,paint,cache,rad};
 // suite
})();
