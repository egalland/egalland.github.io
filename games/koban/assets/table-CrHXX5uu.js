import{B as e,a as t,i as n,n as r,o as i,r as a,s as o,t as s}from"./index-CGxdQG17.js";import{$ as c,B as l,D as u,E as d,F as f,G as p,H as m,I as h,J as g,K as _,N as v,P as y,Q as b,T as x,U as S,V as C,W as w,X as T,Y as E,Z as ee,a as D,c as O,ct as te,d as k,dt as A,et as j,f as ne,h as M,it as N,k as P,l as F,m as I,nt as L,o as R,p as z,tt as B,u as V,ut as H,w as U,x as re}from"./brush-DtermyaJ.js";var ie={À:{form:[[0,0],[8,14],[32,91],[27,100],[64,100],[61,92],[85,15],[94,0],[57,0],[59,9],[55,23],[33,23],[29,7],[32,0]],hole:[[36,40],[52,40],[44,72]]},V:{form:[[0,101],[39,101],[34,92],[48,32],[65,93],[61,101],[93,101],[86,88],[56,-1],[32,-1],[7,88]]},O:{form:[[2,78],[15,96],[43,104],[69,99],[84,83],[86,27],[75,7],[49,-2],[20,1],[4,16]],hole:[[28,78],[29,26],[37,16],[53,18],[60,26],[59,76],[50,86],[37,85]]},U:{form:[[0,100],[39,100],[33,92],[33,27],[43,17],[54,19],[60,28],[60,91],[54,100],[88,100],[82,90],[82,25],[74,8],[54,-1],[29,0],[11,12],[6,26],[6,90]]},S:{form:[[77,102],[73,69],[61,81],[37,84],[27,79],[28,70],[65,52],[77,42],[78,21],[64,5],[42,-2],[15,2],[4,-1],[4,31],[17,20],[42,16],[53,23],[52,32],[16,49],[5,60],[4,80],[16,95],[37,103],[65,99]]},D:{form:[[0,100],[46,100],[71,94],[85,75],[85,29],[75,10],[54,0],[0,0],[6,11],[6,89]],hole:[[32,83],[32,18],[48,18],[59,30],[59,71],[48,83]]},E:{form:[[0,100],[65,100],[75,104],[71,74],[57,82],[32,82],[32,61],[50,61],[62,67],[60,38],[50,43],[32,43],[32,18],[59,18],[78,30],[71,-1],[0,-1],[6,10],[6,90]]},M:{form:[[0,100],[40,100],[54,54],[71,100],[107,100],[100,91],[101,10],[108,0],[69,0],[76,10],[75,66],[55,12],[45,12],[28,67],[26,10],[32,0],[0,0],[6,10],[8,89]]},I:{form:[[0,100],[43,100],[34,90],[34,10],[42,0],[0,0],[8,11],[8,90]]},R:{form:[[0,100],[57,100],[76,92],[83,75],[80,56],[64,45],[82,11],[93,-1],[60,-1],[42,37],[32,37],[32,10],[39,0],[0,0],[6,10],[6,90]],hole:[[32,83],[32,54],[46,54],[56,62],[56,76],[48,83]]},"!":{form:[[2,97],[38,103],[31,55],[26,33],[9,30]]},T:{form:[[0,73],[3,103],[16,100],[74,100],[87,103],[83,73],[72,81],[56,81],[56,10],[64,0],[21,0],[29,10],[29,81],[13,81]]},N:{form:[[0,100],[33,100],[65,43],[64,91],[58,100],[92,100],[86,90],[85,-1],[64,-1],[27,59],[29,11],[36,0],[0,0],[6,10],[6,90]]}},W={form:[[12,128],[42,128],[55,110],[37,110]]},ae={form:[[5,12],[10,21],[24,22],[31,13],[27,1],[14,-3],[5,2]]};function G(e){let t=[],n=0;for(let r of i(e)){if(r===` `){n+=28;continue}let e=ie[r],i=e=>e.map(([e,t])=>[e+n+.052*t,t-50]);for(let n of r===`À`?[e,W]:r===`!`?[e,ae]:[e])t.push({form:i(n.form),hole:n.hole&&i(n.hole)});n+=Math.max(...e.form.map(e=>e[0]))+9}let r=n-4;for(let e of t)for(let t of[e.form,e.hole])if(t)for(let e of t)e[0]-=r/2;return{outlines:t,span:r}}function oe(e){let{outlines:t,span:n}=G(e),r=new Path2D;for(let e of t)for(let t of[e.form,e.hole])t&&(t.forEach(([e,t],n)=>{n?r.lineTo(e,t):r.moveTo(e,t)}),r.closePath());return{title:r,span:n}}function se(e,t){e.save(),e.translate(t,128),e.fillStyle=`#48110c`,e.strokeStyle=`#f1b347`,e.lineWidth=4,e.beginPath(),e.arc(0,0,49,0,Math.PI*2),e.fill(),e.stroke(),e.fillStyle=`#ffcc5d`;for(let t=0;t<14;t++)e.rotate(Math.PI/7),e.beginPath(),e.ellipse(0,-26,4.7,14,0,0,Math.PI*2),e.fill();e.fillStyle=`#fff6bb`,e.beginPath(),e.arc(0,0,8,0,Math.PI*2),e.fill(),e.restore()}function ce(e,t=!1){let n=document.createElement(`canvas`);n.width=2048,n.height=256;let r=n.getContext(`2d`),i=D(1947),a=(e,t,n,i,a,o)=>{r.fillStyle=o,r.beginPath(),r.moveTo(e,t),r.quadraticCurveTo(e+n*.42,t-a,e+n,t-4),r.lineTo(e+n-4,t+i-5),r.quadraticCurveTo(e+n*.57,t+i-a,e-6,t+i),r.fill()},o=(e,t,n,r,o,s)=>{for(let c=0;c<180;c++){let l=c/180,u=.45+Math.abs(l-.5)*1.12,d=e+i()*s*u,f=i()*s*u;a(d,n+l*r,2048-t-d-f,(.6+i()*3.8)*r/80,5+i()*17,o[c%o.length])}};o(15,9,38,195,[`#1b0e13`,`#211018`,`#0e0a12`,`#291016`],211),o(20,25,48,164,[`#671510`,`#d83a14`,`#a4180c`,`#9f100c`,`#891e0f`],240),o(64,68,64,139,[`#9a1106`,`#ad2014`,`#bd2211`,`#bb1b09`,`#c73014`],158);for(let e of[45,213])for(let t=0;t<13;t++){let n=28+i()*158;a(n,e+13*i(),1958-i()*118-n,i()*2.9,6+12*i(),t%3?`#efb644a8`:`#fff7baa4`)}for(let e=0;e<590;e++){let t=i()*2048,n=5+i()*244;t>198&&t<1850&&n>59&&n<194||(r.fillStyle=e%4?`#f6b942`:`#fff4c4`,r.fillRect(t,n,.87+i()**3*9,.67+2.7*i()))}for(let e of[126,1922])se(r,e);let{title:s,span:c}=oe(e);if(r.translate(1024,126),r.scale(1626/c,-1.47),r.lineJoin=`round`,r.fillStyle=`#150a11`,r.strokeStyle=`#1d0c0b`,r.lineWidth=12,r.translate(1,-5),r.fill(s,`evenodd`),r.stroke(s),t){r.translate(-1,5);for(let e=-6;e<=0;e+=3)r.save(),r.translate(0,e),r.lineWidth=5,r.strokeStyle=e===0?`#9f4b10`:`#531806`,r.stroke(s),r.restore();let e=r.createLinearGradient(0,-50,0,50);e.addColorStop(0,`#e67b13`),e.addColorStop(.33,`#ffcf64`),e.addColorStop(.55,`#ffe99a`),e.addColorStop(.58,`#fff7c9`),e.addColorStop(1,`#ffffed`),r.fillStyle=e,r.fill(s,`evenodd`),r.lineWidth=1.6,r.strokeStyle=`#fff4b1`,r.stroke(s)}return n}function le(e){let t,n=!1;return(r,i)=>{if(!i||!r.length)return;(!t||n!==i.final)&&(t=ce(i.final,!0),n=i.final);let{x:a,y:s,w:c,h:l,angle:u}=o(r,i);e.save(),e.globalAlpha=i.fade,e.translate(a,s),e.rotate(-u),e.drawImage(t,-c/2,-l/2,c,l),e.restore()}}function ue(e,t){let n=e.getContext(`2d`),r=le(n),i=new Image,a=new Image;i.onload=t,a.onload=t,i.src=`./trappes.webp`,a.src=`./koban-or.webp`;let o=1,s=[],c;e.dataset.render=`2d`;let l=(e,t,r=0)=>{n.fillStyle=t,n.fillRect(e.x+r,e.y+r,e.w-2*r,e.h-2*r)},u=(e,t,r=!1)=>{let i=e.x+(t-.43)*e.w*.23,a=n.createLinearGradient(i,e.y,i+e.w*.95,e.y-.17*e.h),o=r?`#e190650c`:`#a2c6ff07`,s=r?`#faaa5d1d`:`#a2ccff2a`;for(let[e,t]of[[0,o],[.16,s],[.19,o],[.2,s],[.28,o],[.8,o],[.85,s],[.92,o]])a.addColorStop(e,t);return a};return{resize(t,r,i,a,l){o=t,s=i,c=a,e.width=Math.round(t*l),e.height=Math.round(r*l),n.setTransform(l,0,0,l,0,0),n.imageSmoothingQuality=`high`},render(t){if(n.clearRect(0,0,e.width,e.height),s.forEach((e,r)=>{let a=Math.max(2,Math.min(6,e.w*.024));l(e,`#421a14`),l(e,r===t.hover?`#fff0ab`:r===t.winning?`#94e6b9`:`#d3a454`,a*.36),l(e,`#32191a`,a),l(e,`#724826`,a+2),l(e,`#18111f`,a+3),l(e,`#0e0a12`,a*2+3);let o=e.w/2-a*1.72,s=e.h-a*3,c=Math.cos(t.doors[r]*1.47),d=u(e,t.focus??.43),f=i.naturalWidth/4,p=i.naturalHeight/2;for(let l of[0,1]){let u=l?e.x+e.w-a*1.5-o*c:e.x+a*1.5;f&&n.drawImage(i,(r%2*2+l)*f,r>1?p:0,f,p,u,e.y+a*1.5,o*c,s),t.occupied?.[r]&&(n.fillStyle=`#130c1f48`,n.fillRect(u,e.y+1.5*a,o*c,s)),n.fillStyle=d,n.fillRect(u,e.y+1.5*a,o*c,s),n.strokeStyle=`#af762f`,n.strokeRect(u,e.y+1.5*a,o*c,s);for(let t of[.274,.726]){let r=l?e.x+e.w-a*2.41:e.x+a*.51;n.fillStyle=`#7e461b`,n.fillRect(r,e.y+e.h*t-a*1.77,a*2,a*3.54),n.fillStyle=`#f1ce7b`,n.fillRect(r+.72,e.y+e.h*t-a*1.523,a*1.23,a*3.046)}}}),c){l(c,`#371818`),l(c,`#bc874a`,2),l(c,`#331e21`,4),n.fillStyle=u(c,t.focus??.43,!0),n.fillRect(c.x+4,c.y+4,c.w-8,c.h-8),n.fillStyle=`#9f632f`;for(let e=1;e<10;e++)n.fillRect(c.x+c.w*e/10,c.y+7,1,c.h-14)}if(a.naturalWidth)for(let e of t.coins){let r=H(e,s,t.doors,c);r&&(n.save(),n.beginPath(),n.rect(r.left,r.top,r.right-r.left,r.bottom-r.top),n.clip(),n.translate(r.x,r.y),n.rotate(e.angle),n.scale(1,-.54),n.beginPath(),n.ellipse(0,0,e.w*.485,e.w*.804,0,0,2*Math.PI),n.clip(),n.globalAlpha=r.opacity*.71,n.drawImage(a,-e.w*.573,-e.w*.867,e.w*1.146,e.w*1.734),n.restore())}let d=A(t.time);for(let e of t.coins.slice().sort((e,t)=>e.layer-t.layer)){n.save(),n.globalAlpha=e.shade,n.translate(e.x,e.y),n.rotate(-e.angle),n.scale(1,Math.max(.15,Math.abs(Math.cos(e.tilt)))),n.shadowColor=`#140a08`,n.shadowOffsetY=3,n.shadowBlur=3,n.beginPath(),n.ellipse(0,0,e.w*.5,e.w*.818,0,0,2*Math.PI),n.fillStyle=`#e8aa2f`,n.fill(),n.clip(),a.naturalWidth&&n.drawImage(a,-e.w*.573,-e.w*.867,e.w*1.146,e.w*1.734);let t=e.x/o-d;Math.abs(t)<.082&&(n.fillStyle=`rgba(255,235,136,`+.353*(1-Math.abs(t)/.082)+`)`,n.fillRect(-e.w,-e.w,e.w*2,e.w*2)),n.restore()}r(s,t.call),e.dataset.ready=`true`},close(){i.onload=null,a.onload=null}}}var de,fe=()=>{let e=new d(de??=te(),256,256,g);return e.wrapS=e.wrapT=E,e.magFilter=f,e.minFilter=h,e.generateMipmaps=!0,e.needsUpdate=!0,e},pe=`
varying vec2 tile;
varying vec3 along,across,normalV,world;
varying float shade;
void main(){
 mat4 local=modelMatrix;
 shade=1.;
 #ifdef USE_INSTANCING
   local*=instanceMatrix;
 #endif
 #ifdef USE_INSTANCING_COLOR
   shade=instanceColor.r;
 #endif
 vec4 p=local*vec4(position,1.);
 tile=uv;
 world=p.xyz;
 along=normalize(local[0].xyz);
 across=normalize(local[1].xyz);
 normalV=normalize(local[2].xyz);
 gl_Position=projectionMatrix*viewMatrix*p;
}`,me=`
uniform sampler2D inkMap, patina;
uniform vec2 pixel;
uniform vec4 stage;
uniform vec4 action;
varying vec2 tile;
varying vec3 along,across,normalV,world;
varying float shade;
const float PI=3.14159265;
vec3 F(vec3 f,float cosine){
 return f+(1.-f)*pow(1.-clamp(cosine,0.,1.),5.);
}
vec3 direct(vec3 n,vec3 v,vec3 light,vec3 colour,vec3 base,float metal,float rough,vec3 f0){
 vec3 l=normalize(light);
 vec3 h=normalize(l+v);
 float nl=max(dot(n,l),0.);
 float nv=max(dot(n,v),.001);
 float nh=max(dot(n,h),.001);
 float a=rough*rough;
 float a2=a*a;
 float d=nh*nh*(a2-1.)+1.;
 float D=a2/(PI*d*d+.0001);
 float k=(rough+1.)*(rough+1.)*.125;
 float vis=.25/(mix(nv,1.,k)*mix(nl,1.,k));
 vec3 spec=F(f0,dot(v,h));
 return colour*nl*((1.-spec)*(1.-metal)*base/PI+spec*D*vis);
}
float raised(vec2 uv) {
 vec3 c=texture2D(inkMap,uv).rgb;
 return dot(c,vec3(.62,.35,.03));
}
float ribbon(float x,float softness){
 return exp(-x*x/softness);
}
void main(){
 vec3 photo=texture2D(inkMap,tile).rgb;
 vec2 delta=max(pixel,.64*fwidth(tile));
 float dx=raised(tile-vec2(delta.x,0.))-raised(tile+vec2(delta.x,0.));
 float dy=raised(tile-vec2(0.,delta.y))-raised(tile+vec2(0.,delta.y));
 vec2 grad=vec2(dx,dy);
 vec2 p=vec2(world.x,-world.y)/stage.xy;
 vec4 grain;
 vec3 base;
 float metal,rough,swell;
 vec2 local;
 float x=p.x+(p.y-.45)*.19;
 float wide=stage.z;
 #ifdef BULLION
   grain=texture2D(patina,tile*1.28);
   float lift=smoothstep(.22,.91,photo.g);
   base=mix(vec3(.64,.214,.031),vec3(1.,.648,.168),lift)*(.72+photo.r*.32);
   base=mix(base,photo*vec3(1.,.96,.795),.735);
   metal=.83;
   rough=.305+.127*grain.a-.064*lift;
   local=(tile-.5)*vec2(2.42,2.117);
   swell=.74;
   grad=grad*.718+local*.131;
 #else
   grain=texture2D(patina,tile*vec2(6.85,4.46));
   local=fract(tile*2.);
   #ifdef TRAY
     local=tile;
     grain=texture2D(patina,tile*vec2(6.32,1.37));
     metal=.059;
     rough=.25+grain.a*.119;
     swell=.13;
     base=vec3(.037,.005,.009)*(.74+.54*grain.b);
     grad=vec2(0.);
   #else
     float gild=smoothstep(.043,.29,photo.r-.31*photo.b);
     metal=.071+gild*.714;
     rough=.24+grain.a*.178+.035*gild;
     swell=.28+.64*gild;
     grad=grad*.535;
     vec3 lacquer=mix(vec3(.0006,.001,.006),vec3(.005,.011,.036),.22+.35*grain.b);
     base=mix(lacquer+photo*.21,mix(photo,vec3(.93,.476,.077),.155),gild);
     base*=.88+.20*grain.b;
   #endif
   grad+=(local-.5)*.032;
 #endif
 grad+=(grain.rg-.5)*vec2(.124,.167)*(.54+metal*.57);
 vec3 n=normalize(normalV+along*grad.x+across*grad.y);
 #ifdef DOUBLE_SIDED
   if(!gl_FrontFacing)n=-n;
 #endif
 vec3 v=normalize(vec3((.46-p.x)*.18,-.22,1.));
 vec3 f0=mix(vec3(.022),base,metal);
 vec3 R=reflect(-v,n);
 float drift=stage.w;
 vec3 key=vec3(-.48+(wide-p.x)*.44,.76,1.);
 vec3 col=direct(n,v,key,vec3(3.21,2.76,2.34),base,metal,rough,f0);
 col+=direct(n,v,vec3(.81,-.32,.82),vec3(1.38,1.52,1.86),base,metal,rough,f0);
 // Amber shōji and a long cool rim, reflected in the black varnish.
 float a=x+.33*R.x+.073*R.y-.142*(wide-.48);
 float w=.004+.064*rough*rough;
 float bars=.79+.21*smoothstep(-.9,-.35,sin(a*144.));
 float light=bars*(.6*ribbon(a-.172,w*1.6)+.82*ribbon(a-.886,w)+.23*ribbon(a-.51,w*.19));
 float silk=ribbon(p.y-.38+.47*R.y-.105*x,.033);
 vec3 env=vec3(.036,.054,.096)+vec3(1.,.65,.28)*light+vec3(.23,.341,.68)*silk;
 vec3 edge=F(f0,max(dot(n,v),0.));
 col+=env*edge*(1.-rough*.43);
 col+=base*(.105+metal*(.535+.042*grain.b));
 // Reflected strip of light follows the hand. Door tint is independent
 // of the answer until a verdict is present in the public view.
 float pearl=ribbon(drift-x-.098*R.x-.048*R.y,.00113);
 float fres=pow(1.-clamp(dot(n,v),0.,1.),3.);
 #ifdef BULLION
   float glint=ribbon(dot(local,vec2(.72,.42))+.42+grad.x*1.4-(wide-.5)*.57,.022);
   col+=vec3(1.,.819,.31)*(.215*glint+.48*pearl+.24*fres);
   col*=shade*vec3(.935,.921,.76);
 #else
   float edgeFade=smoothstep(0.,.068,min(min(local.x,1.-local.x),min(local.y,1.-local.y)));
   col*=(.502+.498*edgeFade)*mix(.485,.806,metal);
   // Slim reflection of the lattice, broken by the grain. Use the same
   // pattern on all doors. A stack slightly shades its own gold engraving.
   float mirror=local.x+.18*(local.y-.5)+.252*R.x+.18*R.y-.24*(wide-.53);
   #ifdef TRAY
     mirror=fract((mirror-.14*(local.y-.5))*1.835);
   #endif
   float panes=.42+.58*smoothstep(-.75,-.53,sin(102.*mirror));
   float slats=panes*(ribbon(mirror-.104,.0023)+.51*ribbon(mirror-.864,.0043));
   #ifdef TRAY
     col+=vec3(.028,.017,.022)*slats*edgeFade;
   #else
     col+=vec3(.033,.048,.077)*slats*(.94-metal)*edgeFade;
   #endif
   col*=1.-action.w*metal*.431;
   col+=vec3(.89,.581,.181)*(.125*pearl*swell+.056*fres);
   col*=1.-.72*action.x;
   col+=vec3(.098,.041,.013)*action.y*(.19+swell);
   col+=vec3(.298,.873,.434)*action.z*(.08+.36*swell);
 #endif
 gl_FragColor=vec4(clamp(col/(1.+max(col-.65,0.)*.83),0.,1.),1.);
 #include <colorspace_fragment>
}`;function he(){let e=fe(),t=new N(1,1,.42,-.22);return{make:(n,r)=>{let i=r===`door`?new L(1/1774,1/887):new L(1/256,1/384);return new b({uniforms:{inkMap:{value:n},patina:{value:e},pixel:{value:i},stage:{value:t},action:{value:new N}},defines:r===`coin`?{BULLION:1}:r===`tray`?{TRAY:1}:{},vertexShader:pe,fragmentShader:me,side:r===`coin`?2:0})},grain:e,resize:(e,n)=>{t.x=e,t.y=n},light:(e,n)=>{t.z=e,t.w=A(n)},close:()=>e.dispose()}}function ge(e,t,n,r){let i=new v(new Float32Array(200),4);i.setUsage(u);let a=n.clone();a.setAttribute(`inset`,i);let o=new y(a,new b({transparent:!0,blending:2,depthWrite:!1,side:2,uniforms:{copper:{value:t},surface:{value:r}},vertexShader:`
    attribute vec4 inset;
    varying vec4 limits;
    varying vec2 mark,screen;
    varying float energy;
    void main(){
      vec4 v=instanceMatrix*vec4(position,1.);
      screen=vec2(v.x,-v.y);mark=uv;limits=inset;energy=instanceColor.r;
      gl_Position=projectionMatrix*viewMatrix*v;
    }`,fragmentShader:`
    uniform sampler2D copper,surface;
    varying vec4 limits;
    varying vec2 mark,screen;
    varying float energy;
    void main(){
     vec2 dist=min(screen-limits.xy,limits.zw-screen);
     if(min(dist.x,dist.y)<0.)discard;
     vec4 wood=texture2D(surface,screen/vec2(167.,55.));
     vec2 p=mark+(wood.rg-.5)*.042;
     vec3 glint=texture2D(copper,p,1.3).rgb;
     float f=1.-smoothstep(.76,1.,length((mark-.5)*vec2(2.396,2.127)));
     gl_FragColor=vec4(glint*vec3(1.,.76,.46),energy*f*(.54+.71*wood.b)*(.48+.92*mark.y));
     #include <colorspace_fragment>
    }`}),50);o.frustumCulled=!1,o.instanceMatrix.setUsage(u),o.setColorAt(0,new U(1,1,1)),o.renderOrder=1,e.add(o);let s=new S,c=new U;return(e,t,n)=>{let r=0;for(let a of e.coins){let l=H(a,t,e.doors,n);l&&(s.position.set(l.x,-l.y,9.21),s.rotation.set(-a.tilt,-a.face,-a.angle),s.scale.set(a.w,a.w*(.893+.1*a.float),.1),s.updateMatrix(),o.setMatrixAt(r,s.matrix),o.setColorAt(r,c.setScalar(l.opacity)),i.setXYZW(r,l.left,l.top,l.right,l.bottom),r++)}o.count=r,o.visible=r>0,r&&(o.instanceMatrix.needsUpdate=i.needsUpdate=!0,o.instanceColor.needsUpdate=!0)}}var _e=({w:e,h:t})=>Math.max(2.2,Math.min(e/52,t/19,6));function ve(){let e=[],t=[],n=[];for(let[r,[i,a,o]]of[[.078,.58,16768437],[.22,.47,15180356],[.26,.34,6822672],[.67,.43,16763235],[.79,.32,12679714],[.81,.16,4791831],[.956,.23,16760661],[1,0,9191439]].entries()){let s=new U(o);for(let o=0;o<48;o++){let c=o/48*M,l=Math.sin(6*c)**2,u=i*(r===3||r===4?.73+.27*l:1);e.push(u*Math.cos(c),u*Math.sin(c),a*(r===3?.16+.84*l:1));let d=r===3?.2+.8*l:1;n.push(d*s.r,d*s.g,d*s.b);let f=r*48+o,p=r*48+(o+1)%48;r?t.push(f-48,f,p,p,p-48,f-48):o>0&&o<47&&t.push(0,f,p)}}return F(e,t,n)}function ye(e,t){let n=[],r=new S;for(let e of t){let{x:t,y:i,w:a,h:o}=e,s=_e(e),c=(e,a,o,c)=>{r.position.set(t+e,-i-a,o*s),r.scale.setScalar(c*s),r.updateMatrix(),n.push(r.matrix.clone())};for(let e of[!0,!1]){let t=e?1.98*s:o-1.98*s;for(let e of[1.98*s,a-1.98*s])c(e,t,1.67,.884);let n=Math.floor(a/Math.max(20,5.6*s));for(let t=1;t<n;t++)c(a*t/n,e?.931*s:o-.931*s,1.404,.318)}}if(!n.length)return;let i=new y(ve(),new m({vertexColors:!0,shininess:54,specular:16565097}),n.length);n.forEach((e,t)=>i.setMatrixAt(t,e)),i.name=`Rosaces en laiton`,e.add(i)}function be(e,t){let{outlines:n,span:r}=G(t),i=new P(n.map(({form:e,hole:t})=>{let n=new c(e.map(([e,t])=>new L(e,t)));return t&&n.holes.push(new p(t.map(([e,t])=>new L(e,t)))),n}),{steps:1,depth:14,bevelEnabled:!0,bevelSegments:2,bevelSize:2.08,bevelThickness:2.86});i.translate(0,0,-12);let a=new b({transparent:!0,uniforms:{span:{value:r},shine:{value:0},fade:{value:1}},vertexShader:`
      varying vec3 p;
      varying vec3 n;
      void main(){
        p = position;
        n = normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
      }
    `,fragmentShader:`
      varying vec3 p;
      varying vec3 n;
      uniform float shine, span, fade;
      void main(){
        vec3 N=normalize(n);
        float y=clamp(.5 + p.y*.01,0.,1.);
        float d=abs(p.x/span - p.y*.00032 - shine);
        float flash=exp(-1850.*d*d)+.27*exp(-190.*d*d);
        float top=clamp(dot(N,normalize(vec3(-.55,.88,.12)))*.65+.48,0.,1.);
        vec3 hue=mix(vec3(.085,.008,.001),vec3(.69,.093,.003),top);
        if(N.z > .05) {
          hue=mix(vec3(.235,.034,.002),vec3(1.,.616,.103),top);
          hue=mix(hue,vec3(1.,1.,.76),smoothstep(.72,.99,top));
        }
        if(N.z > .985){
          hue=mix(vec3(1.,.33,.012),vec3(1.,.815,.24),smoothstep(-.05,.55,y));
          hue=mix(hue,vec3(1.,.951,.686),smoothstep(.5,.548,y-.07*p.x/span));
          hue=mix(hue,vec3(1.,1.,.967),smoothstep(.54,.91,y));
          hue+=.019*sin(p.y*8.3+sin(p.x*.1));
        }
        hue+=vec3(.75,.73,.68)*flash*(.38+.62*N.z);
        gl_FragColor=vec4(hue,fade);
        #include <colorspace_fragment>
      }
    `}),s=new l(i,a);e.add(s),s.renderOrder=83;let u=new re(ce(t));u.colorSpace=T,u.anisotropy=4;let d=new l(new _(1,1),new C({map:u,transparent:!0,depthWrite:!1}));e.add(d),d.renderOrder=82;let f=xe(e);return(t,n)=>{let{x:i,y:c,w:l,h:u,angle:p,pitch:m,gleam:h}=o(t,n);e.position.set(i,-c,870),e.rotation.z=p,d.position.z=-105,d.scale.set(l,u,1),d.material.opacity=n.fade,s.scale.set(.794*l/r,1.47*u/256,1.47*u/256),s.rotation.x=-m,s.position.y=.0078*u,a.uniforms.shine.value=h,a.uniforms.fade.value=n.fade,f(l,u,n)}}function xe(e){let t=D(3912),n=Array.from({length:44},()=>({side:t()<.5?-1:1,dt:t()*.52,x:t(),y:t(),tilt:t()*6,r:t()})),r=new y(new _(1,1),new C({transparent:!0,depthWrite:!1,color:16770711,blending:2}),n.length);r.frustumCulled=!1,r.renderOrder=84,e.add(r);let i=new S;return(e,t,a)=>{r.visible=!a.quiet,!a.quiet&&(r.material.opacity=a.fade,n.forEach((n,o)=>{let s=Math.max(0,Math.min(1,(a.age-n.dt)*.86)),c=Math.sin(s*Math.PI)*t*(.013+.033*n.r);i.rotation.z=n.tilt+s*(.9+n.x*1.67),i.position.set(e*n.side*(.287+n.x*.092+s*.115),t*(n.y-.5)*(.41+.611*s),73),i.scale.set(c,.41*c,1),i.updateMatrix(),r.setMatrixAt(o,i.matrix)}),r.instanceMatrix.needsUpdate=!0)}}function Se(e){let t=V(e),n,r=!1;t.visible=!1;let i=e=>{n&&e===r||(n&&(O(t),t.clear()),r=e,n=be(t,r))};return{prepare:i,render(e,r){t.visible=!!r,r&&(i(r.final),n(e,r))}}}var{mesh:K,ball:q,box:J,disk:Ce,hoop:we}=I(),Y=`+#e7a74a`,X=`+#ac6122`,Z=`~#312930`,Te=`~#822519`,Ee=`#5b2a1c`,De=`*#141016`,Oe=`+#ffd379`;function Q(e,t,n,r,i,a,o){for(let s of[-1,1])J(e,o,0,s*(n/2-r),i,t-2*r+a,a,a),J(e,o,s*(t/2-r),0,i,a,n-2*r,a)}function ke(e,t,n,r,i){let a=[],o=[],s=[],c=[0,.041,.046,.09,.16,.173,.221,.296,.311,.491],l=[4203549,8210472,1904660,3283232,1314842,6172704,2167322,1380120,3415580,788752];for(let[e,i]of c.entries()){let c=t*(.5-.584*i),u=n*(.5-.646*i),d=-r*(.59+.62*i),f=new U(l[e]);for(let[e,t]of[[-1,-1],[1,-1],[1,1],[-1,1]]){a.push(c*e,u*t,d);let n=t>0?1.13:.64;s.push(f.r*n,f.g*n,f.b*n)}if(e)for(let t=0;t<4;t++){let n=e*4+t,r=e*4+(t+1)%4;o.push(n-4,r-4,n,r-4,r,n)}}K(e,F(a,o,s),`=#ffffff`),K(e,new _(t+i,n+i),`=#0b0910`,0,0,-r+.92*i);for(let a=0;a<6;a++)for(let o of[-1,1]){let s=(a-2.5)*t/6.56;q(e,`=#825442`,s,o*n*.424,-r*.591,i*.25,i*.16,.71,7),J(e,`=#241116`,s,o*n*.418,-r*.595,.765,n*.062,.34)}}function Ae(e){let t=[0,0,0],n=[];for(let e=0;e<8;e++){let r=M*e/8,i=e%2?.185:1;t.push(Math.cos(r)*i*.687,Math.sin(r)*i,0),n.push(0,e+1,(e+1)%8+1)}let r=new y(F(t,n),new C({color:16774845}),16);r.frustumCulled=!1,e.add(r);let i=new S;return(e,t)=>{if(r.visible=!!e&&t>.427&&t<1.817,!(!e||!r.visible)){for(let n=0;n<16;n++){let a=Math.min(1,Math.max(0,(t-.427-n%6*.116)/.794)),o=M*n/16,s=e.x+e.w*(.5+Math.cos(o)*(.138+.266*a)),c=e.y+e.h*(.535+Math.sin(o)*(.059+.28*a)-.179*a);i.position.set(s,-c,165),i.rotation.z=.887*a,i.scale.setScalar(Math.sin(Math.PI*a)*(.042+n%3*.024)*e.h),i.updateMatrix(),r.setMatrixAt(n,i.matrix)}r.instanceMatrix.needsUpdate=!0}}}function je(e,t,n,r,i){let{w:a,h:o}=n,s=_e(n),c=V(e,n.x+a/2,-n.y-o/2,0),l=V(c),u=a-s*3.86,d=o-s*3.92;J(l,De,0,-s*.25,-a-2,a,o-s*.51,s),J(l,Ee,0,s*.31,-a+.11,a-s*.16,o-s*.73,s*.86),Q(l,a,o,s*.58,s*.558,s*.886,X),Q(l,a,o,s*1.14,s*.849,s*.494,Y),Q(l,a,o,s*1.57,s*.68,s*.425,Z),Q(l,a,o,s*1.717,s*.978,s*.108,Oe),ke(l,u,d,a,s);let f=new C({color:16769689,transparent:!0,opacity:.32,depthWrite:!1,blending:2});for(let e of[-1,1]){J(l,f,e*(a/2-s*1.06),0,1.3*s,.85*s,o-s*1.55,.47),J(l,f,0,e*(o/2-s*1.14),1.37*s,a-s*1.4,s*.61,.37);for(let t of[-1,1]){let n=V(l,e*(a/2-s*1.977),t*(o/2-s*1.983),1.351*s);J(n,Y,0,0,0,s*2.941,s*2.941,s*.263),J(n,X,-e*s*.885,0,0,s*3.59,s*1.761,s*.36),J(n,X,0,-t*s*.885,.01,s*1.761,s*3.59,s*.36),q(n,Z,0,0,s*.156,s*.841,s*.841,s*.334,12);let r=V(l,e*(u/2+.102*s),t*d*.237,s*1.553),i=Math.min(d*.341,s*7.28);Ce(r,Z,0,0,0,s*.817,s*.817,i,16);for(let e of[-1,0,1])Ce(r,e?Y:X,0,i*.304*e,0,s*.87,s*.87,i*.259,16),Ce(r,Oe,0,i*.304*e+i*.088,0,s*.906,s*.906,i*.041,14)}}k(l);let p=[-1,1].map(e=>{let n=V(c,e*u/2,0,s*1.188),a=u*.5-s*.228,o=V(n,-e*a*.5,0,0),l=new _(a,d),f=l.getAttribute(`uv`);for(let t=0;t<f.count;t++){let n=r%2*.5+(e===-1?0:.25)+f.getX(t)*.25,i=(r>1?0:.5)+f.getY(t)*.5;f.setXY(t,n,i)}let p=i.make(t,`door`);K(o,l,p),J(o,Z,0,0,-s*.777,a,d,s*1.46),J(o,Y,-e*(a/2-.552),0,0,.989,d,.469);for(let t of[-1,1]){J(o,X,0,t*(d/2-1.42),.023,a,.885,.378),J(o,Oe,0,t*(d/2-2.915),.021,a,.467,.241);let n=e*(a*.5-s*.962),r=t*d*.237;J(o,X,n,r,s*.155,s*3.46,s*1.906,s*.398),J(o,Y,n-s*.859*e,r,s*.36,s*2.543,s*1.313,s*.3),q(o,Z,n-s*1.459*e,r,s*.597,s*.511,s*.511,s*.192,10),q(o,Oe,n-s*1.459*e,r,s*.782,s*.266,s*.266,s*.185,10)}return R(o),{leaf:n,s:e,mat:p}});return(e,t,n,r,i)=>{for(let{leaf:a,s:o,mat:s}of p)a.rotation.y=-o*e*1.476,s.uniforms.action.value.set(e,r?1:n?0:t*.49,n?t:0,+!!i);f.opacity=r?1:n?.856:.22+t*.341,f.color.set(r?16769944:n?10289092:16760653)}}function Me(e,t,n){let{x:r,y:i,w:a,h:o}=t,s=V(e,r+a/2,-i-o/2,5),c=Math.min(5,a/120,o*.061);J(s,De,0,0,-2,a,o,4),J(s,Te,0,0,-1,a-2*c,o-c*2,4),J(s,`~#391d1c`,0,0,0,a-c*3,o-c*3,3),Q(s,a,o,c*.67,2,c*.57,X),Q(s,a,o,c*1.218,2,c*.22,Y),K(s,new _(a-3.1*c,o-c*3.1),n.make(n.grain,`tray`),0,0,1.662);for(let e=0;e<10;e++){let t=(e-4.5)*a/10;we(s,`*#825339`,t,0,2,Math.min(a/43,o/3.5),c*.106).scale.y=1.33,e<9&&J(s,X,t+a/20,0,2,c*.25,o-3*c,c*.13);for(let e of[-1,1])q(s,Oe,t,e*(o/2-c),2.17,c*.474,c*.474,c*.437,9)}R(s)}function Ne(){let e=[0,0,.067],t=[],n=[.5,.5];for(let r=0;r<32;r++){let i=r*M/32,a=Math.cos(i),o=Math.sin(i);e.push(.483*a,.809*o,.067),n.push(.5+.413*a,.5+.471*o),t.push(0,r+1,(r+1)%32+1)}return F(e,t,void 0,n)}function Pe(e,t,n){let r=Ne(),i=new x(.49,.487,.124,32,1).rotateX(Math.PI/2).scale(1,1.66,1),a=new B(.481,.016,5,32).scale(1,1.672,1).translate(0,0,.063),o=(t,n)=>{let r=new y(t,n,50);return r.frustumCulled=!1,r.instanceMatrix.setUsage(u),e.add(r),r},s=o(r,n.make(t,`coin`)),c=ge(e,t,r,n.grain),l=o(i,new m({color:13074709,specular:16770459,shininess:44})),d=o(a,new m({color:16761401,specular:16772018,shininess:40})),f=o(new _(1.472,2.291),new b({transparent:!0,depthWrite:!1,vertexShader:`
        varying vec2 offset;
        void main(){
          offset=uv-.5;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,fragmentShader:`
        varying vec2 offset;
        void main(){
          float occlusion=1.-smoothstep(.227,.477,length(offset));
          gl_FragColor=vec4(.046,.016,.063,occlusion*.51);
        }`}));for(let e of[s,l,d])e.setColorAt(0,new U),e.instanceColor.setUsage(u);let p=[s,l,d,f],h=new S,g=new U;return(e,t,n)=>{c(e,t,n),e.coins.forEach((e,t)=>{let n=34+e.layer*5.61+e.float*133;h.position.set(e.x+1.6+e.float*2,-e.y-e.w*(.082+e.float*.186),n-e.w*.422),h.scale.setScalar(e.w),h.rotation.set(0,0,e.angle),h.updateMatrix(),f.setMatrixAt(t,h.matrix),h.position.set(e.x,-e.y,n),h.rotation.set(e.tilt,e.face,e.angle),h.updateMatrix(),g.setScalar(e.shade);for(let e of[s,l,d])e.setMatrixAt(t,h.matrix),e.setColorAt(t,g)});for(let t of p)t.count=e.coins.length,t.instanceMatrix.needsUpdate=!0,t.instanceColor&&(t.instanceColor.needsUpdate=!0)}}function Fe(e,t,n=!1){let r=z(e,!0),i=new ee;ne(i);let a=V(i),o=V(i),s=0,c=0,l=0,u=!0,d=(e,t)=>e===t||!!(e&&t&&e.x===t.x&&e.y===t.y&&e.w===t.w&&e.h===t.h),f=new w(0,1,0,-1,1,5100);f.position.z=2200;let p=!1,m=!1,h=2,g=()=>{h--,m||t()},v=e=>{let t=new j().load(e,g,void 0,g);return t.colorSpace=T,t.anisotropy=Math.min(4,r.capabilities.getMaxAnisotropy()),t},y=v(`./trappes.webp`),b=Ae(i),x=Se(i),S=[],C,E=he(),D=v(`./koban-or.webp`),te=Pe(i,D,E),k=[],A=document.createElement(`canvas`);A.className=`firstBoard`,A.ariaHidden=`true`;let M=ue(A,t);e.parentElement.insertBefore(A,e);let N=V(i);N.visible=!1;let P=()=>{M&&(M.close(),M=void 0,A.remove(),A.width=A.height=1)};e.dataset.render=`3d`,x.prepare(n);for(let e of[`door`,`tray`])K(N,new _(1,1),E.make(e===`tray`?E.grain:y,e));let F=I();F.box(N,`=#0e1321`,0,0,0,1,1,1),F.box(N,`+#e4a449`,0,0,0,1,1,1);let L=r.getContext(),R=!1,B=null;return r.compileAsync(i,f).then(()=>{m||(p=!0,t())}).catch(()=>{m||(e.dataset.render=`2d`)}),{resize(e,t,n,r,i){(s!==e||c!==t||l!==i)&&(u=!0,s=e,c=t,l=i,f.right=e,f.bottom=-t,f.updateProjectionMatrix(),E.resize(e,t)),(n.length!==S.length||n.some((e,t)=>!d(e,S[t])))&&(O(a,!0),a.clear(),S=n,n.length&&x.prepare(n.length===2),k=n.map((e,t)=>je(a,y,e,t,E)),ye(a,n)),d(C,r)||(O(o,!0),o.clear(),C=r,r&&Me(o,r,E)),M?.resize(e,t,n,r,i)},render(n){if(M){if(!R&&p&&!h&&(B=L.fenceSync(L.SYNC_GPU_COMMANDS_COMPLETE,0),L.flush(),R=!0),!R||B&&L.clientWaitSync(B,0,0)===L.TIMEOUT_EXPIRED){M.render(n),R&&t();return}B&&L.deleteSync(B),B=null}u&&=(r.setDrawingBufferSize(s,c,l),!1),k.forEach((e,t)=>e(n.doors[t],n.emphasis,t===n.winning,t===n.hover,n.occupied?.[t]??!1)),E.light(n.focus??.46,n.time),te(n,S,C),b(n.coins.length?S[n.winning]:void 0,n.time),x.render(S,n.call),r.render(i,f),P(),e.dataset.ready=`true`},close(){m=!0,B&&L.deleteSync(B),P(),O(i),y.dispose(),D.dispose(),E.close(),r.dispose()}}}var $=(e,t,n)=>e+(t-e)*n,Ie=e=>1-(1-r(e))**3;function Le(o,c){let l=o.parentElement,u=matchMedia(`(prefers-reduced-motion: reduce)`),d=!0,f=!1,p=.43,m=e=>{if(u.matches||e.pointerType===`touch`)return;let t=_.getBoundingClientRect();if(e.clientY<t.top||e.clientY>t.bottom||t.width<=0)return;let n=r((e.clientX-t.left)/t.width);Math.abs(p-n)<.008||(p=n,z=Math.max(z,performance.now()+165))},h=()=>{d=!0};u.addEventListener(`change`,h);let g,_=o,v=()=>{g?.close(),_!==o&&_.remove(),_=document.createElement(`canvas`),_.className=o.className,_.ariaHidden=`true`,l.insertBefore(_,o),o.style.visibility=`hidden`,g=ue(_,h)};try{g=Fe(o,h,c().view.game.n===8)}catch{v()}let y=0,b=0,x=1,S=[],C,w={},T=!0,E=!0,ee=()=>{let e=_.getBoundingClientRect();if(y=e.width,b=e.height,!y||!b)return;S=Array.from(l.querySelectorAll(`.pit`),t=>s(t.getBoundingClientRect(),e));let t=l.querySelector(`.treasury`);C=t?s(t.getBoundingClientRect(),e):void 0,w={};for(let t of l.querySelectorAll(`[data-zone]`))w[t.dataset.zone]=s(t.getBoundingClientRect(),e);x=Math.min(devicePixelRatio||1,2,Math.sqrt(15e5/(y*b))),g.resize(y,b,S,C,x),T=!1,d=!0},D=()=>{f||(v(),T=!0)};o.addEventListener(`webglcontextlost`,D);let O=new ResizeObserver(()=>{T=!0});O.observe(l);let te=()=>{O.disconnect(),O.observe(l),l.querySelectorAll(`.pit,.treasury`).forEach(e=>O.observe(e))},k=new IntersectionObserver(e=>{E=e[0].isIntersecting,d=!0});k.observe(o);let A=e=>{let t=w[e.zone];if(t)return{x:t.x+t.w*e.x,y:t.y+t.h*e.y}},j={doors:[],winning:-1,coins:[],time:0,emphasis:0,hover:-2},ne=0,M=0,N=``,P=`lobby`,F=``,I=0,L=-1/0,R=1/0,z=0,B=``,V=-2;l.addEventListener(`pointermove`,m,{passive:!0});let H=new Map,U=new Map,re=new Map;function ie(o){if(f||(ne=requestAnimationFrame(ie),!E||document.hidden||l.hidden))return;let s=c(),{view:m,local:h}=s,v=m.game,x=u.matches;if(v.phase!==P||F!==v.round){let n=Math.max(0,m.now-v.since);L=v.phase===`bet`&&n<1450?o-(P===`think`?0:n):-1/0,R=1/0,(F!==v.round||e(v.phase)!==e(P))&&te(),P=v.phase,H.clear(),I=o,T=!0,z=Math.max(o+(e(P)?1900:330),L+1e3*t(v.n===8)+60),F!==v.round&&(F=v.round,H.clear(),re.clear(),U.clear())}if(T&&ee(),!y||!b||!S.length)return;let w=v.hands||[],D=String(m.version);(D!==N||V!==s.hover||B!==(h?.grip||``))&&(N=D,V=s.hover,B=h?.grip||``,z=Math.max(z,o+415));let O=(o-I)*.001;if(!d&&!w.length&&!h&&!H.size&&o>z&&M>z&&P!==`suspense`&&(x||!(P===`think`||P===`bet`)||o-M<49||O%8.64>2.22&&(M-I)*.001%8.64>2.22)||!d&&o-M<(h?10:w.length?16:21))return;let k=1-Math.exp(-Math.min((o-M)*.018,2));M=o,d=!1;let W=e(P),ae=new Map,G=s.carrying??=[];G.length=0;let oe=(e,t,n,i)=>{let a=A(e);a&&(P===`bet`&&!x&&t.length&&G.push({x:r(a.x/y),y:r(a.y/b),amount:t.length/Math.max(1,v.total),seat:m.people.findIndex(e=>e.id===i)}),t.forEach((e,r)=>ae.set(e,{...a,i:r,own:n,n:t.length})))};for(let e of w)e.player===m.me&&h?.grip===e.grip||oe(m.cursors.find(t=>t.player===e.player&&t.grip===e.grip)||e.point,e.ids,!1,e.player);if(h&&!W&&P===`bet`){let e=w.find(e=>e.grip===h.grip&&e.player===m.me);oe(h.point,e?.ids||h.ids,!0,m.me)}G.length>1&&G.sort((e,t)=>e.seat-t.seat);let se=(o-L)/1e3;(h||w.length||v.piles.some(Boolean))&&(R=Math.min(R,se)),j.call=n(se,v.n===8,x,R);let ce=j.call?i(j.call.final):``;_.dataset.call!==ce&&(_.dataset.call=ce),j.winning=W?v.correct:-1,j.occupied=v.piles.map(e=>e>0),j.time=x?0:O,j.emphasis=P===`suspense`?x?.24:.56+.44*Math.sin(O*8):W?Ie(O*1.6):0,j.hover=V;let le=G.length?G.reduce((e,t)=>e+t.x,0)/G.length:p;j.focus=x?.43:$(j.focus??.43,le,k),j.doors=S.map((e,t)=>W&&v.correct!==t?x?1:Ie((O-t*.138-.074)/.662):0);let ue=[];for(let e=0;e<v.pieces.length;e++){let t=v.pieces[e],n=t.zone,i=n===-1?C:S[n];if(!i)continue;let s=ae.get(e),c={...a(v,e,i),id:e,float:0,tilt:.29,face:0,shade:1},l=U.get(e),u=s?`up`:n+`-`+t.slot;if(s){H.delete(e);let t=Math.floor(s.i/5),n=s.i%5,i=Math.min(y/11,Math.max(31,Math.min(49,b*.143))),a=r(s.x+(n-Math.min(s.n-1,4)/2)*i*.159+t*i*.084,i*.6,y-i*.6),u=r(s.y-i*.253+n*i*.079-t*i*.121,.851*i,b-i*.852),d=x||s.own||!l?1:k;c.x=$(l?.x??a,a,d),c.y=$(l?.y??u,u,d),c.angle=-.121-n*.045+(x?0:Math.sin(o*.004+t)*.081),c.w=i,c.layer=40+s.i,c.float=1,c.tilt=x?.15:.175+Math.sin(o*.005)*.137}else if(W&&n!==v.correct){let t=x?1:r((O-n*.138-.105-e%7*.024)/.74);if(t===1)continue;c.x=$(c.x,i.x+i.w*.5,t*.918),c.y=$(c.y,i.y+i.h*.5,t)+t*t*i.h*.116,c.w*=1-t*t,c.angle+=t*(e%2?2:-2.2),c.tilt+=t*4.52,c.face=.67*t,c.shade=1-.92*t}else if(!x){l&&re.get(e)!==u&&H.set(e,{start:o,initial:l});let t=H.get(e);if(t){let n=r((o-t.start)/220),i=Ie(n),a=t.initial,s=Math.sin(Math.PI*n);c.x=$(a.x,c.x,i),c.y=$(a.y,c.y,i)-s*Math.min(31,b*.1),c.w=$(a.w,c.w,i)+s*5,c.angle=$(a.angle,c.angle,i)+s*.28,c.tilt+=s*.273,c.float=1-n,n>=1&&H.delete(e)}W&&O<1.6&&(c.y-=Math.sin(r((O-.58-e%5*.032)/.48)*Math.PI)*6)}U.set(e,c),re.set(e,u),ue.push(c)}j.coins=ue,g.render(j)}return ne=requestAnimationFrame(ie),()=>{f=!0,cancelAnimationFrame(ne),O.disconnect(),u.removeEventListener(`change`,h),l.removeEventListener(`pointermove`,m),k.disconnect(),g.close(),_!==o&&_.remove(),o.style.removeProperty(`visibility`),o.removeEventListener(`webglcontextlost`,D)}}export{Le as table};