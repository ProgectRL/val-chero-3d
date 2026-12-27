import * as T from 'three';
import {OrbitControls} from 'three/addons/OrbitControls.js';
const $=s=>document.querySelector(s), raw=id=>document.getElementById(id).textContent.trim();
const LX=23040,LZ=29440,TS=1280,NX=18,NZ=23;
// WEB: versione pubblica, dati in file separati e foto lette dal servizio della Regione
const WEB=!!window.VC_WEB,mobile=matchMedia('(pointer:coarse)').matches;
const FILE={dem:'dati/quote.bin',campi:'dati/campi.webp'};
const bytes=async id=>{const q=await fetch(WEB?FILE[id]:'data:;base64,'+raw(id));if(!q.ok)throw Error('dati non raggiungibili ('+id+')');return new Uint8Array(await q.arrayBuffer())};
const bitmap=async id=>createImageBitmap(new Blob([await bytes(id)],{type:'image/webp'}));
const stato={modo:0,curve:true,passo:0,ex:1,luoghi:true,case:true,bacino:true,quote:true,libero:()=>false};
const V=WEB?await(await fetch('dati/luoghi.json')).json():JSON.parse(raw('vett'));

/* ---------- quote ---------- */
const buf=new Uint8Array(await new Response(new Blob([await bytes('dem')]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
function dec(o,W,H){const n=W*H,a=new Float32Array(n),q=new Int32Array(n);
  for(let i=0;i<n;i++){const r=buf[o+i]|buf[o+n+i]<<8,d=(r>>>1)^-(r&1),x=i%W,l=x?q[i-1]:0,u=i>=W?q[i-W]:0,c=x&&i>=W?q[i-W-1]:0;q[i]=(d+l+u-c)&65535;a[i]=q[i]*.025}return a}
const CW=1153,CH=1473,C=dec(0,CW,CH);const FT=new Map();
V.fine.forEach(([i,j],k)=>FT.set(i+j*NX,dec(CW*CH*2+k*257*257*2,257,257)));
const bil=(a,W,H,x,y)=>{x=Math.min(Math.max(x,0),W-1.001);y=Math.min(Math.max(y,0),H-1.001);const i=x|0,j=y|0,f=x-i,g=y-j,k=j*W+i;return(a[k]*(1-f)+a[k+1]*f)*(1-g)+(a[k+W]*(1-f)+a[k+W+1]*f)*g};
// Veleia: la griglia a 5 m smussa il ripiano del foro e quello delle terme, qui rimessi in piano (quota del foro 458 m)
// contorno dell'ovale (metri da x 7000, z 21000) e quota del suo prato
const OVA=[[152.6,136.3],[148,137.6],[143.5,140.7],[139.5,144.5],[137,148.6],[136.2,150.4],[135,156],[135.3,161],[137.3,165.4],[139.2,168.2],[141.4,169.8],[146,170],[152,166.5],[157,161],[160,154.5],[161.3,148],[160.3,140.5],[155.4,137]],OVB=474.8;
{const f=FT.get(5+16*NX),met=(x0,x1,z0,z1,q)=>{for(let z=z0;z<=z1;z+=5)for(let x=x0;x<=x1;x+=5)f[(520+z)/5*257+(600+x)/5]=typeof q=='function'?q(z):q};if(f){met(30,80,65,110,458.2);met(45,80,115,115,458.4);met(35,70,50,60,z=>456.8+(z-50)*.11);met(5,20,150,170,464.3);terraOvale(f)}}
function quota(x,z){const i=Math.floor(x/TS),j=Math.floor(z/TS);if(i>=0&&j>=0&&i<NX&&j<NZ){const f=FT.get(i+j*NX);if(f)return bil(f,257,257,(x-i*TS)/5,(z-j*TS)/5)}return bil(C,CW,CH,x/20,z/20)}
const dentro=(x,z)=>x>=0&&z>=0&&x<=LX&&z<=LZ;

/* ---------- scena ---------- */
const canvas=$('#gl'),ov=$('#ov'),cx=ov.getContext('2d');
const R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
R.outputColorSpace=T.LinearSRGBColorSpace;R.setPixelRatio(Math.min(devicePixelRatio,mobile?1.6:2));
const S=new T.Scene(),cam=new T.PerspectiveCamera(42,1,2,90000);
const ctl=new OrbitControls(cam,canvas);Object.assign(ctl,{enableDamping:true,dampingFactor:.09,screenSpacePanning:false,maxPolarAngle:1.53,minDistance:5,maxDistance:42000,zoomSpeed:1.1});
ctl.mouseButtons={LEFT:T.MOUSE.PAN,MIDDLE:T.MOUSE.DOLLY,RIGHT:T.MOUSE.ROTATE};ctl.touches={ONE:T.TOUCH.PAN,TWO:T.TOUCH.DOLLY_ROTATE};
let sporco=3,soloCielo=false;const tocca=()=>{sporco=3;soloCielo=false};ctl.addEventListener('change',tocca);
const tex=(img,o={})=>{const t=new T.Texture(img);t.flipY=false;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=8;Object.assign(t,o);t.needsUpdate=true;return t};
const nero=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);nero.needsUpdate=true;
$('#fase').textContent='Stendo le foto aeree…';
const bC=await bitmap('campi');let bAll,bV;
if(WEB){bV=document.createElement('canvas');bV.width=bV.height=2;bAll=document.createElement('canvas');bAll.width=mobile?1800:2880;bAll.height=mobile?2300:3680;sfondoQuote(bAll)}else[bAll,bV]=await Promise.all(['foto','veleia'].map(bitmap));
// finché le foto non arrivano (o senza rete) il terreno è colorato secondo la quota
function sfondoQuote(c){const w=(CW-1)/2,h=736,a=document.createElement('canvas');a.width=w;a.height=h;const g=a.getContext('2d'),I=g.createImageData(w,h),P=[[55,120,142,100],[200,158,160,108],[450,166,140,88],[800,128,102,72],[1300,186,178,164]];
 for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k+=4){const q=C[y*2*CW+x*2];let i=0;while(i<3&&q>P[i+1][0])i++;const f=Math.min(1,Math.max(0,(q-P[i][0])/(P[i+1][0]-P[i][0])));for(let b=0;b<3;b++)I.data[k+b]=P[i][b+1]*(1-f)+P[i+1][b+1]*f;I.data[k+3]=255}g.putImageData(I,0,0);c.getContext('2d').drawImage(a,0,0,c.width,c.height)}
const SERV='https://servizigis.regione.emilia-romagna.it/arcgis/rest/services/public/Agea2023_RGB/ImageServer/exportImage',XE=550082.5,YN=4980482.5;
async function foto(x,z,w,h,pw,ph){const u=`${SERV}?bbox=${XE+x},${YN-z-h},${XE+x+w},${YN-z}&bboxSR=7791&imageSR=7791&size=${pw},${ph}&format=jpg&f=image`;const ac=new AbortController(),t=setTimeout(()=>ac.abort(),45000);try{const q=await fetch(u,{signal:ac.signal});if(!q.ok||!/image/.test(q.headers.get('content-type')||''))throw Error('foto '+q.status);return await createImageBitmap(await q.blob())}finally{clearTimeout(t)}}
const U={uAll:{value:tex(bAll)},uVel:{value:tex(bV)},uHaVel:{value:WEB?0:1},uCampi:{value:tex(bC,{generateMipmaps:false,minFilter:T.LinearFilter})},
 uEx:{value:1},uNeve:{value:0},uFascio:{value:new T.Vector4()},uGiorno:{value:1},uTram:{value:0},uAstri:{value:0},uSoleD:{value:new T.Vector3(0,1,0)},uLunaD:{value:new T.Vector3(0,-1,0)},uModo:{value:0},uPasso:{value:25},uOgni:{value:4},uCurve:{value:1},uBac:{value:1},uCam:{value:cam.position},uSole:{value:new T.Vector3(-.5,.72,-.48).normalize()}};
const VELP=[557125-550082.5-204.8,(4951040+23*1280+2.5)-4959400-204.8,409.6];
const comune=`uniform vec3 uCam,uSole;uniform float uEx,uNeve,uGiorno,uTram;uniform vec4 uFascio;varying vec3 vW;
vec3 oriz(){return mix(mix(vec3(.075,.10,.19),mix(vec3(.80,.855,.88),vec3(.84,.865,.89),uNeve),uGiorno),vec3(.93,.62,.43),uTram*.55);}
vec3 cielo(float y){return mix(oriz(),mix(vec3(.012,.02,.065),mix(vec3(.40,.57,.72),vec3(.50,.61,.73),uNeve),uGiorno),smoothstep(0.,mix(.35,.55,uGiorno),y));}
vec3 aria(vec3 c){vec3 q=vW-uFascio.xyz;vec3 b=c*vec3(.92,.96,1.)*uFascio.w*mix(.62,.06,uGiorno)/(1.+dot(q,q)*.012);c*=mix(vec3(.27,.33,.48),vec3(1.),uGiorno)*mix(vec3(1.),vec3(1.10,.90,.78),uTram);c+=b;float d=length(vW-uCam);float f=1.-exp(-pow(d/mix(95000.,75000.,uNeve),1.6));return mix(c,oriz(),f);}`;
const mat=(own)=>new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...U,...own},vertexShader:`${comune}
attribute vec3 grid;attribute float h;attribute vec2 nr;uniform vec2 uO;uniform vec4 uBordo;varying vec2 vL,vUv;varying float vH,vGiu;varying vec3 vN;
void main(){vUv=grid.xy;vL=uO+grid.xy*1280.;vH=h;float y=h;vGiu=0.;
 if(grid.z>.5){float b=grid.z<1.5?uBordo.x:grid.z<2.5?uBordo.y:grid.z<3.5?uBordo.z:uBordo.w;if(b>.5){y=-150./uEx;vGiu=1.;}else y=h-12.;}
 float ny=sqrt(max(0.,1.-dot(nr,nr)));vN=vec3(nr.x,ny/uEx,nr.y);
 vW=vec3(vL.x-9600.,y*uEx,vL.y-14720.);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
fragmentShader:`${comune}
uniform sampler2D uAll,uVel,uCampi,uFoto,uRii;uniform float uHaVel,uHaFoto,uModo,uPasso,uOgni,uCurve,uBac;varying vec2 vL,vUv;varying float vH,vGiu;varying vec3 vN;
vec3 tinta(float h){vec3 a=vec3(.60,.71,.53),b=vec3(.83,.83,.62),c=vec3(.84,.70,.47),d=vec3(.67,.49,.35),e=vec3(.90,.86,.80);
 return h<200.?mix(a,b,smoothstep(55.,200.,h)):h<450.?mix(b,c,(h-200.)/250.):h<800.?mix(c,d,(h-450.)/350.):mix(d,e,smoothstep(800.,1300.,h));}
float linea(float v,float w){float f=fwidth(v);return(1.-smoothstep(w-.5,w+.6,abs(fract(v-.5)-.5)/max(f,1e-6)))*(1.-smoothstep(.16,.42,f));}
void main(){vec2 g=vL/vec2(${LX}.,29440.);vec3 c;vec3 n=normalize(vN);float l=max(0.,dot(n,uSole));
 vec4 k=texture2D(uCampi,(vL+2.5)/vec2(${LX}.,29440.));float px=max(length(dFdx(vL)),length(dFdy(vL)));float pm=min(length(dFdx(vL)),length(dFdy(vL)));
 if(uModo<.5){c=uHaFoto>.0?mix(texture2D(uAll,g).rgb,texture2D(uFoto,vUv).rgb,uHaFoto):texture2D(uAll,g).rgb;
  vec2 q=(vL-vec2(${VELP[0].toFixed(2)},${VELP[1].toFixed(2)}))/${VELP[2]};vec2 m=smoothstep(vec2(0.),vec2(.04),q)*smoothstep(vec2(0.),vec2(.04),1.-q);vec3 vv=texture2D(uVel,q).rgb;c=mix(c,vv,m.x*m.y*uHaVel);
  float lu=dot(c,vec3(.3,.59,.11));vec3 cn=c;c=pow(c,vec3(.84))*(.72+.56*l);
  if(uNeve>.0){float cop=mix(.42,.93,smoothstep(.16,.42,lu))*smoothstep(.45,.8,n.y);vec3 bi=vec3(.93,.955,1.)*(.56+.50*l)*(.88+.22*smoothstep(.1,.7,lu));c=mix(c,mix(c*.9,bi,cop),uNeve);}}
 else if(uModo<1.5)c=tinta(vH)*(.42+.80*l);else c=vec3(.93,.91,.87)*(.30+.92*l);
 float sb=(k.g*255.-128.)*4.;
 if(uBac>.5){float o=1.-smoothstep(-6.,6.,sb);float y=dot(c,vec3(.3,.59,.11));c=mix(c,mix(vec3(y),c,.35)*.7+.06,o*mix(.8,.4,uNeve));
  float w=max(1.6,1.3*sqrt(px*pm));c=mix(c,vec3(.98,.80,.36),(1.-smoothstep(w,w*1.7,abs(sb)))*.9);}
 float ch=abs(k.r*255.-128.),wc=max(2.5,1.25*pm);float forte=uModo<.5?mix(.35,.95,smoothstep(.8,4.,px)):.95;vec3 acqua=uModo<.5?vec3(.36,.74,.95):vec3(.10,.42,.66);
 c=mix(c,acqua,(1.-smoothstep(wc,wc*1.8,ch))*forte*step(k.b*255.,115.));
 c=mix(c,acqua,texture2D(uRii,vUv).r*(uModo<.5?.6:.85));
 if(uCurve>.5&&vGiu<.001){float v=vH/uPasso,fuori=uBac>.5?mix(.35,1.,smoothstep(-10.,10.,sb)):1.;
  float lon=smoothstep(12000.,30000.,length(vW-uCam));float a=linea(v,.55)*mix(.62,.38,lon),b=linea(v/uOgni,mix(1.15,.8,lon))*mix(.95,.8,lon);vec3 cc=uModo<.5?mix(vec3(1.,.90,.62),vec3(.50,.27,.13),uNeve*uGiorno):vec3(.38,.20,.09);c=mix(c,cc,max(a,b)*fuori);}
 if(vGiu>.0005)c=mix(vec3(.50,.40,.31),vec3(.33,.26,.21),vGiu)*.85;
 gl_FragColor=vec4(aria(c),1.);}`});
const cieloM=new T.Mesh(new T.SphereGeometry(80000,32,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:U,vertexShader:`${comune} void main(){vW=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+uCam,1.);gl_Position=p.xyww;}`,fragmentShader:`${comune} uniform float uAstri;uniform vec3 uSoleD,uLunaD;void main(){vec3 d=normalize(vW),c=cielo(d.y);
 if(uAstri>.5){float o=smoothstep(-.025,.005,d.y),s=dot(d,uSoleD),l=dot(d,uLunaD);
  c+=vec3(1.,.62,.30)*(pow(max(s,0.),14.)*.22*uTram+pow(max(s,0.),260.)*.16)*smoothstep(-.12,.02,uSoleD.y)*o;c=mix(c,mix(vec3(1.,.98,.90),vec3(1.,.96,.78),uTram),smoothstep(.99976,.99984,s)*o);
  float nt=1.-uGiorno;c+=vec3(.55,.66,.95)*(pow(max(l,0.),220.)*.30+pow(max(l,0.),20.)*.07)*nt*o;
  vec3 a=normalize(cross(uLunaD,vec3(0.,1.,0.))),b=cross(a,uLunaD);vec2 q=vec2(dot(d,a),dot(d,b))/.0262;float mac=smoothstep(.32,.0,length(q-vec2(-.3,.32)))+smoothstep(.26,.0,length(q-vec2(.22,.42)))+smoothstep(.36,.05,length(q-vec2(.05,-.12)))*.7+smoothstep(.18,.0,length(q-vec2(-.42,-.45)));
  c=mix(c,vec3(.97,.96,.90)*(1.-.17*min(mac,1.))*(.86+.14*sqrt(max(0.,1.-dot(q,q)))),smoothstep(.99963,.99969,l)*o*smoothstep(.0,.5,nt));}
 gl_FragColor=vec4(c,1.);}`}));
cieloM.frustumCulled=false;cieloM.renderOrder=-1;S.add(cieloM);

/* ---------- tasselli del terreno a dettaglio variabile ---------- */
const GR={};
function griglia(n){if(GR[n])return GR[n];const g=[],ix=[],s=n-1;for(let y=0;y<n;y++)for(let x=0;x<n;x++)g.push(x/s,y/s,0);
 for(let y=0;y<s;y++)for(let x=0;x<s;x++){const a=y*n+x;ix.push(a,a+n,a+1,a+1,a+n,a+n+1)}
 const src=[];let b=n*n;[[k=>k*n,1],[k=>k*n+s,2],[k=>k,3],[k=>s*n+k,4]].forEach(([f,id])=>{for(let k=0;k<n;k++){const a=f(k);src.push(a);g.push(g[a*3],g[a*3+1],id);if(k<s){const a2=f(k+1);ix.push(a,b+k,a2,a2,b+k,b+k+1)}}b+=n});
 return GR[n]={g:new T.BufferAttribute(new Float32Array(g),3),i:new T.BufferAttribute(new Uint32Array(ix),1),src}}
const tasselli=[];
for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const id=i+j*NX,F=FT.get(id);let lo=1e9,hi=-1e9;for(let y=0;y<=64;y++)for(let x=0;x<=64;x++){const v=C[(j*64+y)*CW+i*64+x];if(v<lo)lo=v;if(v>hi)hi=v}
 const own={uO:{value:new T.Vector2(i*TS,j*TS)},uBordo:{value:new T.Vector4(i==0,i==NX-1,j==0,j==NZ-1)},uFoto:{value:nero},uRii:{value:nero},uHaFoto:{value:0}};
 const m=new T.Mesh(new T.BufferGeometry(),mat(own));m.frustumCulled=false;S.add(m);tasselli.push({i,j,F,lo,hi,own,m,lod:{},n:0,uso:0,st:0})}
function geo(t,n){if(t.lod[n])return t.lod[n];const G=griglia(n),N=n*n+4*n,h=new Float32Array(N),nr=new Int16Array(N*2),f=t.F,W=f?257:CW,a=f||C,ox=f?0:t.i*64,oy=f?0:t.j*64,s=(f?256:64)/(n-1),d=f?5:20;
 for(let y=0,k=0;y<n;y++)for(let x=0;x<n;x++,k++){const X=ox+x*s,Y=oy+y*s;h[k]=a[Y*W+X];const wx=X*d+(f?t.i*TS:0),wz=Y*d+(f?t.j*TS:0),e=d*Math.max(1,s*.5);
  let dx,dz;if(x&&y&&x<n-1&&y<n-1&&s==1){dx=(a[Y*W+X+1]-a[Y*W+X-1])/(2*d);dz=(a[Y*W+W+X]-a[Y*W-W+X])/(2*d)}else{dx=(quota(wx+e,wz)-quota(wx-e,wz))/(2*e);dz=(quota(wx,wz+e)-quota(wx,wz-e))/(2*e)}
  const q=1/Math.hypot(dx,1,dz);nr[2*k]=-dx*q*32767;nr[2*k+1]=-dz*q*32767}
 G.src.forEach((k,q)=>{const b=n*n+q;h[b]=h[k];nr[2*b]=nr[2*k];nr[2*b+1]=nr[2*k+1]});
 const g=new T.BufferGeometry();g.setAttribute('grid',G.g);g.setAttribute('h',new T.BufferAttribute(h,1));g.setAttribute('nr',new T.BufferAttribute(nr,2,true));g.setIndex(G.i);return t.lod[n]=g}
// rii laterali disegnati su una piccola tela per tassello
const RII=V.rii.map(p=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(let k=0;k<p.length;k+=2){a=Math.min(a,p[k]);c=Math.max(c,p[k]);b=Math.min(b,p[k+1]);d=Math.max(d,p[k+1])}return{p,b:[a,b,c,d]}});
function rii(t){const x0=t.i*TS,z0=t.j*TS,L=RII.filter(r=>r.b[0]<x0+TS&&r.b[2]>x0&&r.b[1]<z0+TS&&r.b[3]>z0);if(!L.length)return;const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,512,512);g.strokeStyle='#fff';g.lineWidth=1.8;g.lineJoin=g.lineCap='round';g.scale(.4,.4);g.lineWidth=4.5;
 for(const{p}of L){g.beginPath();for(let k=0;k<p.length;k+=2)g.lineTo(p[k]-x0,p[k+1]-z0);g.stroke()}t.own.uRii.value=tex(c,{format:T.RedFormat})}
tasselli.forEach(t=>t.F&&rii(t));
const MAXF=mobile?8:18;let incarico=0,cicli=0;
const fr=new T.Frustum(),M4=new T.Matrix4(),bx=new T.Box3();
function aggiorna(){cicli++;const e=stato.ex,p=cam.position;M4.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);fr.setFromProjectionMatrix(M4);const voglio=[],mx=mobile?[260,1100,4000,4000]:stato.libero()?[420,1500,4500,4000]:[900,2600,8000,7000];let nuove=0;
 for(const t of tasselli){const x=t.i*TS-9600,z=t.j*TS-14720;bx.min.set(x,Math.min(-150,t.lo*e-40),z);bx.max.set(x+TS,t.hi*e+60,z+TS);t.vis=fr.intersectsBox(bx);
  bx.min.y=t.lo*e;const d=bx.distanceToPoint(p);t.d=d;t.m.visible=t.vis;if(t.vis){const n=t.F?(d<mx[0]?257:d<mx[1]?129:d<mx[2]?65:33):(d<mx[3]?65:d<14000?33:17);if(n!=t.n&&(t.lod[n]||!t.n||!stato.libero()||nuove++<1)){t.n=n;t.m.geometry=geo(t,n)}}
  if((t.F||t.casa)&&t.vis&&d<4200&&stato.modo==0){t.uso=cicli;if(!t.st||(t.st==3&&performance.now()>t.riprova))voglio.push(t)}
  if(t.casa)t.casa.visible=stato.case&&t.vis&&d<6500}
 $('#epoca').hidden=!stato.case||Math.hypot(p.x-(VR[0]-9600),p.y-458*e,p.z-(VR[1]-14720))>320;$('#legenda').hidden=$('#epoca').hidden||!FORO.romano;
 if(WEB&&!velSt&&Math.hypot(p.x-(VELP[0]+205-9600),p.z-(VELP[1]+205-14720))<2200)caricaVeleia();
 voglio.sort((a,b)=>a.d-b.d);for(const t of voglio){if(incarico>=(stato.libero()?1:3))break;carica(t)}}
async function carica(t){t.st=1;incarico++;try{const n=mobile?1024:2048,b=WEB?await foto(t.i*TS,t.j*TS,TS,TS,n,n):await bitmap(`t_${t.i}_${t.j}`);const pieni=tasselli.filter(q=>q.st==2).sort((a,b)=>a.uso-b.uso||b.d-a.d);while(pieni.length>=MAXF){const q=pieni.shift();q.own.uFoto.value.dispose();q.own.uFoto.value.image?.close?.();q.own.uFoto.value=nero;q.own.uHaFoto.value=0;q.st=0}
  t.own.uFoto.value=tex(b);t.st=2;t.t0=performance.now()}catch(e){console.warn('foto',e.message);t.st=3;t.riprova=performance.now()+20000;avvisaFoto()}incarico--;tocca()}
let avvisato=false;function avviso(t,ms=6000){const a=$('#avviso');if(!a)return;a.textContent=t;a.classList.add('su');clearTimeout(avviso.t);avviso.t=setTimeout(()=>a.classList.remove('su'),ms)}
function avvisaFoto(){if(!avvisato){avvisato=true;avviso('Foto aeree non raggiungibili: il terreno è colorato secondo la quota.')}}
async function caricaSfondo(){const L=[];for(let j=0;j<4;j++)for(let i=0;i<3;i++)L.push([i,j]);L.sort((a,b)=>Math.abs(a[0]-1)-Math.abs(b[0]-1));const g=bAll.getContext('2d'),w=bAll.width/3,h=bAll.height/4;let ok=0,t=0;
 const posa=async()=>{for(let q;q=L.shift();){try{const b=await foto(q[0]*LX/3,q[1]*7360,LX/3,7360,w,h);g.drawImage(b,q[0]*w,q[1]*h);b.close?.();ok++;if(performance.now()-t>1500||!L.length){t=performance.now();U.uAll.value.needsUpdate=true;tocca()}}catch(e){avvisaFoto()}}};
 await Promise.all([posa(),posa(),posa()]);if(ok){U.uAll.value.needsUpdate=true;tocca()}if(ok<12&&!navigator.onLine)addEventListener('online',()=>{avvisato=false;caricaSfondo()},{once:true})}
let velSt=0;async function caricaVeleia(){velSt=1;try{const n=mobile?1024:2048;U.uVel.value=tex(await foto(VELP[0],VELP[1],VELP[2],VELP[2],n,n));U.uHaVel.value=1;tocca()}catch(e){setTimeout(()=>{velSt=0},20000)}}

/* ---------- edifici: sagome vere, altezze stimate ---------- */
const matC=new T.ShaderMaterial({side:T.DoubleSide,uniforms:U,vertexShader:`${comune} attribute vec3 color;attribute vec3 normal2;attribute vec2 bordo;varying vec2 vB;varying vec3 vC,vN;void main(){vC=color;vN=normal2;vB=bordo;vW=vec3(position.x,position.y*uEx,position.z);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
 fragmentShader:`${comune} uniform sampler2D uVel;uniform float uHaVel;varying vec2 vB;varying vec3 vC,vN;void main(){float l=max(0.,dot(normalize(vN),uSole)),tp=floor(vC.b*.5+.01);vec3 vc=vC-vec3(0.,0.,2.*tp);
 if(tp>2.5&&tp<8.5){vec2 o=normalize(vec2(-vN.z,vN.x)+1e-5),k=vec2(dot(vW.xz,o),vW.y/uEx);if(tp<3.5){k/=vec2(.6,.27);k.x+=.5*mod(floor(k.y),2.);float h=fract(sin(dot(floor(k),vec2(12.99,78.23)))*4375.5);vc*=mix(.8+.36*h,1.,smoothstep(.3,1.,length(fwidth(k))));}else if(tp>4.5){vec2 s=abs(vN.y)>.5?vec2(dot(vW.xz,vec2(.994,.109)),dot(vW.xz,vec2(-.109,.994)))/vec2(tp>5.5?.45:1.25,tp>5.5?.45:.7):k/(tp>6.5?vec2(.28,.11):vec2(.5,.2));s.x+=.37*floor(s.y);float h=fract(sin(dot(floor(s),vec2(12.99,78.23)))*4375.5);vec2 f=abs(fract(s)-.5);float g=length(fwidth(s));vc*=mix((.8+.32*h)*(1.-.35*smoothstep(.44,.49,max(f.x,f.y))),.94,smoothstep(.3,1.,g));}else{float a=k.x/.28;vc*=mix(.84+.3*abs(sin(a*3.1416)),1.,smoothstep(.2,.7,fwidth(a)));}}
 if(tp>7.5&&tp<8.5){vec2 p=(vW.xz+vec2(9600.,14720.)-vec2(${VELP[0].toFixed(2)},${VELP[1].toFixed(2)}))/${VELP[2]};vec3 c=mix(vc,texture2D(uVel,p).rgb,uHaVel);float lu=dot(c,vec3(.3,.59,.11));c=pow(c,vec3(.84))*(.72+.56*l);
  vec3 bi=vec3(.93,.955,1.)*(.56+.50*l)*(.88+.22*smoothstep(.1,.7,lu));c=mix(c,mix(c*.9,bi,mix(.42,.93,smoothstep(.16,.42,lu))),uNeve);gl_FragColor=vec4(aria(c),1.);return;}
 vec3 q=mix(vc,vec3(.97,.98,1.),uNeve*step(.3,vN.y)*(tp>8.5?.0:tp>4.5?.4:.9));vec3 r=aria(q*(.62+.55*l));
 if(tp>1.5&&tp<2.5)r+=vec3(1.,.66,.26)*(1.-uGiorno)*.85;
 if(tp<.5&&uGiorno<.99&&abs(vN.y)<.3){vec2 w=vec2(vN.x*vW.z-vN.z*vW.x,vW.y/uEx)/vec2(2.6,2.8),f=fract(w);float h=fract(sin(dot(floor(w),vec2(12.99,78.23)))*4375.5),fin=step(.3,f.x)*step(f.x,.64)*step(.34,f.y)*step(f.y,.78)*step(.45,h);r+=vec3(1.,.66,.26)*mix(fin,.24,smoothstep(.25,.7,length(fwidth(w))))*(1.-uGiorno)*.95;}
 if(uNeve>.5&&uGiorno<.9&&vB.x<9.&&abs(vN.y)<.3){float pa=.62,u=(vN.x*vW.z-vN.z*vW.x)/pa,fu=fwidth(u),fy=fwidth(vB.x),k=floor(u);vec2 e=vec2((fract(u)-.5)*pa,vB.x-.2);float r0=max(.1,fy*.7),pt=1.-smoothstep(r0*.5,r0,length(e)),al=.45*exp(-dot(e,e)*22.),y=max(.13,fy*.75),li=(1.-smoothstep(y*.6,y*1.2,abs(vB.x-y)))*min(1.,.22/y+.18)*.8;
  vec3 c4=.5+.5*cos(6.2832*(floor(mod(k,4.))*.25+vec3(.0,.67,.33))),co=mix(vec3(1.,.80,.42),mix(c4,vec3(1.),.15),step(.66,vB.y));vec3 me=mix(vec3(1.,.80,.42),vec3(.95,.72,.68),step(.66,vB.y));r+=mix(co*max(pt,al),me*li,smoothstep(.3,.7,fu))*(1.-uGiorno)*1.1;}
 gl_FragColor=vec4(r,1.);}`});
/* ---------- chiesa di San Michele Arcangelo: pianta e tetti dalle foto aeree, facciata e fianco sinistro dalle foto da terra; retro e lato destro stimati ---------- */
// s = metri dalla facciata verso l'abside, t = metri dallo spigolo sinistro verso destra
const SM=(s,t)=>[5468.6+.882*s+.471*t,23743.9-.471*s+.882*t];
const smQui=(x,z)=>{const e=x-5468.6,n=23743.9-z,s=.882*e+.471*n,t=.471*e-.882*n;return s>-2&&s<22&&t>-8&&t<42};
function chiesa(tri){
 const y0=quota(...SM(-2,5)),NS=(a,b)=>[.882*a+.471*b,0,-.471*a+.882*b];
 const p=(s,t,h)=>{const q=SM(s,t);return[q[0],y0+h,q[1]]};
 // il blu porta anche il tipo di superficie: +2 intonaco, +4 finestra, +6 pietra, +8 coppi
 const c=(r,g,b,k=1)=>[r,g,b+2*k],GI=c(.96,.86,.6),CR=c(.96,.91,.77),OC=c(.87,.69,.39),GR=c(.8,.8,.78),ZO=c(.6,.61,.61),RO=c(.56,.29,.21),SC=c(.17,.14,.13),LE=c(.4,.22,.14),PI=c(.7,.65,.56,3),MA=c(.68,.5,.37,3),CO=c(.67,.47,.37,4),FI=c(.2,.22,.25,2),PE=c(.47,.52,.56),BI=c(.95,.95,.92),PB=c(.52,.45,.41),BR=c(.45,.37,.2);
 const T4=(a,b,d,e,o)=>{tri(a,b,d,o);tri(a,d,e,o)};
 // piano verticale: origine (s,t), direzione lungo il muro, normale verso l'esterno
 const muro=(s,t,ds,dt,ns,nt)=>{const n=NS(ns,nt),P=(u,h,o)=>p(s+ds*u+ns*o,t+dt*u+nt*o,h);
  return{r:(u0,h0,u1,h1,col,o=0)=>T4(P(u0,h0,o),P(u1,h0,o),P(u1,h1,o),P(u0,h1,o),{c:col,n}),
   f:(L,col,o=0)=>{for(let k=1;k<L.length-1;k++)tri(P(...L[0],o),P(...L[k],o),P(...L[k+1],o),{c:col,n})},
   d:(u,h,r,col,o,m=24)=>{for(let k=0;k<m;k++){const a=k/m*6.2832,b=(k+1)/m*6.2832;tri(P(u,h,o),P(u+r*Math.cos(a),h+r*Math.sin(a),o),P(u+r*Math.cos(b),h+r*Math.sin(b),o),{c:col,n})}}}};
 const cassa=(s0,s1,t0,t1,h0,h1,col,sopra)=>{muro(s0,t0,0,1,-1,0).r(0,h0,t1-t0,h1,col);muro(s1,t0,0,1,1,0).r(0,h0,t1-t0,h1,col);muro(s0,t0,1,0,0,-1).r(0,h0,s1-s0,h1,col);muro(s0,t1,1,0,0,1).r(0,h0,s1-s0,h1,col);
  T4(p(s0,t0,h1),p(s1,t0,h1),p(s1,t1,h1),p(s0,t1,h1),{up:1,c:sopra||col})};
 const falda=(...q)=>{const o={up:1,c:CO};q.length==3?tri(...q,o):T4(...q,o)};
 const G=-5;
 // navata
 const W=8.4,L=21,HE=8.9,HC=11.6,F=muro(0,0,0,1,-1,0);
 F.f([[0,G],[W,G],[W,HE],[W/2,HC],[0,HE]],GI);
 muro(0,0,1,0,0,-1).r(0,G,L,HE,OC);muro(0,W,1,0,0,1).r(0,G,L,HE,OC);muro(L,0,0,1,1,0).r(0,G,W,HE,OC);
 {const a=-.35,b=L+.4,e=.45,h=HE-.2,m=W/2,k=L-3.6,z=HC+.12;falda(p(a,-e,h),p(a,m,z),p(k,m,z),p(b,-e,h));falda(p(a,W+e,h),p(a,m,z),p(k,m,z),p(b,W+e,h));falda(p(b,-e,h),p(b,W+e,h),p(k,m,z))}
 // facciata: zoccolo, lesene, trabeazione, timpano
 F.r(0,G,W,.95,ZO,.05);
 for(const u of[.12,W-1.17]){F.r(u,.95,u+1.05,6,CR,.1);F.r(u-.1,5.75,u+1.15,6,CR,.18);F.r(u,6.9,u+1.05,8.7,CR,.1);F.r(u-.1,8.5,u+1.15,8.75,CR,.18)}
 F.r(0,6,W,6.75,CR,.14);F.r(-.12,6.75,W+.1,6.98,CR,.3);F.r(-.12,6.98,W+.1,7.06,SC,.3);
 for(const q of[-1,1]){const x=u=>W/2+q*u;F.f([[x(0),HC],[x(W/2+.15),HE-.1],[x(W/2+.15),HE-.72],[x(0),HC-.68]],CR,.16);F.f([[x(0),HC+.13],[x(W/2+.4),HE-.12],[x(W/2+.4),HE-.24],[x(0),HC]],SC,.36)}
 // portale, finestra, lapidi
 const m=W/2;F.r(m-1,G,m+1,3.25,c(.62,.58,.52),.1);F.r(m-.8,0,m+.8,3.05,LE,.15);F.r(m-.03,0,m+.03,3.05,SC,.18);for(const h of[1,2])F.r(m-.8,h,m+.8,h+.05,SC,.18);
 for(const u of[m-1.15,m+.8])F.r(u,3.95,u+.35,6,CR,.1);F.r(m-1.35,3.62,m+1.35,3.92,CR,.2);F.r(m-.48,4.05,m+.48,5.7,FI,.12);F.r(m-.03,4.05,m+.03,5.7,SC,.14);
 F.r(m+1.75,2,m+2.65,3.6,BI,.12);F.d(m-2.35,2.35,.36,PE,.1,14);
 // croce sul timpano
 const ferro=(s,t,h,H,l)=>{for(const[ds,dt]of[[0,1],[1,0]]){const M=muro(s,t,ds,dt,-dt,-ds);M.r(-.05,h,.05,h+H,SC);M.r(-l,h+H*.62,l,h+H*.62+.1,SC)}};ferro(0,m,HC,1.5,.38);
 // corpo laterale sinistro, più basso
 {const A=10.8,B=2,h0=5.6,h1=6.7;muro(0,-B,0,1,-1,0).f([[0,G],[B,G],[B,h1],[0,h0]],GR);muro(0,-B,0,1,-1,0).r(0,G,B,.95,ZO,.05);
  const M=muro(0,-B,1,0,0,-1);M.r(0,G,A,h0,OC);M.r(4.6,3.1,5.7,4,FI,.05);muro(A,-B,0,1,1,0).f([[0,G],[B,G],[B,h1],[0,h0]],OC);
  falda(p(-.25,-B-.4,h0-.15),p(-.25,0,h1+.08),p(A+.2,0,h1+.08),p(A+.2,-B-.4,h0-.15));
  const N=muro(0,0,1,0,0,-1);for(const u of[5.2,8.9]){N.r(u-.1,7.05,u+1.1,8.15,CR,.05);N.r(u,7.15,u+1,8.05,FI,.08)}}
 // corpi in pietra ai lati del presbiterio (altezze dal rilievo delle superfici, retro stimato)
 const padiglione=(s0,s1,t0,t1,h,r,col)=>{cassa(s0,s1,t0,t1,G,h,col);const e=.35,a=p(s0-e,t0-e,h),b=p(s1+e,t0-e,h),d=p(s1+e,t1+e,h),f=p(s0-e,t1+e,h),w=(t1-t0)/2,v=p(s0+Math.min(w,(s1-s0)/2),t0+w,r),x=p(s1-Math.min(w,(s1-s0)/2),t0+w,r);falda(a,b,x,v);falda(f,d,x,v);falda(a,f,v);falda(b,d,x)};
 padiglione(11.7,19.7,-7,-.05,6.2,8.2,MA);padiglione(12.6,20,W+.05,13.1,6,7.8,MA);
 {const M=muro(11.7,-7,0,1,-1,0);M.r(2.2,0,3.3,2.2,c(.55,.24,.15),.06)}
 // canonica in pietra
 {const S=9.7,t0=W+3.4,t1=39.5,h=9.3,r=10.9,q=4.4,A=muro(0,0,0,1,-1,0);A.r(t0,G,t1,h,PI);muro(S,W,0,1,1,0).r(0,G,t1-W,h,PI);muro(0,t1,1,0,0,1).f([[0,G],[S,G],[S,h],[q,r],[0,h]],PI);muro(3.4,W,0,1,-1,0).r(0,G,3.4,h,PI);
  muro(3.4,W,1,0,0,-1).f([[0,HE-1],[S-3.4,HE-1],[S-3.4,h],[q-3.4,r]],PI);
  falda(p(-.45,t0,h-.12),p(q,t0,r+.08),p(q,t1+.3,r+.08),p(-.45,t1+.3,h-.12));falda(p(3.4,W,r-.32),p(q,W,r+.08),p(q,t0,r+.08),p(3.4,t0,r-.32));falda(p(S+.45,W,h-.12),p(q,W,r+.08),p(q,t1+.3,r+.08),p(S+.45,t1+.3,h-.12));
  const fin=(t,y,H,a)=>{A.r(t-.42,y,t+.42,y+H,FI,.06);for(const z of a?[]:[-1,1])A.r(t+z*.7-.24,y-.03,t+z*.7+.24,y+H+.03,PE,.1)};
  for(const t of[12.9,15.7,19,22.5,26.4,30,33.2])fin(t,7.25,1.25);for(const t of[12.9,15.7,22.5,26.4,30.2,32.6,36])fin(t,4.1,1.5);
  A.r(18.5,3.5,19.5,5.6,FI,.06);cassa(-.9,0,18,20,3.3,3.45,ZO);A.r(12.8,G,13.8,2.2,LE,.06);for(const[s,t]of[[6,16],[6.2,24],[5.6,32]])cassa(s,s+.6,t,t+.6,9.5,11.4,MA)}
 // campanile
 {const a=W,b=W+3.4,w=3.4;cassa(0,w,a,b,G,17.6,GI);cassa(-.05,w+.05,a-.05,b+.05,G,.95,ZO);cassa(-.08,w+.08,a-.08,b+.08,10,10.22,RO);cassa(-.22,w+.22,a-.22,b+.22,12.9,13.2,RO);
  cassa(-.2,w+.2,a-.2,b+.2,15.9,16.15,RO);cassa(-.42,w+.42,a-.42,b+.42,16.15,16.6,RO);cassa(-.12,w+.12,a-.12,b+.12,17.4,17.6,CR);
  const Z=[muro(0,a,0,1,-1,0),muro(w,a,0,1,1,0),muro(0,a,1,0,0,-1),muro(0,b,1,0,0,1)],x=w/2;
  for(const M of Z){M.r(x-.98,13.2,x+.98,15.75,RO,.04);const arco=(R,h,k,o)=>{const Q=[[x-R,13.25],[x+R,13.25]];for(let j=0;j<=12;j++)Q.push([x+R*Math.cos(j/12*Math.PI),h+R*Math.sin(j/12*Math.PI)]);M.f(Q,k,o)};
   arco(.66,14.75,SC,.08);M.f([[x-.46,13.65],[x+.46,13.65],[x+.3,14.1],[x+.24,14.6],[x-.24,14.6],[x-.3,14.1]],BR,.12);M.r(x-.6,14.6,x+.6,14.72,LE,.12)}
  // orologio e oculi, solo in facciata
  const M=Z[0];M.d(x,11.55,1.12,RO,.1,32);M.d(x,11.55,.98,BI,.15,32);
  for(let k=0;k<12;k++){const g=k*Math.PI/6,sx=Math.sin(g),cy=Math.cos(g),l=k%3?.06:.09;M.f([[x+sx*.66-cy*l/2,11.55+cy*.66+sx*l/2],[x+sx*.66+cy*l/2,11.55+cy*.66-sx*l/2],[x+sx*.9+cy*l/2,11.55+cy*.9-sx*l/2],[x+sx*.9-cy*l/2,11.55+cy*.9+sx*l/2]],SC,.19)}
  for(const[g,l,q]of[[5.27,.45,.05],[1.05,.68,.035]]){const sx=Math.sin(g),cy=Math.cos(g);M.f([[x-cy*q,11.55+sx*q],[x+cy*q,11.55-sx*q],[x+sx*l+cy*q,11.55+cy*l-sx*q],[x+sx*l-cy*q,11.55+cy*l+sx*q]],SC,.21)}
  for(const h of[2,4.5,7]){M.d(x,h,.36,RO,.06,16);M.d(x,h,.22,SC,.1,16)}
  // guglia a otto spicchi e croce
  const R=1.35,V=k=>{const g=(k+.5)*Math.PI/4;return[x+R*Math.cos(g),a+x+R*Math.sin(g)]};for(let k=0;k<8;k++){const A=V(k),B=V(k+1),g=(k+1)*Math.PI/4,n=NS(Math.cos(g),Math.sin(g));n[1]=.2;tri(p(...A,17.6),p(...B,17.6),p(x,a+x,23.4),{c:PB,n})}
  cassa(x-.14,x+.14,a+x-.14,a+x+.14,23,23.35,RO);ferro(x,a+x,23.3,1.5,.36)}
}
/* ---------- castello di Magnano: pianta dalla foto aerea, aspetto dalle foto da terra; altezze e finestre verso il cortile stimate ---------- */
const MG=[12036,14124],mgQui=(x,z)=>Math.hypot(x-MG[0],z-MG[1])<45;
// attrezzi comuni ai castelli di Magnano, Travazzano e Olmeto: colori, muri, merli, torri tonde
function arnesi(tri){
 // il blu porta anche il tipo di superficie: +4 finestra, +6 pietra, +8 coppi
 const c=(r,g,b,k=0)=>[r,g,b+2*k],PI=c(.72,.645,.5,3),PS=c(.67,.6,.47,3),MA=c(.66,.36,.25,3),CO=c(.68,.44,.33,4),IN=c(.86,.78,.6,1),PE=c(.45,.19,.14,1),VE=c(.24,.36,.31,1),SC=c(.17,.14,.13,1),RS=c(.42,.1,.08,2),FI=c(.2,.2,.22,2),LE=c(.36,.13,.1,1),FE=c(.25,.25,.27,1);
 const q4=(a,b,d,e,o)=>{tri(a,b,d,o);tri(a,d,e,o)},giu=(...L)=>Math.min(...L.map(q=>quota(...q)))-2;
 // telaio di un muro da a verso b: u lungo il muro, o verso l'esterno (a sinistra di chi va da a verso b)
 const telaio=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),x=(b[0]-a[0])/l,z=(b[1]-a[1])/l,n=[z,0,-x],P=(u,h,o=0)=>[a[0]+x*u+z*o,h,a[1]+z*u-x*o];
  const piatto=(L,col,o)=>{for(let k=1;k<L.length-1;k++)tri(P(...L[0],o),P(...L[k],o),P(...L[k+1],o),{c:col,n})};
  return{l,P,n,r:(u0,h0,u1,h1,col,o=0,x={})=>q4(P(u0,h0,o),P(u1,h0,o),P(u1,h1,o),P(u0,h1,o),{c:col,n,...x}),piatto,
   // arco a sesto acuto largo 2w, imposta a hi
   ogiva:(u,h0,hi,w,col,o)=>{const L=[[u-w,h0],[u+w,h0]];for(let k=0;k<=5;k++){const g=k/5*Math.PI/3;L.push([u-w+2*w*Math.cos(g),hi+2*w*Math.sin(g)])}for(let k=4;k>=0;k--){const g=k/5*Math.PI/3;L.push([u+w-2*w*Math.cos(g),hi+2*w*Math.sin(g)])}piatto(L,col,o)},
   blocco:(u0,u1,h0,h1,o0,o1,col)=>{const A=[[u0,o0],[u1,o0],[u1,o1],[u0,o1]];for(let k=0;k<4;k++){const[a,b]=[A[k],A[(k+1)%4]];q4(P(a[0],h0,a[1]),P(b[0],h0,b[1]),P(b[0],h1,b[1]),P(a[0],h1,a[1]),{c:col})}q4(...A.map(q=>P(q[0],h1,q[1])),{c:col,up:1})}}};
 // merli guelfi, squadrati
 const merli=(M,u0,u1,h,passo,largo,alto,o0,o1)=>{const n=Math.max(1,Math.round((u1-u0)/passo)),p=(u1-u0)/n;for(let k=0;k<n;k++){const m=u0+(k+.5)*p;M.blocco(m-largo/2,m+largo/2,h,h+alto,o0,o1,PI)}};
 const cortina=(a,b,h,s,passo,largo,alto)=>{const M=telaio(a,b),g=giu(a,b,[(a[0]+b[0])/2,(a[1]+b[1])/2]);M.blocco(-s/2,M.l+s/2,g,h,-s/2,s/2,PI);if(passo)merli(M,0,M.l,h,passo,largo,alto,-s/2,s/2-.15);return M};
 // torri tonde: fusto, finestrelle sotto la gronda, tetto basso e sporgente
 const tonda=(cx,cz,r,h,sporto,alto,loggia,col=PI)=>{const n=24,V=(k,q)=>[cx+q*Math.cos(k/n*6.28319),cz+q*Math.sin(k/n*6.28319)];let g=1e9;for(let k=0;k<n;k+=3)g=Math.min(g,quota(...V(k,r)));g-=2;
  for(let k=0;k<n;k++){const A=V(k,r),B=V(k+1,r),f=(k+.5)/n*6.28319,no=[Math.cos(f),0,Math.sin(f)],z=(y0,y1,A,B,c,x={})=>q4([A[0],y0,A[1]],[B[0],y0,B[1]],[B[0],y1,B[1]],[A[0],y1,A[1]],{c,n:no,...x});
   if(loggia){z(g,h-1,A,B,col,{y:h,se:.2});k%2?z(h-1,h,A,B,col):z(h-1,h,V(k,r-.3),V(k+1,r-.3),SC);q4([A[0],h-1,A[1]],[B[0],h-1,B[1]],[V(k+1,r-.3)[0],h-1,V(k+1,r-.3)[1]],[V(k,r-.3)[0],h-1,V(k,r-.3)[1]],{c:col,up:1})}else z(g,h,A,B,col,{y:h,se:.2});
   const G=V(k,r+sporto),H=V(k+1,r+sporto);tri([G[0],h-.12,G[1]],[H[0],h-.12,H[1]],[cx,h+alto,cz],{c:CO,up:1});z(h-.27,h-.12,G,H,SC)}};
 return{c,PI,PS,MA,CO,IN,PE,VE,SC,RS,FI,LE,FE,q4,giu,telaio,merli,cortina,tonda}}
function magnano(tri){
 const{c,PI,PS,MA,CO,IN,PE,VE,SC,RS,FI,LE,FE,q4,giu,telaio,merli,cortina,tonda}=arnesi(tri);
 const Y=356.4,YT=363,YN2=354.5,CO0=351;// piano dei merli della rocca a sud, della torre quadrata, della rocca a nord e a est, cortile
 // rocca: a nord il cortile, a sud il pendio
 const NO=[12003.5,14135],NE=[12042.3,14143.4],SE=[12034.6,14149],SM1=[12021.8,14148.8],SO=[12008.3,14145.9],OV=[12003,14143];
 {const g=giu(NO,NE,SE,SM1,SO,OV)-1,se=k=>({y:Y,se:k});
  // fronte sud: 17 merli dalla torre quadrata, poi muro liscio fino alla torre rotonda
  const S1=telaio(SM1,SO),S2=telaio(SE,SM1),tot=S1.l+S2.l;S1.r(0,g,S1.l,Y,PI,0,se(.2));S2.r(0,g,S2.l,Y,PI,0,se(.2));
  // u = metri dalla torre quadrata verso quella rotonda, su entrambi i tratti
  const su=(u,f)=>u<S1.l?f(S1,S1.l-u):f(S2,S2.l-(u-S1.l));
  for(let k=0;k<17;k++)su(.6+k*1.27,(M,u)=>M.blocco(u-.37,u+.37,Y,Y+1.35,-.6,0,PI));
  for(const[a,b,u1]of[[S1,0,S1.l],[S2,0,S2.l]])q4(a.P(b,Y,0),a.P(u1,Y,0),a.P(u1,Y,-.6),a.P(b,Y,-.6),{c:PI,up:1});
  for(const u of[2.6,11.1])su(u,(M,t)=>{M.r(t-.68,Y-5.2,t+.68,Y-3.85,MA,.05);M.r(t-.5,Y-5.05,t+.5,Y-4,FI,.09)});
  su(16.4,(M,t)=>{M.ogiva(t,Y-2.75,Y-1.75,.78,MA,.05);for(const q of[-.3,.3])M.ogiva(t+q,Y-2.6,Y-1.75,.24,FI,.1);M.ogiva(t,Y-5.6,Y-4.35,.74,MA,.05);M.ogiva(t,Y-5.5,Y-4.4,.56,FI,.1)});
  // buche pontaie e tracce scure sparse sul fronte
  for(let k=0;k<26;k++){const u=1.5+k*7.3%(tot-3),h=1.1+k*2.39%4;su(u,(M,t)=>M.r(t-.09,Y-h-.18,t+.09,Y-h,SC,.04))}
  // lati ovest e nord, verso il cortile
  const O=telaio(OV,NO);O.r(0,g,O.l,YN2,PI);merli(O,.2,O.l,YN2,1.27,.74,1.35,-.6,0);q4(O.P(0,YN2),O.P(O.l,YN2),O.P(O.l,YN2,-.6),O.P(0,YN2,-.6),{c:PI,up:1});telaio(SO,OV).r(0,g,telaio(SO,OV).l,Y,PI);
  const N=telaio(NO,NE);N.r(0,g,N.l,YN2,PS,0,{y:YN2,se:.2});merli(N,.2,N.l,YN2,1.3,.74,1.35,-.6,0);q4(N.P(0,YN2),N.P(N.l,YN2),N.P(N.l,YN2,-.6),N.P(0,YN2,-.6),{c:PI,up:1});
  // tratto merlato a est della torre rotonda, più basso del fronte sud
  const E=telaio(NE,SE);E.r(0,g,E.l,YN2,PI);merli(E,.1,E.l-1.6,YN2,1.25,.74,1.35,-.6,0);q4(E.P(0,YN2),E.P(E.l,YN2),E.P(E.l,YN2,-.6),E.P(0,YN2,-.6),{c:PI,up:1});for(const u of[3.6,5.6])E.r(u,YN2-3.7,u+.6,YN2-2.9,FI,.05);
  // porte verso il cortile: posizione e misure approssimate
  for(const[u,w]of[[1.7,.7],[10.5,1.35],[18.5,.8],[29,1.35]]){N.ogiva(u,CO0-.8,CO0+(w>1?.3:1.2),w+.22,MA,.05);N.ogiva(u,CO0-.8,CO0+(w>1?.2:1.15),w,LE,.1)}
  // tetti in coppi in pendenza verso il cortile, quello a est appena più alto
  const L=(a,b,f)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],h=(p,y)=>[p[0],y,p[1]],n1=L(NO,NE,.41),o={c:CO,up:1};
  tri(h(OV,Y-.6),h(SO,Y-.3),h(NO,YN2-.3),o);q4(h(SO,Y-.3),h(SM1,Y-.3),h(n1,YN2-.3),h(NO,YN2-.3),o);q4(h(SM1,Y-.05),h(SE,YN2+.2),h(NE,YN2-.1),h(n1,YN2-.05),o);q4(h(SM1,Y-.3),h(SM1,Y-.05),h(n1,YN2-.05),h(n1,YN2-.3),{c:PI});
  const K=telaio([12023.2,14143.4],[12024.2,14143.6]);K.blocco(0,.8,Y-1,Y+1.5,-.35,.35,MA)}
 // torre quadrata, messa di sbieco sullo spigolo: finestre ogivali rosse, merli alti solo agli angoli
 {const C=[12005.6,14144.2],e=2.6,a=[.866,.5],b=[-.5,.866],V=(i,j)=>[C[0]+e*(i*a[0]+j*b[0]),C[1]+e*(i*a[1]+j*b[1])],Q=[V(1,1),V(-1,1),V(-1,-1),V(1,-1)],g=giu(...Q)-1;
  Q.forEach((p,k)=>{const M=telaio(p,Q[(k+1)%4]),m=M.l/2;M.r(0,g,M.l,YT,PI,0,{y:YT,se:.2});q4(M.P(0,YT),M.P(M.l,YT),M.P(M.l,YT,-.55),M.P(0,YT,-.55),{c:PI,up:1});q4(M.P(.5,YT-.7,-.55),M.P(M.l-.5,YT-.7,-.55),M.P(M.l-.5,YT,-.55),M.P(.5,YT,-.55),{c:PI});
   M.blocco(0,1.05,YT,YT+1.9,-.55,0,PI);M.blocco(M.l-1.05,M.l-.55,YT,YT+1.9,-.55,0,PI);
   M.ogiva(m,YT-3.05,YT-1.75,.82,MA,.05);M.ogiva(m,YT-2.85,YT-1.75,.58,RS,.1);M.r(m-.04,YT-2.85,m+.04,YT-.85,SC,.13);
   M.r(m-.12,YT-6.2,m+.12,YT-5.6,SC,.06);M.r(m-.1,YT-9.3,m+.1,YT-8.7,SC,.06)});
  const t=Q.map(p=>[C[0]+(p[0]-C[0])*.8,YT-.6,C[1]+(p[1]-C[1])*.8]),v=[C[0],YT+.35,C[1]];for(let k=0;k<4;k++)tri(t[k],t[(k+1)%4],v,{c:CO,up:1})}
 tonda(12037.1,14150,2.75,Y+.2,.55,1.35,true);
 // banderuola, porticina e finestrella in basso
 {const M=telaio([12037.1,14150],[12038.1,14150]);M.blocco(-.03,.03,Y+1.4,Y+3,-.03,.03,FE);M.r(.03,Y+2.4,.8,Y+2.85,FE);const g=1.05,D=telaio([12037.1+2.78*Math.cos(g)+.5*Math.sin(g),14150+2.78*Math.sin(g)-.5*Math.cos(g)],[12037.1+2.78*Math.cos(g)-.5*Math.sin(g),14150+2.78*Math.sin(g)+.5*Math.cos(g)]);D.r(.2,Y-6.3,.8,Y-5.5,FI,.04)}
 // cortine merlate intorno al cortile
 {const P1=[12005,14133.4],P2=[12021.4,14102.9],P3=[12023.6,14101.6],P4=[12026.6,14101.8],P5=[12036.8,14104.7],E1=[12040.2,14147.6],E2=[12064.4,14123.2],E3=[12060.6,14120.2];
  cortina(P1,P2,CO0+1.2,.7,1.75,1.05,1.3);cortina(P2,P3,CO0+1.2,.7,1.4,.9,1.3);cortina(P3,P4,CO0+1.2,.7,1.6,1,1.3);cortina(P4,P5,CO0+1.2,.7,1.75,1.05,1.3);
  // lato est: scalino e apertura ad arco in basso
  const EM=[12055.5,14132.2],B=telaio(EM,E1),ga=Math.min(quota(12052,14137),quota(12053,14136));B.ogiva(B.l*.28,ga-.5,ga+1,.95,MA,.43);B.ogiva(B.l*.28,ga-.5,ga+1,.75,SC,.46);cortina(E1,EM,CO0+1.4,.8,1.8,1.15,1.2);cortina(EM,E2,CO0+2,.8,1.8,1.15,1.2);const M=cortina(E2,E3,CO0+3.2,.7,1.6,1.1,1.2);for(const o of[.4,-.4]){M.ogiva(2.6,CO0-1.6,CO0+.1,1,MA,o);M.ogiva(2.6,CO0-1.6,CO0+.1,.75,LE,o*1.13)}}
 // casa a nord-est: due piani intonacati, fronte nord lungo e leggermente curvo, persiane rosso scuro, tetti bassi in coppi
 const pt=(q,y)=>[q[0],y,q[1]],GR=CO0+5.1,VI=c(.27,.34,.17,1);
 // finestre: passo e file indicativi, larghezza e colore dalle foto da nord
 const finestre=(a,b,passo=3.1)=>{const M=telaio(a,b);if(M.l<4)return;const n=Math.floor(M.l/passo);for(let k=0;k<n;k++)for(const y of[CO0+.7,GR-1.75]){const u=(k+.5)*M.l/n;M.r(u-.4,y,u+.4,y+1.15,FI,.05);for(const q of[-.64,.64])M.r(u+q-.23,y-.04,u+q+.23,y+1.19,PE,.08)}};
 const parete=(a,b,o={})=>{const g=giu(a,b),M=telaio(a,b);q4(M.P(0,g),M.P(M.l,g),M.P(M.l,GR),M.P(0,GR),{c:IN,n:M.n,y:GR,se:.2,...o})};
 {const F=[[12036.5,14104.3],[12044.5,14099.7],[12047.4,14099.3],[12054,14098.4],[12058,14100.4],[12063,14103.7],[12067.6,14106.6]],R=[[12044,14109.4],[12047.3,14103.7],[12048.6,14103.3],[12053.6,14105.7],[12057,14107.6],[12061,14110],[12066,14111]],n=F.length;
  // sporto della gronda e colmo a metà del corpo
  const sp=(p,q,d)=>{const l=Math.hypot(p[0]-q[0],p[1]-q[1]);return[p[0]+(p[0]-q[0])/l*d,p[1]+(p[1]-q[1])/l*d]},C=F.map((p,k)=>[(p[0]+R[k][0])/2,(p[1]+R[k][1])/2]);
  for(let k=0;k<n-1;k++){parete(F[k],F[k+1]);finestre(F[k],F[k+1],2.7);parete(R[k+1],R[k]);
   q4(pt(sp(F[k],R[k],.6),GR-.12),pt(sp(F[k+1],R[k+1],.6),GR-.12),pt(C[k+1],GR+1.35),pt(C[k],GR+1.35),{c:CO,up:1});q4(pt(sp(R[k],F[k],.5),GR-.12),pt(sp(R[k+1],F[k+1],.5),GR-.12),pt(C[k+1],GR+1.35),pt(C[k],GR+1.35),{c:CO,up:1});
   const a=sp(F[k],R[k],.6),b=sp(F[k+1],R[k+1],.6);q4(pt(a,GR-.27),pt(b,GR-.27),pt(b,GR-.12),pt(a,GR-.12),{c:SC})}
  // testata verso il prato, con il timpano
  parete(R[0],F[0]);tri(pt(R[0],GR),pt(F[0],GR),pt(C[0],GR+1.35),{c:IN});finestre(R[0],F[0],3.6);
  // corpo verso il cortile, a padiglione
  const B=[[12066,14111],[12060.5,14119.8],[12049.2,14113.3],[12053.8,14105.8]],v=[12058,14111.6];for(let k=0;k<4;k++){const a=B[k],b=B[(k+1)%4];if(k<3){parete(a,b);finestre(a,b,3.4)}const f=q=>pt(sp(q,v,.6),GR-.12);tri(f(a),f(b),pt(v,GR+1.75),{c:CO,up:1})}}
 tonda(12067.8,14108.6,2.5,GR,.45,1.2,false,IN);
 // portico basso nella corte
 q4(pt([12046.8,14105.4],CO0+3),pt([12049.6,14107.7],CO0+2.6),pt([12052.6,14105.3],CO0+3.6),pt([12048.3,14103.1],CO0+3.9),{c:CO,up:1});
 for(const[x,z,h]of[[12053.7,14104.6,1.9],[12056.2,14105.6,1.9],[12058.3,14107.6,2.1],[12050.5,14101,2]]){const K=telaio([x,z],[x+1,z]);K.blocco(0,.65,GR,GR+h,-.35,.35,MA);K.blocco(-.08,.73,GR+h,GR+h+.12,-.43,.43,CO)}
 // cancelli e recinzioni: posizioni dalla foto aerea, altezze stimate
 const pil=(q,h,w,col,cap)=>{const M=telaio([q[0]-w,q[1]],[q[0]+w,q[1]]),y=quota(...q);M.blocco(0,2*w,y-1,y+h,-w,w,col);if(cap)M.blocco(-.09,2*w+.09,y+h,y+h+.14,-w-.09,w+.09,cap)};
 const edera=(q,h,w)=>{const y=quota(...q),n=9;for(const[g,e,r,t]of[[0,h*.55,w*1.12,w],[h*.55,h*.9,w,w*1.08],[h*.9,h+.1,w*1.08,w*.55]])for(let k=0;k<n;k++){const f=(k,r)=>{const a=k/n*6.28319,z=r*(1+.1*Math.sin(k%n*2.7));return[q[0]+z*Math.cos(a),q[1]+z*Math.sin(a)]},A=f(k,r),B=f(k+1,r),D=f(k,t),E=f(k+1,t);q4(pt(A,y+g-(g?0:1)),pt(B,y+g-(g?0:1)),pt(E,y+e),pt(D,y+e),{c:k%2?VI:c(.23,.29,.15,1)});if(e>h)tri(pt(D,y+e),pt(E,y+e),pt(q,y+e+.1),{c:VI,up:1})}};
 // inferriata; con "conca" le due ante scendono verso il centro
 const inferriata=(a,b,m0,m1,h,conca=0)=>{const M=telaio(a,b),y=Math.max(quota(...a),quota(...b))+.1,m=(m0+M.l-m1)/2,H=u=>h-conca*(1-((u-m)/(M.l/2-m0))**2);for(let u=m0+.07;u<M.l-m1;u+=.17)M.blocco(u-.016,u+.016,y,y+H(u),-.016,.016,PE);for(const f of[.08,.42,.9])for(let k=0,n=conca?8:1;k<n;k++){const u=m0+(M.l-m1-m0)*k/n,w=m0+(M.l-m1-m0)*(k+1)/n,p=f>.8?y+(H(u)-.2):y+h*f*.8,q=f>.8?y+(H(w)-.2):p;for(const o of[-.03,.03])q4(M.P(u,p,o),M.P(w,q,o),M.P(w,q+.07,o),M.P(u,p+.07,o),{c:PE})}if(conca)M.blocco(m-.04,m+.04,y,y+h-conca+.15,-.04,.04,PE)};
 const rete=L=>{const MU=c(.55,.55,.57,1);for(let k=1;k<L.length;k++){const M=telaio(L[k-1],L[k]),n=Math.ceil(M.l/2.5),f=t=>quota(L[k-1][0]+(L[k][0]-L[k-1][0])*t/M.l,L[k-1][1]+(L[k][1]-L[k-1][1])*t/M.l);for(let j=0;j<n;j++){const u=j*M.l/n,v=(j+1)*M.l/n,a=f(u),b=f(v);for(const o of[-.12,.12])q4(M.P(u,a-.6,o),M.P(v,b-.6,o),M.P(v,b+.4,o),M.P(u,a+.4,o),{c:MU});q4(M.P(u,a+.4,-.12),M.P(v,b+.4,-.12),M.P(v,b+.4,.12),M.P(u,a+.4,.12),{c:MU,up:1});M.blocco(u-.03,u+.03,a,a+1.75,-.03,.03,VE);for(const h of[.75,1.08,1.4,1.7])q4(M.P(u,a+h),M.P(v,b+h),M.P(v,b+h+.035),M.P(u,a+h+.035),{c:VE})}}};
 {const G1=[11998.5,14190.7],G2=[12002.7,14193.4];pil(G1,2.5,.35,MA,PS);pil(G2,2.5,.35,MA,PS);inferriata(G1,G2,.4,.4,1.9);
  rete([[11992.4,14146.6],[11994.8,14157.4],[11997.3,14168.8],[11998.3,14180.8],[11998.6,14190.3]]);rete([[12003,14193],[12013.4,14179],[12026.6,14160.1],[12035,14156.5]]);
  // cancello nord: edera, cancelletto pedonale, pilastro in mattoni, cancello carrabile a due ante, edera
  const N1=[12061.3,14066.9],N2=[12063.1,14066.2],N3=[12067.6,14064.5],N4=[12069,14064.2];edera(N1,2.5,.5);pil(N2,3,.33,MA,MA);edera(N3,2.7,.5);edera(N4,2.1,.42);inferriata(N1,N2,.5,.33,2);inferriata(N2,N3,.33,.5,2.45,.6);
  rete([[12060.8,14067.3],[12050,14070.6],[12040,14074.7],[12030,14080],[12020,14086.5],[12012,14092]])}
}
// corpi di fabbrica comuni a Travazzano e Olmeto: PT e PL colori dei muri fuori e verso il cortile, CO dei tetti
function corpi(tri,PT,PL,CO){
 const A=arnesi(tri),{c,MA,SC,FI,q4,giu,telaio}=A;
 const p=(q,h)=>[q[0],h,q[1]],lerp=(a,b,f)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],fuori=(q,da,d)=>{const l=Math.hypot(q[0]-da[0],q[1]-da[1]);return[q[0]+(q[0]-da[0])/l*d,q[1]+(q[1]-da[1])/l*d]};
 const muro=(a,b,h,col=PT,luci=0)=>{const M=telaio(a,b),g=giu(a,b,lerp(a,b,.5));M.r(0,g,M.l,h,col,0,luci?{y:h,se:.2}:{});return M};
 const fin=(M,u,h,w=.45,k=1.3)=>{M.r(u-w-.12,h-.12,u+w+.12,h+k+.12,MA,.04);M.r(u-w,h,u+w,h+k,FI,.08)};
 // ala: fronte esterno a-b, verso il cortile d-c; gronde ho e hi, colmo hc alle frazioni f e f2 della profondità, ai due capi
 const ala=(a,b,cc,d,ho,hi,hc,f,f2=f,pad=0,ci=PL)=>{const E=muro(a,b,ho,PT,1),I=muro(cc,d,hi,ci),m1=lerp(a,d,f),fine=lerp(b,cc,f2),m2=pad?fuori(fine,m1,-pad):fine;
  for(const[x,y,m]of[[a,d,m1],[b,cc,m2]]){const g=giu(x,y);if(pad&&m==m2){q4(p(x,g),p(y,g),p(y,hi),p(x,ho),{c:PT});continue}q4(p(x,g),p(m,g),p(m,hc),p(x,ho),{c:PT});q4(p(m,g),p(y,g),p(y,hi),p(m,hc),{c:PT})}
  const o=(q,da,h)=>p(fuori(q,da,.5),h-.1);q4(o(a,d,ho),o(b,cc,ho),p(m2,hc),p(m1,hc),{c:CO,up:1});q4(o(b,cc,ho-.16),o(a,d,ho-.16),o(a,d,ho),o(b,cc,ho),{c:SC});
  q4(o(d,a,hi),o(cc,b,hi),p(m2,hc),p(m1,hc),{c:CO,up:1});if(pad)tri(o(b,cc,ho),o(cc,b,hi),p(m2,hc),{c:CO,up:1});return[E,I]};
 const comignolo=(x,z,h,k=1.4)=>{const M=telaio([x,z],[x+1,z]);M.blocco(0,.7,h-1.2,h+k,-.35,.35,MA);M.blocco(-.1,.8,h+k,h+k+.12,-.45,.45,CO)};
 // contrafforte a scarpa: largo w, sporge s alla quota g e si annulla alla quota h
 const scarpa=(M,v,w,g,s,h)=>{for(const o of[-w/2,w/2])tri(M.P(v+o,g,0),M.P(v+o,g,s),M.P(v+o,h,0),{c:PT});q4(M.P(v-w/2,g,s),M.P(v+w/2,g,s),M.P(v+w/2,h,0),M.P(v-w/2,h,0),{c:PL})};
 return{...A,p,lerp,fuori,muro,fin,ala,comignolo,scarpa}}
/* ---------- castello di Travazzano: pianta dagli edifici OpenStreetMap e dalla foto aerea, aspetto da foto pubbliche; altezze stimate dalle proporzioni ---------- */
const TV=[12938,11096];
function travazzano(tri){
 const PT=[.66,.55,6.41],PL=[.72,.61,6.46],CO=[.66,.41,8.31],{c,MA,SC,FI,FE,q4,giu,telaio,tonda,p,lerp,fuori,muro,fin,ala,comignolo,scarpa}=corpi(tri,PT,PL,CO),CR=c(.74,.36,.25,4),G=quota(...TV);
 // capochiave a croce, come quelli visibili sui muri a sud
 const croce=(M,u,h)=>{M.r(u-.1,h-1.1,u+.1,h+1.1,FE,.1);M.r(u-1,h-.1,u+1,h+.1,FE,.1);for(const[x,y]of[[u-1,h],[u+1,h],[u,h-1.1],[u,h+1.1]])M.r(x-.2,y-.2,x+.2,y+.2,FE,.1)};
 const A=[12908.3,11097.9],B=[12915.2,11103.5],C=[12920.7,11096.7],D=[12913.8,11091.1],P1=[12903.4,11094],P2=[12911.5,11083.8],P3=[12916,11087.4],N=[12936.4,11067.2],W=[12927.3,11101.5],CN=[12941.7,11081.7],CE=[12961,11098],CS=[12943.3,11115.5],F1=[12967.6,11102.7],F2=[12960.2,11112.1],F3=[12946.1,11125.3],S1=[12941.7,11122.3],S2=[12926.3,11120.3];
 // ala di nord-ovest, larga; ala di nord-est, la più alta; ala di sud-est, più bassa; ala di sud-ovest con il fronte obliquo
 const[NO]=ala(P3,[12932,11067.3],CN,W,G+10.6,G+10.2,G+13.2,.42),[NE,NC]=ala(N,[12972.8,11096.1],F1,[12931,11074],G+11,G+11,G+13,.5,.5,4,c(.86,.8,.68,1));
 const[E1,I1]=ala(F1,F2,[12952.5,11106.6],CE,G+8.7,G+8.7,G+10.6,.5),[E2]=ala(F2,F3,CS,[12952.5,11106.6],G+8.7,G+8.7,G+10.6,.5);muro(F3,S1,G+8.7);
 const[O1,V1]=ala(S1,S2,[12935.2,11108.4],CS,G+8.4,G+9.6,G+11.4,.85,.62),[O2,V2]=ala(S2,B,W,[12935.2,11108.4],G+8.4,G+9.6,G+11.4,.62,.85);
 // raccordi: punta sud e dietro la torre quadrata
 tri(p(F3,G+8.6),p(S1,G+8.4),p(lerp(F3,CS,.5),G+10.6),{c:CO,up:1});tri(p(S1,G+8.4),p(CS,G+8.7),p(lerp(F3,CS,.5),G+10.6),{c:CO,up:1});
 q4(p(P3,G+10.5),p(lerp(B,W,.85),G+11.4),p(B,G+8.6),p(C,G+11),{c:CO,up:1});muro(D,P3,G+9);
 // finestre dalle foto; indicative solo a nord-ovest e sul lato sud-est del cortile
 for(const u of[3,9.5,16.5])fin(O2,u,G+5.2);croce(O1,8,G+6.6);croce(E2,11.5,G+6.2);fin(E2,2.6,G+1.6,.35,1.7);fin(E2,5.6,G+1.6,.35,1.7);fin(E2,14.5,G+5.6);fin(E1,3,G+5.6);
 for(const f of[.03,.12,.22,.36,.48,.72,.89])fin(NE,f*NE.l+1,G+7.2,.45,1.4);for(const f of[.1,.22,.36,.58,.7,.87])fin(NE,f*NE.l+1,G+3.4,.42,1.1);
 // cortile: finestre alte e portone ad arco nell'ala di sud-ovest
 for(const u of[2.8,6.6])fin(V1,u,G+5.4);for(const u of[3,7.5])fin(V2,u,G+5.4);V1.ogiva(7,G-.5,G+1.9,1.05,MA,.05);V1.ogiva(7,G-.5,G+1.8,.85,SC,.09);for(const u of[6,12,18,23])fin(NO,u,G+7,.4,1.2);
 for(const u of[12.5,17.5,22.5,28]){fin(NC,u,G+6.8);fin(NC,u,G+3,.42,1.2)}for(const u of[3,8])fin(I1,u,G+5);
 // contrafforti a scarpa a sud-est
 scarpa(E1,3.2,1.2,G-3.5,3.6,G+5);scarpa(E2,1.4,1.2,G-3.5,3.6,G+5);
 // corpo basso accanto alla torre, un tempo merlato: aperture sotto la gronda
 {const h=G+9,M=muro(A,P1,h,PT,1),K=muro(P1,P2,h,PT,1),R=muro(P2,P3,h);for(const u of[1.6,3.2,4.8])M.r(u-.33,h-1.1,u+.33,h-.35,FI,.06);fin(M,3.3,G+4);fin(M,3.3,G+1,.4,1.1);for(const u of[1.6,4,6.4,8.8,11.2])K.r(u-.33,h-1.1,u+.33,h-.35,FI,.06);
  const r1=lerp(A,P3,.25),r2=lerp(A,P3,.75),k=[12910,11091],e=q=>p(fuori(q,k,.5),h-.1);q4(e(P1),e(P2),p(r2,h+2),p(r1,h+2),{c:CO,up:1});tri(e(A),e(P1),p(r1,h+2),{c:CO,up:1});tri(e(P2),e(P3),p(r2,h+2),{c:CO,up:1})}
 // torre quadrata: tetto a padiglione posato sui vecchi merli, aperture fra un merlo e l'altro
 {const h=G+23.5,Q=[B,A,D,C],nf=[3,3,4,3],v=[12914.5,11097.3];
  Q.forEach((a,k)=>{const b=Q[(k+1)%4],M=muro(a,b,h,PL,1),l=M.l;for(let j=0;j<nf[k];j++){const u=l*(j+1)/(nf[k]+1);M.r(u-.42,h-1.45,u+.42,h-.35,FI,.06)}
   if(k!=1){M.ogiva(l*.5,h-7,h-6.2,.42,MA,.04);M.ogiva(l*.5,h-6.9,h-6.2,.32,FI,.08);M.r(l*.2-.3,h-6.8,l*.2+.3,h-6,FI,.06)}if(k==0){fin(M,l*.5,G+7.2,.5,1.6);fin(M,l*.5,G+2.5,.45,1.2)}
   const e=q=>fuori(q,v,.9);q4(p(e(a),h-.2),p(e(b),h-.2),p(e(b),h),p(e(a),h),{c:SC});tri(p(e(a),h),p(e(b),h),p(v,h+1.9),{c:CR,up:1})})}
 // torretta rotonda a nord, più alta dei tetti
 tonda(12934.7,11065,3.4,G+16,.45,1.2,false,PT);{const M=telaio([12933.7,11061.56],[12935.7,11061.56]);fin(M,1,G+13.2,.3,.8);fin(M,1,G+8,.3,.9)}
 comignolo(12925,11084,G+12.6);comignolo(12951,11085,G+12.4);comignolo(12963.5,11093.5,G+12.4);comignolo(12930.5,11107,G+11.2,1);
}
/* ---------- castello di Olmeto: pianta dagli edifici OpenStreetMap e dalla foto aerea, fronti dalle foto; altezze, cortile e lato ovest stimati ---------- */
const OL=[9617,15265];
function olmeto(tri){
 const PT=[.74,.66,6.51],IT=[.86,.74,2.53],CO=[.64,.46,8.35],{c,MA,SC,FI,PE,FE,q4,giu,telaio,tonda,p,lerp,fuori,muro,fin,ala,comignolo}=corpi(tri,PT,IT,CO),{ala:alaI}=corpi(tri,IT,PT,CO),{scarpa}=corpi(tri,PT,[.45,.41,6.35],CO),VE=c(.2,.34,.27,1),LG=c(.42,.31,.22,1),CH=c(.93,.9,.83,1),GB=c(.6,.6,.58,1),G=quota(9634,15272),Y=G+11.5;
 const E=[9645.6,15250.2],P=[9637.4,15261.5],S=[9615.6,15291.5],Q=[9601,15280.6],W=[9589.3,15272.7],dentro=(q,d)=>[q[0]-.809*d,q[1]-.588*d],su=(q,d)=>[q[0]+.564*d,q[1]-.826*d];
 const N=[9629.2,15239.2],K=[9612.9,15253.4],P1=lerp(E,S,.21),F1=lerp(N,K,.4),F2=lerp(N,K,.6),D=quota(...lerp(N,E,.5));
 // ala lunga a sud-est; corpo d'ingresso a nord-est, con la parte centrale più alta; fianco nord-ovest a gradoni
 ala(P1,S,dentro(S,9),dentro(P1,9),Y,Y-1,Y+1.5,.55);for(const[f,g,h]of[[0,.33,0],[.33,.67,1],[.67,1,0]])alaI(lerp(N,E,f),lerp(N,E,g),lerp(F1,P1,g),lerp(F1,P1,f),Y+h,Y-.4+h,Y+1.7+h*.8,.5);
 {const M=telaio(E,P1);M.r(0,giu(E,P1),M.l,Y-.4,PT,.02)}
 {const d=(q,k)=>[q[0]+.66*k,q[1]+.75*k];ala(F2,F1,d(F1,8),d(F2,8),Y+.7,Y+.2,Y+1.9,.5);ala(K,F2,d(F2,7),d(K,7),Y-2.3,Y-2.6,Y-.9,.5)}
 // facciata d'ingresso, u dallo spigolo nord: portone a sesto acuto, feritoie del ponte levatoio, riquadro, finestre con inferriate
 {const F=telaio(N,E),m=F.l/2,o=.16;F.ogiva(m,D-.8,D+1.6,1.75,MA,o+.02);F.ogiva(m,D-.8,D+1.5,1.45,LG,o+.05);F.r(m-.05,D-.8,m+.05,D+4,SC,o+.07);
  for(const u of[-2.1,2.1])F.ogiva(m+u,D+4.6,D+8,.22,SC,o+.04);F.r(m-.6,D+6.2,m+.6,D+7.4,CH,o+.03);F.r(m-.3,Y-.1,m+.3,Y+.5,FI,o+.04);
  for(const u of[2.9,F.l-3.2]){fin(F,u,D+6.2,.6,1.9);fin(F,u,D+1.4,.6,2);for(let k=-2;k<3;k++)F.r(u+k*.24-.03,D+1.4,u+k*.24+.03,D+3.4,FE,.13);for(const h of[2,2.8])F.r(u-.6,D+h-.03,u+.6,D+h+.03,FE,.13)}}
 // fianco nord-ovest in pietra a vista: finestra, bifora con due oculi, piccole aperture, quattro contrafforti
 {const M=telaio(K,N),l=M.l,x=u=>l-u;M.r(x(l*.4),giu(N,F1),l,Y-.2,PT,.03);fin(M,x(3.9),Y-4.2,.5,2);M.r(x(11.7),Y-5,x(9.5),Y-1,MA,.05);for(const u of[10.1,11.1]){M.ogiva(x(u),Y-4.8,Y-2.9,.36,FI,.1);M.ogiva(x(u),Y-1.95,Y-1.75,.2,FI,.1)}
  for(const[u,h]of[[7.6,Y-7],[9.7,Y-7.2],[9.9,Y-8.6],[17.5,Y-4.6]])M.r(x(u)-.28,h,x(u)+.28,h+.65,FI,.07);
  for(const[u,w,s,h]of[[1,1.9,3.4,Y-4.4],[6,1.9,3.4,Y-4.4],[13.2,1.6,2.4,Y-5.2],[18.4,1.6,2.2,Y-5.6]]){const q=M.P(x(u),0,s),g=quota(q[0],q[2])-.8;scarpa(M,x(u),w,g,s,h)}}
 {const F=telaio(E,S),persiane=(u,h,w,k,col)=>{F.r(u-w-.1,h-.1,u+w+.1,h+k+.1,PT.map((x,i)=>i<2?x*.8:x-.1),.04);F.r(u-w,h,u+w,h+k,col,.08)};
  for(const u of[2.5,5.4,9.2,13.4,17.8,24,27.7,40.4,43.6])F.r(u-.42,Y-2.2,u+.42,Y-1.25,FI,.06);
  // bifora con oculi vicino allo spigolo, finestra ad arco e finestre con persiane al piano nobile
  F.r(.8,Y-5.6,3,Y-2.5,MA,.03);for(const u of[1.4,2.4]){F.ogiva(u,Y-5.4,Y-4.2,.38,FI,.08);F.r(u-.2,Y-3.1,u+.2,Y-2.7,FI,.08)}
  F.ogiva(5,Y-7.2,Y-5.5,.62,VE,.08);persiane(9.2,Y-6.8,.6,2.2,VE);persiane(18,Y-6.8,.6,2.2,VE);persiane(28,Y-6.6,.55,2,PE);
  F.r(32.9,Y-6.6,35.1,Y-3.2,MA,.03);for(const u of[33.5,34.5])F.ogiva(u,Y-6.4,Y-4.9,.36,FI,.08);
  for(const u of[39,44.2])persiane(u,Y-6.7,.55,1.9,PE);
  for(const u of[7.3,14.8])  {F.ogiva(u,G-.6,G+1.3,1.05,MA,.05);F.ogiva(u,G-.6,G+1.2,.85,SC,.09)}fin(F,28.2,G+1.2,.4,1.3);fin(F,38,G+1.2,.4,1.2);F.r(43,G-.8,44.1,G+1.6,PE,.06);}
 // torretta rotonda ribassata a sud
 tonda(9616.6,15290.2,2.5,Y+2.4,.3,.1,false,PT);for(let k=0;k<16;k++){const v=j=>[9616.6+2.5*Math.cos(j*Math.PI/8),15290.2+2.5*Math.sin(j*Math.PI/8)],R=telaio(v(k),v(k+1)),y=Y+2.4;R.blocco(0,.06,y-.1,y+1.1,-.03,.03,FE);for(const h of[.55,1.05])R.blocco(0,R.l,y+h,y+h+.06,-.03,.03,FE)}{const M=telaio([9618.9,15288.3],[9617.9,15293]);for(const h of[Y+.4,G+4.4])M.r(.5,h,1.3,h+(h>Y?.9:2),h>Y?FI:PE,.45)}comignolo(9614.5,15288.5,Y+2.4,.9);
 // lato sud-ovest, più basso: finestre e porta con scaletta
 {const a=lerp(S,W,.09),[M]=ala(a,Q,su(Q,10.5),su(a,10.5),Y-3.4,Y-3.4,Y-1.7,.5),[K]=ala(Q,W,su(W,12),su(Q,12),Y-4,Y-4.2,Y-2,.5);
  // il terreno sale verso ovest: aperture riferite alla quota davanti a ciascun muro
  const m=quota(...lerp(a,Q,.5)),k=quota(...lerp(Q,W,.5));for(const u of[2.2,11.6])fin(M,u,m+1.6,.5,1.7);M.r(6.3,m-.3,7.5,m+2.3,PE,.07);for(let q=0;q<2;q++)M.blocco(6.1,7.7,m-2,m+.3-q*.2,q*.35,q*.35+.35,GB);
  for(const u of[3,7,11])fin(K,u,k+1.2,.45,1.2)}
 // seconda torre, a ovest, ridotta alla parte bassa
 tonda(9587.6,15273.2,2.6,quota(9587.6,15273.2)+3.4,.05,.35,false,PT);
 // capannone curvo e corpi bassi del cortile: volumi dalla foto aerea
 {const B=[[9581,15262],[9583,15256.5],[9588,15251.3],[9594,15247.5],[9601,15244],[9606.5,15244.5]],I=[[9584,15267],[9588.5,15264],[9593.5,15261],[9599,15258],[9605,15255.3],[9612.5,15253]],BR=c(.45,.34,.29,1);
  for(let k=0;k<5;k++){muro(B[k],B[k+1],G+6.4,GB);muro(I[k+1],I[k],G+8.4,GB);q4(p(fuori(B[k],I[k],.4),G+6.3),p(fuori(B[k+1],I[k+1],.4),G+6.3),p(I[k+1],G+8.4),p(I[k],G+8.4),{c:BR,up:1})}
  for(const[a,b]of[[I[0],B[0]],[B[5],I[5]]]){const g=giu(a,b),ha=a==I[0]?G+8.4:G+6.4,hb=a==I[0]?G+6.4:G+8.4;q4(p(a,g),p(b,g),p(b,hb),p(a,ha),{c:GB})}
  const tetto=(L,h,alto,col)=>{const v=L.reduce((a,q)=>[a[0]+q[0]/L.length,a[1]+q[1]/L.length],[0,0]);L.forEach((a,k)=>{const b=L[(k+1)%L.length];muro(a,b,h,PT);tri(p(fuori(a,v,.3),h-.05),p(fuori(b,v,.3),h-.05),p(v,h+alto),{c:col,up:1})})};
  tetto([[9612.5,15253.5],[9584.5,15267.5],[9592,15272],[9613.5,15261.5]],G+5,.6,GB);tetto([[9611.5,15262],[9603,15266.5],[9610,15276],[9617.5,15270.5]],G+6.6,1.2,CO)}
 for(const[x,z,h]of[[9642.6,15251.5,Y+1],[9608,15279.5,Y-1.9]])comignolo(x,z,h);
 // cappella a capanna davanti allo spigolo est
 {const a=[9648.2,15255.5],b=[9644.2,15261.4],k=5.6,M=telaio(a,b),l=M.l,g=giu(a,b),h=quota(...lerp(a,b,.5)),e=h+4.9,t=h+6.6,o=p(M.P(l/2,0,-k).filter((_,i)=>i!=1),t),f=q=>dentro(q,k);
  M.piatto([[0,g],[l,g],[l,e],[l/2,t],[0,e]],IT,0);for(const[x,y]of[[f(a),a],[b,f(b)]]){const R=telaio(x,y);R.r(0,g,R.l,e,PT)}
  const s=[M.P(-.3,e-.12,.4),M.P(l/2,t+.05,.4),M.P(l+.3,e-.12,.4)];q4(s[0],s[1],o,p(f(M.P(-.3,0).filter((_,i)=>i!=1)),e-.12),{c:CO,up:1});q4(s[1],s[2],p(f(M.P(l+.3,0).filter((_,i)=>i!=1)),e-.12),o,{c:CO,up:1});
  M.ogiva(l/2,h-.3,h+1.6,.75,MA,.04);M.ogiva(l/2,h-.3,h+1.55,.62,VE,.08);M.ogiva(l/2,h+3.1,h+4,.4,FI,.06);for(const u of[1.4,l-1.4])M.ogiva(u,h+3,h+3.6,.28,FI,.06)
  // muro del giardino con portale e due pinnacoli
  const Z=[b[0]-.588*13,b[1]+.809*13],R=telaio(b,Z),y=quota(...lerp(b,Z,.5));R.blocco(0,4.2,y-2,y+2.6,-.25,.25,PT);R.blocco(7.6,R.l,y-2,y+3,-.25,.25,PT);
  for(const u of[4.6,7.2]){R.blocco(u-.4,u+.4,y-2,y+3.8,-.4,.4,PT);R.blocco(u-.5,u+.5,y+3.8,y+4,-.5,.5,GB);R.blocco(u-.2,u+.2,y+4,y+4.5,-.2,.2,GB);R.blocco(u-.1,u+.1,y+4.5,y+5.1,-.1,.1,GB)}R.r(5,y-.3,6.8,y+2.4,VE,.05)}
 // rimessa bassa recente
 {const L=[[9651.4,15248.2],[9647,15254.7],[9640.5,15250.2],[9643.3,15242.6]],h=quota(...L[0])+3;L.forEach((a,k)=>{const M=muro(a,L[(k+1)%4],h,CH);if(!k){M.r(M.l-3.2,h-2.7,M.l-.8,h-.6,GB,.05);M.r(1,h-2.4,3.6,h-.6,FE,.05)}});q4(...L.map(a=>p(fuori(a,[9645.5,15249],.3),h)),{c:CO,up:1})}
}
/* ---------- Veleia Romana: pianta di foro, abitazioni, terme e cisterna dalle foto aeree, aspetto dalle foto da terra; altezze di colonne e muri ricavate da ombre e proporzioni ---------- */
const VR=[7060,21100],vrVia=[[7032,21073],[7046,21055],[7061,21058],[7060,21174],[7080,21163],[7017,21140],[7012.5,21107.7],[7010.4,21124.6],[6996.8,21131.5],[6987,21167.3],[6974.1,21130]],vrQui=(x,z)=>vrVia.some(q=>Math.hypot(x-q[0],z-q[1])<4.5);
// terreno dell'ovale: prato in piano al centro, tutto intorno raccordo tra il filo del muro e il pendio
function terraOvale(f){const dentro=(x,z)=>{let d=false;OVA.forEach((a,k)=>{const b=OVA[(k+1)%OVA.length];if(a[1]>z!=b[1]>z&&x<a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]))d=!d});return d};
 for(let z=120;z<=185;z+=5)for(let x=120;x<=175;x+=5){let basso=false,d=99;for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++)if(dentro(x+i,z+j))basso=true;for(const a of OVA)d=Math.min(d,Math.hypot(x-a[0],z-a[1]));
  const k=(520+z)/5*257+(600+x)/5;f[k]=basso?OVB:OVB+.85+(f[k]-OVB-.85)*Math.min(1,Math.max(0,(d-5)/7))}}
// triF: parti sempre visibili; oggi: resti del foro; roma: foro ricostruito
function veleia(triF,oggi,roma){let dest=triF,ipotesi=false;const ALB=[],viola=q=>{const k=Math.floor(q[2]/2+.01),l=q[0]*.3+q[1]*.59+(q[2]-2*k)*.11;return k==4?[.49,.4,.56+18]:k==2?q:[l*.91,l*.85,Math.min(.99,l*.99)+2*k]},
 // nella citta' romana cio' che non poggia su resti visibili e' viola
 tri=(a,b,c,o)=>dest(a,b,c,ipotesi?{...o,...(o.cc?{}:{c:viola(o.c)})}:o);
 const{c,PS,MA,SC,FI,PE,q4,giu,telaio}=arnesi(tri);
 // coordinate locali: metri da 7000 est e 21000 sud. Il blu porta anche +10 lastricato, +12 rudere, +14 mattoni
 const X=q=>[7000+q[0],21000+q[1]],qt=(x,z)=>quota(7000+x,21000+z),pt=(x,y,z)=>[7000+x,y,21000+z],TE=(a,b)=>telaio(X(a),X(b));
 const CO=c(.58,.44,.35,4),RU=c(.6,.58,.52,6),RC=c(.72,.65,.52,6),LA=c(.73,.69,.59,5),MU=c(.5,.51,.42,6),RS=c(.52,.5,.45,6),FO=c(.27,.23,.17,5),ER=c(.42,.45,.3,8),GH=c(.84,.8,.74,1),IN=c(.8,.79,.76,1),LG=c(.6,.6,.57,5),PG=c(.64,.59,.5,1),PC=c(.8,.76,.68,1),MB=c(.88,.86,.8,1),LT=c(.74,.47,.36,7),CT=c(.72,.36,.26,5),PV=c(.86,.78,.69,5),LE=c(.42,.34,.27,1),AC=c(.24,.23,.23,1),PZ=c(.66,.59,.47,3),PF=458.2;
 const scatola=(x,z,l,p,y0,y1,col,a=.109)=>{const M=TE([x-l/2*Math.cos(a),z-l/2*Math.sin(a)],[x+l/2*Math.cos(a),z+l/2*Math.sin(a)]);M.blocco(0,l,y0,y1,-p/2,p/2,col)};
 // tronco di cono; col facoltativo sulla faccia superiore
 const mensa=(x,z,y,o)=>{const E=[.9941,.1088],W=(s,t,h)=>pt(x+s*E[0]-t*E[1],y+h,z+s*E[1]+t*E[0]),N=(s,h,t)=>[s*E[0]-t*E[1],h,s*E[1]+t*E[0]],
  lastra=(s0,t0,l,p,h0,h1,col,g,sotto=col)=>{const Q=[];for(let k=0;k<22;k++){const u=k<7?-1+k*2/7:k<11?1:k<18?1-(k-11)*2/7:-1,v=k<7?-1:k<11?-1+(k-7)/2:k<18?1:1-(k-18)/2,r=1-g*Math.abs(Math.sin(k*12.99+x));Q.push([s0+u*l/2*r,t0+v*p/2*r])}
   Q.forEach((a,k)=>{const b=Q[(k+1)%22],m=(h0+h1)/2;tri(W(s0,t0,h1),W(...a,h1),W(...b,h1),{c:col,up:1});for(const[i,j,w]of[[h0,m,.985],[m,h1,1]]){const f=(q,h,w)=>W(s0+(q[0]-s0)*w,t0+(q[1]-t0)*w,h);q4(f(a,i,w),f(b,i,w),f(b,j,w),f(a,j,w),{c:sotto,n:N(b[1]-a[1],i==h0?-.05:.1,a[0]-b[0])})}})},
  sostegno=(s0,t0,w,L,col)=>{for(const f of[-1,1]){for(let k=1;k<L.length;k++){const[a,h]=L[k-1],[b,j]=L[k];q4(W(s0-w/2,t0+f*a,h),W(s0+w/2,t0+f*a,h),W(s0+w/2,t0+f*b,j),W(s0-w/2,t0+f*b,j),{c:col,n:N(0,(a-b)/(j-h+.001),f)});for(const d of[-1,1])q4(W(s0+d*w/2,t0,h),W(s0+d*w/2,t0+f*a,h),W(s0+d*w/2,t0+f*b,j),W(s0+d*w/2,t0,j),{c:col,n:N(d,0,0)})}}};
  lastra(0,0,2,1.3,-.35,.05,o.g,.03);for(const s of[-.62,.62])sostegno(s,0,.3,[[.56,.05],[.55,.14],[.45,.22],[.41,.38],[.47,.52],[.55,.6],[.55,.71]],o.s);lastra(0,0,1.86,1.36,.71,.88,o.t,o.i,o.b||o.t);
  for(const t of[-1.24,1.24]){for(const s of[-.78,.78]){scatola(x+s*E[0]-t*E[1],z+s*E[1]+t*E[0],.42,.52,y-.35,y+.05,o.g);sostegno(s,t,.27,[[.2,.05],[.2,.14],[.16,.2],[.16,.34],[.2,.4]],o.p)}lastra(0,t,2.1,.5,.4,.54,o.q,o.i,o.r||o.q)}};
 const tronco=(x,z,r0,r1,y0,y1,col,n=12,sopra=col)=>{for(let k=0;k<n;k++){const a=k/n*6.28319,b=(k+1)/n*6.28319,P=(g,r,y)=>pt(x+r*Math.cos(g),y,z+r*Math.sin(g));q4(P(a,r0,y0),P(b,r0,y0),P(b,r1,y1),P(a,r1,y1),{c:col,n:[Math.cos((a+b)/2),0,Math.sin((a+b)/2)]});if(sopra)tri(P(a,r1,y1),P(b,r1,y1),pt(x,y1,z),{c:sopra,up:1})}};
 // muretto che segue il terreno, a tratti di circa due metri e mezzo
 const muretto=(a,b,h=.5,s=.55,col=RU)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/2.5));for(let k=0;k<n;k++){const L=f=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],p=L(k/n),q=L((k+1)/n),M=TE(p,q),y=Math.max(qt(...p),qt(...q)),j=.09*Math.sin(p[0]*5.1+p[1]*3.3);M.blocco(k?0:-s/2,M.l+(k<n-1?0:s/2),Math.min(qt(...p),qt(...q))-.6,y+h+j,-s/2,s/2,col)}};
 const muri=(L,h,s,col)=>{for(const q of L)muretto([q[0],q[1]],[q[2],q[3]],q[4]||h,q[5]||s,col)};
 // colonne intere: G pietra grigia, M mattoni con capitello, P propileo, B base e capitello chiari; T moncone in mattoni
 const colonna=(x,z,t,h=4.5,r=.31)=>{const y=qt(x,z);
  if(t=='T'){tronco(x,z,.5,.5,y-.4,y+.14,PG);tronco(x,z,.38,.37,y+.14,y+h,LT,12,LT);return}
  const b=y;tronco(x,z,r*1.45,r*1.45,b-.4,b+.13,PG);tronco(x,z,r*1.3,r*1.08,b+.13,b+.26,PG,12,0);
  const f=b+h,cap=t=='P'||t=='E'?.75:.42;
  if(t=='G')tronco(x,z,r,r*.88,b+.26,f-cap,PG,14,0);else if(t=='B'||t=='E')tronco(x,z,r,r*.88,b+.26,f-cap,PC,14,0);
  else{const m=t=='P'?f-cap-(f-b)*.17:b+.26+h*.24;tronco(x,z,r,r*.94,b+.26,m,t=='P'?LT:PC,14,0);tronco(x,z,r*.94,r*.88,m,f-cap,t=='P'?PC:LT,14,0)}
  if(t=='P'||t=='E'){tronco(x,z,r*.9,r*1.05,f-cap,f-cap*.55,MB,8,0);tronco(x,z,r*1.12,r*1.5,f-cap*.55,f-.1,MB,8,0);scatola(x,z,r*2.9,r*2.9,f-.1,f,MB)}
  else{tronco(x,z,r*1.02,r*1.02,f-cap,f-cap+.1,PG,14,PG);tronco(x,z,r*.9,r*1.45,f-cap+.1,f-.14,PG,14,0);tronco(x,z,r*1.55,r*1.55,f-.14,f,PG,14)}};
 /* foro */
 // piazza lastricata, 32 per 16 metri circa, con il cordolo e il canale di gronda
 {const Q=[[53,70.3],[69.2,72.2],[66.1,103.6],[49.6,101.6]],e=PF+.14,g=.42,O=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b],k)=>[Q[k][0]+a*g-b*g*.1,Q[k][1]+b*g+a*g*.1]);
  q4(...Q.map(q=>pt(q[0],e,q[1])),{c:LA,up:1});Q.forEach((q,k)=>{const r=Q[(k+1)%4],a=O[k],b=O[(k+1)%4];q4(pt(q[0],e,q[1]),pt(r[0],e,r[1]),pt(r[0],e-.1,r[1]),pt(q[0],e-.1,q[1]),{c:SC});q4(pt(q[0],e-.1,q[1]),pt(r[0],e-.1,r[1]),pt(b[0],e-.1,b[1]),pt(a[0],e-.1,a[1]),{c:FO,up:1});
   dest=oggi;
   // blocchi irregolari oltre la canaletta: grandi e muschiosi a ovest, bassi sugli altri lati
   const M=TE(b,a),n=Math.round(M.l/.95),j=i=>.5+.5*Math.sin(i*12.9+k*4.7);for(let i=0;i<n;i++)M.blocco(M.l*i/n+.02,M.l*(i+1)/n-.03,PF-.6,e+(k==3?.1+.16*j(i):.03+.07*j(i)),-(k==3?.42:.28)-.14*j(i+.4),0,j(i+7)>.45?MU:RU);dest=triF});
  // iscrizione di Lucilio Prisco (CIL XI, 1184), da ovest a est, testo intero secondo N. Criniti: TO FACTVS FORVM e' integrato dagli studiosi
  const f=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],s=[f(Q[0],Q[3],.52),f(Q[1],Q[2],.525),f(Q[1],Q[2],.541),f(Q[0],Q[3],.536)];q4(...s.map(q=>pt(q[0],e+.015,q[1])),{c:c(.84,.78,.67,9),up:1});
   const U=[s[1][0]-s[0][0],s[1][1]-s[0][1]],n=Math.hypot(...U),H=.168,y=e+.03,BL=c(.33,.41,.55,9),BZ=c(.62,.43,.16,9),P=(u,v)=>pt(s[3][0]+(U[0]*u+U[1]*v)/n,y,s[3][1]+(U[1]*u-U[0]*v)/n),
    Z={D:[.72,[0,0,0,1,.35,1,.62,.84,.72,.5,.62,.16,.35,0,0,0]],M:[.86,[0,0,.12,1,.43,.12,.74,1,.86,0]],N:[.74,[0,0,0,1,.74,0,.74,1]],O:[.84,[.42,1,.68,.93,.84,.5,.68,.07,.42,0,.16,.07,0,.5,.16,.93,.42,1]],L:[.5,[0,1,0,0,.5,0]],V:[.74,[0,1,.37,0,.74,1]],I:[0,[0,0,0,1]],T:[.7,[.35,0,.35,1],[0,1,.7,1]],F:[.5,[0,0,0,1,.5,1],[0,.52,.4,.52]],A:[.74,[0,0,.37,1,.74,0],[.14,.36,.6,.36]],P:[.52,[0,0,0,1,.32,1,.52,.87,.52,.63,.32,.49,0,.49]],R:[.62,[0,0,0,1,.32,1,.52,.87,.52,.63,.32,.49,0,.49],[.28,.49,.62,0]],
     C:[.76,[.76,.84,.56,.99,.3,.98,.08,.78,0,.5,.08,.22,.3,.02,.56,.01,.76,.16]],G:[.78,[.76,.84,.56,.99,.3,.98,.08,.78,0,.5,.08,.22,.3,.02,.56,.01,.78,.12,.78,.44,.56,.44]],S:[.5,[.48,.86,.3,1,.1,.94,.03,.76,.14,.6,.38,.43,.5,.25,.42,.06,.22,0,0,.13]]},
    tratto=(x,a,b,p,q,w)=>{const l=Math.hypot(p-a,q-b),i=(p-a)/l*w/2,j=(q-b)/l*w/2,K=(u,v)=>P(x+u*H,.165+v*H);q4(K(a-i-j,b-j+i),K(a-i+j,b-j-i),K(p+i+j,q+j-i),K(p+i-j,q+j+i),{c:dest==oggi?BL:BZ,up:1})};
   const testo='L.LVCILIVS.L.F.GAL.PRISCVS.IIVIR.II.GRATVITO.FACTVS.FORVM.LAMINIS.D.P.S.STRAVIT',largo=[...testo].reduce((a,l)=>a+(l=='.'?.06:Z[l][0]*H),0),sp=(n-1.3-largo)/testo.length;
   // oggi l'impronta delle lettere, allora il bronzo
   for(dest of[oggi,roma]){let x=.65;for(const l of testo){if(l=='.'){tri(P(x-.035,.29),P(x+.035,.29),P(x,.225),{c:dest==oggi?BL:BZ,up:1});x+=.06+sp;continue}
    const[w,...G]=Z[l];for(const g of G)for(let k=0;k+3<g.length;k+=2){const[a,b,p,q]=g.slice(k,k+4);tratto(x,a,b,p,q,.13);if(Math.abs(q-b)>.8)for(const[u,v]of[[a,b],[p,q]])if(!(l=='V'&&!v)&&!(l=='A'&&v))tratto(x,u-.1,v,u+.1,v,.05)}
    x+=w*H+sp}}dest=triF}
 dest=oggi;
 // colonnati ovest, est e propileo a nord
 for(const[x,z]of[[50.2,69.2],[47.9,86.5],[47.2,92.3],[45.9,97.7]])colonna(x,z,'G');colonna(48.9,80.9,'M');colonna(49.2,74.5,'T',1.9);
 colonna(71.8,71.2,'B');colonna(71.2,77,'M');for(const[x,z,h]of[[70.8,83,2.1],[70.4,88.8,2.2],[69.9,94.6,2.1]])colonna(x,z,'T',h);colonna(69.4,100.6,'G');
 for(const[x,z]of[[57.3,69.3],[62.5,69.8],[65,70.1]])colonna(x,z,'P',5.2,.31);for(const[x,z]of[[54.9,69],[59.9,69.5],[67.6,70.4]])colonna(x,z,'T',1.7);
 // basi dei monumenti: zoccolo, dado, cornice
 const base=(x,z,l,p,h,col,cor=PC)=>{const y=Math.max(qt(x,z),x>50&&x<69&&z>71?PF+.14:0);scatola(x,z,l+.4,p+.4,y-.4,y+.2,cor);scatola(x,z,l,p,y+.2,y+h-.18,col);scatola(x,z,l+.24,p+.24,y+h-.18,y+h,cor)};
 // il basamento grande a sud: zoccolo grigio, dado di pietra e mattoni con una lastra chiara verso la piazza, piano scuro
 {const x=57.7,z=98.4,y=PF+.14,a=.109;scatola(x,z,2.4,2.4,y-.4,y+.16,PG);scatola(x,z,2.2,2.2,y+.16,y+.32,PC);scatola(x,z,1.95,1.95,y+.32,y+.85,RC);scatola(x,z,1.95,1.95,y+.85,y+1.2,LT);scatola(x,z,1.95,1.95,y+1.2,y+1.6,RC);scatola(x+1*Math.sin(a),z-1*Math.cos(a),1.05,.1,y+.36,y+1.45,MB);scatola(x,z,2.15,2.15,y+1.6,y+1.76,c(.4,.39,.37,1))}
 base(60.9,73.5,1.5,2,1.75,RC);base(56.1,74.3,.8,1,1.35,LT);base(65.3,78.4,1.3,1.6,1.3,RC);base(66.3,74.7,1,1,1.5,PC);scatola(58,92.8,1,1.05,PF,PF+.3,PG);base(58,92.8,.5,.6,1.15,PC);
 for(const[x,z]of[[46,91.9],[46.3,94.7],[72.2,80],[70.3,91.7]])base(x,z,.62,.62,1.05,MB);
 // lastre sparse e tavoli con le panche ai due lati
 for(const[x,z,l,p]of[[62,93.4,.9,.8],[63.3,93.6,.7,.8],[59.4,85.8,1,1],[60,81.8,.8,.5]])scatola(x,z,l,p,PF,PF+.36,PG);
 mensa(48.3,83,PF+.02,{g:PG,s:c(.68,.65,.57,1),t:c(.5,.48,.45,1),b:c(.45,.42,.38,1),p:c(.68,.49,.42,1),q:c(.5,.43,.39,1),r:c(.62,.47,.4,1),i:.05});mensa(70.85,85.9,PF+.02,{g:PG,s:PC,t:c(.52,.5,.47,1),b:c(.55,.5,.45,1),p:LT,q:c(.66,.55,.48,1),i:.05})
 muri([[46.4,88,48,88.2],[48,88.2,47.9,89.5],[46.4,89.4,47.9,89.5],[47.2,76.9,48,77],[48.9,77.2,49.6,77.3]],.35,.4,PG);
 // botteghe a ovest con la fogna, vani a est, muro di controterra e basilica
 muri([[33.9,85.5,32.1,102.2],[31.9,85.5,30.3,102.6],[33.4,90.3,40.4,90.9],[32.9,95.9,39.9,96.6],[40.4,90.9,39.6,102.8],[45.6,99.8,45.4,103.4],[18.5,87.2,26.2,87.7],[27.6,56.3,27.3,60],[34,55.5,33.6,61]],.4);
 muri([[72.3,63.8,75.6,64.3],[79.5,65.6,85,66.4],[79.3,71.6,82.8,72.2],[77.5,77.2,82.6,78],[77.6,83.4,82.6,84.1],[77.6,83.4,76.8,89.6],[75.8,95.4,75.3,101],[75.3,101,82.5,101.9],[73.4,95.2,75.8,95.4],[75.3,54.6,86,55.7],[75.4,54.6,75.1,59]],.4);
 muri([[88,52,85.2,84]],.5,.7);for(const[a,b]of[[[82.6,83.6],[82.1,89.6]],[[82,95],[80.6,112]]]){const M=TE(a,b);M.blocco(0,M.l,PF-1,PF+2,-.35,.35,RU)}
 muri([[31.2,101.9,39.2,102.9],[39.2,102.9,45.2,103.9],[45.2,103.9,75.2,106.7,.75],[31.6,102.2,31.1,107.5],[79,108.5,77.4,119]],.45,.85,RS);
 // muro di fondo: intonacato con la copertina di cotto, di pietra scura verso est
 for(let x=31;x<76.9;x+=4.6){const f=u=>114.3+.113*(u-25),m=x+2.3,z=f(m),st=x>63,b=qt(m,z-1.4),y=Math.max(b+1.3,Math.min(qt(m,z+1.6)+.1,b+2.2));scatola(m,z,4.66,.5,Math.min(b,PF)-1,y,st?RS:IN);if(!st)scatola(m,z,4.66,.66,y,y+.09,CT)}
 for(const[x,l,h]of[[36,1.1,.35],[43.5,.8,.5],[49,1.4,.3],[56.2,.9,.45],[61.5,1.2,.35]])scatola(x,113.3+.113*(x-25),l,.6,PF-.8,qt(x,113.3+.113*(x-25))+h,PG);
 for(const[x,z]of[[39.3,108.7],[38.9,112.2],[74.3,112.9],[73.9,116.4]])colonna(x,z,'E',6.4,.36);
 // tettoie aperte a due falde: a-b il colmo, w1 e w2 le falde
 const tettoia=(a,b,w1,w2,h,s,c1,c2,passo=4.4,da2=0)=>{const M=TE(a,b),g=giu(X(a),X(b))-.5,y=Math.max(qt(...a),qt(...b)),H=y+h,C=H+s;
  q4(M.P(0,C,0),M.P(M.l,C,0),M.P(M.l,H,w1),M.P(0,H,w1),{c:c1,up:1});q4(M.P(da2,C,0),M.P(M.l,C,0),M.P(M.l,H,-w2),M.P(da2,H,-w2),{c:c2,up:1});
  for(const[o,d]of[[w1,0],[-w2,da2]]){M.blocco(d,M.l,H-.2,H-.06,o-.06*Math.sign(o)-.06,o-.06*Math.sign(o)+.06,AC);const n=Math.max(1,Math.round((M.l-d)/passo));for(let k=0;k<=n;k++){const u=d+.25+(M.l-d-.5)*k/n;M.blocco(u-.06,u+.06,g,H,o*.94-.06,o*.94+.06,AC);const e=Math.sign(o)*.05;q4(M.P(u,H-.16,o),M.P(u,C-.16,0),M.P(u,C-.03,0),M.P(u,H-.03,o),{c:AC})}}};
 const LB=c(.52,.41,.35,1),LR=c(.45,.33,.31,1),LZ=c(.72,.76,.78,1);
 tettoia([30.3,61.6],[28,85],4.6,4.6,2.7,1,LB,LB);tettoia([40.4,62.7],[37.9,86.2],4.5,4.4,2.7,1,LZ,LZ);tettoia([41,57.4],[58.2,59.1],6,5.3,2.9,1,LB,LZ,4.4,4.8);tettoia([58.8,59.2],[67.4,60.1],6.2,5.8,2.9,1.2,LR,LR);
 /* passerelle e staccionate in legno */
 const steccato=(L,h=1)=>{for(let k=1;k<L.length;k++){const M=TE(L[k-1],L[k]),n=Math.max(1,Math.round(M.l/2.2)),f=u=>{const t=u/M.l;return L[k-1][2]!=null?L[k-1][2]+(L[k][2]-L[k-1][2])*t:qt(L[k-1][0]+(L[k][0]-L[k-1][0])*t,L[k-1][1]+(L[k][1]-L[k-1][1])*t)};for(let j=0;j<=n;j++){const u=M.l*j/n;M.blocco(u-.06,u+.06,f(u)-.4,f(u)+h+.05,-.06,.06,LE);if(j<n){const v=M.l*(j+1)/n;for(const y of[h*.5,h])for(const o of[-.05,.05])q4(M.P(u,f(u)+y-.05,o),M.P(v,f(v)+y-.05,o),M.P(v,f(v)+y+.05,o),M.P(u,f(u)+y+.05,o),{c:LE})}}}};
 {const a=[29.4,91.6],b=[37.3,92.6],M=TE(a,b),y0=qt(...a)+.75,y1=PF+.1;for(const o of[0,-.14])q4(M.P(0,y0+o,.8),M.P(M.l,y1+o,.8),M.P(M.l,y1+o,-.8),M.P(0,y0+o,-.8),{c:LE,up:!o});for(const o of[.8,-.8]){const p=M.P(0,0,o),q=M.P(M.l,0,o);steccato([[p[0]-7000,p[2]-21000,y0],[q[0]-7000,q[2]-21000,y1]])}}
 {const y=PF+2.3,D=[[79.2,89.6],[84.4,90.2],[83.9,95],[78.7,94.4]];q4(...D.map(q=>pt(q[0],y,q[1])),{c:LE,up:1});q4(...D.map(q=>pt(q[0],y-.2,q[1])),{c:SC});D.forEach((q,k)=>{const r=D[(k+1)%4];q4(pt(q[0],y-.2,q[1]),pt(r[0],y-.2,r[1]),pt(r[0],y,r[1]),pt(q[0],y,q[1]),{c:LE})});
  steccato([[79.2,89.6,y],[84.4,90.2,y]]);steccato([[78.7,94.4,y],[83.9,95,y]]);TE([82.9,89.8],[79.3,89.4]).blocco(0,3.6,PF-1,y-.2,-.3,.3,RU);TE([78.8,94.6],[82.4,95]).blocco(0,3.6,PF-1,y-.2,-.3,.3,RU);
  const M=TE([79,92],[74.6,91.5]);for(let k=0;k<11;k++)M.blocco(k*.4,k*.4+.42,y-(k+1)*.2-.12,y-(k+1)*.2,-2,2,LE);for(const o of[2.1,-2.1]){const p=M.P(0,0,o),q=M.P(M.l,0,o);steccato([[p[0]-7000,p[2]-21000,y],[q[0]-7000,q[2]-21000,PF]]);TE([p[0]-7000,p[2]-21000],[q[0]-7000,q[2]-21000]).blocco(0,1.6,PF-.5,y-.9,-.2,.2,RU)}}
 /* foro com'era, fine del I secolo d.C.: pianta dai resti misurati sulla foto aerea (basilica 35 m, 51 con le esedre; portici profondi 7 m), ordini e disposizione
    dalla scheda del Catalogo generale dei beni culturali e da veleia.it; il gruppo a nord, con il corpo colonnato tra due aule alte, e i volumi dei tetti
    seguono la ricostruzione di C. Boiardi e M. Bissi (2014, supervisione di A. Carini); alzati, tetti, colori e figure sono ipotesi */
 dest=roma;
 {const A=[53,70.3],U=[.9941,.1088],R=(s,t)=>[A[0]+U[0]*s-U[1]*t,A[1]+U[1]*s+U[0]*t],p=(s,t,y)=>{const q=R(s,t);return pt(q[0],y,q[1])},
   b=(s0,s1,t0,t1,y0,y1,col)=>{const M=TE(R(s0,t0),R(s1,t0));M.blocco(0,M.l,y0,y1,t0-t1,0,col)},piano=(s0,s1,t0,t1,y,col)=>q4(p(s0,t0,y),p(s1,t0,y),p(s1,t1,y),p(s0,t1,y),{c:col,up:1}),
   BI=c(.91,.88,.81,1),OC=c(.88,.76,.52,1),OZ=c(.7,.55,.34,1),CA=c(.74,.45,.31,4),PZ2=c(.62,.6,.56,1),RO=c(.6,.22,.17,1),TU=c(.88,.85,.78,1),MA2=c(.93,.92,.88,1),TR=c(.5,.36,.24,1),CC=c(.73,.7,.63,5),PO=c(.3,.19,.12,1),BR=c(.5,.37,.17,9),Y=PF+.35,G=PF+5.3,CM=PF+7.5;
  // falda di tetto con il suo spessore; frontone
  const falda=(...Q)=>{const V=Q.map(q=>p(...q));for(let k=2;k<V.length;k++)tri(V[0],V[k-1],V[k],{c:CA,up:1});Q.forEach((q,k)=>{const r=Q[(k+1)%Q.length];q4(p(...q),p(...r),p(r[0],r[1],r[2]-.2),p(q[0],q[1],q[2]-.2),{c:TR})})},
   // muro intonacato con zoccolo rosso e varchi [inizio, fine, altezza]; asse 's' corre da ovest a est, 't' da nord a sud
   muro=(asse,k,da,a,y1,varchi=[],y0=Y,col=BI,zo=RO)=>{const T=(u,v,h0,h1,c)=>{if(v-u>.02&&h1-h0>.02)asse=='s'?b(u,v,k-.25,k+.25,h0,h1,c):b(k-.25,k+.25,u,v,h0,h1,c)},pieno=(u,v)=>{T(u,v,PF-1,y0+1.15,zo);T(u,v,y0+1.15,y1,col)};let u=da;for(const[i,f,h]of varchi){pieno(u,i);T(i,f,y0+h,y1,col);u=f}pieno(u,a)},
   // colonna tuscanica di mattoni stuccati con base e capitello di pietra; composita di marmo per il prospetto
   tus=(s,t,h,r=.34,y=Y)=>{const[x,z]=R(s,t);scatola(x,z,r*2.9,r*2.9,y,y+.2,PC);tronco(x,z,r,r*.86,y+.2,y+h-.32,TU,10,0);tronco(x,z,r*.9,r*1.4,y+h-.32,y+h-.14,PC,10,0);scatola(x,z,r*3,r*3,y+h-.14,y+h,PC)},
   fin=(asse,k,L,y0,y1,w=.45)=>{for(const u of L)asse=='s'?b(u-w,u+w,k-.3,k+.3,y0,y1,FI):b(k-.3,k+.3,u-w,u+w,y0,y1,FI)},
   com=(s,t,h,r=.38,y=Y)=>{const[x,z]=R(s,t);tronco(x,z,r*1.5,r*1.15,y,y+.28,MA2,10,0);tronco(x,z,r,r*.86,y+.28,y+h-.8,MA2,12,0);tronco(x,z,r*.9,r*1.15,y+h-.8,y+h-.4,MA2,8,0);tronco(x,z,r*1.15,r*1.6,y+h-.4,y+h-.1,MA2,8,0);scatola(x,z,r*3.1,r*3.1,y+h-.1,y+h,MA2)};
  // pavimenti: portici su un gradino, fascia lastricata attorno alla piazza
  b(-17.3,-2.6,-8.6,34.1,PF-1,Y,CC);b(18.7,31,-8.6,34.1,PF-1,Y,CC);b(-2.6,18.7,-8.6,-.95,PF-1,Y,CC);piano(-2.6,-.42,-.95,34.1,PF+.12,LG);piano(16.7,18.7,-.95,34.1,PF+.12,LG);piano(-.42,16.7,-.95,-.42,PF+.12,LG);piano(-.42,16.7,32,34.1,PF+.12,LG);
  // colonnati: sei colonne per lato, nelle posizioni di quelle rialzate oggi; a nord quattro centrali piu' alte
  const TT=[4.6,10.9,16.6,22.4,28.2];for(const t of TT){tus(-3.2,t,4.4);tus(19.3,t,4.4)}for(const s of[-3.2,1.7,14.5,19.3])tus(s,-1.4,4.4);for(const s of[4.15,6.75,9.4,12])com(s,-1.5,6.6);
  b(-3.5,-2.9,-1.7,34,Y+4.4,G,BI);for(const[u,v]of[[-1.7,16.9],[22.1,34]])b(19,19.6,u,v,Y+4.4,G,BI);b(-3.2,3.6,-1.7,-1.1,Y+4.4,G,BI);b(12.5,19.3,-1.7,-1.1,Y+4.4,G,BI);
  // tetti dei portici e delle botteghe, con il colmo sul muro di fondo
  falda([-2.6,-.8,G],[-2.6,34,G],[-10.3,34,CM],[-10.3,-8.6,CM]);falda([18.7,-.8,G],[18.7,17,G],[25.9,17,CM],[25.9,-8.6,CM]);falda([18.7,22,G],[18.7,34,G],[25.9,34,CM],[25.9,22,CM]);
  for(const k of[16.75,22.25]){b(19,25.9,k-.2,k+.2,Y+4.4,G,BI);tri(p(19,k,G),p(25.9,k,G),p(25.9,k,CM-.1),{c:OC})}falda([-10.3,-8.6,CM],[3.3,-8.6,CM],[3.3,-.8,G],[-2.6,-.8,G]);falda([25.9,-8.6,CM],[12.9,-8.6,CM],[12.9,-.8,G],[18.7,-.8,G]);
  falda([-10.3,-8.6,CM],[-10.3,34,CM],[-17.8,34,G],[-17.8,-8.6,G]);for(const[u,v]of[[-8.6,17],[22,34]])falda([25.9,u,CM],[25.9,v,CM],[31.5,v,G+.2],[31.5,u,G+.2]);for(const k of[16.75,22.25])tri(p(25.9,k,G),p(31,k,G),p(25.9,k,CM-.1),{c:OC});
  // ovest: a nord la sala detta calcidico, poi tre botteghe; est: botteghe e lo scalone verso la strada alta
  const bot=[17.6,23.2,28.9];muro('t',-10.3,-8.6,34,CM-.2,[[-4,-1.6,3.2],[2.8,6.4,3.6],[10.6,13,3.2],...bot.map(t=>[t,t+3,2.9])],Y,BI,PZ2);muro('t',-17.3,-8.6,34,G-.1,[[-3.4,-2.2,2.4]],Y,OC,OZ);fin('t',-17.3,[1,6,11,16,21,26,31],G-1.25,G-.6,.3);for(const t of[-8.4,16.4,22.2,27.9])muro('s',t,-17.3,-10.3,G);
  muro('t',25.9,-8.6,16.9,CM-.2,[[-5.4,-2.6,2.9],[-.3,2.7,2.9],[5.8,8.8,2.9],[12,15,2.9]],Y,OC);muro('t',25.9,22.1,34,CM-.2,[[24,27,2.9],[29.6,32.4,2.9]],Y,OC);
  for(const[k,L]of[[-10.3,[[-4,-1.6,3.2],[2.8,6.4,3.6],[10.6,13,3.2],...bot.map(t=>[t,t+3,2.9])]],[25.9,[[-5.4,-2.6,2.9],[-.3,2.7,2.9],[5.8,8.8,2.9],[12,15,2.9],[24,27,2.9],[29.6,32.4,2.9]]]])for(const[u,v,h]of L){b(k-.08,k+.08,u,v,Y,Y+h,k<0?c(.2,.27,.28,1):PO);const o=k<0?1:-1;if(k<0)for(const[a,d,e,g]of[[u-.35,u,0,h+.35],[v,v+.35,0,h+.35],[u,v,h,h+.35]])b(k+.2,k+.36,a,d,Y+e,Y+g,PC);else{b(k+o*.12-.03,k+o*.12+.03,(u+v)/2-.03,(u+v)/2+.03,Y,Y+h,SC);fin('t',k,[(u+v)/2],Y+3.6,Y+4.15,.3)}}
  // soffitti piani a cassettoni sotto i portici
  const cielo=(s0,s1,t0,t1,y)=>{const o={c:c(.8,.78,.73,9),n:[0,-1,0]},z={c:c(.62,.6,.56,9),n:[0,-1,0]};q4(p(s0,t0,y),p(s1,t0,y),p(s1,t1,y),p(s0,t1,y),o);const n=Math.round((s1-s0)/1.7),m=Math.round((t1-t0)/1.7);for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=s0+(s1-s0)*(i+.25)/n,d=s0+(s1-s0)*(i+.75)/n,e=t0+(t1-t0)*(j+.25)/m,g=t0+(t1-t0)*(j+.75)/m;q4(p(a,e,y-.02),p(d,e,y-.02),p(d,g,y-.02),p(a,g,y-.02),z)}};
  cielo(-10.1,-3,-1.2,34,Y+4.5);cielo(19.1,25.7,-1.2,16.9,Y+4.5);cielo(19.1,25.7,22.1,34,Y+4.5);cielo(-10.1,3.2,-8.4,-1.2,Y+4.5);cielo(13,25.7,-8.4,-1.2,Y+4.5);
  muro('t',31,-8.6,16.6,G,[],Y,OC,OZ);muro('t',31,22.5,34,G,[],Y,OC,OZ);for(const t of[-8.4,-1.6,4.2,10.3,16.6,22.5,28.1])muro('s',t,25.9,31,G+.1);
  for(let k=0;k<13;k++)b(26.2+k*.37,26.6+k*.37,16.9,22.2,PF-1,Y+(k+1)*.165,PC);
  // lato nord: il corpo dell'ingresso, con quattro colonne e frontone sia verso la piazza sia verso l'esterno, tra due aule alte con finestrelle sotto la gronda
  {const E=Y+6.6,H=E+.75,K=H+2,N=-18,F=-21.3,A1=PF+9.6,A2=PF+12.2,P0=PF+6.6,P1=PF+5.2;
   b(-17.3,31,-22.1,-8.6,PF-3,Y,PC);for(let k=0;k<4;k++)b(-17.3,31,-22.1-(k+1)*.38,-22.1-k*.38,PF-3.5,Y-(k+1)*.17,PC);
   for(const s of[4.15,6.75,9.4,12])com(s,F,6.6);
   for(const t of[-1.5,F])b(3.6,12.6,t-.4,t+.4,E,H,MA2);for(const s of[3.6,12])b(s,s+.6,F,-1.5,E,H,MA2);
   for(const t of[-1.05,F-.45])tri(p(3.6,t,H),p(12.6,t,H),p(8.1,t,K),{c:MA2});for(const s of[2.85,13.35])falda([s,F-.8,H-.1],[s,-.65,H-.1],[8.1,-.65,K+.15],[8.1,F-.8,K+.15]);
   for(const[t,f]of[[-4.8,1],[N,-1]]){muro('s',t,3.4,12.8,E+.3,[[6.9,9.3,4.3]],Y,MA2,MA2);for(const[u,v,h0,h1]of[[6.5,6.95,0,4.7],[9.25,9.7,0,4.7],[6.3,9.9,4.3,4.8]])b(u,v,t+f*.25-.1,t+f*.25+.1,Y+h0,Y+h1,PC)}for(const s of[3.4,12.8])muro('t',s,N,-4.6,E+.3,[],Y,OC,OC);cielo(3.9,12.3,-4.6,-1.9,E+.05);
   // portale: soglia rialzata, tre gradini tra due spallette, battenti scuri
   b(6.9,9.3,-5.02,-4.98,Y+.5,Y+4.3,PO);b(8.07,8.13,-4.97,-4.94,Y+.5,Y+4.3,SC);for(let k=0;k<3;k++)b(6.95,9.25,-4.98,-4.5+k*.32,Y,Y+.51-k*.17,PC);for(const s of[6.5,9.35]){b(s,s+.35,-4.55,-3.6,Y,Y+.62,MA2);b(s,s+.35,-4.55,-4.05,Y+.62,Y+1.05,MA2)}b(6.9,9.3,-17.95,-17.9,Y,Y+4.3,PO);
   // giardino dipinto in fondo al portico, di fantasia
   {const f=(L,col,o)=>{const V=L.map(([u,h])=>p(u,-8.33+o,Y+h));for(let k=2;k<V.length;k++)tri(V[0],V[k-1],V[k],{c:col,n:[-U[1],0,U[0]]})},r=k=>Math.abs(Math.sin(k*12.99)*4375.5)%1;
    f([[-5.2,.15],[2.9,.15],[2.9,4.2],[-5.2,4.2]],c(.74,.72,.5,9),0);f([[-5.2,.15],[2.9,.15],[2.9,1.1],[-5.2,1.1]],c(.82,.66,.27,9),.01);f([[-5.2,1.1],[2.9,1.1],[2.9,1.3],[-5.2,1.3]],c(.88,.82,.62,9),.01);
    for(let k=0;k<22;k++){const u=-4.7+k*.34,h=1.75+1.7*r(k+3),w=.45+.3*r(k+9),e=.3+.3*r(k+15),v=.8+.4*r(k+21);if(k%4==1)f([[u-.05,1.25],[u+.05,1.25],[u+.03,h],[u-.03,h]],c(.34,.25,.16,9),.02);f([...Array(8)].map((_,i)=>[Math.max(-5.2,Math.min(2.9,u+w*Math.cos(i*.785)*(1-.2*r(k+i)))),Math.min(4.2,h+e*Math.sin(i*.785)*(1-.25*r(k*2+i)))]),c(.33*v,.42*v,.21*v,9),.03+k*.001)}}
   for(const[u,v]of[[-17.3,2.7],[13.5,31]]){muro('s',-8.6,u,v,A1,[[(u+v)/2-1.4,(u+v)/2+1.4,3.6]],Y,OC);muro('s',N,u,v,A1,[[(u+v)/2-1.2,(u+v)/2+1.2,3.2]],Y,OC,OZ);{const m=(u+v)/2;b(m-1.4,m+1.4,-8.68,-8.6,Y,Y+3.6,c(.2,.27,.28,1));for(const[a,d,e,g]of[[m-1.8,m-1.4,0,4],[m+1.4,m+1.8,0,4],[m-1.4,m+1.4,3.6,4]])b(a,d,-8.36,-8.2,Y+e,Y+g,PC)}for(const s of[u,v]){muro('t',s,N,-8.6,A1,[],Y,OC,OZ);tri(p(s+(s==u?-.25:.25),N-.3,A1),p(s+(s==u?-.25:.25),-8.3,A1),p(s+(s==u?-.25:.25),-13.3,A2),{c:OC})}
    falda([u-.5,-7.9,A1-.1],[v+.5,-7.9,A1-.1],[v+.5,-13.3,A2+.12],[u-.5,-13.3,A2+.12]);falda([u-.5,-18.7,A1-.1],[v+.5,-18.7,A1-.1],[v+.5,-13.3,A2+.12],[u-.5,-13.3,A2+.12]);
    const n=Math.round((v-u)/2.7),L=[...Array(n)].map((_,k)=>u+(k+.5)*(v-u)/n);fin('s',-8.6,L,A1-1.25,A1-.45,.42);fin('s',N,L,A1-1.25,A1-.45,.42);
    // portico esterno, una falda sola appoggiata alle aule
    const w=u<0?[-17,2.4]:[13.9,30.7];for(let k=0;k<=7;k++)tus(w[0]+(w[1]-w[0])*k/7,F,4.15);b(w[0]-.3,w[1]+.3,F-.3,F+.3,Y+4.15,P1-.1,BI);falda([w[0]-.6,F-.6,P1-.1],[w[1]+.5,F-.6,P1-.1],[w[1]+.5,N-.2,P0],[w[0]-.6,N-.2,P0])}}
  // basilica a navata unica, con le esedre ai capi sotto un tetto solo e due porte sotto i portici; verso la piazza la parete e' ritmata da semicolonne
  const Z=PF+.45,E1=PF+9,C1=PF+12.3;b(-17.5,33.5,34.4,46.6,PF-2,Z,c(.8,.76,.7,9));
  muro('s',34.35,-17.5,33.5,E1,[[-8.2,-5.6,3.5],[21.6,24.2,3.5]],Z,BI,PZ2);muro('s',46.75,-17.5,33.5,E1,[],Z,BI,PZ2);
  for(const s of[-17.5,33.5]){muro('t',s,34.4,46.7,E1,[],Z,BI,PZ2);const o=s+(s<0?-.25:.25);tri(p(o,34.1,E1),p(o,47,E1),p(o,40.55,C1),{c:BI});fin('t',s,[37.4,40.55,43.7],PF+6.3,PF+7.4,.4)}
  for(const s of[-9.6,26]){for(const t of[38.6,42.4])tus(s,t,5.6,.36,Z);b(s-.25,s+.25,34.4,46.7,Z+5.6,E1,BI)}
  for(const[a,d]of[[33.7,1],[47.4,-1]])falda([-18,a,E1-.05],[34,a,E1-.05],[34,40.55,C1+.12],[-18,40.55,C1+.12]);
  {const L=[...Array(17)].map((_,k)=>-15.4+k*2.95);fin('s',46.75,L,PF+6.7,PF+7.9,.4);fin('s',34.35,L.filter(s=>s>-2&&s<18.5),PF+7.3,PF+8.3,.4);for(let k=0;k<12;k++)tus(-1.6+k*1.76,34.02,5.6,.24,PF+.12);b(-2.4,18.6,33.9,34.12,PF+5.72,PF+6.1,PC)}
  // le dodici statue di marmo sul podio lungo la parete sud
  // figura togata: profilo continuo, piu' largo che profondo, con la testa a parte e un braccio piegato
  const figura=(x,z,y,h,col)=>{const giro=(L,ox=0)=>{const N=10,P=(g,[r,k])=>pt(x+ox+r*Math.cos(g),y+h*k,z+r*.78*Math.sin(g)),nn=q=>{const u=q[0]-7000-x-ox,w=(q[2]-21000-z)*1.4,l=Math.hypot(u,w)||1;return l<.01?[0,1,0]:[u/l*.97,.24,w/l*.97]};for(let k=1;k<L.length;k++)for(let i=0;i<N;i++){const a=i/N*6.28319,b=(i+1)/N*6.28319;q4(P(a,L[k-1]),P(b,L[k-1]),P(b,L[k]),P(a,L[k]),{c:col,nn})}};
   giro([[.27,0],[.25,.06],[.21,.25],[.24,.45],[.22,.58],[.27,.72],[.25,.79],[.1,.835],[.065,.86]]);giro([[.06,.85],[.1,.89],[.115,.93],[.09,.975],[.01,1]]);giro([[.02,.5],[.075,.53],[.085,.62],[.09,.72],[.03,.78]],.25);giro([[.02,.42],[.07,.46],[.08,.6],[.09,.72],[.03,.78]],-.25)};
  b(-8.6,25,45.2,46.5,Z,Z+1,PC);for(let k=0;k<12;k++){const[x,z]=R(-7+k*2.75,45.8);figura(x,z,Z+1,2.15,MA2)}
  // piazza: statue equestri di Claudio (42 d.C.) a sud e di Vespasiano (70 d.C.) a nord, base di Avillio al numen imperiale, due mense di marmo
  // cavaliere in bronzo fatto di tubi rastremati; a e' la direzione in cui guarda il cavallo
  const cavallo=(x,z,y,a)=>{const C=Math.cos(a),D=Math.sin(a),W=(u,h,o)=>pt(x+C*u-D*o,y+h,z+D*u+C*o),
     tubo=(A,B,r,q,n=8,col=BR)=>{const P=W(...A),Q=W(...B),d=[Q[0]-P[0],Q[1]-P[1],Q[2]-P[2]],l=Math.hypot(...d),e=d.map(v=>v/l),f=Math.abs(e[1])>.9?[1,0,0]:[0,1,0],m=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],k=Math.hypot(...m),u=m.map(v=>v/k),v=[e[1]*u[2]-e[2]*u[1],e[2]*u[0]-e[0]*u[2],e[0]*u[1]-e[1]*u[0]];
      const N=g=>u.map((w,i)=>w*Math.cos(g)+v[i]*Math.sin(g)),S=(O,g,w)=>N(g).map((c,i)=>O[i]+c*w),nn=p=>{const w=(p[0]-P[0])*e[0]+(p[1]-P[1])*e[1]+(p[2]-P[2])*e[2],c=e.map((c,i)=>p[i]-P[i]-c*w),h=Math.hypot(...c)||1;return c.map(c=>c/h)};
      for(let i=0;i<n;i++){const g=i/n*6.28319,h=(i+1)/n*6.28319;q4(S(P,g,r),S(P,h,r),S(Q,h,q),S(Q,g,q),{c:col,nn})}
      for(const[O,w,s]of[[P,r,-1],[Q,q,1]])if(w>.04){const T2=O.map((c,i)=>c+e[i]*s*w*.45);for(let i=0;i<n;i++)tri(S(O,i/n*6.28319,w),S(O,(i+1)/n*6.28319,w),T2,{c:col,n:e.map((c,j)=>c*s+N((i+.5)/n*6.28319)[j])})}},
     L=(...G)=>{for(let k=1;k<G.length;k++)tubo(G[k-1].slice(0,3),G[k].slice(0,3),G[k-1][3],G[k][3])};
    // corpo, collo, testa, coda; zampa anteriore sinistra alzata
    L([-.72,1.42,0,.27],[-.35,1.38,0,.34],[.3,1.4,0,.33],[.68,1.5,0,.27]);L([.62,1.55,0,.27],[.95,1.98,0,.17],[1.05,2.22,0,.14]);L([.98,2.28,0,.13],[1.22,2.12,0,.12],[1.46,1.9,0,.075]);L([-.88,1.55,0,.08],[-1.08,1.3,0,.1],[-1.12,.75,0,.04]);for(const o of[.07,-.07])tubo([1.02,2.32,o],[1,2.46,o],.035,.01,5);
    for(const o of[.17,-.17]){L([-.68,1.3,o,.18],[-.6,.85,o,.1],[-.78,.5,o,.06],[-.7,.08,o,.055],[-.62,.02,o,.08]);o>0?L([.6,1.3,o,.15],[.98,1.08,o,.08],[.92,.68,o,.055],[.8,.6,o,.07]):L([.6,1.3,o,.15],[.62,.72,o,.07],[.6,.1,o,.055],[.66,.02,o,.08])}
    // cavaliere: busto, testa, mantello, gambe, braccio alzato
    L([-.02,1.68,0,.2],[0,2,0,.19],[.02,2.3,0,.23],[.02,2.42,0,.1]);L([.03,2.46,0,.07],[.04,2.58,0,.13],[.04,2.74,0,.11]);L([-.1,2.36,0,.2],[-.3,1.95,0,.2],[-.45,1.68,0,.16]);for(const o of[1,-1])L([0,1.72,.16*o,.13],[.3,1.5,.36*o,.1],[.18,1.02,.38*o,.06],[.34,.96,.4*o,.05]);L([.02,2.3,.24,.09],[.3,2.36,.42,.07],[.5,2.66,.44,.05]);L([.02,2.3,-.24,.09],[.1,2,-.36,.07],[.4,1.98,-.16,.05])},
   zocc=(x,z,l,q,h)=>{const y=PF+.14;scatola(x,z,l+.5,q+.5,y,y+.25,PC);scatola(x,z,l,q,y+.25,y+h-.2,MA2);scatola(x,z,l+.3,q+.3,y+h-.2,y+h,PC);return y+h};
  cavallo(57.7,98.4,zocc(57.7,98.4,1.5,2.75,1.94),-1.68);cavallo(60.9,73.5,zocc(60.9,73.5,1.4,2.5,1.8),1.46);
  // terza base simile, senza iscrizione e disposta di traverso: la statua e' supposta; due basi quadrate minori e, sul cippo, una figura in piedi supposta
  cavallo(65.3,78.4,zocc(65.3,78.4,2.5,1.4,1.7),3.25);zocc(56.1,74.3,.8,.9,1.35);zocc(66.3,74.7,.9,.9,1.4);{const h=zocc(58,92.8,.6,.6,1.2);figura(58,92.8,h,1.75,MA2)}
  // mense di marmo con i sedili, nel posto in cui stanno ancora oggi, a meta' dei portici ovest ed est
  for(const[x,z]of[[48.3,83],[70.85,85.9]])mensa(x,z,Y,{g:CC,s:PC,t:c(.72,.71,.68,9),b:c(.6,.59,.56,9),p:c(.76,.52,.45,9),q:c(.8,.58,.51,9),r:c(.7,.48,.42,9),i:.03})
  /* il resto della citta': isolati e strade dalla pianta di Pietro Antonio Martini (1765), messa in scala sul foro e corretta sui resti di oggi;
     altezze, tetti, finestre, cortili e il tempio sono ipotesi */
  // F porta dalle misure del blocco ai metri locali: assi del foro, oppure un riquadro ruotato
  const FR=(o,g)=>(a,b)=>R(o[0]+a*Math.cos(g)-b*Math.sin(g),o[1]+a*Math.sin(g)+b*Math.cos(g)),IC=[c(.88,.8,.64,1),c(.86,.74,.53,1),c(.9,.86,.77,1),c(.82,.69,.52,1),c(.87,.78,.68,1)],TE2=c(.7,.42,.29,4),occupato=[],
   // casa: [a0,a1,b0,b1] nel riquadro F; t 'a' o 'b' = colmo lungo a o b, 'c' = quattro ali attorno a un cortile
   edif=(F,[a0,a1,b0,b1],t='a',h=3.7,porte='',ala=0)=>{const k=occupato.length,v=IC[k%5],T=k%3?CA:TE2,A=[[a0,b0],[a1,b0],[a1,b1],[a0,b1]],g=A.map(q=>qt(...F(...q))),y0=Math.max(...g),m=Math.min(...g)-1,H=y0+h,P=(a,b,y)=>{const q=F(a,b);return pt(q[0],y,q[1])},cen=F((a0+a1)/2,(b0+b1)/2);occupato.push([...cen,Math.hypot(a1-a0,b1-b0)/2]);
     const w=a1-a0,d=b1-b0,parete=(p,q,u,z,n,tipo)=>{const l=Math.hypot(q[0]-p[0],q[1]-p[1]),L=f=>[p[0]+(q[0]-p[0])*f/l,p[1]+(q[1]-p[1])*f/l],E=F(...p),e=F(p[0]+n[0],p[1]+n[1]),N=[e[0]-E[0],0,e[1]-E[1]],G=Math.max(qt(...F(...p)),qt(...F(...q))),
        lastra=(f,j,h0,h1,o,col)=>{const[x,y]=L(f),[X2,Y2]=L(j);q4(P(x+n[0]*o,y+n[1]*o,h0),P(X2+n[0]*o,Y2+n[1]*o,h0),P(X2+n[0]*o,Y2+n[1]*o,h1),P(x+n[0]*o,y+n[1]*o,h1),{c:col,n:N})};
       lastra(0,l,u,G+.9,0,tipo?OZ:RO);lastra(0,l,G+.9,z,0,v);
       if(tipo=='p'){const c0=Math.max(1,Math.floor(l/4.6));for(let i=0;i<c0;i++){const x=l*(i+.5)/c0;lastra(x-1.05,x+1.05,G-.1,G+2.6,.05,PC);lastra(x-.85,x+.85,G-.1,G+2.45,.08,PO);lastra(x-.03,x+.03,G-.1,G+2.45,.1,SC)}}
       else if(l>3.4){const c0=Math.max(1,Math.round(l/4.2));for(let i=0;i<c0;i++){const x=l*(i+.5)/c0;if((i+k)%7==3){lastra(x-.55,x+.55,G-.1,G+2.15,.06,PO);continue}lastra(x-.4,x+.4,z-1.35,z-.65,.05,TR);lastra(x-.3,x+.3,z-1.25,z-.75,.08,FI)}}};
     const lati=[[A[0],A[1],[0,-1],'N'],[A[1],A[2],[1,0],'E'],[A[2],A[3],[0,1],'S'],[A[3],A[0],[-1,0],'O']];for(const[p,q,n,s]of lati)parete(p,q,m,H,n,porte.includes(s)?'p':'x');
     const s=.45,tegola=(...Q)=>{const V=Q.map(q=>P(...q));for(let i=2;i<V.length;i++)tri(V[0],V[i-1],V[i],{c:T,up:1})},bordo=(p,q)=>q4(P(...p),P(...q),P(q[0],q[1],q[2]-.18),P(p[0],p[1],p[2]-.18),{c:TR});
     if(t=='c'){const r=ala||Math.min(4.2,Math.min(w,d)*.3),Q=(o,y)=>[[a0+o,b0+o,y],[a1-o,b0+o,y],[a1-o,b1-o,y],[a0+o,b1-o,y]],z=H-.12,C=H+r*.17,O=Q(-s,z),M=Q(r/2,C),I=Q(r,z);
       for(let i=0;i<4;i++){const j=(i+1)%4;tegola(O[i],O[j],M[j],M[i]);tegola(M[i],M[j],I[j],I[i]);bordo(O[i],O[j]);bordo(I[i],I[j])}
       // cortile: pavimento, muri arretrati di un metro sotto la gronda e colonne agli angoli
       const y=y0+.06,U=Q(r-1,0),Z=Q(r-.12,0);q4(P(U[0][0],U[0][1],y),P(U[1][0],U[1][1],y),P(U[2][0],U[2][1],y),P(U[3][0],U[3][1],y),{c:CC,up:1});
       for(let i=0;i<4;i++){const p=U[i],q=U[(i+1)%4],n=lati[i][2],e0=F(0,0),e1=F(-n[0],-n[1]);q4(P(p[0],p[1],y),P(q[0],q[1],y),P(q[0],q[1],z),P(p[0],p[1],z),{c:v,n:[e1[0]-e0[0],0,e1[1]-e0[1]]});
        const a=Z[i],b2=Z[(i+1)%4],l=Math.hypot(b2[0]-a[0],b2[1]-a[1]),nc=Math.max(1,Math.round(l/2.8));for(let j=0;j<nc;j++){const[x,Z2]=F(a[0]+(b2[0]-a[0])*j/nc,a[1]+(b2[1]-a[1])*j/nc);tronco(x,Z2,.2,.17,y,z-.12,TU,8,0);scatola(x,Z2,.5,.5,z-.22,z-.1,PC)}}}
     else{const lungo=t=='a',m2=lungo?(b0+b1)/2:(a0+a1)/2,C=H+(lungo?d:w)/2*.36,z=H-.13,e=s*.36;
       const q=lungo?[[a0-s,b0-s,z],[a1+s,b0-s,z],[a1+s,m2,C+.05],[a0-s,m2,C+.05],[a1+s,b1+s,z],[a0-s,b1+s,z]]:[[a0-s,b0-s,z],[a0-s,b1+s,z],[m2,b1+s,C+.05],[m2,b0-s,C+.05],[a1+s,b1+s,z],[a1+s,b0-s,z]];
       tegola(q[0],q[1],q[2],q[3]);tegola(q[5],q[4],q[2],q[3]);bordo(q[0],q[1]);bordo(q[5],q[4]);for(const[i,j]of[[0,3],[5,3],[1,2],[4,2]])bordo(q[i],q[j]);
       if(lungo)for(const a of[a0,a1])tri(P(a,b0,H-.1),P(a,b1,H-.1),P(a,m2,C),{c:v});else for(const b3 of[b0,b1])tri(P(a0,b3,H-.1),P(a1,b3,H-.1),P(m2,b3,C),{c:v})}
     return H},
   // portico su strada: colonne da p a q e una falda fino al muro, distante d
   portico=(F,p,q,d,n)=>{const l=Math.hypot(q[0]-p[0],q[1]-p[1]),u=[(q[0]-p[0])/l,(q[1]-p[1])/l],o=[-u[1],u[0]],T=Math.ceil(l/12);for(let k=0;k<T;k++){const i0=l*k/T,i1=l*(k+1)/T,at=(i,j)=>F(p[0]+u[0]*i+o[0]*j,p[1]+u[1]*i+o[1]*j),y=Math.max(qt(...at(i0,0)),qt(...at(i1,0)),qt(...at(i0,d)),qt(...at(i1,d))),V=(i,j,h)=>{const[x,z]=at(i,j);return pt(x,h,z)},e=Math.sign(d)*.45,w=Math.max(1,Math.round(n/T));
     for(let j=0;j<w;j++){const[x,z]=at(i0+(i1-i0)*(j+.5)/w,0),g=qt(x,z);tronco(x,z,.36,.36,g-.4,g+.12,PC,8);tronco(x,z,.25,.21,g+.12,y+2.85,TU,8,0);scatola(x,z,.68,.68,y+2.82,y+2.97,PC)}
     const M=TE(at(i0,0),at(i1,0));M.blocco(0,M.l,y+2.95,y+3.2,-.18,.18,BI);q4(V(i0,-e,y+3.12),V(i1,-e,y+3.12),V(i1,d,y+3.85),V(i0,d,y+3.85),{c:CA,up:1});q4(V(i0,-e,y+2.98),V(i1,-e,y+2.98),V(i1,-e,y+3.12),V(i0,-e,y+3.12),{c:TR})}},
   // striscia di strada stesa sul terreno
   via=(F,a0,a1,b0,b1,col=LG,su=.11)=>{const n=Math.ceil((a1-a0)/2.5),m=Math.ceil((b1-b0)/2.5),G=(i,j)=>{const q=F(a0+(a1-a0)*i/n,b0+(b1-b0)*j/m);return pt(q[0],Math.max(qt(...q),qt(q[0]-1.2,q[1]),qt(q[0]+1.2,q[1]),qt(q[0],q[1]-1.2),qt(q[0],q[1]+1.2))+su,q[1])};for(let i=0;i<n;i++)for(let j=0;j<m;j++)q4(G(i,j),G(i+1,j),G(i+1,j+1),G(i,j+1),{c:col,up:1});occupato.push([...F((a0+a1)/2,(b0+b1)/2),0,F,a0,a1,b0,b1])},
   muraglia=(F,p,q,h,s=.6)=>{const a=F(...p),d=F(...q),n=Math.ceil(Math.hypot(d[0]-a[0],d[1]-a[1])/4),L=f=>[a[0]+(d[0]-a[0])*f,a[1]+(d[1]-a[1])*f];for(let k=0;k<n;k++){const u=L(k/n),v=L((k+1)/n),M=TE(u,v),y=Math.max(qt(...u),qt(...v));M.blocco(0,M.l,Math.min(qt(...u),qt(...v))-1,y+h,-s/2,s/2,RC)}},
   tempio=(R,s,t0,t1)=>{const y=Math.max(qt(...R(s-4.3,t0)),qt(...R(s+4.3,t1)),qt(...R(s-4.3,t1)),qt(...R(s+4.3,t0))),Y1=y+1.5,l=t1-t0,E=Y1+5.2,K=E+2.1;b(s-4.3,s+4.3,t0,t1,y-3,Y1,PC);for(let k=0;k<7;k++)b(s-2.6,s+2.6,t1+k*.32,t1+(k+1)*.32,y-1.5,Y1-(k+1)*.19,PC);for(const o of[-3.1,2.6])b(s+o,s+o+.5,t1,t1+2.1,y-1.5,Y1,PC);
    for(const d of[-3.7,3.7]){b(s+d-.25,s+d+.25,t0+.3,t1-3.4,Y1,E,MA2)}b(s-3.7,s+3.7,t0+.3,t0+.8,Y1,E,MA2);b(s-3.7,s-1.1,t1-3.9,t1-3.4,Y1,E,MA2);b(s+1.1,s+3.7,t1-3.9,t1-3.4,Y1,E,MA2);b(s-1.1,s+1.1,t1-3.9,t1-3.4,Y1+3.7,E,MA2);b(s-1.1,s+1.1,t1-3.8,t1-3.7,Y1,Y1+3.7,PO);
    for(const d of[-3.6,-1.2,1.2,3.6])com(s+d,t1-.6,5.2,.32,Y1);for(const d of[-3.6,3.6])com(s+d,t1-2.2,5.2,.32,Y1);b(s-4.1,s+4.1,t1-1,t1-.2,E,E+.6,MA2);for(const d of[-4.1,3.5])b(s+d,s+d+.6,t0+.3,t1-.2,E,E+.6,MA2);b(s-4.1,s+4.1,t0+.3,t0+.9,E,E+.6,MA2);for(const t of[t0+.3,t1-.35])tri(p(s-4.1,t,E+.55),p(s+4.1,t,E+.55),p(s,t,K+.4),{c:MA2});
    for(const d of[-4.6,4.6])falda([s+d,t0-.2,E+.5],[s+d,t1+.2,E+.5],[s,t1+.2,K+.55],[s,t0-.2,K+.55]);const[x,z]=R(13.9,-35.6),h=qt(x,z);scatola(x,z,1.5,2.4,h-.5,h+.25,PC);scatola(x,z,1.1,2,h+.25,h+1.3,MA2);scatola(x,z,1.4,2.3,h+1.3,h+1.45,PC);occupato.push([...R(s,(t0+t1)/2),8])},D0=(a,b)=>R(a,b);
  // ip: gli stessi elementi, in viola, per cio' che si conosce solo dalla pianta del 1765 o per ipotesi
  const ip=Object.fromEntries(Object.entries({edif,portico,muraglia,tempio}).map(([k,f])=>[k,(...a)=>{ipotesi=true;f(...a);ipotesi=false}]));
  // strade: decumano porticato dietro la basilica, via porticata piu' a sud, cardini a est e a ovest, vie a nord
  via(D0,-44,38,48.7,54.1);muraglia(D0,[-17.6,48.5],[33.6,48.5],.75,.7);via(D0,-22.6,-17.6,-26,47.2,LG,.09);via(D0,-22.4,-18.4,54.1,131);via(D0,31.8,36.4,-30,47.2,LG,.12);via(D0,-22.6,36.4,-29.6,-23.7,LG,.1);via(D0,-22.3,22.6,123.8,127.7);
  // quartiere sud, sulla via porticata
  ip.edif(D0,[12.1,22.6,131.4,143.2],'c',4,'N');ip.edif(D0,[2.0,11.3,131.4,143.2],'b',4,'N');ip.edif(D0,[-8.3,0.7,131.4,143.2],'b',4,'N');ip.edif(D0,[-23.2,-9.7,131.2,143.2],'c',4.3,'N');ip.edif(D0,[-30.7,-25.1,127.9,134.4],'a',3.4,'');ip.portico(D0,[-23.4,128.1],[22.6,128.1],3.3,24);ip.edif(D0,[-40.4,-25.1,110.5,123.4],'c',3.8,'E');ip.portico(D0,[-22.3,110.5],[-22.3,120.2],-2.8,6);
  // terme: due sale riscaldate, abside e nicchia sui muri che si vedono oggi; ipotesi a nord e palestra con il cortile
  {const B=(u,v)=>[7.4+.9987*u-.051*v,160+.051*u+.9987*v],y=464.42,P=(u,v,z)=>{const[x,w]=B(u,v);return pt(x,z,w)};
   edif(B,[-.2,9.95,-8.75,0],'a',5.7);edif(B,[-.2,9.95,0,9.75],'a',4.9);
   // muro curvo dell'abside, zoccolo, finestrelle e mezzo cono di coppi appoggiato alla sala
   const cu=9.85,cv=-4.95,r=2.75,H=y+3.4,n=14,Q=(k,q)=>{const g=(k/n-.5)*Math.PI;return[cu+q*Math.cos(g),cv+q*Math.sin(g)]},C=P(cu,cv,H+1.2);
   for(let k=0;k<n;k++){const a=Q(k,r),b=Q(k+1,r),m=Q(k+.5,1),o=B(...m),c0=B(cu,cv),N=[o[0]-c0[0],0,o[1]-c0[1]],st=(p,q,z0,z1,col)=>q4(P(...p,z0),P(...q,z0),P(...q,z1),P(...p,z1),{c:col,n:N});
    st(a,b,y-1.6,y+.9,OZ);st(a,b,y+.9,H,IC[1]);if(k%4==2){const f=Q(k+.14,r+.05),g=Q(k+.86,r+.05);st(f,g,y+2.1,y+3,FI)}
    const e=Q(k,r+.42),d=Q(k+1,r+.42);tri(P(...e,H-.1),P(...d,H-.1),C,{c:CA,up:1});st(e,d,H-.28,H-.1,TR)}
   // nicchia rettangolare con la falda a una pendenza
   const v0=1.1,v1=6.6,u1=12.75,K=y+2.45,mu=(p,q,o,z)=>{for(const[a,b,col]of[[y-1.6,y+.9,OZ],[y+.9,K,IC[1]]])q4(P(...p,a),P(...q,a),P(...q,b),P(...p,b),{c:col,n:[o[0],0,o[1]]});if(z)tri(P(9.9,p[1],K),P(u1,p[1],K),P(9.9,p[1],K+.95),{c:IC[1],n:[o[0],0,o[1]]})};
   mu([u1,v0],[u1,v1],[1,0]);mu([9.9,v0],[u1,v0],[0,-1],1);mu([9.9,v1],[u1,v1],[0,1],1);
   for(const v of[2.4,4.7])q4(P(u1+.05,v,y+1.35),P(u1+.05,v+.6,y+1.35),P(u1+.05,v+.6,y+2.05),P(u1+.05,v,y+2.05),{c:FI,n:[1,0,0]});
   const f=[[9.9,v0-.35,K+.98],[9.9,v1+.35,K+.98],[u1+.45,v1+.35,K-.13],[u1+.45,v0-.35,K-.13]].map(q=>P(...q));q4(...f,{c:CA,up:1});for(const[i,j]of[[1,2],[2,3],[3,0]]){const a=f[i],b=f[j];q4(a,b,[b[0],b[1]-.18,b[2]],[a[0],a[1]-.18,a[2]],{c:TR})}
   occupato.push([...B(11,-4.9),3],[...B(12,3.8),3])}
  ip.edif(D0,[-40.4,-25.6,77.3,84.7],'a',4.6,'');ip.edif(D0,[-42.6,-27.0,57.9,76.6],'c',4.3,'N',4.4);
  // case tra le terme e il foro; la casa del mulino ha il cortile aperto attorno alla macina
  edif(D0,[-17.4,-9.6,82.6,86.6],'a',3.2,'S');for(const[p,q]of[[[-17.2,86.6],[-17.2,88.4]],[[-17.2,90.6],[-17.2,94]],[[-17.2,94],[-9.8,94]],[[-9.8,94],[-9.8,86.6]]])muraglia(D0,p,q,1.5,.45);via(D0,-17,-10,86.7,93.8,CC,.09);edif(D0,[-7.9,-0.8,87.5,94.6],'a',3.3,'');ip.edif(D0,[-11.4,-4.4,76.6,84.0],'a',3.5,'');edif(D0,[-18.0,-11.9,72.3,81.4],'b',3.7,'');edif(D0,[-0.4,7.0,71.2,83.1],'b',3.6,'');edif(D0,[-18.5,-9.2,56.6,71.2],'c',4.2,'N');edif(D0,[-8.9,-1.4,56.6,69.8],'b',4,'N');edif(D0,[-1.0,8.5,56.6,69.8],'c',4,'N',3.4);edif(D0,[8.8,14.3,56.6,69.8],'b',3.8,'N');ip.edif(D0,[14.5,18.8,64.4,72.6],'b',3.4,'');ip.edif(D0,[18.4,33.0,56.6,62.2],'a',3.7,'N');ip.edif(D0,[33.4,37.3,56.6,65.5],'b',3.6,'N');ip.portico(D0,[-18.0,54.2],[33.0,54.2],2.4,25);
  // isolato a ovest del foro, verso il Riolo
  ip.edif(D0,[-24.5,-21.0,35.4,44.0],'b',3.6,'E');ip.edif(D0,[-29.7,-25.1,35.6,44.0],'b',3.8,'');ip.edif(D0,[-29.7,-21.0,20.0,32.9],'c',3.8,'E');ip.edif(D0,[-26.6,-21.3,2.5,12.2],'b',4,'');ip.edif(D0,[-26.6,-21.3,-5.5,2.3],'c',3.8,'E',2);ip.edif(D0,[-26.6,-21.3,-11.5,-5.9],'a',3.6,'E');ip.edif(D0,[-36.3,-28.4,1.2,11.7],'c',4,'');ip.edif(D0,[-36.3,-28.4,-5.9,0.8],'a',3.6,'');
  // terrazza a nord del foro: recinto, ambienti e, sull'asse del foro, il tempio supposto
  ip.edif(D0,[32.1,38.2,-37.3,-27.0],'b',4,'O');ip.edif(D0,[32.1,38.2,-44.7,-37.7],'a',3.8,'O');ip.edif(D0,[-7.9,2.4,-49.8,-43.1],'a',3.6,'S');ip.edif(D0,[11.3,29.6,-49.8,-43.1],'a',3.6,'S');ip.edif(D0,[18.4,24.0,-40.3,-30.0],'b',3.8,'O');ip.muraglia(D0,[29.6,-38.6],[29.6,-43.1],2.4);ip.muraglia(D0,[-7.9,-28.9],[-7.9,-43.1],2.4);ip.tempio(R,6.8,-49.8,-37.5);
  // quartiere orientale, oltre il muro di contrafforte del cardine
  muraglia(D0,[37.5,-11.2],[37.5,15.7],1.5,.8);muraglia(D0,[37.5,18.9],[37.5,40.4],1.5,.8);edif(D0,[59.9,71.0,22.2,35.4],'c',3.8,'');edif(D0,[51.3,59.5,28.3,38.3],'b',3.6,'');edif(D0,[49.4,63.8,47.4,54.5],'a',3.6,'');ip.edif(D0,[39.5,49.2,-9.3,2.1],'c',3.9,'O');ip.edif(D0,[42.9,49.2,5.5,17.1],'b',3.6,'');ip.edif(D0,[49.8,57.8,8.3,12.4],'a',3.4,'');ip.edif(D0,[38.6,43.6,25.3,30.6],'b',3.4,'O');ip.edif(D0,[45.5,56.5,88.6,101.9],'c',3.9,'N');ip.edif(D0,[67.9,74.4,91.4,96.1],'a',3.3,'');
  // quartiere obliquo a nord-est, con il portico sulla strada
  {const F=FR([66.2,-11.2],0.546),e=(q,...r)=>ip.edif(F,[-q[1],-q[0],-q[3],-q[2]].map(v=>+(v*0.1077).toFixed(1)),...r);e([0,82,0,86],'c',3.8);e([84,133,0,52],'b',3.4);e([135,231,-50,60],'c',4,'O');e([130,228,100,162],'a',3.8,'O');e([80,126,90,160],'b',3.4);e([115,212,212,288],'c',3.6);ip.portico(F,[-27.5,2.8],[-27.5,-17.4],2.7,10);via(F,-31.4,-27.7,-28.2,4.3,LG,.13);e([245,330,262,330],'b',3.6);e([335,410,262,330],'a',3.6)}{const F=FR([44.6,-43.4],-0.36);ip.edif(F,[-5,0,-7,0],'b',3.6);ip.edif(F,[-6,1,-15,-8.5],'a',3.4)}{const F=FR([78.9,-4.7],-0.44);ip.edif(F,[-10.5,0,-7,0],'a',3.5)}
  // qualche albero negli spazi aperti
  ALB.push([43,53],[47,40],[53,-6],[42,-38],[66,60],[74,70],[24,72],[16,80],[30,84],[8,87],[36,70],[31,96],[40,78],[20,92],[84,60],[62,96],[26,100],[10,104],[-2,108],[4,98]);
  // cisterna: parapetto tutto intorno e acqua sul fondo; l'uso dell'ovale resta discusso
  {const n=OVA.length,y=OVB+.3;for(let k=0;k<n;k++){const p=OVA[k],q=OVA[(k+1)%n];tri(pt(148,y,153.5),pt(p[0],y,p[1]),pt(q[0],y,q[1]),{c:c(.3,.42,.44,9),up:1});if([n-1,4,9].includes(k))continue;const M=TE(p,q);M.blocco(-.3,M.l+.3,OVB,OVB+1.95,-.32,.32,RC);M.blocco(-.35,M.l+.35,OVB+1.95,OVB+2.08,-.42,.42,PC)}}
  // terra battuta ed erba rada tra le case, al posto della foto aerea di oggi
  {const dist=(x,z)=>{let d=99;for(const[cx,cz,r,F,a0,a1,b0,b1]of occupato){if(F){const s=(x-A[0])*U[0]+(z-A[1])*U[1],t=-(x-A[0])*U[1]+(z-A[1])*U[0];if(F==D0)d=Math.min(d,Math.hypot(Math.max(a0-s,0,s-a1),Math.max(b0-t,0,t-b1)));else d=Math.min(d,Math.hypot(x-cx,z-cz)-14)}else d=Math.min(d,Math.hypot(x-cx,z-cz)-r)}return d},
    ru=(x,z)=>Math.sin(x*.31+z*.17)+Math.sin(x*.13-z*.27+2)+.6*Math.sin(x*.71+z*.53),pas=3,col=q=>{const x=q[0]-7000,z=q[2]-21000,e=ru(x,z),f=Math.max(0,Math.min(1,.45+e*.28+(dist(x,z)-3)*.09)),w=.96+.05*Math.sin(x*1.9+z*2.3);return[(.58-.2*f)*w,(.52-.08*f)*w,(.39-.14*f)*w+2]};
   // prati a coprire la collina della pieve e le case moderne; il bordo segue una linea ondulata
   for(const[s,t,r]of[[26,84,24],[34,66,20],[10,108,12],[52,80,16],[-58,105,17],[-73,74,17],[-40,40,8],[60,30,14],[70,-6,10],[-2,-52,6]])occupato.push([...R(s,t),r]);
   const f=(a,b3)=>{const[x,z]=R(a,b3);return dist(x,z)-9-1.6*ru(x,z)};
   for(let i=-95;i<=118;i+=pas)for(let j=-74;j<=146;j+=pas){if(i>-17&&i+pas<31&&j>-21&&j+pas<46)continue;const Q=[[i,j],[i+pas,j],[i+pas,j+pas],[i,j+pas]],v=Q.map(q=>f(...q)),d0=v.indexOf(Math.min(...v));if(v[d0]>0)continue;
     const V=Q.map((q,k)=>{if(v[k]>0){let a=0,b4=1;const o=Q[d0];for(let n=0;n<6;n++){const m=(a+b4)/2;f(o[0]+(q[0]-o[0])*m,o[1]+(q[1]-o[1])*m)<0?a=m:b4=m}q=[o[0]+(q[0]-o[0])*a,o[1]+(q[1]-o[1])*a]}const r=R(...q),g=r[0]<6?1.9:.9;return pt(r[0],Math.max(qt(...r),qt(r[0]-g,r[1]),qt(r[0]+g,r[1]),qt(r[0],r[1]-g),qt(r[0],r[1]+g))+.05,r[1])});q4(...V,{c:[0,0,0],cc:col,up:1})}}}
 dest=oggi;
 steccato([[23,134.5],[21.9,146],[20.9,160],[20.2,176]]);steccato([[31,119.6],[46,121],[62,122.8],[79,125.6]]);
 /* quartiere delle abitazioni */
 muri([[28.2,127.3,27.2,137.7],[27.2,137.7,35.4,138.7],[28.2,127.3,31.4,127.6],[33.2,127.8,36.4,128.3],[36.6,128,35.5,142.5,1,1.2],[36.6,138.8,38.6,138.9],[38.6,138.9,39.1,134.2],[39.1,134.2,44.2,134.4],[42.2,128.5,41.7,134.2],[45.4,129,43.7,142.8,.95,.95],[49.3,129.4,48.6,137],[45,136.7,48.6,137],[51,129.6,50.2,137.2],[50.2,137.2,53.9,137.7],[54.8,130,52.9,158,.95,.85],[54.8,130,56,130.3],[44.8,139.3,47.7,139.9],[49.2,140,53.4,140.6],[49.2,140.3,48.7,143.2],[40.3,143.5,46.8,143.5,.7,.85],[36.9,142.7,38,142.9],[46.8,143.5,46.3,150.3],[48.7,143.6,51.8,143.9],[51.8,143.9,50.4,160],[48.2,147.4,51.4,147.6],[46.3,150.4,51,150.6],
  [61.2,130.6,61.1,135.7],[60.4,130.5,62.1,130.7],[65.2,130.9,65,135.6],[64,130.8,66.1,131],[55.3,135.4,64.5,136.2],[58.2,137.3,57.8,141.7],[53.6,141.5,57.8,141.8],[53.5,143.5,57.8,143.8],[57.8,143.8,57.3,147.8],[60.8,138,60.4,146.5],[53.1,148,58.8,148.6],[58.8,148.6,58.1,153],[59.8,149,59.6,151],[59.8,149,61,149.1],[66.4,144.5,66.3,147.6],[74.2,131.8,74,134.6],
  [26.3,141.7,35.4,142.6,.65,.95],[26.6,141.7,26.4,146.3],[26.4,146.3,34,146.9],[34.4,142.7,34,146.9],[30.8,142.3,30.6,146.6],[31.4,147.8,31,152.3],
  [25.6,152.4,33.7,152.9,.3],[25.6,152.4,25,163.8,.3],[33.7,152.9,32.7,164.3,.42],[25,163.8,32.7,164.3,.36],[25.4,155.5,33.3,155.9,.1],
  [35.7,156.2,42.8,156.8,.7],[35.7,156.2,35.2,164.6,.7],[43.1,156.8,42.4,164.2],[35.2,164.6,42.4,164.9],[45.8,156.6,45.4,162.3],[46,157,50.6,157.2]],.58,.6);
 dest=triF;
 // mulino romano (indicato da Lodovico): basamento tondo di pietrame, meta a campana, fessura scura, catillus con due prese forate e bocca svasata e cava
 {const mx=30.1,mz=158.6,y=qt(mx,mz)+.06,b=y+.12,GO=c(.45,.44,.38,9),n=40,P=(g,r,h)=>pt(mx+r*Math.cos(g),b+h,mz+r*Math.sin(g)),caso=k=>Math.abs(Math.sin(k*78.23)*4375.5)%1,
   // pietra ruvida grigio-beige con macchie di lichene
   pietra=q=>{const g=Math.atan2(q[2]-21000-mz,q[0]-7000-mx),h=q[1]-b,m=Math.sin(g*3+h*7)+Math.sin(g*5-h*11+2)+.7*Math.sin(h*23+g*8),t=1+.03*m+.05*(caso(Math.round(g*9)+Math.round(h*31)*41)-.5),v=Math.max(0,Math.min(1,(m-.7)/1.2))*.75;return c((.69-.07*v)*t,(.67-.04*v)*t,(.58-.12*v)*t,9)},
   giro=(Q,col,dentro)=>{const L=[Q[0]];for(let k=1;k<Q.length;k++){const[r,h]=Q[k-1],[p,q]=Q[k],m=col?1:Math.max(1,Math.round(Math.hypot(p-r,q-h)/.07));for(let i=1;i<=m;i++)L.push([r+(p-r)*i/m,h+(q-h)*i/m])}
    const s=dentro?-1:1,F=L.slice(1).map((q,k)=>{const l=Math.hypot(q[0]-L[k][0],q[1]-L[k][1]);return[(q[1]-L[k][1])/l*s,(L[k][0]-q[0])/l*s]}),V=L.map((q,k)=>{const a=F[Math.max(0,k-1)],d=F[Math.min(F.length-1,k)];return[(a[0]+d[0])/2,(a[1]+d[1])/2]});
    // normali sfumate da un anello all'altro, cosi' la pietra resta tonda anche da vicino
    for(let k=1;k<L.length;k++)for(let i=0;i<n;i++){const u=i/n*6.28319,v=(i+1)/n*6.28319,nn=q=>{const g=Math.atan2(q[2]-21000-mz,q[0]-7000-mx),w=V[Math.abs(q[1]-b-L[k][1])<Math.abs(q[1]-b-L[k-1][1])?k:k-1];return[Math.cos(g)*w[0],w[1],Math.sin(g)*w[0]]};q4(P(u,...L[k-1]),P(v,...L[k-1]),P(v,...L[k]),P(u,...L[k]),{c:col||GO,cc:col?0:pietra,nn})}};
  // basamento largo e basso di pietre piatte irregolari, quasi a filo dell'erba
  tronco(mx,mz,1.1,1.08,y-.6,b-.05,RS,24,c(.46,.45,.36,9));
  for(const[r0,r1,m,z0]of[[.86,1.17,19,1],[.4,.88,11,40]])for(let i=0;i<m;i++){const w=.012/r1,a=(i+.55*(caso(i+z0)-.5))/m*6.28319+w,d=(i+1+.55*(caso((i+1)%m+z0)-.5))/m*6.28319-w,h=.05*(caso(i+z0+7)-.6),q=r1+.09*(caso(i+z0+3)-.5),e=r1+.09*(caso(i+z0+5)-.5),t=.84+.26*caso(i+z0+11),col=c(.6*t,.58*t,.5*t,1),f=(a+d)/2,A=P(a,r0+.02,h),B=P(a,q,h),C=P(f,(q+e)/2+.03,h),D=P(d,e,h),E=P(d,r0+.02,h);
   tri(A,B,C,{c:col,up:1});tri(A,C,D,{c:col,up:1});tri(A,D,E,{c:col,up:1});for(const[S,T2,g]of[[B,C,a],[C,D,d]])q4(S,T2,[T2[0],T2[1]-.14,T2[2]],[S[0],S[1]-.14,S[2]],{c:c(.5*t,.49*t,.42*t,9),n:[Math.cos(g),0,Math.sin(g)]})}
  // campana dai fianchi quasi dritti e dalla cima tonda, strozzatura in ombra
  giro([[.5,-.06],[.502,.12],[.49,.3],[.465,.46],[.43,.6],[.38,.72],[.315,.81],[.24,.87],[.17,.895]]);giro([[.2,.88],[.2,.97]],FO);
  // catillus corto: collare con due prese squadrate, imbuto basso e largo, bocca cava
  giro([[.2,.94],[.285,.95],[.295,1.24],[.325,1.36],[.37,1.49],[.4,1.57]]);giro([[.4,1.57],[.405,1.63]]);giro([[.405,1.63],[.33,1.63]],c(.74,.72,.64,1));giro([[.33,1.63],[.27,1.5],[.17,1.36],[.08,1.28]],GO,1);giro([[.08,1.28],[.01,1.27]],FO);
  for(const s of[1,-1]){const u=[-.92*s,.39*s],M=TE([mx+u[0]*.16,mz+u[1]*.16],[mx+u[0]*.4,mz+u[1]*.4]),G=c(.7,.68,.59,9);M.blocco(0,.24,b+.95,b+1.24,-.15,.15,G);
   // foro quadrato sulla faccia esterna
   q4(M.P(.244,b+1.04,-.055),M.P(.244,b+1.04,.055),M.P(.244,b+1.15,.055),M.P(.244,b+1.15,-.055),{c:c(.1,.09,.08,9),n:[u[0],0,u[1]]})}
  // crepa sul lato sud-est, e il blocco di pietra li' accanto
  {const F=[[1.15,.74,.369],[1.02,.56,.441],[.88,.38,.479],[.74,.2,.497],[.6,.03,.502]];for(let k=1;k<F.length;k++){const[a,h,r]=F[k-1],[d,e,q]=F[k],w=.009;q4(P(a-w,r+.006,h),P(a+w,r+.006,h),P(d+w,q+.006,e),P(d-w,q+.006,e),{c:FO,n:[Math.cos(a),.2,Math.sin(a)]})}}
  {const x=mx-.35,z=mz+1.62;const y=qt(x,z),G=c(.6,.59,.5,1);tronco(x,z,.3,.31,y-.3,y+.16,G,7,0);tronco(x,z,.31,.25,y+.16,y+.27,G,7)}}
 dest=oggi;
 for(const[x,z,h]of[[29.1,124.3,.75],[33.3,124.6,.7],[37.3,125.1,.9],[41.8,125.8,1.6],[49.1,126.8,.5],[56,127.6,.6],[61.5,128.2,1.3],[65.5,128.9,.8],[71,131.2,.9]]){const y=qt(x,z);scatola(x,z,.8,.8,y-.4,y+.15,PG);tronco(x,z,.36,.35,y+.15,y+h,PG,12)}
 for(const[x,z,l,p]of[[24.5,126.5,.9,1.2],[26.1,128.3,.6,1.3],[24.4,131.4,.5,.5],[24.2,132.6,.5,.5]]){const y=qt(x,z);scatola(x,z,l,p,y-.4,y+.6,PC)}
 {const V=[[24.3,135.5],[23.6,144],[22.9,153],[22.2,161],[21.7,169],[21.2,176]];for(let k=1;k<V.length;k++)for(let j=0;j<3;j++){const L=f=>[V[k-1][0]+(V[k][0]-V[k-1][0])*f,V[k-1][1]+(V[k][1]-V[k-1][1])*f],a=L(j/3),b=L((j+1)/3),h=q=>Math.max(qt(q[0]-1,q[1]),qt(q[0]+1,q[1]))+.07;q4(pt(a[0]-1,h(a),a[1]),pt(a[0]+1,h(a),a[1]),pt(b[0]+1,h(b),b[1]),pt(b[0]-1,h(b),b[1]),{c:LG,up:1})}}
 /* terme: due sale riscaldate con i pilastrini del pavimento sospeso, abside a nord, nicchia a sud, vasca */
 {const y=464.42,F=L=>{for(let k=1;k<L.length-1;k++)tri(pt(L[0][0],y,L[0][1]),pt(L[k][0],y,L[k][1]),pt(L[k+1][0],y,L[k+1][1]),{c:GH,up:1})},W=(a,b,h,s=.5)=>{const M=TE(a,b);M.blocco(-s/2,M.l+s/2,y-1,y+h,-s/2,s/2,RC)};
  F([[8,151.7],[17.6,152.2],[16.6,169.4],[6.8,168.9]]);const A=[];for(let k=0;k<=9;k++){const g=(-90+k*20)*Math.PI/180;A.push([17.6+2.5*Math.cos(g),155.6+2.5*Math.sin(g)])}F(A);F([[17.1,161.4],[20,161.6],[19.7,166.6],[16.8,166.4]]);
  for(let k=0;k<9;k++)W(A[k],A[k+1],1.05,.45);W([20.1,161.5],[19.8,166.7],1.05);W([17.1,161.4],[20,161.5],1);W([16.8,166.6],[19.7,166.8],1);
  W([7.9,151.5],[17.7,152],.7);W([17.6,152],[17.55,153.1],.95);W([17.4,158.1],[17.1,161.4],.85);W([16.8,166.6],[16.6,169.6],.85);W([6.7,169.2],[16.6,169.7],.4);W([7.4,160],[17.2,160.5],.72,.75);TE([7.8,151.8],[6.8,169]).blocco(0,17.2,y-1,y+.03,-.1,.1,PV);
  // canaletta scura davanti alla nicchia
  {const M=TE([17.15,161.4],[16.85,166.6]);q4(M.P(0,y+.02,-.07),M.P(M.l,y+.02,-.07),M.P(M.l,y+.02,.07),M.P(0,y+.02,.07),{c:FO,up:1})}
  // pilastrini tondi in cotto a file parallele al muro, piu' alti vicino al muro, e piastroni quadrati ancora in posto
  const ax=[.9987,.051],B=(u,v)=>[7.4+ax[0]*u-ax[1]*v,160+ax[1]*u+ax[0]*v],C1=c(.76,.42,.28,6),C2=c(.68,.35,.24,6);
  for(const[m,file,u0,u1,L]of[[1,8,1.1,8.6,[[3,8],[3,8],[3.6,7.4],[3.6,5.4]]],[-1,6,2.4,8.4,[[3.4,7],[3.4,7],[4,6.4]]]]){
   for(let j=0;j<file;j++)for(let i=0;u0+i*.62<u1;i++){const u=u0+i*.62,s=Math.abs(Math.sin(i*127.1+j*311.7+m)*4375.5)%1;if(j>2&&s>.86||j>4&&(i<(j-4)*1.6||s>.72))continue;const[x,z]=B(u,m*(.62+j*.62)),h=Math.max(.09,.44-Math.max(0,j-1)*.045-(j>1&&s>.6?.1:0));tronco(x,z,.12,.12,y,y+h,i+j&1?C1:C2,8)}
   L.forEach(([a,b],j)=>{for(let u=a;u<b-.1;u+=.6){const[x,z]=B(u+.3,m*(.66+j*.6));scatola(x,z,.585,.585,y+.44,y+.52,Math.round(u/.6)+j&1?C1:C2,.051)}})}}
 {const M=TE([18.6,145.9],[21.9,146.1]),y=qt(20.5,151.5)+.2;M.blocco(0,3.3,y-1,y,0,.6,CT);M.blocco(0,.6,y-1,y,-5.4,0,CT);M.blocco(2.7,3.3,y-1,y,-5.4,0,CT);M.blocco(0,3.3,y-1,y,-6,-5.4,CT);q4(M.P(.6,y-.3,0),M.P(2.7,y-.3,0),M.P(2.7,y-.3,-5.4),M.P(.6,y-.3,-5.4),{c:c(.4,.38,.34,1),up:1})}
 // lampioni a globo lungo la via
 for(const[x,z]of[[25,134.5],[24.2,166.5]]){const y=qt(x,z),L=c(.96,.86,.6,2);tronco(x,z,.05,.05,y-.3,y+3.1,AC,6);tronco(x,z,.1,.23,y+3.1,y+3.3,L,8,0);tronco(x,z,.23,.1,y+3.3,y+3.5,L,8)}
 dest=triF;
 /* cisterna, detta anche anfiteatro: prato ovale piu' basso, muro a filo del terreno intorno, tre scalette d'ingresso tra due muretti */
 {const A=OVB,T=OVB+.85,N=[.62,-.785],O=[-.931,-.364],S=[-.5,.866],L=OVA.map(([x,z])=>{const d=Math.hypot(x-148,z-152.8);return[x,z,(x-148)/d,(z-152.8)/d]}),
   dir=(k,v)=>{L[k][2]=v[0];L[k][3]=v[1]},n=L.length,at=(q,d)=>[q[0]+q[2]*d,q[1]+q[3]*d],
   W=(a,b,y,s)=>{const M=TE(a,b);M.blocco(-s/2,M.l+s/2,A-.7,y,-s/2,s/2,RC)};
  // ingressi: indice del vertice prima del varco, direzione, lunghezza della scaletta
  const V={[n-1]:[N,4],4:[O,4.9],9:[S,3.2]};for(const k in V){dir(+k,V[k][0]);dir((+k+1)%n,V[k][0])}
  for(let k=0;k<n;k++){const p=L[k],q=L[(k+1)%n],v=V[k];
   if(v){W(p,at(p,v[1]),T+.14,.5);W(q,at(q,v[1]),T+.1,.5);
    for(let j=0;j<6;j++){const y=A+(j+1)*.85/6,a=v[1]*j/6,b=v[1]*(j+1)/6,m=(d,h)=>[pt(...[at(p,d)].flatMap(r=>[r[0],h,r[1]])),pt(...[at(q,d)].flatMap(r=>[r[0],h,r[1]]))],[e,f]=m(a,y),[g,h]=m(b,y),[i,l]=m(a,y-.3);q4(e,f,h,g,{c:LG,up:1});q4(i,l,f,e,{c:PG,n:[-v[0][0],0,-v[0][1]]})}}
   else W(p,q,T+.05+.05*Math.sin(k*5.1),.6);
   // scarpata erbosa dal filo del muro al terreno
   const D=v?[v[1],7,9.5]:[.25,1.6,3.2,5,7,9.5],Y=(r,d)=>{const[x,z]=at(r,d),g=qt(x,z);if(d>9)return g-.12;const e=qt(...at(r,9.5)),t=Math.max(0,(d-1.2)/8.3);return Math.max(g+.06,T+(e-T)*t*t*(3-2*t))},P=(r,d)=>{const[x,z]=at(r,d);return pt(x,Y(r,d),z)};
   for(let j=1;j<D.length;j++)q4(P(p,D[j-1]),P(q,D[j-1]),P(q,D[j]),P(p,D[j]),{c:ER,n:[0,1,0]})}
  muri([[127.7,160.6,128,164.6],[128,164.6,129.3,169.5]],1.2,.7)}
 dest=oggi;
 /* case tra le terme e il foro: piante dalla foto aerea regionale, tetti e fronti dalle foto; altezze stimate */
 // a-b e' un lato lungo, il colmo gli corre parallelo; mezzo: arretramento del padiglione dal lato b; avanti: tetto oltre il lato a
 const casa=(a,b,cc,d,hg,hc,col,mezzo=0,avanti=.35)=>{const Q=[a,b,cc,d],h=Q.map(q=>qt(...q)),y=h.reduce((s,v)=>s+v)/4,g=Math.min(...h)-1,H=y+hg,C=y+hc,di=(p,q)=>{const l=Math.hypot(q[0]-p[0],q[1]-p[1]);return[(q[0]-p[0])/l,(q[1]-p[1])/l,l]},u=di(a,b),v=di(a,d),m=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2],P=(q,y)=>pt(q[0],y,q[1]),
   E=(q,i,j)=>[q[0]+u[0]*i+v[0]*j,q[1]+u[1]*i+v[1]*j],s=.35,G=H-(hc-hg)/(v[2]/2)*s+.08,A=E(m(a,d),-avanti,0),B=E(m(b,cc),mezzo?-mezzo:s,0),e=[E(a,-avanti,-s),E(b,s,-s),E(cc,s,s),E(d,-avanti,s)],T={c:CO,up:1},O={c:c(.4,.29,.23,1)};
  Q.forEach((q,k)=>{const r=Q[(k+1)%4];q4(P(q,g),P(r,g),P(r,H),P(q,H),{c:col,y:H,se:(q[0]*7.31+q[1]*3.17+99)%1})});tri(P(a,H),P(d,H),P(m(a,d),C),{c:col});if(!mezzo)tri(P(b,H),P(cc,H),P(m(b,cc),C),{c:col});
  const C2=C+.1;q4(P(e[0],G),P(e[1],G),P(B,C2),P(A,C2),T);q4(P(e[3],G),P(e[2],G),P(B,C2),P(A,C2),T);if(mezzo)tri(P(e[1],G),P(e[2],G),P(B,C2),T);
  e.forEach((q,k)=>{const r=e[(k+1)%4];if(k==0||k==2||mezzo&&k==1)q4(P(q,G),P(r,G),P(r,G-.16),P(q,G-.16),O)});for(const[p,q,w]of mezzo?[[e[0],e[3],A]]:[[e[0],e[3],A],[e[1],e[2],B]])for(const x of[p,q])q4(P(x,G),P(w,C2),P(w,C2-.16),P(x,G-.16),O);return y};
 const PM=c(.42,.25,.18,1),VT=c(.2,.22,.25,2),aper=(p,q,y,L,pers)=>{const M=TE(p,q);for(const[u,h,w,k,col]of L){M.blocco(u-w/2,u+w/2,y+h,y+h+k,-.06,.06,col||VT);if(pers)for(const s of[-1,1])M.blocco(u+s*w*.78-w*.24,u+s*w*.78+w*.24,y+h-.05,y+h+k+.05,-.09,.09,PM)}},
  camino=(x,z,y,h=1.1)=>{scatola(x,z,.5,.5,y,y+h,LT);scatola(x,z,.75,.75,y+h,y+h+.16,CO)};
 // casa lunga: parte bassa in mattoni a ovest, parte alta grigia a est
 {const N=f=>[3.9+21.7*f,103.1+1.9*f],S=f=>[3.1+21.7*f,112.6+1.9*f],f=.39;casa(N(0),N(f),S(f),S(0),4.4,6.1,c(.74,.56,.44,7));const y=casa(N(f),N(1),S(1),S(f),6.1,8,c(.71,.7,.67,1));
  aper(S(f),S(1),y,[[2,3.9,.9,1.4],[6,3.9,.9,1.4],[10.8,3.7,.9,1.4]],1);aper(S(f),S(1),y,[[2.2,.1,1.1,2.1],[4.6,.1,1.1,2.1,PM],[7.6,.9,.9,1.2],[10.8,.9,.9,1.2]]);camino(13.6,110.4,y+6.4);camino(18.6,107.6,y+7.2);camino(23.6,109.4,y+7.4)}
 // casa gialla, con il tetto a padiglione solo a est
 {const y=casa([6.8,118.6],[17.3,119.7],[16.2,130.2],[5.7,129.1],6,7.9,c(.9,.8,.55,1),3);aper([5.7,129.1],[16.2,130.2],y,[[7.6,3,1,1.3],[1.6,3.6,.8,1.2]]);aper([6.8,118.6],[5.7,129.1],y,[[6.6,0,1.2,2.3,PM]]);aper([17.3,119.7],[16.2,130.2],y,[[3,3.6,.9,1.3],[7.4,3.6,.9,1.3]]);camino(8.6,122.4,y+6.9);camino(14.8,121.4,y+6.4)}
 // casetta bassa in pietra accanto alla vasca
 {const y=casa([13.7,135],[12.7,144.8],[19.9,145.5],[20.8,135.7],2.2,3.6,PZ);aper([13.7,135],[12.7,144.8],y,[[1.8,.7,.8,1.1,c(.88,.87,.83,1)],[5.4,-.1,.95,1.9,PM]])}
 // casetta con il portico a nord
 {const y=casa([-5.6,130.6],[-5.9,135.2],[-.9,135.5],[-.6,130.9],2.5,3.8,PZ,0,3.2);for(const x of[-5.2,-.8])scatola(x,128,.45,.45,y-.6,y+2.5,LT);camino(-3.3,133,y+3.4,1.3);aper([-.6,130.9],[-.9,135.5],y,[[2.3,.9,.8,1.1]])}
 // le due case grandi a ovest: bianca a sud, crema con le persiane marroni a nord
 {const y=casa([-21.7,158.5],[-23.1,176.6],[-9.2,177.7],[-10.9,159.3],6.4,8.5,c(.92,.9,.86,1));const L=[];for(const u of[2.4,6,9.6,13.2,16.4])L.push([u,3.9,.95,1.4],[u,.9,.95,1.4]);aper([-10.9,159.3],[-9.2,177.7],y,L);camino(-13.6,163.6,y+7.2);camino(-19,171,y+7)}
 {const y=casa([-15.3,127.5],[-22.2,148.6],[-39.2,143],[-33.2,124.5],6.2,8.8,c(.89,.85,.76,1));const L=[];for(const u of[2.6,6.4,10.2,14,17.8,20.6])L.push([u,3.8,.95,1.5],[u,.8,.95,1.4]);aper([-15.3,127.5],[-22.2,148.6],y,L,1);camino(-22,133,y+7.6,1.4);camino(-27,144,y+7.6,1.4);camino(-31,130,y+7.4,1.4)}
 /* case sulla terrazza a est del foro (indicate da Lodovico): pianta dal volo regionale 1976-78, oggi il bosco le copre nelle foto dall'alto */
 {const L=[[142,90],[128,91],[113,94],[101,101],[95,114],[94,127],[94.5,140]],D=[[148.4,99.9],[138.4,108.4],[128.4,117.9],[118.4,127.4],[108.4,136.4],[102,142],[98,145]],V=(u,v)=>{const k=Math.min(5,Math.floor(u)),f=u-k,m=Q=>[Q[k][0]+(Q[k+1][0]-Q[k][0])*f,Q[k][1]+(Q[k+1][1]-Q[k][1])*f],a=m(L),b=m(D);return[a[0]+(b[0]-a[0])*v,a[1]+(b[1]-a[1])*v]},p=q=>pt(q[0],qt(...q)+.1,q[1]),bordo=(i,j)=>V(i/5,j?j/12:-.13*(Math.abs(Math.sin(i*57.3)*4375.5)%1));
  for(let i=0;i<30;i++)for(let j=0;j<12;j++){const s=Math.abs(Math.sin(i*37.7+j*91.3)*4375.5)%1,t=.985+.03*s;q4(p(bordo(i,j)),p(bordo(i,j+1)),p(bordo(i+1,j+1)),p(bordo(i+1,j)),{c:c(.4*t,.45*t,.27*t,1),up:1})}}
 muri([[111.9,99.9,118,100],[112,99.9,111.7,105.6],[117.4,99.9,117.1,107],[106.7,106.2,115,106.8],[106.8,106.2,106.5,110.4],[111.1,106.5,110.9,110.9],[114.6,106.8,114.4,111.1],[115.4,107.1,118.4,107.4],[118.3,107.4,117.9,111.5],[102.3,110.4,118.6,111.6],[118.6,111.6,121.8,111.8],
  [106.3,113.6,110,113.5],[110,113.5,110.2,116.3],[117.2,113.3,115.4,113.7],[115.4,113.7,110.6,124.2,.5,.8],[108.2,120,112.1,120.5]],.42,.62,RC);
 muri([[97,123.2,110.6,124.2],[97,123.2,96.6,130.1],[95.3,126.2,95.2,130],[95.2,130,111,131.3],[104.3,123.8,104,130.7],[107.9,124,107.6,131],[110.6,124.2,111,131.3,.5,.8],[97,130.3,96.9,133.4]],.42,.62,RC);
 // vialetto di ghiaia bianca, dalla casetta col portico lungo gli scavi fino a est
 {const V=[[1.4,134.7],[18.8,134],[19.4,125.4],[25,122.2],[30,120.9],[40,122.1],[60,124.6],[81.3,127],[82,117]],L=.7,GB=c(.85,.84,.8,9);for(let k=1;k<V.length;k++){const a=V[k-1],b=V[k],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(l/2.5),o=[-(b[1]-a[1])/l*L,(b[0]-a[0])/l*L],e=[(b[0]-a[0])/l*.35,(b[1]-a[1])/l*.35],q=f=>[a[0]-e[0]+(b[0]-a[0]+2*e[0])*f,a[1]-e[1]+(b[1]-a[1]+2*e[1])*f],h=p=>Math.max(qt(p[0]-o[0],p[1]-o[1]),qt(...p),qt(p[0]+o[0],p[1]+o[1]))+.06+k*.002;
  for(let i=0;i<n;i++){const p=q(i/n),r=q((i+1)/n);q4(pt(p[0]-o[0],h(p),p[1]-o[1]),pt(p[0]+o[0],h(p),p[1]+o[1]),pt(r[0]+o[0],h(r),r[1]+o[1]),pt(r[0]-o[0],h(r),r[1]-o[1]),{c:GB,up:1})}}}
 // alberi, pochi e semplici: filare tra foro e vialetto, chiome attorno alla pieve, pioppi della cisterna, abeti presso le case
 const chioma=(x,z,h,r,F,col)=>{const y=qt(x,z);tronco(x,z,.2,.14,y-.4,y+h*(F[0][0]+.06),LE,5,0);const m=8,R=(k,i)=>F[k][1]*r*(1+.14*Math.sin(x*3.1+z*1.7+k*2.3+(i%m)*2.7)),D=(k,i)=>{const g=i/m*6.28319+k*.3,q=R(k,i);return pt(x+q*Math.cos(g),y+h*F[k][0],z+q*Math.sin(g))};
   for(let k=1;k<F.length;k++)for(let i=0;i<m;i++){const g=(i+.5)/m*6.28319+k*.3-.15,dy=h*(F[k][0]-F[k-1][0]),dr=r*(F[k-1][1]-F[k][1]),o={c:col,n:[Math.cos(g)*dy,dr,Math.sin(g)*dy]};tri(D(k-1,i),D(k-1,i+1),D(k,i+1),o);if(F[k][1])tri(D(k-1,i),D(k,i+1),D(k,i),o)}},
  TO=[[.2,.1],[.26,.62],[.42,1],[.62,.95],[.82,.62],[1,0]],PI=[[.08,.1],[.16,.7],[.4,1],[.7,.7],[1,0]],AB=[[.1,.05],[.12,1],[.42,.42],[.42,.78],[.7,.24],[.7,.5],[1,0]],V1=c(.3,.4,.2,1),V2=c(.36,.46,.22,1),V3=c(.2,.31,.21,1);
 dest=oggi;
 for(const[x,z,h]of[[30,111.6,9],[33,118.4,11]])chioma(x,z,h,2.5,TO,V1);
 // la fila fitta di pioppi tra il muro di fondo e il vialetto, e i grandi alberi tra il foro e la terrazza a est
 for(let k=0;k<13;k++){const x=38+k*3,z=116.6+.113*(x-25);chioma(x,z,14.5+3.5*Math.abs(Math.sin(k*2.3)),1.55,PI,k%3?V1:V2)}for(const[x,z,h,r]of[[93.5,63,12,3.8],[93,71,13,4],[92.5,79,13,3.9],[91.5,87,12,3.8],[89.5,98,11,3.4],[88.5,106,10,3.1],[95,109,6,2.2],[92.5,121,7,2.6],[92,133,8,2.8],[93.5,141,7,2.5],[101,97,8,3],[108,94,6,2.4],[116,91.5,9,3.2],[125,89.5,7,2.6],[135,88.5,8,3],[143,91,7,2.7],[97,103,5,2]])chioma(x,z,h,r,TO,V1);
 for(const[x,z,h,r]of[[67,133,9,3.4],[73,139,11,3.8],[67.5,146,9,3.3],[79,132,10,3.5],[60,188.5,10,2.6],[66,186.4,12,2.7],[72,183.6,11,2.7],[78,180,12,2.8]])chioma(x,z,h,r,TO,V1);
 for(const[x,z,h]of[[163,131.5,14],[168,138,16],[171,145,15],[171.5,152,16],[169.5,159,14]])chioma(x,z,h,1.5,PI,V2);for(const[x,z,h]of[[-1.5,121,12],[-4,113.5,11],[1,99.5,10]])chioma(x,z,h,2.9,AB,V3);
 dest=roma;for(const[s,t]of ALB){const[x,z]=[53+.9941*s-.1088*t,70.3+.1088*s+.9941*t];chioma(x,z,7+3*Math.abs(Math.sin(s*3+t)),2.8,TO,s*7%3<1?V1:V2)}dest=oggi;
 /* chiesa di Sant'Antonino, campanile e canonica: in pietra a vista */
 {const p=(q,h)=>[7000+q[0],h,21000+q[1]],o=(q,d,s)=>[q[0]+d[0]*s,q[1]+d[1]*s],AX=[.908,-.419],AT=[.419,.908];
  // corpo con tetto a due falde: a-b fronte verso gli scavi, cc e d dietro, colmo alla frazione f
  const corpo=(a,b,cc,d,h,h2,hc,f)=>{const L=(u,v)=>[u[0]+(v[0]-u[0])*f,u[1]+(v[1]-u[1])*f],m=L(a,d),n=L(b,cc),E=TE(b,a),g=giu(X(a),X(b),X(cc),X(d));E.r(0,g,E.l,h,PZ);const R=TE(d,cc);R.r(0,g,R.l,h2,PZ);
   for(const[u,v,w]of[[a,d,m],[b,cc,n]]){q4(p(u,g),p(w,g),p(w,hc),p(u,h),{c:PZ});q4(p(w,g),p(v,g),p(v,h2),p(w,hc),{c:PZ})}
   const G=(q,s,t,y)=>p(o(o(q,AX,s*.4),AT,t*.5),y);q4(G(a,-1,-1,h-.1),G(b,1,-1,h-.1),G(n,1,0,hc+.06),G(m,-1,0,hc+.06),{c:CO,up:1});q4(G(d,-1,1,h2-.1),G(cc,1,1,h2-.1),G(n,1,0,hc+.06),G(m,-1,0,hc+.06),{c:CO,up:1});q4(G(a,-1,-1,h-.28),G(b,1,-1,h-.28),G(b,1,-1,h-.1),G(a,-1,-1,h-.1),{c:SC});return TE(a,b)};
  // chiesa: navata col colmo sopra il portone, a nord la falda lunga, a sud un corpo più basso; proporzioni della facciata dalla foto di fronte
  const A=[46.2,170.7],L1=21.5,LP=[.4,.916],Pt=(k,t,h)=>p([A[0]+AX[0]*k+LP[0]*t,A[1]+AX[1]*k+LP[1]*t],h),te=Math.max(qt(49.5,180),qt(51,183)),a=te+9.8;
  {const g=464,sag=[[0,a-4.4],[7.9,a],[12.8,a-1.7],[12.8,a-3.4],[17,a-4.75]];
   for(const[k,n]of[[0,[-AX[0],0,-AX[1]]],[L1,[AX[0],0,AX[1]]]])for(const m of[0,1,3])q4(Pt(k,sag[m][0],g),Pt(k,sag[m+1][0],g),Pt(k,sag[m+1][0],sag[m+1][1]),Pt(k,sag[m][0],sag[m][1]),{c:PZ,n});
   for(const[t,h0,h1]of[[0,g,a-4.4],[17,g,a-4.75],[12.8,a-3.5,a-1.7]])q4(Pt(0,t,h0),Pt(L1,t,h0),Pt(L1,t,h1),Pt(0,t,h1),{c:PZ});
   for(const[t0,h0,t1,h1]of[[-.5,a-4.6,7.9,a+.1],[13.25,a-1.75,7.9,a+.1],[17.5,a-4.85,12.8,a-3.3]]){q4(Pt(-.45,t0,h0),Pt(L1+.4,t0,h0),Pt(L1+.4,t1,h1),Pt(-.45,t1,h1),{c:CO,up:1});q4(Pt(-.45,t0,h0-.22),Pt(-.45,t1,h1-.22),Pt(-.45,t1,h1),Pt(-.45,t0,h0),{c:PS,n:[-AX[0],0,-AX[1]]});q4(Pt(-.45,t0,h0-.2),Pt(L1+.4,t0,h0-.2),Pt(L1+.4,t0,h0),Pt(-.45,t0,h0),{c:SC})}
   const E=TE(A,[A[0]+AX[0]*L1,A[1]+AX[1]*L1]);for(const m of[14.6,18.6]){E.ogiva(m,a-7.9,a-6.1,.42,MA,.04);E.ogiva(m,a-7.7,a-6.1,.28,PE,.07)}for(const m of[11.4,16.8])E.r(m-.16,a-10.3,m+.16,a-9.4,FI,.06);const y=qt(...[A[0]+AX[0]*7,A[1]+AX[1]*7]);E.r(6.5,y-.4,7.4,y+1.9,c(.3,.17,.12,1),.06);E.blocco(9,9.1,y-1,a-4.6,0,.12,AC)}
  // facciata: lunetta con grata, fascia, portone, lesene, finestra tonda a destra
  {const W=TE([A[0]+LP[0]*17,A[1]+LP[1]*17],A),v=W.l-7.9;const arco=(r,o,col)=>{const Q=[];for(let k=0;k<=12;k++){const g=k/12*Math.PI;Q.push([v+r*Math.cos(g),a-4.4+r*Math.sin(g)])}W.piatto(Q,col,o)};
   arco(1.3,.05,PS);arco(1.12,.08,FI);for(let k=1;k<6;k++){const g=k/6*Math.PI;tri(W.P(v-.04,a-4.4,.11),W.P(v+.04,a-4.4,.11),W.P(v+1.1*Math.cos(g),a-4.4+1.1*Math.sin(g),.11),{c:AC,n:W.n})}
   W.blocco(v-4.9,v+4.7,a-4.95,a-4.45,0,.28,PS);for(const q of[-7.6,-3.75,3.9]){const y=q<-7?a-5.4:a-4.95;W.blocco(v+q-.38,v+q+.38,te-1,y,0,.14,PZ);W.blocco(v+q-.5,v+q+.5,te-1,te+1.7,0,.24,PZ);W.blocco(v+q-.55,v+q+.55,te+1.7,te+1.85,0,.3,PS)}
   W.r(v-1,te-.5,v+1,te+3,PS,.05);W.r(v-.76,te-.5,v+.76,te+2.85,c(.2,.13,.09,1),.09);W.blocco(v-1.15,v+1.15,te+2.85,te+3.1,0,.16,LE);
   for(const[q,h,r]of[[-5.7,a-6.7,.45],[6.3,a-7,.38]]){const Q=[];for(let k=0;k<14;k++){const g=k/14*6.28319;Q.push([v+q+r*Math.cos(g),h+r*Math.sin(g)])}W.piatto(Q,FI,.06)}
   W.blocco(v-.03,v+.03,a,a+1.9,.1,.16,AC);W.blocco(v-.4,v+.4,a+1.3,a+1.36,.1,.16,AC)}
  // fianco lungo la strada e lato del cortile: finestre ad arco, lunette, porta laterale
  {const lun=(M,u,h,r,cor=1)=>{for(const[q,col,o]of cor?[[r+.2,PS,.05],[r,FI,.08]]:[[r,FI,.06]]){const Q=[];for(let k=0;k<=10;k++){const g=k/10*Math.PI;Q.push([u+q*Math.cos(g),h+q*Math.sin(g)])}M.piatto(Q,col,o)}},V=(k,t)=>[A[0]+AX[0]*k+LP[0]*t,A[1]+AX[1]*k+LP[1]*t],S=TE(V(L1,17),V(0,17)),E=TE(V(L1,0),V(L1,17));
   lun(S,L1-2.6,a-6.4,.75);for(const[u,w]of[[14.5,.24],[11.3,.32],[7.3,.26],[3.9,.5]]){S.ogiva(u,a-8.6,a-6.8,w+.14,MA,.04);S.ogiva(u,a-8.4,a-6.8,w,FI,.08)}
   const y0=Math.max(...[V(L1,12),V(L1,9)].map(q=>qt(...q)));E.r(10.4,y0-.4,11.8,y0+2.3,c(.32,.17,.12,1),.07);lun(E,11.1,y0+2.45,.7);for(const u of[8.9,7.2]){E.ogiva(u,y0+1.1,y0+2.7,.3,MA,.04);E.ogiva(u,y0+1.2,y0+2.7,.2,FI,.07)}}
  // piazzale: obelisco ai caduti e pennone col tricolore, in forma semplice
  {const x=38.4,z=183,y=qt(x,z),BI=c(.92,.92,.89,1);scatola(x,z,3.4,3.4,y-.5,y+.12,PG);tronco(x,z,1.45,.95,y+.1,y+1.1,BI,7);scatola(x,z,1.3,1.3,y+.9,y+2.5,BI);scatola(x,z,1.45,1.45,y+2.5,y+2.62,PC);
   const Q=(r,h)=>K0.map(q=>pt(x+q[0]*r,h,z+q[1]*r)),K0=[[1,1],[-1,1],[-1,-1],[1,-1]],a0=Q(.48,y+2.6),b0=Q(.28,y+4.9);for(let k=0;k<4;k++){q4(a0[k],a0[(k+1)%4],b0[(k+1)%4],b0[k],{c:BI});tri(b0[k],b0[(k+1)%4],pt(x,y+5.2,z),{c:BI})}
   const u=41.6,w=182.6,e=qt(u,w);tronco(u,w,.05,.035,e-.4,e+7.4,c(.75,.77,.8,1),6);[c(.05,.5,.25,1),c(.95,.95,.93,1),c(.8,.13,.17,1)].forEach((col,k)=>q4(pt(u+.06+k*.45,e+7.2-k*.14,w+k*.12),pt(u+.51+k*.45,e+7.06-k*.14,w+.12+k*.12),pt(u+.51+k*.45,e+5.9-k*.14,w+.12+k*.12),pt(u+.06+k*.45,e+6.04-k*.14,w+k*.12),{c:col}))}
  const Gh=467.3,H=corpo([67.1,160.6],[75.4,154.6],[81.6,164.2],[73.3,171.6],Gh+8.1,Gh+8.1,Gh+10.2,.48),PB=c(.52,.29,.19,1);
  for(const m of[2.6,5.6,8.8]){H.r(m-.55,Gh+4.7,m+.55,Gh+6.6,PB,.07);H.r(m-.02,Gh+4.7,m+.02,Gh+6.6,SC,.09)}for(const m of[2.2,5.2,8.4])H.r(m-.28,Gh+1.5,m+.28,Gh+3.1,PB,.06);H.blocco(.5,.6,Gh-1,Gh+8,0,.12,AC);H.blocco(1,9.8,Gh-1,Gh+.9,0,.05,c(.66,.6,.5,1));// locanda verso la strada: persiane chiare sopra, inferriate a terra
  {const M=TE([81.6,164.2],[73.3,171.6]),PM=c(.6,.38,.23,1);for(const m of[2,5.4,8.8]){M.r(m-.42,Gh+5.7,m+.42,Gh+7.2,FI,.05);for(const q of[-.68,.68])M.r(m+q-.25,Gh+5.65,m+q+.25,Gh+7.25,PM,.08);M.r(m-.35,Gh+3.6,m+.35,Gh+5,FI,.05);for(const q of[-.2,0,.2])M.r(m+q-.02,Gh+3.6,m+q+.02,Gh+5,LT,.08)}}
  {const M=TE([72.9,161.2],[73.6,161.2]);M.blocco(0,.5,Gh+8.4,Gh+11,-.25,.25,c(.85,.82,.74,1))}
  // campanile
  const T0=[66.9,165.2],an=(q,r)=>[T0[0]+r*(q[0]*AX[0]+q[1]*AT[0]),T0[1]+r*(q[0]*AX[1]+q[1]*AT[1])],K=[[1,-1],[-1,-1],[-1,1],[1,1]],G=466.8,giro=(r,y0,y1,col,su)=>{const Q=K.map(q=>an(q,r));Q.forEach((q,k)=>{const M=TE(q,Q[(k+1)%4]);M.r(0,y0,M.l,y1,col)});if(su)q4(...Q.map(q=>p(q,y1)),{c:col,up:1})};
  giro(2.15,G-2,G+25.6,PZ);for(const y of[10.3,13.7,17.1,20.4])giro(2.25,G+y,G+y+.18,PS,1);giro(2.42,G+21.5,G+21.75,PS,1);giro(2.55,G+25.6,G+25.95,PS,1);giro(1.6,G+25.95,G+27.1,PZ);giro(1.85,G+27.1,G+27.35,PS,1);
  tronco(T0[0],T0[1],1.72,.12,G+27.35,G+35.6,c(.5,.36,.28,4),14,0);
  {const M=TE([T0[0]-.4,T0[1]],[T0[0]+.4,T0[1]]);M.blocco(.36,.44,G+35.4,G+37,-.04,.04,AC);M.blocco(.08,.72,G+36.3,G+36.38,-.04,.04,AC)}
  K.forEach((q,k)=>{const M=TE(an(K[(k+1)%4],2.15),an(q,2.15)),m=M.l/2;M.ogiva(m,G+22.3,G+24.2,.62,SC,.06);tri(M.P(m-.34,G+22.7,.1),M.P(m+.34,G+22.7,.1),M.P(m,G+23.9,.1),{c:c(.5,.4,.22,1),n:M.n});for(const[y0,y1]of[[10.7,13.4],[14.1,16.8],[17.5,20.1]]){for(const[a,b,e,f]of[[-1.3,y0,-1.2,y1],[1.2,y0,1.3,y1],[-1.3,y1-.1,1.3,y1]])M.r(m+a,G+b,m+e,G+f,PS,.05);M.r(m-.18,G+y0+1.2,m+.18,G+y0+1.45,SC,.05)}if(k==0||k==1){M.r(m-.6,G+20.62,m+.6,G+21.45,MB,.12);M.r(m-.03,G+21,m+.03,G+21.38,SC,.15);M.r(m,G+21,m+.3,G+21.06,SC,.15)}})}
}
/* ---------- Uccellaia: piante dalla foto aerea, fronti da foto da terra; altezze e misure dei particolari stimate ---------- */
// s = metri lungo il fronte da ovest a est, t = metri dal fronte verso il cortile (a sud)
const UC=(s,t)=>[5087.49+.965*s+.262*t,22641.07-.262*s+.965*t];
// alberi comuni a Uccellaia e Case Bruciate
function alberi(tri){const{c,q4,telaio}=arnesi(tri),LE=c(.24,.15,.12,1);
 // chiome semplici: profilo F di coppie [quota, raggio] relative
 const TO=[[.2,.3],[.35,.85],[.6,1],[.82,.72],[1,.12]],AB=[[.1,1],[.3,.8],[.5,.58],[.7,.38],[.88,.18],[1,.02]],SF=[[-.2,.85],[.35,1],[.75,.95],[1,.45],[1.03,.02]];
 const chioma=(x,z,h,r,F,col,fusto=1)=>{const y=quota(x,z),m=9,V=(k,i)=>{const q=F[k][1]*r*(1+.13*Math.sin(x*3.1+z*1.7+k*2.3+(i%m)*2.7)),g=i/m*6.28319+k*.3;return[x+q*Math.cos(g),y+h*F[k][0],z+q*Math.sin(g)]};if(fusto){const M=telaio([x-.18,z],[x+.18,z]);M.blocco(0,.36,y-.4,y+h*(F[0][0]+.1),-.18,.18,LE)}for(let k=0;k<F.length-1;k++)for(let i=0;i<m;i++){const w=1.12-.3*(k%2)+.12*Math.sin(i*2.1+k);q4(V(k,i),V(k,i+1),V(k+1,i+1),V(k+1,i),{c:[col[0]*w,col[1]*w,2+(col[2]-2)*w]})}};
 return{chioma,TO,AB,SF}}
const ucQui=(x,z)=>{if(Math.hypot(x-5129,z-22631)<15)return true;const e=x-5087.49,n=z-22641.07,s=.965*e-.262*n,t=.262*e+.965*n;return s>-27&&s<14&&t>-7&&t<3||Math.hypot(x-5049.5,z-22650)<4||Math.hypot(x-5037,z-22668.5)<4};
function uccellaia(tri){
 const{c,MA,SC,FI,q4,giu,telaio}=arnesi(tri),{chioma,TO,AB,SF}=alberi(tri),MT=c(.7,.42,.3,3),W=12.2,D=5.4,G=quota(...UC(2,1.5)),B=G-2.5,p=(s,t,h)=>{const q=UC(s,t);return[q[0],G+h,q[1]]};
 const CR=c(1.16,1.12,.93,1),GI=c(1.16,.97,.62,1),GR=c(.36,.42,.5,1),CO=c(.62,.41,.32,4),CV=c(.66,.33,.23,4),BI=c(.93,.92,.88,1),LE=c(.24,.15,.12,1),CE=c(.62,.61,.58,1),LA=c(.8,.76,.69,1),PO=c(.47,.36,.31,5),SI=c(.68,.62,.15,1),VP=c(.27,.4,.16,1),up=col=>({c:col,up:1});
 // antenna parabolica: disco chiaro rivolto a sud, su un palo
 const parabola=(s,t,h,R)=>{const f=k=>{const g=k/10*6.28319;return p(s+R*Math.cos(g),t+.12-R*.35*Math.sin(g),h+R*.95*Math.sin(g))};for(let k=0;k<10;k++)tri(f(k),f(k+1),p(s,t-.08,h),{c:c(.88,.88,.86,1)});box(s-.03,s+.03,t-.14,t-.08,h-R-.7,h,SC)};
 // telai dei quattro lati; sul fronte le misure s crescono verso est
 const F=telaio(UC(W,0),UC(0,0)),fr=(s0,s1,h0,h1,col,o=.05)=>F.r(W-s1,G+h0,W-s0,G+h1,col,o),box=(s0,s1,t0,t1,h0,h1,col)=>F.blocco(W-s1,W-s0,G+h0,G+h1,t0,t1,col);
 const lato=(s0,t0,s1,t1,h,col,luci)=>{const M=telaio(UC(s0,t0),UC(s1,t1));M.r(0,B,M.l,G+h,col,0,luci?{y:G+h,se:.2}:{});return M};
 // trave inclinata fra due punti (s,t,h), spessa e
 const trave=(a,b,e,col)=>{q4(p(a[0],a[1]-e,a[2]),p(b[0],b[1]-e,b[2]),p(b[0],b[1]-e,b[2]+2*e),p(a[0],a[1]-e,a[2]+2*e),{c:col});q4(p(a[0],a[1]+e,a[2]),p(b[0],b[1]+e,b[2]),p(b[0],b[1]+e,b[2]+2*e),p(a[0],a[1]+e,a[2]+2*e),{c:col});q4(p(a[0],a[1]-e,a[2]+2*e),p(b[0],b[1]-e,b[2]+2*e),p(b[0],b[1]+e,b[2]+2*e),p(a[0],a[1]+e,a[2]+2*e),up(col))};
 // tetto a due falde con gronda scura: colmo a tm
 const falde=(s0,s1,t0,t1,h0,h1,tm,hc,col,sotto)=>{for(const[t,h]of[[t0,h0],[t1,h1]]){q4(p(s0,t,h),p(s1,t,h),p(s1,tm,hc),p(s0,tm,hc),up(col));q4(p(s0,t,h-.14),p(s1,t,h-.14),p(s1,tm,hc-.14),p(s0,tm,hc-.14),{c:sotto});q4(p(s0,t,h-.24),p(s1,t,h-.24),p(s1,t,h+.02),p(s0,t,h+.02),{c:SC});for(const s of[s0,s1])q4(p(s,t,h-.2),p(s,tm,hc-.2),p(s,tm,hc+.02),p(s,t,h+.02),{c:SC})}};
 // corpo alto, tre piani: muri, timpani, tetto molto sporgente con i travetti a vista
 const H=7.8,tm=-2.7,hc=9;fr(0,W,-2.5,H,CR,0);F.r(0,G+H-.9,F.l,G+H,CR,.01,{y:G+H-.5,se:.2});const CN=c(.92,.89,.73,1),N=lato(0,-D,W,-D,H,CN,1);
 for(const M of[lato(0,0,0,-D,H,CN),lato(W,-D,W,0,H,CN)])M.piatto([[0,G+H],[M.l,G+H],[M.l/2,G+hc-.1]],CN,0);
 falde(-.45,W+.45,-D-.7,.8,H-.12,H-.12,tm,hc,CO,LE);for(let k=0;k<17;k++){const s=.1+k*.75;trave([s,.02,H-.3],[s+.1,.02,H-.3],.04,LE);q4(p(s,0,H-.05),p(s,.75,H-.36),p(s,.75,H-.24),p(s,0,H+.1),{c:LE});q4(p(s+.12,0,H-.05),p(s+.12,.75,H-.36),p(s+.12,.75,H-.24),p(s+.12,0,H+.1),{c:LE});q4(p(s,0,H-.05),p(s+.12,0,H-.05),p(s+.12,.75,H-.36),p(s,.75,H-.36),{c:LE})}
 box(0,W,0,.07,6.62,6.7,CR);box(0,W,0,.04,-.5,.28,LA);
 // aperture del fronte: persiane grigio-azzurre chiuse, davanzali chiari, architravi in mattoni
 const pers=(s,h0,h1,w=.44,dav=1)=>{fr(s-w,s+w,h0,h1,GR,.05);fr(s-.015,s+.015,h0,h1,SC,.07);for(const q of[-w/2,w/2])for(let h=h0+.12;h<h1-.1;h+=.16)fr(s+q-w*.36,s+q+w*.36,h,h+.03,c(.28,.33,.4,1),.065);if(dav)box(s-w-.12,s+w+.12,0,.12,h0-.12,h0,BI);fr(s-w-.1,s+w+.1,h1,h1+.07,MA,.04)};
 for(const s of[2.55,6.12,9.4]){pers(s,s==6.12?3.12:3.48,5.17,.44,s!=6.12);pers(s,5.63,6.52)}
 fr(2.17,3.03,.72,2.2,FI,.05);for(let k=0;k<5;k++)fr(2.26+k*.17,2.285+k*.17,.72,2.2,SC,.08);for(const h of[1.1,1.5,1.9])fr(2.17,3.03,h,h+.025,SC,.08);for(const s of[1.95,3.25])fr(s-.21,s+.21,.68,2.24,GR,.09);box(2.05,3.15,0,.12,.6,.72,BI);fr(2.07,3.13,2.22,2.3,MA,.04);
 // pluviale e comignoli
 box(.28,.38,.02,.12,0,H-.3,LE);for(const[s,k]of[[1.1,0],[10.7,1]]){box(s-.3,s+.3,tm-.3,tm+.3,8.4,9.9,MA);box(s-.4,s+.4,tm-.4,tm+.4,9.9,10,MA);if(k){const v=p(s,tm,10.7),q=[[-.32,-.32],[.32,-.32],[.32,.32],[-.32,.32]].map(a=>p(s+a[0],tm+a[1],10));q.forEach((a,j)=>tri(a,q[(j+1)%4],v,up(MA)))}else{for(const[x,z]of[[-.27,-.27],[.27,-.27],[-.27,.27],[.27,.27]])box(s+x-.07,s+x+.07,tm+z-.07,tm+z+.07,10,10.4,MA);box(s-.2,s+.2,tm-.2,tm+.2,10,10.4,SC);for(const z of[-1,1])q4(p(s-.45,tm+z*.5,10.35),p(s+.45,tm+z*.5,10.35),p(s+.45,tm,10.65),p(s-.45,tm,10.65),up(CO))}}
 parabola(.45,tm,9.6,.45);parabola(14.7,-4.6,4.5,.62)
 // balconcino bianco a croci
 {const a=4.9,b=7.45,d=.95,y=3.1,X=(P0,P1,n)=>{for(let k=0;k<n;k++){const f=j=>[P0[0]+(P1[0]-P0[0])*j/n,P0[1]+(P1[1]-P0[1])*j/n];const A=f(k+.06),C=f(k+.94);for(const[u,v]of[[.12,.8],[.8,.12]])q4(p(...A,y+u),p(...C,y+v),p(...C,y+v+.1),p(...A,y+u+.1),{c:BI})}};
  box(a,b,0,d,y-.14,y,BI);for(const[s0,s1,t0,t1]of[[a,b,d-.08,d],[a,a+.08,0,d],[b-.08,b,0,d]])for(const h of[.02,.88])box(s0,s1,t0,t1,y+h,y+h+.09,BI);for(let k=0;k<=4;k++){const s=a+.04+k*(b-a-.08)/4;box(s-.04,s+.04,d-.08,d,y,y+.95,BI)}X([a,d-.04],[b,d-.04],4);X([a+.04,0],[a+.04,d],1);X([b-.04,0],[b-.04,d],1)}
 // veranda: tetto in coppi a una falda, vetrate scure
 {const a=5.1,b=12.15,d=2.9,hw=2.98,he=2.38;q4(p(a-.3,0,hw),p(b+.3,0,hw),p(b+.3,d+.35,he),p(a-.3,d+.35,he),up(CV));q4(p(a-.3,0,hw-.13),p(b+.3,0,hw-.13),p(b+.3,d+.35,he-.13),p(a-.3,d+.35,he-.13),{c:LE});for(const s of[a-.3,b+.3])q4(p(s,0,hw-.2),p(s,d+.35,he-.2),p(s,d+.35,he+.02),p(s,0,hw+.02),{c:LE});box(a-.3,b+.3,d+.3,d+.42,he-.17,he+.02,SC);
  const vetro=(A,C,n)=>{const M=telaio(UC(...A),UC(...C)),w=M.l/n;M.r(0,B,M.l,G+2.42,LE);M.r(0,B,M.l,G+.5,CE,.03);M.r(0,G+.5,M.l,G+.72,MA,.05);for(let k=0;k<n;k++)M.r(k*w+.06,G+.8,(k+1)*w-.06,G+2.05,FI,.03);M.r(0,G+2.08,M.l,G+2.2,c(.42,.27,.19,1),.06)};
  vetro([a,d],[a,0],4);vetro([b,d],[a,d],7);vetro([b,0],[b,d],4);{const M=telaio(UC(b,0),UC(b,d));M.piatto([[0,G+2.2],[M.l,G+2.2],[M.l,G+2.3],[0,G+2.85]],c(.36,.23,.17,1),.02);for(let u=.2;u<M.l;u+=.2)M.r(u,G+2.2,u+.02,G+2.83-u*.18,SC,.04)}for(const s of[a,b])box(s-.16,s+.16,d-.16,d+.16,-1,2.3,CE)}
 // rustico basso a est, falda che scende verso l'esterno
 {const a=W,b=15.2,t0=-4.8,t1=.05,h0=4.1,h1=3.1;for(const[A,C]of[[[b,t1],[a,t1]],[[a,t0],[b,t0]]]){const M=telaio(UC(...A),UC(...C)),L=A[0]==b;M.piatto([[0,B],[M.l,B],[M.l,G+(L?h0:h1)],[0,G+(L?h1:h0)]],CE,0)}{const M=lato(b,t0,b,t1,h1,CE);M.r(3.4,G+.9,3.9,G+2.1,BI,.03);M.r(3.46,G+.96,3.84,G+2.04,FI,.05)}{const M=telaio(UC(b,t1),UC(a,t1)),w=[c(.5,.31,.2,1),c(.42,.26,.17,1),c(.55,.35,.22,1)];M.r(.38,G-.6,2.92,G+2.68,LA,.02);for(let k=0;k<12;k++)M.r(.45+k*.2,G-.6,.64+k*.2,G+2.6,w[k*7%3],.05);for(const h of[.25,2.2])for(const u of[.45,2.1])M.r(u,G+h,u+.72,G+h+.06,SC,.08);M.r(1.35,G+1.15,1.95,G+1.21,SC,.08)}box(a+.1,b,t1,3.2,-.9,-.02,CE);q4(p(a,t0-.3,h0+.1),p(a,t1+.4,h0+.1),p(b+.4,t1+.4,h1-.05),p(b+.4,t0-.3,h1-.05),up(CV));q4(p(a,t1+.4,h0-.12),p(b+.4,t1+.4,h1-.27),p(b+.4,t1+.4,h1-.05),p(a,t1+.4,h0+.1),{c:SC})}
 // corpo giallo più basso, con scala esterna
 {const a=-4.3,h=5.5;fr(a,0,-2.5,h,GI,0);F.r(W,G+h-.7,W-a,G+h,GI,.01,{y:G+h-.45,se:.2});{const M=lato(a,-D,0,-D,h,c(.9,.76,.5,1)),f=(u,h0,h1,w)=>{M.r(u-w-.1,G+h0-.1,u+w+.1,G+h1+.1,CE,.04);M.r(u-w,G+h0,u+w,G+h1,FI,.07);M.r(u-.02,G+h0,u+.02,G+h1,BI,.09)};f(2.3,3.3,4.6,.42);f(2.6,-.2,.55,.4);for(let k=0;k<5;k++)M.r(2.26+k*.16,G-.2,2.29+k*.16,G+.55,BI,.1);M.r(0,B,.4,G+h,MT,.05)}falde(a,-.02,-D-.5,1.25,h-.05,h-.05,tm,6.6,CO,BI);
  fr(-3.62,-2.16,2.9,5.35,CE,.03);fr(-3.5,-2.28,2.9,5.24,GR,.06);fr(-3.32,-3.02,3.1,5.05,FI,.08);fr(-3.12,-2.1,0,2.1,BI,.04);fr(-3.03,-2.19,.06,2.02,c(.4,.34,.31,1),.06);for(let k=0;k<7;k++)fr(-3.02+k*.135,-2.985+k*.135,.06,2.02,BI,.08);fr(-3.03,-2.19,.82,.9,BI,.08);
  fr(-1.05,-.35,1.15,1.72,FI,.05);
  // finestra ad arco ribassato con ghiera di mattoni
  const arco=(R,h0,hi,k,col,o)=>{const L=[[W+1.17-R,G+h0],[W+1.17+R,G+h0]];for(let j=0;j<=8;j++)L.push([W+1.17+R*Math.cos(j/8*Math.PI),G+hi+k*Math.sin(j/8*Math.PI)]);F.piatto(L,col,o)};arco(.7,4.42,4.44,.58,MA,.04);arco(.52,4,4.4,.42,CE,.055);arco(.45,4.03,4.4,.36,FI,.07);for(let k=-2;k<=2;k++)fr(-1.18+k*.17,-1.155+k*.17,4.03,4.68,SC,.09);for(const q of[4.2,4.42])fr(-1.62,-.72,q,q+.025,SC,.09);box(-1.92,-.42,0,.14,3.86,4,MA);
  box(a+.05,-1.95,0,1.15,2.72,2.88,LA);
  // gradini e fiancali, poi ringhiera
  const s0=-1.95,s1=2.35,n=15,f=s=>2.88*(1-(s-s0)/(s1-s0));for(let k=0;k<n;k++){const s=s0+(k+.5)*(s1-s0)/n;box(s-.16,s+.16,.2,1.08,f(s)-.05,f(s),LA)}for(const t of[.18,1.1])trave([s0,t,2.62],[s1,t,-.12],.05,GR);
  trave([s0,1.1,3.82],[s1,1.1,.95],.025,GR);for(let s=s0;s<=s1;s+=.2)box(s-.012,s+.012,1.088,1.112,f(s)-.1,f(s)+.95,GR);
  box(a+.05,s0,1.08,1.13,3.78,3.83,GR);box(a+.05,a+.1,0,1.13,3.78,3.83,GR);for(let s=a+.1;s<s0;s+=.15)box(s-.012,s+.012,1.09,1.115,2.88,3.8,GR);for(let t=.1;t<1.1;t+=.15)box(a+.06,a+.085,t-.012,t+.012,2.88,3.8,GR)}
 // attrezzi per i rustici: falda con spessore, parete con aperture vere, trattore, balla di fieno, staccionata
 const piano=(a,b,d,e,col,sotto=LE)=>{const g=(q,k)=>[q[0],q[1]-k,q[2]];q4(a,b,d,e,up(col));q4(g(a,.12),g(b,.12),g(d,.12),g(e,.12),{c:sotto});for(const[u,v]of[[a,b],[b,d],[d,e],[e,a]])q4(g(u,.18),g(v,.18),v,u,{c:SC})};
 const forata=(M,u0,u1,h0,h1,L,col)=>{let u=u0;for(const[a,b,k0,k1]of L){M.r(u,h0,a,h1,col);M.r(a,h0,b,k0,col);M.r(a,k1,b,h1,col);u=b}M.r(u,h0,u1,h1,col)};
 const ruota=(M,u,h,R,o,l,col)=>{const n=12,V=(k,x,q=R)=>{const g=k/n*6.28319;return M.P(u+q*Math.cos(g),h+q*Math.sin(g),x)},ne=c(.13,.13,.14,1);for(let k=0;k<n;k++){q4(V(k,o-l),V(k+1,o-l),V(k+1,o+l),V(k,o+l),{c:ne});for(const x of[o-l,o+l]){q4(V(k,x),V(k+1,x),V(k+1,x,R*.6),V(k,x,R*.6),{c:ne});tri(V(k,x,R*.6),V(k+1,x,R*.6),M.P(u,h,x),{c:col})}}};
 // trattore: da dietro (q) verso il muso (v); con cabina o con il solo arco di protezione
 const trattore=(q,v,col,cabina)=>{const M=telaio(q,v),y=quota(...q)+.05,b=(u0,u1,h0,h1,o,k)=>M.blocco(u0,u1,y+h0,y+h1,-o,o,k),ro=c(.8,.3,.2,1);b(1.7,3.3,.75,1.45,.36,col);b(3.3,3.36,.8,1.4,.3,BI);b(.4,1.75,.6,1.05,.45,SC);for(const o of[-.72,.72]){M.blocco(.15,1.3,y+1.4,y+1.5,o-.24,o+.24,col);ruota(M,.7,y+.78,.78,o,.2,ro);ruota(M,2.85,y+.5,.5,o*.9,.14,ro)}
  if(cabina){b(.35,1.6,1.5,2.4,.55,FI);b(.25,1.75,2.4,2.5,.66,col);for(const u of[.32,1.55])for(const o of[-.55,.55])M.blocco(u,u+.08,y+1.4,y+2.4,o-.04,o+.04,col)}else{for(const o of[-.45,.45])M.blocco(.4,.48,y+1.05,y+2.3,o-.04,o+.04,SC);b(.4,.48,2.22,2.3,.45,SC);b(.75,1.15,1.05,1.35,.25,SC)}M.blocco(2.3,2.38,y+1.45,y+2.1,.15,.23,SC)};
 const balla=(q,y,h=1.2,R=.62)=>{const n=10,V=(k,h)=>{const g=k/n*6.28319;return[q[0]+R*Math.cos(g),y+h,q[1]+R*Math.sin(g)]},P=c(.66,.58,.4,1),K=[[0,.3,P],[.3,.72,c(.63,.45,.36,1)],[.72,1,P]];for(let k=0;k<n;k++){for(const[a,b,w]of K)q4(V(k,a*h),V(k+1,a*h),V(k+1,b*h),V(k,b*h),{c:w});tri(V(k,h),V(k+1,h),[q[0],y+h,q[1]],up(P))}};
 const palo=(q,h,w,col)=>{const M=telaio([q[0]-w,q[1]],[q[0]+w,q[1]]),y=quota(...q);M.blocco(0,2*w,y-.4,y+h,-w,w,col)},A1=c(.56,.51,.45,1),A2=c(.45,.38,.31,1),A3=c(.68,.65,.6,1);
 const staccionata=L=>{for(let j=1;j<L.length;j++){const a=L[j-1],b=L[j],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/2)),f=k=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n];for(let k=0;k<n;k++){const u=f(k),v=f(k+1),M=telaio(u,v),y0=quota(...u),y1=quota(...v);palo(u,1.25,.05,A2);[.25,.6,.95].forEach((h,i)=>{const e=.06*Math.sin(k*2.7+i*1.9+j),w=[A1,A2,A3][(k+i+j)%3];q4(M.P(0,y0+h+e),M.P(M.l,y1+h-e),M.P(M.l,y1+h+.14-e),M.P(0,y0+h+.14+e),{c:w})})}}};
 const BC=c(.86,.83,.76,3),LM=c(.8,.77,.7,4),IG=c(.62,.61,.58,1),TU=c(1,.55,.36,4),RT=c(.85,.33,.2,1);
 // portico in mattoni: tetto continuo con il corpo giallo, aperto verso il cortile e, in alto, verso il prato
 {const a=-14.7,b=-4.3,N=telaio(UC(a,-D),UC(b,-D)),nu=s=>s-a,ch=-8.2,y=s=>quota(...UC(s,3))-G;
  piano(p(a-.05,-D-.55,5.37),p(b+.02,-D-.55,5.37),p(b+.02,tm,6.6),p(a-.05,tm,6.6),CO);piano(p(a-.05,6.3,3.85),p(b+.3,6.3,3.85),p(b+.3,1.3,5.36),p(a-.05,1.3,5.36),LM);piano(p(a-.05,1.3,5.36),p(b+.02,1.3,5.36),p(b+.02,tm,6.6),p(a-.05,tm,6.6),LM);
  N.r(0,B,N.l,G+1.8,IG);N.r(0,G+1.8,nu(ch),G+2.35,BC);N.r(nu(ch),G+1.8,N.l,G+5.4,IG);N.r(nu(-6.3)-.52,G+3.15,nu(-6.3)+.52,G+4.65,CE,.04);N.r(nu(-6.3)-.42,G+3.25,nu(-6.3)+.42,G+4.55,FI,.07);N.r(nu(-6.3)-.6,G+4.65,nu(-6.3)+.6,G+4.8,LE,.06);for(const s of[-13,-10.2,-7])N.r(nu(s)-.45,G+.1,nu(s)+.45,G+.75,FI,.05);
  for(const s of[a+.25,-11.5,ch])box(s-.25,s+.25,-D,-D+.5,-1,5.4,MT);
  for(const[s,t,h]of[[a+.3,5.6,3.9],[-9.2,5.6,3.9],[b-.1,5.6,3.9],[a+.3,-.4,5.8],[-9.2,-.4,5.8]])box(s-.3,s+.3,t-.3,t+.3,-1.6,h,MT);
  box(a,b,5.45,5.7,3.7,3.95,LE);for(const t of[-.4,tm])box(a,b,t-.12,t+.12,t<-1?6.25:5.65,t<-1?6.5:5.88,LE);
  // stanza chiusa accanto al corpo giallo e pavimento
  {const M=telaio(UC(b,-.2),UC(ch,-.2)),V=telaio(UC(ch,-.2),UC(ch,-D));M.r(0,B,M.l,G+5.8,IG);M.r(M.l-.5,B,M.l,G+5.8,MT,.04);M.r(1,G-.3,2,G+1.9,LE,.05);V.piatto([[0,B],[V.l,B],[V.l,G+5.4],[V.l-2.6,G+6.5],[0,G+5.75]],IG,0);const E=telaio(UC(b,-D),UC(b,-.2));E.r(0,B,E.l,G+5.4,MT);q4(p(a,-D,y(a)+.12),p(b,-D,y(b)+.12),p(b,5.9,y(b)+.12),p(a,5.9,y(a)+.12),up(CE))}
  trattore(UC(-12.2,3.6),UC(-12,-1),c(.95,.5,.22,1),0);
  // cingolato arancione e pala
  {const M=telaio(UC(-9.6,3.9),UC(-9.4,0)),g=quota(...UC(-9.6,3.9))+.15,OR=c(.95,.45,.16,1);for(const o of[-.6,.6])M.blocco(0,2.4,g,g+.6,o-.18,o+.18,c(.3,.22,.18,1));M.blocco(.9,2.5,g+.5,g+1.2,-.35,.35,OR);M.blocco(.1,.9,g+.4,g+.85,-.45,.45,OR);M.blocco(-1.7,-.7,g-.1,g+.35,-1,1,c(.5,.27,.18,1))}}
 // tettoia bassa verso il prato: lamiera arancione, pali di legno, fianco rosso
 {const a=-15.1,b=-3.2,e=-10.1,g=quota(...UC(-9,-9))-G,h0=g+2.6,h1=2.12;piano(p(a,e,h0),p(b,e,h0),p(b,-D,h1),p(a,-D,h1),TU);for(const s of[-14.4,-9.6,-4])box(s-.12,s+.12,-9.5,-9.26,g-.7,h0+.02,A3);box(a+.2,b-.2,-9.5,-9.26,h0-.14,h0+.04,LE);for(let s=a+.5;s<b;s+=.9)q4(p(s,e+.1,h0-.1),p(s,-D,h1-.1),p(s,-D,h1-.26),p(s,e+.1,h0-.26),{c:LE});
  const M=telaio(UC(b-.15,-9.7),UC(b-.15,-D));M.piatto([[0,B],[M.l,B],[M.l,G+h1-.1],[0,G+h0-.08]],RT,0);for(let u=.12;u<M.l;u+=.24)M.r(u,B,u+.07,G+h1-.35,c(.66,.24,.15,1),.02);
  trattore(UC(-13.6,-7.3),UC(-10,-7.3),c(.93,.33,.2,1),1);
  // seminatrice rossa, telaio giallo e attrezzo arrugginito
  const k=quota(...UC(-10.5,-9.2))-G;box(-11.9,-9.7,-9.2,-8.5,k+.75,k+1.25,c(.85,.2,.2,1));box(-11.9,-9.7,-9.25,-8.45,k+1.25,k+1.33,SC);for(const s of[-11.8,-10.8,-9.8])box(s-.05,s+.05,-9.1,-8.6,k,k+.8,c(.85,.2,.2,1));box(-9.1,-8.3,-9,-8.6,k,k+1.3,c(.9,.83,.55,1));box(-7.4,-5.2,-8.8,-7.8,k+.3,k+.8,c(.45,.27,.2,1));box(-7,-5.6,-8.5,-8.1,k+.8,k+1.15,c(.55,.32,.22,1))}
 // fienile in blocchi di cemento: finestre senza infissi, testata aperta con pilastro tondo, balle a tre file
 {const a=-24.4,b=-14.72,t0=-5.2,t1=4.9,h=4.15,rc=-.3,hc=5.7,y=(s,t)=>quota(...UC(s,t))-G;
  piano(p(a-.9,t0-.7,h-.12),p(b,t0-.7,h-.12),p(b,rc,hc),p(a-.9,rc,hc),LM);piano(p(a-.9,t1+.8,h-.14),p(b,t1+.8,h-.14),p(b,rc,hc),p(a-.9,rc,hc),LM);
  const N=telaio(UC(a,t0),UC(b,t0)),S=telaio(UC(b,t1),UC(a,t1));forata(N,0,N.l,B,G+h,[[1.45,2.95,G+.9,G+2.3],[4.25,5.15,G+.9,G+2.3],[6.5,8.2,G+.9,G+2.35]],BC);forata(S,0,S.l,B,G+h,[[1.8,2.9,G+.75,G+2.3],[4.3,5.2,G+.55,G+2.4],[6.7,8.7,G+.8,G+2.35]],BC);
  const E=telaio(UC(b,t0),UC(b,t1));E.piatto([[0,B],[E.l,B],[E.l,G+h],[E.l*.485,G+hc-.1],[0,G+h]],BC,0);
  box(a,a+.4,t0,t0+.75,-2,h,BC);box(a,a+.4,t1-.75,t1,-2,h,BC);{const q=UC(a+.25,rc),n=10,V=(k,h)=>[q[0]+.27*Math.cos(k/n*6.28319),G+h,q[1]+.27*Math.sin(k/n*6.28319)];for(let k=0;k<n;k++)q4(V(k,-2),V(k+1,-2),V(k+1,4.9),V(k,4.9),{c:c(.85,.83,.79,1)})}
  box(a+.15,a+.4,rc-.12,rc+.12,4.9,hc-.15,LE);for(const s of[a+.2,-21,-17.8])for(const[u,v]of[[t0,h-.1],[t1,h-.1]])trave([s,u,v-.14],[s,rc,hc-.32],.08,c(.42,.25,.17,1));
  for(let i=0;i<6;i++)for(let j=0;j<6;j++){const n=j<3?3:j<5?(i<1?1:2):i>1&&i<4?1:0,s=a+1.15+i*1.4,t=t0+.85+j*1.42,q=UC(s+.06*Math.sin(i*3+j),t);for(let k=0;k<n;k++)balla(q,G+y(s,t)+k*1.21)}}
 // tettoia dei trattori: falda unica alta verso il cortile, assito grigio a nord e scuro a sud
 {const a=[5051,22643.4],b=[5053.4,22655.8],d=[5046.3,22657.1],e=[5044.1,22644.7],m=(u,v)=>{const x=k=>(a[k]*(1-u)+b[k]*u)*(1-v)+(e[k]*(1-u)+d[k]*u)*v;return[x(0),x(1)]},g=quota(...m(.4,.3)),P=(u,v,h)=>{const q=m(u,v);return[q[0],g+h,q[1]]},h0=4.4,h1=3.1,GA=c(.7,.7,.74,1),SB=c(.33,.26,.22,1);
  piano(P(-.04,-.1,h0+.1),P(1.04,-.1,h0+.1),P(1.04,1.05,h1),P(-.04,1.05,h1),c(.79,.75,.7,4));
  const T=(q,v,k0,k1,col)=>{const M=telaio(q,v);M.piatto([[0,g-1.3],[M.l,g-1.3],[M.l,g+k1],[0,g+k0]],col,0);for(let u=.3;u<M.l;u+=.3)M.r(u,g-1.3,u+.03,g+Math.min(k0,k1),SC,.02);return M};T(m(0,1),m(0,.03),h1-.1,h0-.15,GA);T(m(1,.45),m(1,1),h0-.75,h1-.1,SB);T(m(1,1),m(0,1),h1-.1,h1-.1,SB);
  for(const u of[.03,.36,.68,.98])for(const v of[.02,.5]){const q=m(u,v),M=telaio(q,[q[0]+.2,q[1]]);M.blocco(0,.2,g-1,g+h0-.1-v*1.3,-.1,.1,A2)}{const q=P(0,.02,h0-.22),v=P(1,.02,h0-.22);q4(q,v,[v[0],v[1]+.24,v[2]],[q[0],q[1]+.24,q[2]],{c:A2})}
  trattore(m(.17,.55),m(.17,0),c(.9,.33,.2,1),1);trattore(m(.38,.6),m(.38,0),c(.75,.25,.18,1),0);for(let i=0;i<4;i++)for(let j=0;j<3;j++)for(let k=0;k<[3,2,1][j];k++){const q=m(.55+i*.125,.24+j*.21);balla(q,Math.min(g,quota(...q))+k*1.21,1.2,.6)}}
 // tettoia bassa di legno e lamiera in fondo al cortile
 {const a=[5041.4,22664.2],b=[5031.2,22666.8],d=[5033,22672.9],e=[5042.9,22669.8],g=quota(5037,22668),P=(q,h)=>[q[0],g+h,q[1]],SB=c(.35,.28,.23,1);piano(P(a,2.9),P(b,2.9),P(d,2.2),P(e,2.2),c(.8,.55,.42,4));for(const[q,v,k0,k1]of[[b,d,2.75,2.1],[d,e,2.1,2.1],[e,a,2.1,2.75]]){const M=telaio(q,v);M.piatto([[0,g-1],[M.l,g-1],[M.l,g+k1],[0,g+k0]],SB,0);for(let u=.3;u<M.l;u+=.35)M.r(u,g-1,u+.04,g+Math.min(k0,k1),SC,.02)}for(const f of[.02,.34,.66,.98])palo([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],2.75,.09,A3)}
 // attrezzi e bidoni davanti al fienile, masso nel cortile
 {const u=(s,t,w,h,col)=>{const q=UC(s,t),y=quota(...q),n=8,V=(k,h)=>[q[0]+w*Math.cos(k/n*6.28319),y+h,q[1]+w*Math.sin(k/n*6.28319)];for(let k=0;k<n;k++){q4(V(k,-.2),V(k+1,-.2),V(k+1,h),V(k,h),{c:col});tri(V(k,h),V(k+1,h),[q[0],y+h,q[1]],up(col))}};u(-18.4,5.9,.3,.9,c(.8,.5,.2,1));u(-17.6,5.8,.3,.85,c(.42,.36,.3,1));u(-19.1,5.7,.28,.9,c(.5,.27,.18,1));{const M=telaio(UC(-21.8,6.1),UC(-20.4,6.1)),y=quota(...UC(-21,6));M.blocco(0,1.4,y+.3,y+.95,-.45,.4,c(.5,.75,.2,1));M.blocco(.2,1.2,y-.2,y+.3,-.3,.3,SC)}
  chioma(5080,22657.2,1.15,1.7,[[-.25,1],[.35,1.02],[.8,.72],[1,.4],[1.01,.02]],c(.52,.57,.54,1),0)}
 // recinto con il riparo degli animali
 {const a=[5000.7,22656.4],b=[5008.2,22667.6],d=[5004.6,22670.2],e=[4997.2,22659.2],g=quota(...a)+.3,P=(q,h)=>[q[0],g+h,q[1]],SB=c(.36,.29,.24,1);piano(P(a,2.7),P(b,3.1),P(d,2.5),P(e,2.1),c(.6,.57,.53,4));for(const[q,v,k0,k1]of[[e,a,2,2.55],[b,d,2.95,2.4],[d,e,2.4,2]]){const M=telaio(q,v);M.piatto([[0,g-1],[M.l,g-1],[M.l,g+k1],[0,g+k0]],SB,0)}for(const f of[.01,.34,.67,.99]){const q=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];palo(q,2.7+.2*f+g-quota(...q)-.1,.09,A3)}
  staccionata([[5042.6,22645.2],[5033.8,22644.3],[5023.5,22645.8],[4998,22650.3],[5000.7,22656.2]]);staccionata([[5023.5,22645.8],[5025.4,22659.8],[5038,22660.5]]);staccionata([[5008.2,22669],[5012,22668.4],[5020,22664.8],[5022.6,22663],[5028,22663],[5030.8,22666]])}
 // palo della linea elettrica
 palo([5057.6,22640.6],8.3,.12,c(.55,.52,.47,1));
 // confine del giardino: muretto in blocchi con rete, pilastrino, graticcio di legno fino alla strada
 {const L=[[5101.7,22632.9],[5103.4,22637.3],[5107.3,22639.7]];for(let k=1;k<3;k++){const M=telaio(L[k-1],L[k]),y0=quota(...L[k-1]),y1=quota(...L[k]),n=4;for(let i=0;i<n;i++){const u=M.l*i/n,y=y0+(y1-y0)*(i+.5)/n;M.blocco(u,u+M.l/n,y-1,y+.62,-.12,.12,BC);M.blocco(u,u+.05,y+.6,y+1.75,-.025,.025,VP);for(const h of[.9,1.3,1.7])M.r(u,y+h,u+M.l/n,y+h+.02,VP)}}
  palo(L[2],1.75,.17,MA);palo(L[2],1.95,.1,BI);const M=telaio(L[2],[5111.6,22644.2]),n=16,y=k=>quota(...L[2])*(1-k/n)+quota(5111.6,22644.2)*k/n;for(let k=0;k<n;k++){const u=M.l*k/n,v=M.l*(k+1)/n;for(const[f,q]of[[.1,1],[1,.1]])q4(M.P(u,y(k)+f),M.P(v,y(k+1)+q),M.P(v,y(k+1)+q+.09),M.P(u,y(k)+f+.09),{c:c(.6,.47,.33,1)})}palo([5111.6,22644.2],1.5,.14,A3)}
 // cortile in porfido, muretto con copertina di mattoni, siepe variegata
 {const n=6,m=5,S=k=>-4+k*9.6/n,Z=k=>.02+k*8/m,y=(s,t)=>quota(...UC(s,t))-G+.12,v=(s,t)=>p(s,t,y(s,t));for(let i=0;i<n;i++)for(let j=0;j<m;j++)q4(v(S(i),Z(j)),v(S(i+1),Z(j)),v(S(i+1),Z(j+1)),v(S(i),Z(j+1)),up(PO));
  const M=telaio(UC(6.5,8.4),UC(5.6,3.2)),e=[y(6.5,8.4),y(5.6,3.2)].map(h=>G+h),qm=(o0,o1,a,b,col,su)=>q4(M.P(0,e[0]+a,o0),M.P(M.l,e[1]+a,o0),M.P(M.l,e[1]+b,o1),M.P(0,e[0]+b,o1),su?up(col):{c:col});
  for(const o of[-.16,.16])qm(o,o,-1,.85,CE);for(const o of[-.22,.22])qm(o,o,.85,.97,MA);qm(-.22,.22,.97,.97,MA,1);{const a=[-.22,-.22,.22,.22].map((o,k)=>M.P(0,e[0]+(k%3?.97:-1),o));q4(...a,{c:CE})}
  for(let k=0;k<12;k++)chioma(...UC(6.7+k*.72,4.2+.15*Math.sin(k*2.4)),1.55+.2*Math.sin(k*1.7),.62,SF,k%4==1?VP:SI,0)}
 // retro verso il prato: persiane, inferriate e corpo basso addossato
 {const f=(u,h0,h1,w=.44)=>{N.r(u-w-.1,G+h1,u+w+.1,G+h1+.09,LE,.05);N.blocco(u-w-.1,u+w+.1,G+h0-.12,G+h0,0,.12,BI);N.r(u-w,G+h0,u+w,G+h1,GR,.05);N.r(u-.015,G+h0,u+.015,G+h1,SC,.07);for(let h=h0+.12;h<h1-.1;h+=.16)N.r(u-w+.06,G+h,u+w-.06,G+h+.03,c(.28,.33,.4,1),.065)},
   a=(u,h0,h1,l)=>{N.r(u-.46,G+h0,u+.46,G+h1,FI,.05);for(let k=0;k<5;k++)N.r(u-.36+k*.17,G+h0,u-.335+k*.17,G+h1,SC,.08);for(let h=h0+.3;h<h1;h+=.4)N.r(u-.46,G+h,u+.46,G+h+.025,SC,.08);for(const q of l)N.r(u+q*.7-.22,G+h0-.03,u+q*.7+.22,G+h1+.03,GR,.09);N.blocco(u-.58,u+.58,G+h0-.12,G+h0,0,.12,BI)};
  f(9.4,5.75,6.65);f(9.4,3.4,5.35);f(6.1,5.1,6.95);f(2.4,5.85,6.75);f(2.4,3.75,5.45);a(9.6,.3,1.95,[-1,1]);a(6.3,1.95,3.65,[1]);N.r(0,B,W,G-.35,BI,.03);
  const e=-D-1.7;lato(-.2,e,5.4,e,2.75,CN);for(const x of[-.2,5.4]){const M=x<0?telaio(UC(x,-D),UC(x,e)):telaio(UC(x,e),UC(x,-D));M.piatto(x<0?[[0,B],[M.l,B],[M.l,G+2.75],[0,G+3.3]]:[[0,B],[M.l,B],[M.l,G+3.3],[0,G+2.75]],CN,0);if(x>0)M.r(.6,G+.9,1.1,G+1.7,FI,.04)}piano(p(-.45,e-.35,2.62),p(5.7,e-.35,2.62),p(5.7,-D,3.42),p(-.45,-D,3.42),CO);
  // finestra del rustico a est e pozzetto nel prato
  const L=telaio(UC(W,-4.8),UC(15.2,-4.8));L.r(1.1,G+1.2,2.1,G+2.75,CE,.04);L.r(1.2,G+1.3,2,G+2.65,FI,.07);const Z=telaio([5092.6,22627.4],[5093.7,22627.2]),y=quota(5093,22627.4);Z.blocco(0,1.1,y-.3,y+.45,-.5,.5,CE);Z.blocco(.5,.6,y+.4,y+1.9,-.05,.05,LE)}
 vicinato(arnesi(tri),chioma);
 // abete all'imbocco della strada e alberi attorno alle case
 const V1=c(.27,.4,.17,1),V2=c(.36,.47,.2,1),V3=c(.13,.23,.15,1);chioma(5110,22645.6,15.5,3.4,[[.09,1],[.25,.62],[.23,.86],[.42,.48],[.4,.7],[.58,.33],[.56,.54],[.74,.2],[.72,.36],[.88,.08],[.86,.2],[1,.01]],V3);chioma(...UC(-3.3,5.2),4.2,.95,TO,V1);for(const[x,z,h,r]of[[5105,22647.2,2.6,1.4],[5112,22606,8,3],[5145,22612,8,3],[5151,22625,9,3.4],[5154,22640,8,3.2],[5142,22651,7,2.8]])chioma(x,z,h,r,TO,z%3<1?V2:V1);chioma(5111.4,22658.6,3,1.4,SF,V1,0);chioma(5089.5,22653.5,1.3,1.1,SF,V1,0);
 // ramo: listello a sezione triangolare fra due punti
 const ramo=(A,B,r0,r1,col)=>{const V=(P,r,k)=>[P[0]+r*Math.cos(k*2.0944),P[1],P[2]+r*Math.sin(k*2.0944)];for(let k=0;k<3;k++)q4(V(A,r0,k),V(A,r0,k+1),V(B,r1,k+1),V(B,r1,k),{c:col})};
 // betulla: due fusti bianchi e chioma leggera
 {const x=5100.8,z=22644.8,y=quota(x,z),W1=c(.93,.92,.88,1);for(const[dx,dz,h,k]of[[.5,.3,11.5,.17],[-.9,-.4,10,.13]]){ramo([x,y-.3,z],[x+dx*.4,y+h*.35,z+dz*.4],k*1.3,k,W1);ramo([x+dx*.4,y+h*.35,z+dz*.4],[x+dx,y+h,z+dz],k,.03,W1);for(let j=1;j<7;j++){const f=.3+j*.09,g=j*2.4+dx*3,q=[x+dx*f,y+h*f,z+dz*f],l=1.5*(1.15-f);ramo(q,[q[0]+l*Math.cos(g),q[1]+l*1.1,q[2]+l*Math.sin(g)],.05,.015,c(.55,.42,.36,1))}for(const f of[.12,.2,.27])ramo([x+dx*f,y+h*f,z+dz*f],[x+dx*f,y+h*f+.12,z+dz*f],k*1.32,k*1.32,SC);for(let j=0;j<62;j++){const f=.38+.6*((j*.618)%1),g=j*2.39996,l=.25+1.35*(1.15-f)*((j*.37)%1+.35),q=[x+dx*f+l*Math.cos(g),y+h*f+l*.9,z+dz*f+l*Math.sin(g)];ramo([x+dx*f,y+h*f,z+dz*f],q,.022,.012,c(.5,.38,.33,1));ramo(q,[q[0]+.25*Math.cos(g),q[1]-1.1-.5*((j*.71)%1),q[2]+.25*Math.sin(g)],.05,.012,j%3?c(.55,.42,.3,1):c(.66,.6,.3,1))}}}
 // albero spoglio davanti alla facciata
 {const x=5092.5,z=22651,y=quota(x,z),K=c(.34,.28,.23,1),R=(A,g,e,l,r,n)=>{const B=[A[0]+l*Math.cos(e)*Math.cos(g),A[1]+l*Math.sin(e),A[2]+l*Math.cos(e)*Math.sin(g)];ramo(A,B,r,r*.6,K);if(n)for(let k=0;k<3;k++)R(B,g+k*2.1+n,e*.55+.35*Math.sin(k*2+n)+.15,l*.68,r*.55,n-1)};R([x,y-.3,z],.6,1.45,2.6,.2,4)}
 // palma con foglie a ventaglio
 {const x=5096.6,z=22645.2,y=quota(x,z);ramo([x,y-.3,z],[x,y+3,z],.2,.24,c(.36,.27,.2,1));for(let k=0;k<20;k++){const g=k*2.39996,e=.95-k*.085,l=1.15,C=[x+l*Math.cos(g)*Math.cos(e),y+3+l*Math.sin(e),z+l*Math.sin(g)*Math.cos(e)],v=c(.3+.06*(k%3),.42+.05*(k%2),.18,1);ramo([x,y+2.95,z],C,.03,.02,v);for(let j=-3;j<=3;j++){const a=g+j*.36,b=e-Math.abs(j)*.1-.35,R=.85,T=[C[0]+R*Math.cos(a)*Math.cos(b),C[1]+R*Math.sin(b),C[2]+R*Math.sin(a)*Math.cos(b)],n=[-Math.sin(a)*.09,0,Math.cos(a)*.09],M=[(C[0]+T[0])/2,(C[1]+T[1])/2+.05,(C[2]+T[2])/2];tri(C,[M[0]+n[0],M[1],M[2]+n[2]],T,up(v));tri(C,T,[M[0]-n[0],M[1],M[2]-n[2]],up(v))}}}
 // salice capitozzato: tronco tozzo e vetrici dritte
 {const x=5123.8,z=22654.3,y=quota(x,z),TR=c(.31,.25,.2,1);chioma(x,z,1,1,[[-.5,.75],[.6,.62],[1.8,.6],[2.6,1.05],[3.1,.95],[3.5,.05]],TR,0);for(let k=0;k<110;k++){const g=k*2.39996,f=Math.sqrt((k+.5)/110),e=1.5-f*.95,l=4.6+1.3*Math.sin(k*7.3),q=[x+.85*f*Math.cos(g),y+2.9,z+.85*f*Math.sin(g)];ramo(q,[q[0]+l*Math.cos(e)*Math.cos(g),q[1]+l*Math.sin(e),q[2]+l*Math.cos(e)*Math.sin(g)],.045,.012,k%3?c(.52,.42,.26,1):c(.6,.5,.28,1))}}
 // forno del pane: fianchi gialli, fronte in pietra e mattoni, tetto in coppi con comignolo
 {const w=2,X=.34,Z=.94,o=[5115.2,22655.3],a=[o[0]-X*w/2,o[1]-Z*w/2],b=[o[0]+X*w/2,o[1]+Z*w/2],M=telaio(a,b),y=quota(...o),GL=c(.95,.8,.45,1),D=-2.1,h=2.35,q=.95,V=(u,h,k)=>M.P(u,y+h,k);
  M.blocco(0,w,y-.6,y+h,D,0,GL);M.r(0,y+.95,w,y+h,c(.74,.6,.46,3),.03);for(const u of[0,w-.2])M.r(u,y-.6,u+.2,y+h,MA,.05);M.blocco(.35,1.65,y+.95,y+1.05,0,.2,CE);M.r(.5,y,1.5,y+.85,c(.4,.25,.16,1),.05);
  const arco=(R,col,k)=>{const L=[];for(let j=0;j<=8;j++)L.push([w/2+R*Math.cos(j/8*Math.PI),y+1.06+R*1.05*Math.sin(j/8*Math.PI)]);M.piatto(L,col,k)};arco(.52,MA,.05);arco(.36,SC,.07);
  for(const u of[0,w])tri(V(u,h,0),V(u,h,D),V(u,h+.62,D/2),{c:GL});const RT=c(.5,.34,.29,4);piano(V(-.35,h-.12,.7),V(w+.35,h-.12,.7),V(w+.35,h+.72,D/2),V(-.35,h+.72,D/2),RT);piano(V(-.35,h-.12,D-.4),V(w+.35,h-.12,D-.4),V(w+.35,h+.72,D/2),V(-.35,h+.72,D/2),RT);
  M.blocco(w/2-.3,w/2+.3,y+h+.3,y+h+1.35,D/2-.3,D/2+.3,MA);M.blocco(w/2-.4,w/2+.4,y+h+1.35,y+h+1.45,D/2-.4,D/2+.4,MA);M.blocco(w/2-.3,w/2+.3,y+h+1.6,y+h+1.7,D/2-.3,D/2+.3,RT);M.blocco(w/2-.2,w/2+.2,y+h+1.45,y+h+1.6,D/2-.2,D/2+.2,SC);
  const n=8,P=k=>{const g=k/n*6.28319,x=o[0]+1.2+2.6*Math.cos(g),z=o[1]-.6+2.2*Math.sin(g);return[x,quota(x,z)+.08,z]};for(let k=0;k<n;k++)tri(P(k),P(k+1),[o[0]+1.2,quota(o[0]+1.2,o[1]-.6)+.08,o[1]-.6],up(c(.55,.5,.46,5)))}
 // cancelletto del giardino fra due pilastri e palo vicino al barbecue
 {const a=[5107.3,22639.7],b=[5106.2,22639],M=telaio(b,a),y=quota(...a);palo(b,1.75,.17,MA);palo(b,1.95,.1,BI);for(let u=.2;u<M.l-.15;u+=.13)M.blocco(u,u+.02,y+.1,y+1.35,-.01,.01,A2);for(const h of[.15,1.2])M.blocco(.15,M.l-.15,y+h,y+h+.04,-.015,.015,A2)}palo([5106.6,22630],7.5,.12,c(.55,.52,.47,1))
}
// casa in sasso, terrazza rossa, fabbricato in sasso e tettoia a pilastri; a = metri lungo il fronte verso est, b = metri verso la strada
function vicinato(A,chioma){
 const{c,MA,SC,FI,FE,q4,giu,telaio}=A,Q=(a,b)=>[5116.44+.896*a+.444*b,22637.37-.444*a+.896*b],G=quota(...Q(8,1)),p=(a,b,h)=>{const q=Q(a,b);return[q[0],G+h,q[1]]},up=col=>({c:col,up:1});
 const PS=c(.8,.72,.57,3),BI=c(1.05,1.03,.97,1),CO=c(.66,.45,.36,4),CR=c(.78,.42,.28,4),RO=c(.8,.38,.31,1),CE=c(.68,.67,.64,1),GF=c(.7,.67,.61,4),LE=c(.26,.17,.13,1),VE=c(.12,.2,.17,1),BL=c(.12,.25,.6,1),GD0=c(.3,.31,.32,1),W=11.2,m=5.9;
 const muro=(P,R,h,col,y0)=>{const M=telaio(P,R);M.r(0,y0??giu(P,R),M.l,h,col);return M},trap=(M,x0,x1,y0,h0,h1,col,o=0)=>M.piatto([[x0,y0],[x1,y0],[x1,h1],[x0,h0]],col,o);
 // falda con spessore: due punti di gronda e due di colmo, come [x,y,z]
 const falda=(a,b,d,e,col,sotto=LE)=>{const g=(q,k)=>[q[0],q[1]-k,q[2]];q4(a,b,d,e,up(col));q4(g(a,.14),g(b,.14),g(d,.14),g(e,.14),{c:sotto});for(const[u,v]of[[a,b],[b,d],[d,e],[e,a]])q4(g(u,.2),g(v,.2),v,u,{c:LE})};
 // casa in sasso: a ovest il corpo alto, a est quello che scende, con il colmo sfalsato
 {const he=6.4,hr=7.8,hl=6.5,hb=4.7,d1=-5.8,d2=-9.3,F=telaio(Q(W,0),Q(0,0)),x=a=>W-a,B=G-2.5,r=(a0,a1,h0,h1,col,o=.05)=>F.r(x(a1),G+h0,x(a0),G+h1,col,o);
  trap(F,x(m),x(0),B,G+hr,G+he,PS);trap(F,x(W),x(m),B,G+hb,G+hl,PS);
  F.r(x(W),G+hb-.7,x(0),G+hb,PS,.01,{y:G+hb,se:.2});
  const O=muro(Q(0,0),Q(0,d1),G+he,BI),E=muro(Q(W,d2),Q(W,0),G+hb,PS);{const M=telaio(Q(0,d1),Q(m,d1));trap(M,0,m,B,G+he,G+hr,PS)}{const M=telaio(Q(m,d2),Q(W,d2));trap(M,0,W-m,B,G+hl,G+hb,c(.66,.64,.59,1));
   // retro della casa: intonaco grigio sopra, più chiaro e scrostato sotto, spigolo in sasso
   M.r(0,B,W-m,G+1.6,c(.83,.82,.8,1),.03);M.r(.03,B,.75,G+4,PS,.06);M.r(2.7,G-.8,4.5,G+1.1,PS,.05);for(const u of[1.8,3.7]){M.r(u-.42,G+2.55,u+.42,G+4,VE,.07);M.r(u-.015,G+2.55,u+.015,G+4,SC,.09);for(let h=2.65;h<3.95;h+=.14)M.r(u-.36,G+h,u+.36,G+h+.03,c(.2,.34,.31,1),.085)}M.r(1.05,B,1.95,G+1.05,CE,.05);M.r(1.13,B,1.87,G+.98,LE,.07);M.r(1.15,B,1.85,G-.35,BI,.09)}{const M=telaio(Q(m,d1),Q(m,d2));M.r(0,B,M.l,G+hl,PS)}{const M=telaio(Q(m,d1),Q(m,0));for(const o of[0])M.r(0,G+hl-.3,M.l,G+hr,PS,o)}
  falda(p(-.5,d1-.4,he-.1),p(-.5,.45,he-.1),p(m+.35,.45,hr+.15),p(m+.35,d1-.4,hr+.15),CO);falda(p(W+.6,d2-.4,hb-.15),p(W+.6,.9,hb-.15),p(m,.9,hl+.1),p(m,d2-.4,hl+.1),CO);
  const fin=(a,h0,h1,w=.45)=>{r(a-w-.12,a+w+.12,h0-.12,h1+.12,CE,.04);r(a-w,a+w,h0,h1,FI,.07)};
  fin(1.5,3.2,4.4,.5);r(.35,.95,3.15,4.45,VE,.09);fin(1.5,5.25,5.9);fin(5.1,5.1,5.6,.4);fin(5.1,3.5,4.2,.4);r(4.7,5.5,3.5,4.2,c(.2,.5,.5,1),.09);fin(1.6,.35,1,.45);
  // porta al piano rialzato, balcone in ferro e scala
  r(7.05,8.35,2.4,4.7,BI,.03);r(7.25,8.15,2.4,4.5,LE,.06);r(7.62,8.05,2.55,4.4,FI,.08);r(7.5,7.75,5.15,5.55,SC,.05);fin(10.1,3.2,4.1,.33);
  const bo=(a0,a1,b0,b1,h0,h1,col)=>F.blocco(x(a1),x(a0),G+h0,G+h1,b0,b1,col);bo(6.7,9.7,0,1.5,2.22,2.4,CE);r(7,8.1,-.6,2.1,SC,.06);bo(8.3,9.7,0,1.4,-1.5,2.22,CE);
  for(const h of[2.5,3.3]){bo(6.7,9.7,1.44,1.48,h,h+.04,VE);bo(6.7,6.74,0,1.48,h,h+.04,VE)}for(let a=6.72;a<9.7;a+=.15)bo(a-.012,a+.012,1.45,1.475,2.4,3.3,VE);for(let b=.1;b<1.4;b+=.15)bo(6.71,6.735,b-.012,b+.012,2.4,3.3,VE);
  const n=11;for(let k=0;k<n;k++){const a=9.7+k*.25,h=2.3*(1-(k+.5)/n);bo(a,a+.25,.1,1.4,-1.5,h,CE);bo(a+.1,a+.125,1.36,1.385,h,h+.9,VE)}{const u=F.P(x(9.7),G+3.3,1.37),v=F.P(x(9.7+n*.25),G+.95,1.37),k=q=>[q[0],q[1]+.05,q[2]];q4(u,v,k(v),k(u),{c:VE})}
  for(const[u,h0,h1,w]of[[2.7,2.7,3.95,.36],[2.8,.25,1.2,.3],[8.4,2.8,3.9,.3]]){E.r(u-w-.1,G+h1,u+w+.1,G+h1+.12,CE,.04);E.r(u-w,G+h0,u+w,G+h1,FI,.05);for(const q of[-.15,0,.15])E.r(u+q-.012,G+h0,u+q+.012,G+h1,SC,.07)}E.r(.55,G-1.5,1.35,G+1.35,CE,.04);E.r(.63,G-1.5,1.27,G+1.27,LE,.06);
  // rampa con ringhiera dal prato al balcone, lampione in facciata, siepe rossiccia
  {const n=6;for(let k=0;k<n;k++){const a=2.6+k*.68,h=.35+k*.33;bo(a,a+.69,.1,1.3,-1.5,h,PS);bo(a,a+.69,1.28,1.31,h+.85,h+.89,VE);for(let u=.05;u<.68;u+=.22)bo(a+u,a+u+.02,1.28,1.3,h,h+.87,VE)}}
  r(6.02,6.1,6.6,8.3,GD0,.12);for(let k=0;k<6;k++){const o=.1+k*.28,h=8.2+.42*Math.sin(k/5*1.5);F.blocco(x(6.1),x(6.02),G+h,G+h+.13,o,o+.3,GD0)}F.blocco(x(6.25),x(5.87),G+8.55,G+8.66,1.55,2.2,GD0);
  for(const[a,b,k]of[[1.3,3.7,1.35],[2.7,3.8,1.5],[4,3.6,1.45]])chioma(...Q(a,b),1.75,k,[[-.2,.9],[.4,1],[.8,.8],[1,.4],[1.02,.02]],c(.5,.36,.24,1),0);
  bo(7.4,8,-1.7,-1.1,5.6,8,MA);bo(7.3,8.1,-1.8,-1,8,8.12,CO)}
 // casa rossa con terrazza: piano terra intonacato, parapetto, ringhiera bianca, tettoia di legno sulla parte verso la casa
 {const f=1.65,h=2.8,b0=-9.2,b1=-5.8,P=[Q(-4.8,-4.9),Q(-4.8,b0),Q(m,b0),Q(0,b1),Q(0,-4.9)],WO=c(.43,.26,.16,1),GD=c(.2,.17,.17,1);
  muro(P[0],P[1],G+h,RO);muro(P[4],P[0],G+h,RO);const N=telaio(P[1],P[2]),u=a=>a+4.8;N.r(0,G-3,u(3.5),G+h,RO);N.r(u(3.5),G-3,N.l,G+f,RO);
  q4(p(-4.8,-4.9,f),p(0,-4.9,f),p(0,b0,f),p(-4.8,b0,f),up(CE));q4(p(0,b1,f),p(m,b1,f),p(m,b0,f),p(0,b0,f),up(CE));
  for(const[a,b,l]of[[P[4],P[0]],[P[0],P[1]],[P[1],P[2],u(3.5)]]){const M=telaio(a,b);M.blocco(0,l||M.l,G+f,G+h,-.25,0,RO);M.blocco(-.04,(l||M.l)+.04,G+h,G+h+.07,-.3,.05,GD)}
  // gronda lunga, tettuccio sopra la porta, pluviali, macchie scure
  N.blocco(0,N.l,G+f-.1,G+f+.04,0,.32,GD);q4(N.P(u(1.6),G+f,0),N.P(N.l+.4,G+f,0),N.P(N.l+.4,G+f-.18,.75),N.P(u(1.6),G+f-.18,.75),{c:GD,up:1});N.r(0,G+f-.35,u(1.8),G+f-.1,c(.7,.68,.64,1),.02);for(const a of[3.1,-4.3])N.blocco(u(a)-.05,u(a)+.05,G-1.5,G+f-.1,.03,.13,GD);N.r(u(-3.4),G-.9,u(-2.9),G+f-.4,c(.45,.24,.2,1),.015);
  N.r(u(3.35),G-1.6,u(4.4),G+1.2,GD,.04);for(const[a,k0,k1,w]of[[3.63,-1.6,-.05,BI],[4.13,-1.6,-.05,BI],[4.13,.02,1.12,CE],[3.63,.02,1.12,FI]])N.r(u(a)-.22,G+k0,u(a)+.22,G+k1,w,.07);
  for(const[a,w,k]of[[2.05,.24,.05],[0,.34,0]]){N.r(u(a)-w-.1,G+k-.1,u(a)+w+.1,G+1.25,WO,.05);N.r(u(a)-w,G+k,u(a)+w,G+1.15,FI,.08);N.blocco(u(a)-w-.2,u(a)+w+.2,G+k-.16,G+k-.1,0,.16,CE)}
  for(const k of[.12,1.02])N.blocco(u(3.5),N.l,G+f+k,G+f+k+.05,-.1,-.05,BI);for(let a=3.6;a<m;a+=.16)N.blocco(u(a)-.014,u(a)+.014,G+f+.12,G+f+1.05,-.09,-.06,BI);
  for(const a of[5.7,3.4,.6])for(const b of[b0+.15,b1-.15]){const M=telaio(Q(a-.11,b),Q(a+.11,b));M.blocco(0,.22,G+f,G+(b<-7?4.3:4.95),-.11,.11,WO)}falda(p(0,b0-.7,4.2),p(m+.2,b0-.7,4.2),p(m+.2,b1+.1,5.1),p(0,b1+.1,5.1),CR,WO);
  for(let a=.4;a<m;a+=.75)q4(p(a,b0-.6,4),p(a,b1,4.86),p(a,b1,4.72),p(a,b0-.6,3.86),{c:WO});}
 // barbecue in mattoni a due archi, con tettuccio in coppi e comignolo
 {const M=telaio(Q(-7.7,-7.2),Q(-5.9,-7.2)),y=quota(...Q(-6.8,-7.8)),l=M.l,arco=(h0,hi,w,col,o)=>{const L=[[l/2-w,h0],[l/2+w,h0]];for(let k=0;k<=8;k++)L.push([l/2+w*Math.cos(k/8*Math.PI),hi+w*.9*Math.sin(k/8*Math.PI)]);M.piatto(L,col,o)};M.blocco(0,l,y-.5,y+1.1,-1.2,0,MA);M.blocco(-.1,l+.1,y+1.1,y+1.22,-1.28,.14,c(.72,.42,.3,1));M.blocco(.04,l-.04,y+1.22,y+2.25,-1.15,-.04,c(.76,.55,.43,3));M.piatto([[.04,y+2.25],[l-.04,y+2.25],[l/2,y+2.75]],MA,-.04);M.piatto([[.04,y+2.25],[l-.04,y+2.25],[l/2,y+2.75]],MA,-1.15);
  arco(y+1.22,y+1.75,.72,c(.7,.4,.28,1),.01);arco(y+1.24,y+1.72,.56,SC,.03);arco(y,y+.55,.42,c(.7,.4,.28,1),.02);arco(y,y+.52,.3,SC,.04);
  for(const e of[0,1]){const x=e?l+.35:-.35;falda(M.P(x,y+2.15,.35),M.P(x,y+2.15,-1.45),M.P(l/2,y+2.85,-1.45),M.P(l/2,y+2.85,.35),CO)}M.blocco(l/2-.26,l/2+.26,y+2.5,y+3.2,-.85,-.35,MA);M.blocco(l/2-.36,l/2+.36,y+3.2,y+3.3,-.95,-.25,CO)}
 // muro a ovest della casa in sasso: intonaco bianco scrostato; bussola di legno e vetro nell'angolo con la casa rossa
 {const O=telaio(Q(0,0),Q(0,-5.8)),SA=c(.66,.61,.5,3);O.r(0,G-2.5,O.l,G+.55,SA,.02);for(const[u,h,w,k]of[[1.1,1.1,.75,.62],[2.5,1.35,.8,.55],[1.9,2.45,.55,.4],[3,3.45,.65,.3],[3.4,4.75,.4,.15],[.5,3.6,.3,.5]])O.piatto([0,1,2,3,4,5,6].map(j=>{const g=j/7*6.28319,q=.8+.25*Math.sin(j*2.6+u*5);return[u+w*q*Math.cos(g),G+h+k*q*Math.sin(g)]}),SA,.025);
  for(const[u,w]of[[4.3,.4],[1.5,.5]]){O.r(u-w-.12,G+5,u+w+.12,G+5.12,CE,.05);O.r(u-w,G+5.12,u+w,G+5.6,FI,.05);for(const q of[-.33,0,.33])O.r(u+q*w*1.4-.015,G+5.12,u+q*w*1.4+.015,G+5.6,SC,.07)}O.r(3.88,G+3,4.72,G+4.25,VE,.06);for(let h=3.08;h<4.2;h+=.13)O.r(3.94,G+h,4.66,G+h+.03,c(.2,.34,.31,1),.075);O.blocco(3.8,4.8,G+2.9,G+3,0,.12,BI);
  const WL=c(.6,.33,.15,1),y=G-.05,D=telaio(Q(0,-3.3),Q(-2.3,-3.3)),W2=telaio(Q(-2.3,-4.9),Q(-2.3,-3.3));for(const M of[D,W2]){M.r(0,y-2,M.l,y+2.45,WL,0);M.r(.14,y+.08,M.l-.14,y+2.25,FI,.03);M.r(M.l/2-.03,y+.08,M.l/2+.03,y+2.25,WL,.05)}falda(p(-2.6,-3,2.4),p(.05,-3,2.4),p(.05,-4.9,2.9),p(-2.6,-4.9,2.9),CO);
  const V=telaio(Q(-4.8,-4.9),Q(-4.8,-9.2));V.r(1.6,G+.5,2.7,G+2,CE,.04);V.r(1.65,G+.55,2.65,G+1.95,c(.82,.81,.74,1),.06);V.r(2.14,G+.55,2.16,G+1.95,SC,.08);for(const h of[.75,1.75])for(const u of[1.65,2.35])V.r(u,G+h,u+.3,G+h+.05,SC,.08)}
 // due edifici rettangolari: angoli a, b sul fronte e d, e dietro; colmo alla frazione f
 const L=(a,b,f)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],P3=(q,y)=>[q[0],y,q[1]],via=(q,o,d)=>{const l=Math.hypot(q[0]-o[0],q[1]-o[1]);return[q[0]+(q[0]-o[0])/l*d,q[1]+(q[1]-o[1])/l*d]};
 const sp=M=>({l:M.l,P:(u,h,o)=>M.P(M.l-u,h,o),r:(a,h0,b,h1,...k)=>M.r(M.l-b,h0,M.l-a,h1,...k),blocco:(a,b,...k)=>M.blocco(M.l-b,M.l-a,...k),piatto:(L,...k)=>M.piatto(L.map(q=>[M.l-q[0],q[1]]),...k)});
 const tetto=(a,b,d,e,f,h,hc,h2,c1,c2)=>{const r0=L(a,e,f),r1=L(b,d,f),R0=via(r0,r1,.35),R1=via(r1,r0,.35),x=(q,s,l)=>via(via(q,s,.4),l,.35);falda(P3(x(a,e,b),h),P3(x(b,d,a),h),P3(R1,hc),P3(R0,hc),c1);falda(P3(x(e,a,d),h2),P3(x(d,b,e),h2),P3(R1,hc),P3(R0,hc),c2)};
 // fabbricato in sasso a nord-est, tetto rifatto
 {const a=[5121.1,22618.8],b=[5129.8,22629.3],d=[5134.9,22625.2],e=[5126.2,22614.7],g=quota(...L(a,b,.6)),h=g+3.7,k=g+5.1;const M=sp(muro(b,a,h,PS));for(const[x,y]of[[b,d],[e,a]]){const T=sp(muro(y,x,h,PS));T.piatto([[0,h],[T.l,h],[T.l/2,k]],PS,0);if(x==e){T.r(.1,g-.6,T.l-.1,h,BI,.04);T.piatto([[.1,h],[T.l-.1,h],[T.l/2,k-.1]],BI,.04)}T.r(.02,h-.12,T.l-.02,h+.04,SC,x==b?.12:.1);if(x==b){for(const[u,w,k0,k1]of[[2.5,.27,-.5,.35],[4.3,.36,-.9,.75]]){T.r(u-w-.12,g+k1,u+w+.25,g+k1+.13,c(.62,.55,.45,1),.05);T.r(u-w,g+k0,u+w,g+k1,LE,.05)}T.r(T.l/2-.15,k-1,T.l/2+.15,k-.75,FI,.03)}else{T.r(T.l/2-.2,h+.35,T.l/2+.2,h+.85,FI,.07);T.r(3.9,g-.2,5,g+.85,CE,.06);T.r(4,g-.1,4.9,g+.75,FI,.08);T.r(.6,g+1.25,T.l-.1,g+1.35,SC,.1);T.r(.1,g-1,.2,h,SC,.1)}}
  // fronte verso la casa in sasso: finestre con cornice bianca e scuri celesti, porta
  const u=M.l,CL=c(.72,.8,.88,1);for(const v of[2.5,5.1,u-3.1]){const w=v>8?.5:.4;M.r(v-w-.17,g+.75,v+w+.17,g+2.45,BI,.04);M.r(v-w,g+.95,v+w,g+2.3,FI,.07);for(const q of[-1,1])M.r(v+q*(w+.36)-.24,g+.9,v+q*(w+.36)+.24,g+2.35,CL,.1);M.r(v-.02,g+.95,v+.02,g+2.3,BI,.09)}M.r(7.75,g-1,9.05,g+2.55,BI,.04);M.r(7.95,g-1,8.85,g+2.35,LE,.07);
  // retro bianco a due piani: scuri, porta con pensilina, contrafforte, marciapiede
  {const R=sp(telaio(e,d)),l=R.l;R.r(0,g-2.5,l,h,BI,.04);for(const[v,k]of[[l-1.9,1],[l-5.6,0],[l-8,0],[l-10.8,0]].map(q=>[l-q[0],q[1]])){R.r(v-.42,g+1.85,v+.42,g+3.15,CE,.06);R.r(v-.33,g+1.95,v+.33,g+3.05,FI,.08);R.r(v-(k?.95:.62),g+1.95,v-.36,g+3.05,k?BI:c(.55,.58,.58,1),.12)}
   R.blocco(3,3.6,g-2,g+1.45,0,.3,BI);R.blocco(2.94,3.66,g+1.45,g+1.52,0,.36,MA);R.r(4.3,g-1.2,5.2,g+1.25,LE,.07);q4(R.P(3.95,g+1.75,.04),R.P(5.6,g+1.75,.04),R.P(5.6,g+1.45,1),R.P(3.95,g+1.45,1),up(CE));R.r(6.2,g-1.2,6.9,g+1.2,VE,.08);R.r(8,g-1.2,8.8,g+1.15,c(.45,.47,.47,1),.07);R.r(10.7,g-.4,11.5,g+.9,c(.45,.47,.47,1),.07);R.blocco(9.4,9.5,g+1.2,g+1.3,0,.6,SC);R.blocco(2,12.5,g-1.5,g-.42,.05,1.5,c(.5,.5,.46,1))}
  tetto(a,b,d,e,.5,h-.1,k+.1,h-.1,CR,c(.86,.54,.38,4));const K=telaio([5124.2,22622.4],[5125,22622.4]);K.blocco(.2,.38,h,k+1.5,-.09,.09,CE);
  // piazzola di cemento verso il prato
  const z=[[5117,22622.2],[5120.4,22619.6],[5124.6,22624.7],[5122.6,22625.6]],o=q=>[q[0],quota(...q)+.12,q[1]];q4(...z.map(o),up(c(.57,.56,.49,1)))}
 // tettoia a pilastri di blocchi, aperta verso la strada
{const a=[5128.6,22636.4],b=[5136.4,22647],d=[5141.4,22643.2],e=[5135.6,22631.4],g=quota(...L(a,b,.5)),h=g+3.1,BC=c(.86,.83,.76,3),LG=c(.45,.33,.22,1),W=telaio(a,b),fo=(T,w,k0,k1)=>{let u=0;for(const[x,y]of w){T.r(u,g-2.5,x,h,BC);T.r(x,g-2.5,y,g+k0,BC);T.r(x,g+k1,y,h,BC);u=y}T.r(u,g-2.5,T.l,h,BC)};
  // pilastri sul fronte e a metà, trave di gronda
  for(const f of[0,.25,.5,.75,.965])for(const k of f>.7?[0]:[0,1]){const M=telaio(L(L(a,b,f),L(e,d,f),k*.42),L(L(a,b,f+.03),L(e,d,f+.03),k*.42));M.blocco(0,.45,g-1.5,h+(k?.6:0),0,.45,BC)}W.blocco(0,W.l,h-.05,h+.12,.1,.35,LE);
  // testata nord con la finestra murata a mattoni, testata sud e retro con tre aperture alte
  {const T=sp(telaio(a,e));T.r(0,g-2.5,T.l-1.6,h,BC);T.piatto([[0,h],[T.l,h],[T.l*.64,h+.7]],BC,0);for(const o of[.05,-.05])T.r(3.9,g+1,5.1,g+2.4,c(.72,.4,.26,3),o);T.r(0,g-2.5,T.l-1.6,g-.35,PS,.03)}
  {const T=sp(telaio(d,b));T.r(0,g-2.5,T.l,h,BC);T.piatto([[0,h],[T.l,h],[T.l*.36,h+.7]],BC,0)}
  {const T=sp(telaio(e,d)),n=T.l;fo(T,[[1.3,3.1],[5,7.2],[9.3,11.9]],1.3,2.45);for(const[x,y]of[[1.3,3.1],[5,7.2],[9.3,11.9]])T.r(x-.2,g+2.45,y+.2,g+2.62,c(.66,.36,.3,1),.03);T.r(0,g-2.5,n,g-.2,PS,.03);for(const u of[4.2,8.4])T.r(u,g-.2,u+.45,h,c(.66,.65,.62,3),.02)
   // pollaio basso addossato, con porticina, recinto e galline
   const y=g-.75;T.blocco(.2,3.4,y-1,y+1.95,0,2.6,BC);q4(T.P(-.1,y+2.2,0),T.P(3.7,y+2.2,0),T.P(3.7,y+1.98,2.9),T.P(-.1,y+1.98,2.9),up(CE));T.r(.5,y-.5,1.5,y+1.7,LG,2.63);T.r(.6,y+.8,1.4,y+1.6,SC,2.66);
   const rete=(p,q)=>{const M=telaio(p,q),k=Math.max(1,Math.round(M.l/2)),z0=quota(...p),z1=quota(...q);for(let i=0;i<=k;i++){const u=M.l*i/k,z=z0+(z1-z0)*i/k;M.blocco(u,u+.06,z-.4,z+1.35,-.03,.03,VE)}for(const v of[.15,.5,.9,1.3])q4(M.P(0,z0+v,0),M.P(M.l,z1+v,0),M.P(M.l,z1+v+.025,0),M.P(0,z0+v+.025,0),{c:c(.42,.5,.42,1)})},V=(u,o)=>{const q=T.P(u,0,o);return[q[0],q[2]]};rete(V(3.4,2.6),V(3.4,8));rete(V(3.4,8),V(-5,8));rete(V(-5,8),V(-5,0));rete(V(-5,0),V(0,0));
   for(const[u,o,k]of[[1.2,4.6,0],[2.1,5.6,1],[-.6,5,2],[-1.6,3.7,0],[.4,6.6,1],[-2.8,6,2],[2.6,6.9,0]]){const q=V(u,o),z=quota(...q),M=telaio(q,[q[0]+Math.cos(u*3),q[1]+Math.sin(u*3)]),w=[c(.7,.4,.18,1),c(.3,.2,.15,1),c(.85,.8,.7,1)][k];M.blocco(-.17,.15,z+.12,z+.36,-.1,.1,w);M.blocco(.1,.2,z+.3,z+.52,-.05,.05,w);M.blocco(.11,.19,z+.52,z+.58,-.02,.02,c(.8,.12,.1,1));M.blocco(-.28,-.14,z+.28,z+.48,-.03,.03,w);M.blocco(-.03,.03,z-.05,z+.13,-.05,.05,c(.8,.6,.25,1))}}
  // cassette blu, catasta di legna e rotopressa rossa
  const I=(f,k)=>L(L(a,b,f),L(e,d,f),k),bl=(f,k,w,o,h0,h1,col)=>{const q=I(f,k),M=telaio(q,I(f+.1,k)),y=quota(...q);M.blocco(0,w,y+h0,y+h1,-o,o,col)};bl(.05,.12,2,.3,.75,1.25,BL);for(let k=0;k<6;k++)bl(.05+k*.025,.12,.03,.32,.75,1.27,c(.2,.38,.75,1));bl(.05,.12,2.1,.12,-.3,.7,LG);
  for(let k=0;k<4;k++)bl(.27+k*.012,.55,2-k*.3,1.1-k*.25,k*.28-.1,k*.28+.2,c(.62,.46,.28,1));
  const RR=c(.78,.3,.16,1);bl(.79,.3,1.9,1.2,.5,1.6,c(.78,.68,.5,1));bl(.8,.32,1.7,.95,1.6,2.35,RR);bl(.8,.12,1.7,.12,.35,1.1,RR);for(const f of[.785,.915])bl(f,.34,.22,.42,-.05,.75,c(.13,.13,.14,1));
  tetto(a,b,d,e,.36,h,h+.85,h-.1,GF,c(.72,.5,.38,4))}
}
/* ---------- castello di Case Bruciate: pianta dalle foto aeree, altezze dal modello delle superfici del 2008, fronte nord e lato strada dalle foto; cortile e fianchi non visibili stimati ---------- */
// CB(a,b): metri lungo il fronte nord verso est, e dal fronte verso il cortile
const CB=(a,b)=>[13563+.904*a-.427*b,8911.2+.427*a+.904*b];
// edifici già presenti nei dati e sostituiti dal modello: castello, torre rotonda, silo, fienile, rimessa
const cbQui=(x,z)=>[[13567.4,8941],[13558.9,8907],[13558,8878],[13544.4,8956.6],[13531.1,8961]].some(q=>Math.hypot(x-q[0],z-q[1])<5);
function caseBruciate(tri){
 const PT=[.76,.66,6.51],BI=[.86,.82,2.72],CO=[.6,.45,8.35],MT=[.68,.47,6.33],GI=[.86,.74,2.5],GR=[.66,.62,2.55],TS1=[.66,.56,6.43],K=corpi(tri,PT,PT,CO),{c,MA,SC,FI,VE,FE,q4,giu,telaio,tonda,p,lerp,fuori,muro,fin,ala,comignolo}=K,{ala:alaB}=corpi(tri,BI,BI,CO),{ala:alaM}=corpi(tri,MT,MT,CO),{chioma,TO,AB,SF}=alberi(tri);
 const G=quota(...CB(14,-1)),PE=c(.23,.15,.13,1),LE=c(.33,.22,.17,1),BM=c(.42,.13,.1,1),CX=(L,...h)=>L.map((q,i)=>p(q,h[i%h.length]));
 // arco a tutto sesto largo 2w, imposta a hi
 const arco=(M,u,h0,hi,w,col,o)=>{const L=[[u-w,h0],[u+w,h0]];for(let k=0;k<=10;k++){const g=k/10*Math.PI;L.push([u+w*Math.cos(g),hi+w*Math.sin(g)])}M.piatto(L,col,o)};
 // corpo a una falda: Q in senso orario da nord-ovest, H quota della gronda a ogni spigolo
 const falda=(Q,H,col,sp=.35)=>{const v=lerp(lerp(Q[0],Q[2],.5),lerp(Q[1],Q[3],.5),.5),M=Q.map((a,k)=>{const b=Q[(k+1)%4],R=telaio(a,b);R.piatto([[0,giu(a,b)],[R.l,giu(a,b)],[R.l,H[(k+1)%4]],[0,H[k]]],col,0);return R}),e=Q.map((q,k)=>p(fuori(q,v,sp),H[k]+.05));
  q4(...e,{c:CO,up:1});e.forEach((a,k)=>{const b=e[(k+1)%4];q4([a[0],a[1]-.16,a[2]],[b[0],b[1]-.16,b[2]],b,a,{c:SC})});return M};
 const persiana=(M,u,h,w,k)=>{M.r(u-w-.1,h-.12,u+w+.1,h,MA,.05);M.r(u-w,h,u+w,h+k,PE,.07);M.r(u-.02,h,u+.02,h+k,SC,.09)};
 // corpo principale: 33 metri di fronte in pietra, colmo più vicino al fronte, padiglione verso est
 {const[N,S]=ala(CB(-1.8,.5),CB(35.5,.5),CB(35.5,16.6),CB(-1.8,16.6),G+11.8,G+10.9,G+15,.4,.4,8.4),x=a=>a+1.8;
  for(const a of[8.8,15.5,19.7,26])N.r(x(a)-.42,G+10.4,x(a)+.42,G+11.3,FI,.05);
  for(const a of[2.8,8.8,12.2,15.4,20.3])persiana(N,x(a),G+6.5,.55,2.3);for(const a of[26,30.1])persiana(N,x(a),G+7.3,.5,1.4);
  N.r(x(19.6)-.42,G+2.6,x(19.6)+.42,G+3.9,FI,.05);N.r(x(9.2)-.42,G+2.5,x(9.2)+.42,G+3.9,FI,.05);N.r(x(3.4)-.4,G+2.3,x(3.4)+.4,G+3.5,FI,.05);N.r(x(23.6)-.5,G-.6,x(23.6)+.5,G+1.9,PE,.05);
  // arco murato in mattoni, rappezzi e pluviali
  arco(N,x(16.4),G-.8,G+3.4,.85,MA,.04);arco(N,x(16.4),G-.8,G+3.4,.62,c(.6,.46,.35,3),.055);N.r(x(9.8),G+.2,x(14.6),G+5.2,c(.66,.57,.45,3),.03);N.r(x(18.8),G+8.9,x(19.8),G+9.6,c(.66,.42,.31,3),.03);
  for(const a of[-1.5,17.3,22.6])N.blocco(x(a)-.06,x(a)+.06,G-.4,G+11.6,.02,.14,LE);
  // verso il cortile: finestre e portone indicativi. S va da est a ovest
  for(const a of[4,8.5,13,17.5,22]){fin(S,35.5-a,G+7,.5,1.7);if(a!=13)fin(S,35.5-a,G+2,.5,1.7)}arco(S,22.5,G-.6,G+2.2,1.25,MA,.05);arco(S,22.5,G-.6,G+2.1,1.05,LE,.09);
  const E=telaio(CB(35.5,.5),CB(35.5,16.6));for(const u of[7.5,13.3]){fin(E,u,G+7,.45,1.5);fin(E,u,G+2.6,.45,1.4)}E.blocco(8.9,11.3,G+2.9,G+3.05,0,1.3,CO);E.r(9.5,G-.4,10.7,G+2.4,LE,.06);const O=telaio(CB(-1.8,16.6),CB(-1.8,.5));for(const u of[8,12.5]){fin(O,u,G+7,.45,1.6);fin(O,u,G+10.6,.35,.8)}
  // comignoli e abbaini
  for(const[a,b,h,k]of[[4.8,2,12.6,1.6],[2.8,6.8,14.8,1.3],[13.3,5.4,14.3,1.1],[17.1,6,14.6,1.2],[21.8,5.4,14.3,1.2],[2.7,12,12.8,1.5],[6.7,12,12.8,1.5],[24.8,8.6,14.2,1.2],[11.8,15.8,11.2,1]])comignolo(...CB(a,b),G+h,k);
  const T=telaio(CB(0,0),CB(1,0));for(const a of[11.2,18.9]){const y=G+13.35,b=10.7;T.blocco(a-.9,a+.9,y-1.6,y+.5,-b-1.2,-b+1.2,PT);q4(p(CB(a-1.15,b-1.5),y+1),p(CB(a+1.15,b-1.5),y+1),p(CB(a+1.15,b+1.6),y+.45),p(CB(a-1.15,b+1.6),y+.45),{c:CO,up:1});const M=telaio(CB(a+.9,b+1.2),CB(a-.9,b+1.2));M.r(.4,y-.5,1.4,y+.3,FI,.04)}}
 // torre quadrata a nord-est: merli a coda di rondine murati, due aperture sotto la gronda per lato, monofore
 {const h=G+15,Q=[CB(31,-.5),CB(37,-.5),CB(37,5.5),CB(31,5.5)],v=CB(34,2.5),SM=c(.86,.75,.58,3);
  Q.forEach((a,k)=>{const b=Q[(k+1)%4],M=muro(a,b,h,TS1,1),l=M.l;for(const u of[1.05,2.6,4.15])M.piatto([[u-.05,G+11.2],[u+.85,G+11.2],[u+.85,G+12.9],[u+.4,G+12.2],[u-.05,G+12.9]],SM,.03);
   for(const u of[l*.3,l*.7]){M.r(u-.72,h-1.75,u+.72,h-.3,MA,.04);M.r(u-.6,h-1.65,u+.6,h-.35,PE,.07)}
   if(k<2){const m=l*.53;for(const y of[8.9,5.5]){arco(M,m,G+y,G+y+1.4,.55,MA,.04);arco(M,m,G+y+.1,G+y+1.4,.42,FI,.07)}arco(M,m,G+.4,G+2.6,1,SM,.03);M.r(m-.55,G+1.2,m+.55,G+2.7,FI,.06);for(let j=-2;j<3;j++)M.r(m+j*.2-.02,G+1.2,m+j*.2+.02,G+2.7,SC,.08)}
   M.blocco(-.12,l+.12,G+4.6,G+4.8,0,.14,SM);const e=q=>fuori(q,v,1.3);q4(p(e(a),h-.25),p(e(b),h-.25),p(e(b),h),p(e(a),h),{c:SC});tri(p(e(a),h),p(e(b),h),p(v,h+1.9),{c:CO,up:1})})}
 // torre rotonda a nord-ovest, con la base a scarpa e il breve raccordo al corpo principale
 {const x=13559.75,z=8907.65,r=2.95,n=24,v=(k,q)=>[x+q*Math.cos(k/n*6.28319),z+q*Math.sin(k/n*6.28319)];tonda(x,z,r,G+12.1,.35,1.45,false,TS1);
  for(let k=0;k<n;k++){const a=v(k,3.55),b=v(k+1,3.55);q4(p(a,giu(a)),p(b,giu(b)),p(v(k+1,r),G+2.4),p(v(k,r),G+2.4),{c:TS1})}
  const luce=(g,h,w,k)=>{const P=[x+r*Math.cos(g),z+r*Math.sin(g)],s=Math.sin(g),d=Math.cos(g),M=telaio([P[0]+s,P[1]-d],[P[0]-s,P[1]+d]);M.r(1-w-.1,h-.1,1+w+.1,h+k+.1,MA,.05);M.r(1-w,h,1+w,h+k,FI,.08)};
  for(const[g,h,w,k]of[[-.1,6.6,.42,1.7],[-.1,2.6,.38,1.2],[-.5,11.1,.22,.5],[1.1+Math.PI,6.6,.4,1.5],[3.6,11.1,.22,.5]])luce(g,G+h,w,k);
  falda([CB(-3.6,-1.6),CB(-.4,-.6),CB(-.6,1),CB(-2.6,2.4)],[G+11.1,G+11.1,G+11.3,G+11.3],PT,.15)}
 // corpo basso a ovest, con la loggia verso la corte agricola, e il suo annesso
 {const[S,N]=ala(CB(.2,24),CB(-13.6,24),CB(-13.6,11.8),CB(-2,11.8),G+7,G+7,G+9.6,.55,.55,7.4);N.r(4.4,G+3.6,9.6,G+6.6,SC,.05);for(const u of[4.4,7,9.6])N.blocco(u-.2,u+.2,G+3.4,G+6.8,0,.12,MA);N.r(10.2,G-.5,11.2,G+1.9,PE,.06);N.r(1.2,G+1.4,2.2,G+2.5,FI,.06);
  for(const u of[3,7,11]){fin(S,u,G+4.2,.45,1.4);fin(S,u,G+1.2,.45,1.4)}comignolo(...CB(-7.2,14.5),G+8.4,1.3);falda([CB(-18.4,11.9),CB(-13.6,11.9),CB(-13.6,15),CB(-18.4,15)],[G+5.2,G+6,G+6,G+5.2],PT)}
 // ala abitata verso sud: due tratti intonacati, poi il tratto giallo e la casetta sulla strada
 {const[E1,O1]=alaB(CB(35.5,16),CB(35.5,24),CB(26.2,24),CB(26.2,16),G+8.7,G+8.7,G+11.1,.57,.57),[E2,O2]=alaB(CB(35.5,24),CB(34.9,37),CB(26.2,37),CB(26.2,24),G+8.1,G+8.2,G+10.3,.57,.54,4.4);
  for(const[M,L]of[[E1,[2.5,5.8]],[O1,[2.2,5.5]],[E2,[2,5.2,8.2,11]],[O2,[2,5,8,11]]])for(const u of L)for(const h of[1.5,5.2]){M.r(u-.45,G+h,u+.45,G+h+1.5,FI,.05);for(const q of[-.68,.68])M.r(u+q-.22,G+h-.04,u+q+.22,G+h+1.54,LE,.08)}
  comignolo(...CB(27.5,19.5),G+9.6,1.5);comignolo(...CB(30.2,29),G+10.1,1.2);
  const A=falda([CB(26.2,37),CB(31.2,37),CB(31.6,49),CB(26.1,49)],[G+6.9,G+5.5,G+5.5,G+6.9],GI);for(const u of[2.5,6,9.5])for(const s of[1,3])fin(A[s],u,G+3.3,.42,1.3);A[1].r(4,G-.4,5,G+2,LE,.07);comignolo(...CB(28.2,45),G+6.4,1);
  const B=falda([CB(26.1,49),CB(32.4,49),CB(33,63.4),CB(25.8,63.4)],[G+4.5,G+3.7,G+3.7,G+4.5],GR);for(const u of[2.4,5.2]){B[2].r(u-.42,G+1.2,u+.42,G+2.9,FI,.05);for(let j=-2;j<3;j++)B[2].r(u+j*.16-.02,G+1.2,u+j*.16+.02,G+2.9,SC,.08)}for(const u of[3,7,11])fin(B[3],u,G+1.4,.42,1.3)}
 // granaio in mattoni sulla strada: zoccolo intonacato, lesene, tre archi ciechi sulla testata est
 {const a=[13569,8975.9],b=[13585.1,8981.4],d=[13582.6,8989.5],e=[13566,8983.4],[N,S]=alaM(a,b,d,e,G+6.4,G+6.4,G+8.4,.5),E=telaio(b,d),Z=c(.72,.68,.6,1),q=giu(b,d);
  for(const M of[S,E]){M.r(0,q,M.l,G+2.5,Z,.03);const n=M==S?6:3;for(let k=0;k<=n;k++){const u=Math.min(M.l-.25,Math.max(.25,k*M.l/n));M.blocco(u-.25,u+.25,q,G+(M==E&&k%n?7:6.2),0,.13,MT)}}
  for(let k=0;k<3;k++){const u=(k+.5)*E.l/3,h=G+(k==1?5.7:4.8);arco(E,u,G+2.7,h,1.12,MA,.035);arco(E,u,G+2.7,h,.95,c(.62,.42,.29,3),.05)}for(let k=0;k<6;k++)S.r((k+.5)*S.l/6-.9,G+2.7,(k+.5)*S.l/6+.9,G+5.9,c(.62,.42,.29,3),.03)}
 // fienile con le gelosie in mattoni: tre arcate traforate verso la strada
 {const a=[13553,8949.7],b=[13544.4,8969.5],d=[13535.8,8965.7],e=[13542.7,8945.8];alaM(a,b,d,e,G+6.5,G+6.5,G+8.9,.5);
  const gelosie=(M,W,h0)=>{for(const[u,w,hi]of W){arco(M,u,h0,hi,w,MT,.04);const s=.36;for(let i=0;i*s/2<=w;i++)for(const g of i?[-1,1]:[1])for(let y=h0+.25+i%2*s/2;y<hi+w;y+=s){const x=g*i*s/2;if(Math.abs(x)>w-.14||y>hi&&Math.hypot(x,y-hi)>w-.16)continue;M.piatto([[u+x-.12,y],[u+x,y-.12],[u+x+.12,y],[u+x,y+.12]],SC,.07)}}};
  for(const M of[telaio(b,d),telaio(e,a)]){const l=M.l,g=giu(M.P(0,0).filter((_,i)=>i!=1),M.P(l,0).filter((_,i)=>i!=1));gelosie(M,[[l*.19,1.05,G+5.1],[l*.5,1.2,G+6.3],[l*.81,1.05,G+5.1]],G+2.6);for(const f of[.03,.345,.655,.97])M.blocco(l*f-.25,l*f+.25,g,G+(f>.1&&f<.9?7.7:6.4),0,.14,MT);arco(M,l*.5,G-.6,G+1.5,1,MA,.05);arco(M,l*.5,G-.6,G+1.45,.82,SC,.08)}}
 // rimessa in sasso accanto al fienile, con la porta sulla strada
 falda([[13531.3,8955.8],[13535,8956.9],[13532.9,8965],[13527.9,8963.6]],[G+5,G+4.6,G+4.6,G+5],MT);
 {const F=falda([[13527.7,8963.4],[13533,8965],[13531.5,8970.4],[13526.1,8968.8]],[G+4.2,G+4.2,G+3.7,G+3.7],PT)[2];F.r(F.l/2-1,G-.4,F.l/2+1,G+2.9,MA,.04);F.r(F.l/2-.82,G-.4,F.l/2+.82,G+2.75,LE,.07);F.r(F.l/2-.03,G-.4,F.l/2+.03,G+2.2,SC,.09)}
 // muri in sasso lungo la strada, con la copertina in coppi, e cancelli
 const muretto=(L,h,cop=CO)=>{for(let k=1;k<L.length;k++){const M=telaio(L[k-1],L[k]),n=Math.ceil(M.l/4),y=j=>quota(...lerp(L[k-1],L[k],j/n));for(let j=0;j<n;j++){const u=j*M.l/n,w=(j+1)*M.l/n,a=y(j),b=y(j+1);for(const o of[-.2,.2]){q4(M.P(u,a-.8,o),M.P(w,b-.8,o),M.P(w,b+h,o),M.P(u,a+h,o),{c:PT});q4(M.P(u,a+h-.02,1.5*o),M.P(w,b+h-.02,1.5*o),M.P(w,b+h+.16,0),M.P(u,a+h+.16,0),{c:cop,up:1})}}}};
 const pilastro=(q,h,w,pigna)=>{const M=telaio([q[0]-w,q[1]],[q[0]+w,q[1]]),y=quota(...q);M.blocco(0,2*w,y-1,y+h,-w,w,MT);M.blocco(-.1,2*w+.1,y+h,y+h+.16,-w-.1,w+.1,PT);if(pigna)for(const[a,b,r,s]of[[.16,.45,.12,.26],[.45,.75,.26,.2],[.75,1,.2,.02]])for(let k=0;k<6;k++){const f=(k,r)=>[q[0]+r*Math.cos(k*1.0472),q[1]+r*Math.sin(k*1.0472)];q4(p(f(k,r),y+h+a),p(f(k+1,r),y+h+a),p(f(k+1,s),y+h+b),p(f(k,s),y+h+b),{c:PT})}};
 const cancello=(a,b,h)=>{const M=telaio(a,b),y=Math.max(quota(...a),quota(...b))+.1;for(let u=.3;u<M.l-.25;u+=.18)M.blocco(u-.018,u+.018,y,y+h+.25*Math.sin(u/M.l*Math.PI),-.018,.018,FE);for(const f of[.1,.45,.92])M.blocco(.25,M.l-.25,y+h*f,y+h*f+.05,-.025,.025,FE)};
 {const g1=[13548.9,8977.3],g2=[13553.6,8978.9],w1=[13556.2,8979.8],w2=[13557.3,8980.2],k1=[13519.4,8966.6],k2=[13517.1,8965.7];
  muretto([[13531.6,8970.5],[13540,8973.6],g1],2.1);muretto([g2,w1],2.1);muretto([w2,[13558.8,8980.7]],2.1);pilastro(g1,3,.35);pilastro(g2,3.2,.42);cancello(g1,g2,2.1);cancello(w1,w2,1.8);
  muretto([[13526,8969],k1],1.9,PT);muretto([k2,[13503.2,8960.2],[13497.6,8957.8]],1.9,PT);pilastro(k1,2.6,.32,1);pilastro(k2,2.6,.32,1);cancello(k1,k2,2.1)}
 // arco d'ingresso alla corte agricola, fra la cascina e la casa a sud
 {const a=[13510.5,8917.3],b=[13508.8,8921.2],M=telaio(b,a),l=M.l,y=quota(...lerp(a,b,.5)),R=1.55,hi=y+3.1;for(const[u,w]of[[0,l/2-R],[l/2+R,l]])M.blocco(u,w,y-1,hi,-.35,.35,MT);
  for(let k=0;k<12;k++){const f=k=>{const g=Math.PI*(1-k/12);return[l/2+R*Math.cos(g),hi+R*Math.sin(g)]},[u,h]=f(k),[w,j]=f(k+1);for(const o of[-.35,.35]){q4(M.P(u,h,o),M.P(w,j,o),M.P(w,y+5.6,o),M.P(u,y+5.6,o),{c:MT})}q4(M.P(u,h,-.35),M.P(w,j,-.35),M.P(w,j,.35),M.P(u,h,.35),{c:MA})}
  for(const[u,w]of[[0,l/2-R],[l/2+R,l]])M.blocco(u,w,hi,y+5.6,-.35,.35,MT);M.blocco(-.1,l+.1,y+5.6,y+5.75,-.5,.5,SC);for(const o of[-.6,.6])q4(M.P(-.1,y+5.75,o),M.P(l+.1,y+5.75,o),M.P(l+.1,y+6.05,0),M.P(-.1,y+6.05,0),{c:CO,up:1})}
 // silo in cemento con la corona rossa
 {const x=13558.9,z=8878.2,n=20,CE=c(.66,.64,.59,1),V=(k,r)=>[x+r*Math.cos(k/n*6.28319),z+r*Math.sin(k/n*6.28319)],y=quota(x,z);for(let k=0;k<n;k++){const an=(r,s,h0,h1,col)=>q4(p(V(k,r),h0),p(V(k+1,r),h0),p(V(k+1,s),h1),p(V(k,s),h1),{c:col});an(2.15,2.15,y-1,y+7.4,CE);an(2.3,2.3,y+7.3,y+8,k%2?BM:c(.75,.7,.66,1));an(2.32,2.32,y+7.85,y+8.05,BM);an(2.3,2.15,y+7.3,y+7.3,BM);tri(p(V(k,2.3),y+7.9),p(V(k+1,2.3),y+7.9),p([x,z],y+8),{c:c(.85,.84,.8,1),up:1})}const M=telaio([x+2.16,z-.4],[x+2.16,z+.4]);M.r(.15,y+5.4,.65,y+6.1,SC,.05)}
 // casetta nel prato, con la porta verde verso la strada
 {const L=(s,t)=>[13583.1+.943*s-.333*t,8901.6+.333*s+.943*t],y=quota(13583.1,8901.6)-G,[,]=alaB(L(1.7,1.5),L(-1.7,1.5),L(-1.7,-1.5),L(1.7,-1.5),G+y+2.6,G+y+2.6,G+y+3.3,.5),E=telaio(L(1.7,-1.5),L(1.7,1.5));E.r(0,G+y-1,E.l,G+y+.45,MT,.03);E.r(.95,G+y-.2,2.05,G+y+2.2,VE,.06);for(const t of[-1.3,1.3]){const M=telaio(L(-3,t),L(-2.6,t));M.blocco(0,.4,G+y-1,G+y+4.6,-.2,.2,MT)}const T=telaio(L(-2.8,-1.5),L(-2.8,1.5));T.blocco(0,T.l,G+y+4.45,G+y+4.6,-.08,.08,LE)}
 // alberi: posizioni dalle foto aeree, altezze stimate
 {const V1=c(.27,.4,.17,1),V2=c(.36,.47,.2,1),V3=c(.13,.23,.15,1);for(const[x,z,h,r]of[[13555.5,8892.5,11.5,4.4],[13605,8925,14,3.8],[13602,8932.5,12,3.4],[13595.5,8957.5,8,2.6]])chioma(x,z,h,r,AB,V3);
  chioma(13576.4,8909.8,3.4,1.9,SF,V1,0);chioma(13547.8,8972.6,6.2,3.4,SF,V1,0);
  for(const[x,z,h,r]of[[13600.5,8916.5,12,3.9],[13588.3,8917.2,3.6,2],[13606,8938,9,3.8],[13609,8950,7,3],[13597.5,8941.5,3,1.5],[13594,8972,7,2.8],[13605,8964,6,2.4],[13589.5,8984.5,5,2.4],[13547.5,8939.5,6,3],[13557.5,8941,4,1.9],[13560,8952,7,2.6],[13558.5,8965.5,6,2.8],[13553.5,8958,4,1.8],[13566,8891,3.5,1.6],[13572,8893.5,3.5,1.6],[13578,8896,3.2,1.5],[13571,8885.5,3.4,1.5],[13578,8888.5,3.4,1.5],[13585,8891.5,3.4,1.5],[13512.5,8943.5,6,2.7],[13509.5,8954,5.5,2.4],[13523,8945.5,6,2.6],[13521,8960.5,6,2.6],[13508.5,8960,5,2.2]])chioma(x,z,h,r,TO,z%3<1?V2:V1)}
}
/* ---------- antica chiesa di Sant'Andrea, sopra il lago di Mignano: pianta dalle foto aeree regionali, aspetto da foto pubbliche; altezze stimate dalle proporzioni ---------- */
// SA(s,t): s = metri lungo la facciata da sinistra a destra, t = metri dalla facciata verso il presbiterio (nord-ovest)
const SA=(s,t)=>[12625+.839*s-.545*t,24954.7-.545*s-.839*t];
function santAndrea(tri){
 const{c,SC,FE,MA,q4,telaio}=arnesi(tri),{chioma,TO,AB}=alberi(tri),G=Math.max(...[[1,1],[6,1],[3.5,7],[1,13],[6,13]].map(q=>quota(...SA(...q))))+.05,B=-3.5;
 const PT=c(.7,.61,.47,3),PC=c(.76,.69,.55,3),PG=c(.56,.51,.43,3),LA=c(.36,.35,.35,3),PV=c(.4,.39,.4,3),IN=c(.8,.75,.66,1),IG=c(.68,.64,.57,1),MT=c(.76,.54,.4,3),AR=c(.8,.74,.62,1),RU=c(.4,.22,.16,1),LE=c(.27,.17,.13,1),LG=c(.5,.44,.37,1),CE=c(.74,.7,.62,1),TC=c(.68,.36,.24,1);
 const p=(s,t,h)=>{const q=SA(s,t);return[q[0],G+h,q[1]]},F=telaio(SA(0,0),SA(1,0)),L=telaio(SA(0,0),SA(0,1));
 const box=(s0,s1,t0,t1,h0,h1,col)=>F.blocco(s0,s1,G+h0,G+h1,t0,t1,col);
 // muro fra le profondità o0 e o1 di un telaio, con profilo inferiore e superiore liberi
 const muro=(M,U,o0,o1,sotto,sopra,col,luci)=>{const P=(u,h,o)=>M.P(u,G+h,o),N=M.n,I=N.map(v=>-v);
  for(let k=1;k<U.length;k++){const u=U[k-1],v=U[k],e=(v-u)*.002,a=sotto(u+e),b=sotto(v-e),d=sopra(u+e),f=sopra(v-e);
   for(const[o,n]of[[o1,N],[o0,I]])q4(P(u,a,o),P(v,b,o),P(v,f,o),P(u,d,o),{c:col,n,...luci?{y:G+luci,se:.2}:{}});
   q4(P(u,d,o0),P(v,f,o0),P(v,f,o1),P(u,d,o1),{c:col,up:1});if(a>B+.1||b>B+.1)q4(P(u,a,o0),P(v,b,o0),P(v,b,o1),P(u,a,o1),{c:col});
   const w=U[k+1];if(w!=null){const g=sopra(v+(w-v)*.002);if(Math.abs(g-f)>.05)q4(P(v,f,o0),P(v,f,o1),P(v,g,o1),P(v,g,o0),{c:col})}}
  for(const u of[U[0],U[U.length-1]]){const m=u==U[0]?1e-3:-1e-3;q4(P(u,sotto(u+m),o0),P(u,sotto(u+m),o1),P(u,sopra(u+m),o1),P(u,sopra(u+m),o0),{c:col})}};
 const passi=(a,b,n)=>Array.from({length:n+1},(_,k)=>a+(b-a)*k/n),giro=(u,r,n=16)=>Array.from({length:n+1},(_,k)=>u-r*Math.cos(k/n*Math.PI)),terra=()=>B,k=h=>()=>h;
 const volta=(u,r,hi)=>x=>Math.abs(x-u)<r?hi+Math.sqrt(r*r-(x-u)**2):B;
 const rotto=(h,q=.16)=>x=>h+q*Math.sin(x*7.3)+q*.7*Math.sin(x*15.1+1),capanna=(m,h,f)=>x=>h-Math.abs(x-m)*f;
 // ghiera dell'arco sulla faccia alla profondità o, verso w
 const ghiera=(M,u,r,hi,sp,o,w,col,n=16)=>{for(let j=0;j<n;j++){const f=(j,r)=>M.P(u-r*Math.cos(j/n*Math.PI),G+hi+r*Math.sin(j/n*Math.PI),o);q4(f(j,r),f(j+1,r),f(j+1,r+sp),f(j,r+sp),{c:j%2?col:[col[0]*.93,col[1]*.93,2*Math.floor(col[2]/2)+(col[2]%2)*.93],n:M.n.map(v=>v*w)})}};
 // lastre di copertura lungo il profilo di un muro
 const lastre=(M,U,o0,o1,h)=>muro(M,U,o0-.12,o1+.12,x=>h(x)-.01,x=>h(x)+.1,LA);
 const fusto=(s,t,r0,r1,h0,h1,col,n=10)=>{const V=(j,r,h)=>p(s+r*Math.cos(j/n*6.28319),t+r*Math.sin(j/n*6.28319),h);for(let j=0;j<n;j++)q4(V(j,r0,h0),V(j,r1,h1),V(j+1,r1,h1),V(j+1,r0,h0),{c:col})};
 const piano=(s0,s1,t0,t1,h,col)=>q4(p(s0,t0,h),p(s1,t0,h),p(s1,t1,h),p(s0,t1,h),{c:col,up:1});
 // pavimento della navata in lastre scure, con le due fasce chiare e i gradini del portale
 box(.3,7,.3,14.3,B,0,PV);for(const s of[2.3,5])piano(s-.09,s+.09,.8,13.9,.012,PG);for(const t of[3.6,9.6])piano(.6,6.7,t-.06,t+.06,.012,MT);box(2.3,4.6,-.45,.3,B,-.1,PC);box(2.2,4.7,-.9,-.45,B,-.28,PC);
 // facciata: a sinistra tronca, a destra la rovina sale in diagonale fino allo spigolo
 muro(F,[0,...passi(.02,2.45,5)],0,.6,terra,k(2.35),PC);box(-.08,2.5,-.08,.68,2.35,2.47,PG);
 muro(F,passi(4.45,7.3,14),0,.6,terra,x=>x>6.35?5:rotto(2.45+Math.max(0,x-4.65)*1.5,.13)(x),PC);box(6.35,7.38,-.08,.68,5,5.12,LA);muro(F,passi(7.3,10,8),0,.5,terra,rotto(1.05,.07),PC);
 // portale: basi con la rosetta, semicolonne a rocchi, capitelli
 for(const s of[2.45,4.45]){const v=s<3?1:-1,x=s-v*.08;box(x-.24,x+.24,-.14,.42,-.4,.62,AR);for(let j=0;j<4;j++){const g=j*.7854;q4(...[[.17,g-.16],[.17,g+.16],[-.17,g-.16],[-.17,g+.16]].map(([r,a])=>p(x+r*Math.cos(a),-.15,.3+r*Math.sin(a))),{c:c(.62,.56,.46,1)})}
  for(const[h0,h1,r]of[[.62,1.05,.16],[1.05,1.62,.175],[1.62,2.02,.165]])fusto(x+v*.05,-.02,r,r,h0,h1,AR);box(x-.17,x+.17,.05,.55,.62,2.02,AR);fusto(x+v*.05,-.02,.16,.29,2.02,2.2,AR,4);box(x-.27,x+.27,-.22,.5,2.18,2.5,AR)}
 // fianco sinistro: alto con le lastre fino all'arcone, poi basso, e il moncone presso il presbiterio
 const FS=x=>x<1.3?2.4:x<6.3?5.1:x<12.5?rotto(2.7,.07)(x):rotto(3.1+Math.min(1.5,(x-12.5)*1.7),.16)(x);
 muro(L,[.6,1.3,...passi(1.31,6.3,6),...passi(6.31,12.5,16),...passi(12.6,14,7)],-.6,0,terra,FS,PT);lastre(L,[1.3,6.3],-.6,0,k(5.1));
 // fianco destro, alto, con la porta ad arco
 {const r=.95,a=x=>volta(3.1,r,1.95)(x);muro(L,[.6,2.15,...giro(3.1,r).slice(1,-1),4.05,...passi(4.06,11.1,10)],-7.3,-6.7,a,k(5),PT,5);lastre(L,[.6,11.1],-7.3,-6.7,k(5));for(const[o,w]of[[-7.33,-1],[-6.67,1]])ghiera(L,3.1,r,1.95,.38,o,w,MT)}
 // arcone trasversale a capanna
 {const h=capanna(3.6,7,.5),r=2.42,U=[0,.6,1.18,...giro(3.6,r).slice(1,-1),6.02,6.7,7.2];muro(F,U,5.65,6.3,volta(3.6,r,3.3),h,PC,0);lastre(F,[0,3.6,7.2],5.65,6.3,h);for(const[o,w]of[[5.62,-1],[6.33,1]])ghiera(F,3.6,r,3.3,.34,o,w,MT);for(const s of[1.18,6.02])box(s-.14,s+.14,5.58,6.37,3.14,3.3,MT);for(const y of[3.3,4.35]){const q=y<4?3:2.1;box(3.6-q,3.6+q,5.95,6,y,y+.05,RU)}}
 // presbiterio: arco, fianchi, fondo e tetto in lastre
 {const m=3.75,h=capanna(m,6,.5),r=1.72,a=volta(m,r,2.45);muro(F,[0,.6,m-r,...giro(m,r).slice(1,-1),m+r,6.7,7.2],14,14.6,a,h,PC);ghiera(F,m,r,2.45,.26,13.97,-1,PC);lastre(F,[0,m],14,14.5,h);lastre(F,[m,7.2],14,14.5,h);for(const y of[2.45,3.1]){const q=y<3?1.72:1.58;box(m-q,m+q,14.25,14.3,y,y+.045,RU)}
  muro(L,[14.6,18.9],-1.3,-.8,terra,k(h(.8)),PT,h(.8));muro(L,[14.6,18.9],-6.7,-6.2,terra,k(h(6.7)),PT,h(6.7));muro(F,[.8,m,6.7],18.4,18.9,terra,h,PG);box(1.2,6.3,14.3,18.5,B,.12,PV);
  for(const[o,w]of[[-.78,1],[-1.32,-1]]){L.r(16.5,G+.95,17.3,G+2.35,w>0?SC:c(.85,.84,.78,1),o);if(w>0){L.r(16.42,G+2.35,17.38,G+2.5,MT,o);for(let j=0;j<5;j++)L.r(16.58+j*.16,G+.95,16.605+j*.16,G+2.35,RU,o+.03);for(const y of[1.3,1.65,2])L.r(16.5,G+y,17.3,G+y+.025,RU,o+.03)}}
  const g=(s,t,y)=>p(s,t,h(s)+y);for(const s of[.42,7.02]){q4(g(m,14.4,.06),g(m,19.15,.06),g(s,19.15,.06),g(s,14.4,.06),{c:LE});q4(g(m,14.4,.2),g(m,19.15,.2),g(s,19.15,.2),g(s,14.4,.2),{c:LA,up:1});q4(g(s,14.4,.04),g(s,19.15,.04),g(s,19.15,.2),g(s,14.4,.2),{c:LA});q4(g(m,19.15,.04),g(s,19.15,.04),g(s,19.15,.2),g(m,19.15,.2),{c:LA});
   // corsi di lastre
   for(let j=1;j<6;j++){const x=m+(s-m)*j/6,y=m+(s-m)*(j+.12)/6;q4(g(x,14.4,.24),g(x,19.15,.24),g(y,19.15,.215),g(y,14.4,.215),{c:c(.45,.44,.43,3),up:1})}}
  // risega e resti di muro sul retro
  box(1.6,5.6,18.9,19.05,2.2,2.32,SC);muro(L,passi(18.9,19.9,6),-1.35,-.8,terra,x=>rotto(4-(x-18.9)*2.6,.2)(x),PT);
  // interno: mensa in pietra, panche e la figura in terracotta con braccia e gambe a croce di Sant'Andrea
  box(m-.95,m+.95,16.5,17.2,.98,1.12,CE);for(const s of[m-.62,m+.62])box(s-.13,s+.13,16.65,17.05,.12,.98,AR);for(const s of[1.65,5.85]){box(s-.2,s+.2,15.6,17.6,.5,.57,LE);box(s<m?1.4:6.03,s<m?1.47:6.1,15.6,17.6,.8,1.05,LE);for(const t of[15.8,17.35])box(s-.2,s+.2,t,t+.08,.12,.5,LE)}
  const K=(a,b,w,v)=>{const n=[b[1]-a[1],a[0]-b[0]],l=Math.hypot(...n),x=n[0]/l,y=n[1]/l,q=(P,z,o)=>p(m+P[0]+x*z,18.28-o,P[1]+y*z);q4(q(a,-w,.1),q(b,-v,.1),q(b,v,.1),q(a,w,.1),{c:TC});for(const z of[-1,1])q4(q(a,z*w,.1),q(b,z*v,.1),q(b,z*v,-.14),q(a,z*w,-.14),{c:TC})};
  for(const z of[-1,1]){K([z*.1,3.1],[z*.42,3.85],.07,.055);K([z*.08,2.5],[z*.36,1.75],.1,.06)}K([0,2.45],[0,3.18],.15,.2);K([0,3.2],[0,3.46],.1,.1)}
 // campanile: fusto in pietra e intonaco, cella aperta su quattro lati, cuspide conica e croce
 {const s0=6.95,s1=10.15,t0=11.1,t1=14.3,sm=(s0+s1)/2,tm=(t0+t1)/2;box(s0,s1,t0,t1,B,3.2,PG);box(s0+.03,s1-.03,t0+.03,t1-.03,3.2,6.2,IG);box(s0-.1,s1+.1,t0-.1,t1+.1,6.2,6.36,LA);
  const cella=(M,u0,u1,o0,o1,w)=>{const u=(u0+u1)/2,r=.52,o=w>0?o1:o0,n=M.n.map(v=>v*w),y=(a,b,h0,h1,col,e)=>q4(M.P(a,G+h0,o+w*e),M.P(b,G+h0,o+w*e),M.P(b,G+h1,o+w*e),M.P(a,G+h1,o+w*e),{c:col,n});
   muro(M,[u0,u-r],o0,o1,k(6.36),k(9),IN,9);muro(M,[u+r,u1],o0,o1,k(6.36),k(9),IN,9);muro(M,giro(u,r,12),o0,o1,volta(u,r-1e-4,7.75),k(9),IN,9);muro(M,[u-r,u+r],o0,o1,k(6.36),k(6.5),IN);ghiera(M,u,r,7.75,.1,o+w*.02,w,IG,12);
   for(const[a,b]of[[u0,u0+.32],[u1-.32,u1]])y(a,b,6.36,8.72,IN,.07);y(u0,u1,8.72,9,IN,.07);y(u0+.32,u1-.32,8.62,8.7,IG,.03)};
  cella(F,s0+.08,s1-.08,t0+.08,t0+.5,-1);cella(F,s0+.08,s1-.08,t1-.5,t1-.08,1);cella(L,t0+.08,t1-.08,-s0-.5,-s0-.08,1);cella(L,t0+.08,t1-.08,-s1+.08,-s1+.5,-1);
  box(s0-.16,s1+.16,t0-.16,t1+.16,9,9.1,IN);box(s0-.32,s1+.32,t0-.32,t1+.32,9.1,9.2,LA);const q=[[s0-.32,t0-.32],[s1+.32,t0-.32],[s1+.32,t1+.32],[s0-.32,t1+.32]];q.forEach((a,j)=>{const b=q[(j+1)%4];tri(p(...a,9.2),p(...b,9.2),p(sm,tm,9.75),{c:LA,up:1})});
  for(const[r0,r1,h0,h1]of[[1.55,1.22,9.28,9.62],[1.22,.62,9.62,10.95],[.62,.05,10.95,12.15]])fusto(sm,tm,r0,r1,h0,h1,c(.62,.6,.55,1),18);
  box(sm-.03,sm+.03,tm-.03,tm+.03,12.1,13.1,FE);box(sm-.3,sm+.3,tm-.025,tm+.025,12.68,12.74,FE);
  // porta verso la navatella, con gli stipiti in mattoni
  F.r(7.75,G-.3,8.95,G+2.05,MT,t0-.03);F.r(7.95,G-.3,8.75,G+1.8,SC,t0-.06)}
 // navatella destra ridotta alle fondazioni
 {const y=.12;box(7.3,9.6,.5,11.1,B,-.08,PG);muro(L,passi(.5,5,10),-10,-9.5,terra,rotto(.75,.08),PT);muro(L,passi(6,11.1,10),-10,-9.5,terra,rotto(.6,.1),PT);for(const[a,b,d,e,h]of[[7.35,9,.5,1,1.25],[7.35,8.7,1,1.6,.85],[7.35,8.9,1.6,2,.4]])box(a,b,d,e,B,h+y,PG)}
 // ambienti a nord: muri bassi rasati e pavimenti chiari
 {const y=(s,t)=>quota(...SA(s,t))-G,basso=(s0,t0,s1,t1,h=.75)=>{const M=telaio(SA(s0,t0),SA(s1,t1)),n=Math.max(2,Math.round(M.l/.7)),H=x=>{const f=x/M.l;return y(s0+(s1-s0)*f,t0+(t1-t0)*f)+rotto(h,.09)(x+s0)};muro(M,passi(0,M.l,n),-.24,.24,terra,H,PT)};
  const suolo=(s0,s1,t0,t1)=>{const n=3;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const v=(i,j)=>{const s=s0+(s1-s0)*i/n,t=t0+(t1-t0)*j/n;return p(s,t,y(s,t)+.16)};q4(v(i,j),v(i+1,j),v(i+1,j+1),v(i,j+1),{c:CE,up:1})}};
  suolo(1,4.6,19.4,22.9);suolo(.9,5.1,23,27.2);suolo(2.9,10.6,27.5,32);suolo(5.9,11,32.3,36.6);
  for(const w of[[1,19.6,1,22.9],[4.5,19.4,4.5,22.9],[.9,22.9,2.2,22.9],[3.2,22.9,5.1,22.9],[.9,22.9,.9,27.3],[5.1,22.9,5.1,27.3],[.9,27.3,2.6,27.3],[3.6,27.3,4.8,27.3],[5.8,27.3,9.8,27.3],[2.8,27.5,2.8,32.2],[2.8,32.2,11,32.2],[6,29,6,31.4],[5.8,32.2,5.8,36.8],[5.8,36.8,11.2,36.8,.95],[11.2,36.8,10.6,29.5],[10.5,28.4,9.8,19.6]])basso(...w)}
 // staccionate in legno
 const recinto=Q=>{for(let j=1;j<Q.length;j++){const a=Q[j-1],b=Q[j],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/2.2)),V=i=>SA(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n);for(let i=0;i<n;i++){const u=V(i),v=V(i+1),M=telaio(u,v),g=quota(...u),h=quota(...v);M.blocco(-.06,.06,g-.5,g+1.1,-.06,.06,LG);for(const y of[.5,.95])for(const[o,q]of[[-.05,0],[.05,0]])q4(M.P(0,g+y+q,o),M.P(M.l,h+y+q,o),M.P(M.l,h+y+.11,o),M.P(0,g+y+.11,o),{c:LG});for(const y of[.61,1.06])q4(M.P(0,g+y,-.05),M.P(M.l,h+y,-.05),M.P(M.l,h+y,.05),M.P(0,g+y,.05),{c:LG,up:1})}}};
 recinto([[2,41],[-.6,34],[-2.6,27],[-3.4,20],[-4.2,11],[-4.6,3],[-4.4,-4],[-3.6,-9]]);recinto([[14,22],[13.6,14],[13.5,6],[13.5,-1.7],[12.3,-5.7],[12.4,-9.7]]);
 // paracarri bianchi, leggio e la vecchia fontana con i due pilastri e i vasi, oltre la strada
 const su=(s,t,f)=>{const M=telaio(SA(s,t),SA(s+1,t));f(M,quota(...SA(s,t)))};
 for(const[s,t]of[[.1,-10.8],[4,-10],[7,-9.7],[10,-9.6]])su(s,t,(M,y)=>{M.blocco(-.13,.13,y-.3,y+.4,-.13,.13,c(.86,.85,.8,1));M.blocco(-.08,.08,y+.4,y+.55,-.08,.08,c(.86,.85,.8,1))});
 su(9,-5.2,(M,y)=>{M.blocco(-.04,.04,y-.3,y+.95,-.04,.04,FE);q4(M.P(-.45,y+.85,-.25),M.P(.45,y+.85,-.25),M.P(.45,y+1.15,.25),M.P(-.45,y+1.15,.25),{c:SC,up:1})});
 su(3,-15.7,(M,y)=>{muro(M,passi(.3,5.4,12),-.35,.35,terra,x=>y-G+.75+.55*Math.sin((x-.3)/5.1*Math.PI),PG);M.r(2.3,y+.1,3.2,y+.65,SC,.38);for(const u of[0,5.7]){M.blocco(u-.33,u+.33,y-1,y+1.15,-.33,.33,PT);M.blocco(u-.4,u+.4,y+1.15,y+1.25,-.4,.4,LA);M.blocco(u-.2,u+.2,y+1.25,y+1.62,-.2,.2,TC);M.blocco(u-.28,u+.28,y+1.62,y+2.05,-.28,.28,c(.26,.42,.18,1))}});
 // alberi del bosco intorno: posizioni dalle foto aeree, altezze stimate
 {const V1=c(.27,.4,.17,1),V2=c(.36,.47,.2,1),V3=c(.13,.23,.15,1);for(const[s,t,h,r]of[[-7,-3.5,8,2.9],[-8,-9,9,3.2],[-8.5,4.5,6.5,2.5],[-9.5,12,6,2.4],[-8,18.5,6.5,2.5],[-7,25,6.5,2.5],[-5.8,31,6.5,2.4],[-12.5,-.5,8.5,3],[-13.5,8,7.5,2.8],[-12,20,7,2.6],[-13,-7,9,3.2],[-1.5,-17.8,4.2,1.9],[18,-3,7,2.6],[18.5,4,7.5,2.8],[17.5,11,6.5,2.5],[17.3,18,6.5,2.5],[15,27,6.5,2.6],[15.5,34,7,2.7],[23.5,0,8,2.9],[23.5,8.5,8.5,3],[22.5,16,8,2.9],[15,-19,7,2.6],[4,-24,7.5,2.8],[10,-25,8,2.9]])chioma(...SA(s,t),h,r,TO,Math.sin(s*3+t)>.1?V2:V1);
  for(const[s,t,h,r]of[[-16,2.5,9.5,2.3],[-15,14,10,2.4],[-11.5,25.5,9,2.2]])chioma(...SA(s,t),h,r,AB,V3)}
}
/* ---------- eremo di Sant'Espedito con la chiesa di San Giovanni Battista, a Badagnano: pianta dalle foto aeree regionali, aspetto da foto pubbliche; altezze stimate dalle proporzioni e dalle ombre ---------- */
// SE(s,t): s = metri verso la strada (est), t = metri dalla facciata sud della chiesa verso il cortile (nord)
const SE=(s,t)=>[11066+.88*s+.475*t,13424+.475*s-.88*t];
const seQui=(x,z)=>Math.hypot(x-11077,z-13411)<14;
function santEspedito(tri){
 const{c,FE,FI,SC,q4,telaio}=arnesi(tri),{chioma,TO,AB,SF}=alberi(tri),G=247.3,B=-8;
 const MA=c(.84,.52,.4,3),RO=c(1.12,.95,.8,1),GI=c(1.05,.94,.76,1),CH=c(1.02,.96,.84,1),PT=c(.8,.74,.63,3),CE=c(.66,.64,.59,1),CC=c(.76,.74,.69,1),CO=c(.66,.44,.34,4),LE=c(.25,.18,.13,1),LG=c(.33,.28,.23,1),GH=c(.72,.69,.62,1),TC=c(.7,.36,.23,1),BR=c(.42,.33,.17,1),BI=c(.93,.92,.88,1),NE=c(.09,.09,.1,1),V1=c(.27,.4,.17,1),V2=c(.36,.47,.2,1),V3=c(.13,.23,.15,1),OV=c(.42,.48,.34,1);
 const p=(s,t,h)=>{const q=SE(s,t);return[q[0],G+h,q[1]]},T=(s0,t0,s1,t1)=>telaio(SE(s0,t0),SE(s1,t1)),suolo=(s,t)=>quota(...SE(s,t))-G,Q=(L,o)=>q4(...L.map(a=>p(...a)),o);
 // rettangolo su un telaio, solido fra due profondità, solido in pianta
 const re=(M,u0,u1,h0,h1,col,o=0,x)=>M.r(u0,G+h0,u1,G+h1,col,o,x),so=(M,u0,u1,h0,h1,o0,o1,col)=>M.blocco(u0,u1,G+h0,G+h1,o0,o1,col),X=T(0,0,1,0),box=(s0,s1,t0,t1,h0,h1,col)=>so(X,s0,s1,h0,h1,t0,t1,col);
 const poli=(M,L,col,o=0)=>M.piatto(L.map(a=>[a[0],G+a[1]]),col,o);
 // muri esterni in senso orario visti dall'alto, con le lucine sotto la gronda
 const giro=(L,h,col,luci=1)=>L.slice(1).map((b,k)=>{const M=T(...L[k],...b);re(M,0,M.l,B,h,col,0,luci?{y:G+h,se:.2}:{});return M});
 // falda di tetto: i primi due punti sono la gronda
 const falda=(L,col=CO,sp=.16)=>{const g=L.map(a=>[a[0],a[1],a[2]-sp]);for(let k=2;k<L.length;k++){tri(p(...L[0]),p(...L[k-1]),p(...L[k]),{c:col,up:1});tri(p(...g[0]),p(...g[k-1]),p(...g[k]),{c:LE})}L.forEach((a,k)=>{const n=(k+1)%L.length;Q([g[k],g[n],L[n],a],{c:SC})})};
 const arco=(u,h0,hi,r,n=12)=>{const L=[[u-r,h0],[u+r,h0]];for(let k=0;k<=n;k++)L.push([u+r*Math.cos(k/n*Math.PI),hi+r*Math.sin(k/n*Math.PI)]);return L};
 const ghiera=(M,u,hi,r,sp,o,col,n=16,giri=1)=>{const f=(j,r)=>M.P(u+r*Math.cos(j/n*Math.PI*giri),G+hi+r*Math.sin(j/n*Math.PI*giri),o);for(let j=0;j<n;j++)q4(f(j,r),f(j+1,r),f(j+1,r+sp),f(j,r+sp),{c:col,n:M.n})};
 const disco=(M,u,h,r,col,o,n=20)=>poli(M,Array.from({length:n},(_,k)=>[u+r*Math.cos(k/n*6.28319),h+r*Math.sin(k/n*6.28319)]),col,o);
 // barra dritta fra due punti di un telaio
 const barra=(M,a,b,w,col,o)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),x=(b[1]-a[1])/l*w/2,y=(a[0]-b[0])/l*w/2;poli(M,[[a[0]-x,a[1]-y],[b[0]-x,b[1]-y],[b[0]+x,b[1]+y],[a[0]+x,a[1]+y]],col,o)};
 const LT={P:'0006 0646 4643 4303',O:'0006 0646 4640 4000',S:'0040 4043 4303 0306 0646',U:'0600 0040 4046',E:'0006 0646 0333 0040',R:'0006 0646 4643 4303 1340',N:'0006 0640 4046',T:'0646 2620',M:'0006 0623 2346 4640',C:'4606 0600 0040',D:'0006 0636 3644 4442 4230 3000',I:'2026','.':'2021'};
 // scritta centrata in u, alta a; si legge da fuori, quindi va contro il verso del telaio
 const scritta=(M,t,u,h,a,col,o,w=.16)=>{const e=a/6,v=e*5.8,x0=u+(t.length*v-1.8*e)/2;[...t].forEach((l,k)=>(LT[l]||'').split(' ').filter(Boolean).forEach(d=>barra(M,[x0-k*v-d[0]*e,h+d[1]*e],[x0-k*v-d[2]*e,h+d[3]*e],a*w,col,o)))};
 const finestra=(M,u,h,w,a,col=LE,o=.03)=>{re(M,u-w/2-.09,u+w/2+.09,h-.09,h+a+.09,CC,o);re(M,u-w/2,u+w/2,h,h+a,FI,o+.03);if(col){for(const q of[-1,1])re(M,u+q*w*.77-w*.24,u+q*w*.77+w*.24,h-.03,h+a+.03,col,o+.05)}else for(let k=-1;k<2;k++)re(M,u+k*w/4-.012,u+k*w/4+.012,h,h+a,SC,o+.05)};
 const tornito=(s,t,L,col,n=12)=>{for(let k=1;k<L.length;k++)for(let j=0;j<n;j++){const v=(j,[r,h])=>p(s+r*Math.cos(j/n*6.28319),t+r*Math.sin(j/n*6.28319),h);q4(v(j,L[k-1]),v(j+1,L[k-1]),v(j+1,L[k]),v(j,L[k]),{c:col})}};
 const cuspide=(s,t,r,h0,h1,col)=>{const q=[[-r,-r],[r,-r],[r,r],[-r,r]];q.forEach((a,k)=>{const b=q[(k+1)%4];tri(p(s+a[0],t+a[1],h0),p(s+b[0],t+b[1],h0),p(s,t,h1),{c:col,up:1})})};

 // ---- navata ----
 const W=-3.7,E=1.9,m=-.9,HN=7.6;
 giro([[W,0],[W,17]],HN,RO);giro([[E,17],[E,0]],HN,RO);
 falda([[W-.45,.1,HN-.1],[W-.45,17,HN-.1],[m,17,9.25],[m,.1,9.25]]);falda([[E+.4,.1,HN-.1],[E+.4,17,HN-.1],[m,17,9.25],[m,.1,9.25]]);
 // facciata sud: zoccolo in pietra a scarpa, lesene e cornicione in mattoni, portale
 {const F=T(E,0,W,0),l=F.l,u=l/2,cap=[[0,HN],[.85,HN],[u,9.4],[l-.85,HN],[l,HN]],so2=-2.1;
  poli(F,[[0,.2],[l,.2],...cap.slice().reverse()],RO);re(F,0,l,HN-.3,HN,RO,.01,{y:G+HN-.35,se:.2});
  // lo zoccolo si apre verso il basso
  for(const[a,b]of[[0,u-1.05],[u+1.05,l]]){const w=a?0:-.45,z=a?.45:0;q4(F.P(a+w,G+B,1),F.P(b+z,G+B,1),F.P(b,G+.2,.1),F.P(a,G+.2,.1),{c:PT});q4(F.P(a,G+.2,0),F.P(b,G+.2,0),F.P(b,G+.2,.1),F.P(a,G+.2,.1),{c:PT,up:1})}
  re(F,u-1.05,u+1.05,B,so2,PT,.35);for(const a of[0,l])q4(F.P(a,G+B,-1),F.P(a+(a?.45:-.45),G+B,1),F.P(a,G+.2,.1),F.P(a,G+.2,-1),{c:PT});
  for(const a of[0,l-.72])so(F,a,a+.72,.2,HN-.35,0,.14,MA);
  // cornicione: tre riseghe di mattoni e una fila di coppi lungo il profilo
  for(let k=1;k<cap.length;k++){const[a,b]=[cap[k-1],cap[k]],f=(h0,h1,o,col)=>{const A=F.P(a[0],G+a[1]+h0,o),D=F.P(b[0],G+b[1]+h0,o),C=F.P(b[0],G+b[1]+h1,o),Z=F.P(a[0],G+a[1]+h1,o);q4(A,D,C,Z,{c:col,n:F.n});q4(F.P(a[0],G+a[1]+h0,0),F.P(b[0],G+b[1]+h0,0),D,A,{c:col});q4(Z,C,F.P(b[0],G+b[1]+h1,-.3),F.P(a[0],G+a[1]+h1,-.3),{c:col==CO?CO:MA,up:1})};
   f(-.42,-.24,.16,MA);f(-.24,-.06,.27,c(.58,.31,.22,3));f(-.06,.08,.38,MA);f(.08,.2,.48,CO);const n=Math.round((b[0]-a[0])/.24);for(let j=0;j<n;j++){const x=a[0]+(j+.3)*(b[0]-a[0])/n,y=a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);re(F,x,x+.1,y-.22,y-.08,SC,.285)}}
  // portale
  poli(F,arco(u,so2,.1,.66),SC,.02);re(F,u-.62,u+.62,so2,.1,c(.12,.09,.08,1),.03);poli(F,arco(u,.12,.12,.6),FI,.05);for(let k=1;k<6;k++){const g=k*Math.PI/6;barra(F,[u,.12],[u+.6*Math.cos(g),.12+.6*Math.sin(g)],.03,FE,.07)}
  ghiera(F,u,.1,.66,.24,.16,MA);for(const q of[-1,1]){const x=u+q*.99;so(F,x-.27,x+.27,so2,.95,0,.3,MA);so(F,x-.33,x+.33,.95,1.12,0,.38,MA);re(F,u+q*.69-.09,u+q*.69+.09,so2,.1,MA,.15);
   // anta in ferro aperta
   for(let k=0;k<6;k++)so(F,u+q*.7-.012,u+q*.7+.012,so2,.1,.2+k*.11,.215+k*.11,FE);for(const h of[so2+.1,-1,-.05])so(F,u+q*.7-.012,u+q*.7+.012,h,h+.03,.2,.76,FE)}
  poli(F,[[u-1.26,.76],[u-.66,.1],[u-.6,.6],[u,.9],[u+.6,.6],[u+.66,.1],[u+1.26,.76],[u+1.26,1.12],[u-1.26,1.12]].slice(6).concat([[u,.9]]),MA,.02);
  so(F,u-1.3,u+1.3,1.12,1.3,0,.26,MA);so(F,u-1.3,u+1.3,1.3,1.78,0,.2,c(.95,.78,.62,1));scritta(F,'POSUERUNT ME CUSTODEM',u,1.42,.2,c(.3,.14,.1,1),.22);so(F,u-1.5,u+1.5,1.78,1.95,0,.5,MA);
  poli(F,[[u-1.3,1.95],[u+1.3,1.95],[u,2.85]],RO,.18);for(const q of[-1,1]){const a=[u+q*1.55,1.95],b=[u,3];q4(F.P(a[0],G+a[1],.5),F.P(b[0],G+b[1],.5),F.P(b[0],G+b[1]-.2,.5),F.P(a[0]-q*.3,G+a[1],.5),{c:MA,n:F.n});q4(F.P(a[0],G+a[1],.52),F.P(b[0],G+b[1],.52),F.P(b[0],G+b[1],0),F.P(a[0],G+a[1],0),{c:CO,up:1});q4(F.P(a[0]-q*.3,G+a[1],.5),F.P(b[0],G+b[1]-.2,.5),F.P(b[0],G+b[1]-.2,.18),F.P(a[0]-q*.3,G+a[1],.18),{c:MA})}
  so(F,u-.03,u+.03,2.95,3.75,.3,.35,FE);so(F,u-.24,u+.24,3.42,3.47,.3,.35,FE);so(F,u-.07,u+.07,.72,.98,.35,.49,FE)}
 // scalinata: prima rampa diritta fra parapetti a gradoni con i vasi, poi quella di sbieco fino alla strada
 {const n=15;for(let k=0;k<n;k++)box(m-.85,m+.85,-.85-(k+1)*.27,-.85-k*.27+.03,-7.5,-2.1-(k+1)*.172,k%2?GH:CC);box(m-.85,m+.85,-.88,0,-7.5,-2.1,GH);
  for(const q of[-1,1])for(let k=0;k<5;k++){const x=m+q*1.04,a=-.45-k*.86,h=-1.3-k*.55;box(x-.2,x+.2,a-.86,a,-7.5,h,CC);box(x-.25,x+.25,a-.89,a+.02,h,h+.07,GH);if(k==4||k==2){tornito(x,a-.45,[[.12,h+.07],[.19,h+.36],[.21,h+.42]],TC);chioma(...SE(x,a-.45),.1,.1,SF,V1,0);tornito(x,a-.45,[[.2,h+.42],[.3,h+.6],[.05,h+.8]],k==4?c(.75,.2,.14,1):V1,7)}}
  const M=T(m,-4.9,1.35,-8.6),k2=13,f=u=>-4.68-.02-u/M.l*2.2;for(let k=0;k<k2;k++)so(M,k*M.l/k2,(k+1)*M.l/k2+.03,-8.5,f((k+1)*M.l/k2),-.8,.8,k%2?GH:CC);box(m-.9,m+.9,-5.3,-4.88,-8,-4.68,GH);
  const recinto=(M,o,y)=>{const n=Math.max(1,Math.round(M.l/1.7));for(let k=0;k<=n;k++){const u=k*M.l/n;so(M,u-.06,u+.06,y(u)-1.2,y(u)+1.05,o-.06,o+.06,LG)}for(const h of[.45,.88])for(const e of[-.03,.03]){q4(M.P(0,G+y(0)+h,o+e),M.P(M.l,G+y(M.l)+h,o+e),M.P(M.l,G+y(M.l)+h+.14,o+e),M.P(0,G+y(0)+h+.14,o+e),{c:LG});q4(M.P(0,G+y(0)+h+.14,o-.03),M.P(M.l,G+y(M.l)+h+.14,o-.03),M.P(M.l,G+y(M.l)+h+.14,o+.03),M.P(0,G+y(0)+h+.14,o+.03),{c:LG,up:1})}};
  for(const o of[-.95,.95])recinto(M,o,f);for(const[a,b]of[[[-2.2,-5],[-5.2,-3.2]],[[-5.2,-3.2],[-7,0]]]){const M=T(...a,...b);recinto(M,0,u=>suolo(a[0]+(b[0]-a[0])*u/M.l,a[1]+(b[1]-a[1])*u/M.l))}}

 // ---- cappelle a est, più basse: spigolo smussato, finestra con la grata, lesena in mattoni ----
 {const L=giro([[8,9],[8,4.4],[6,4.4]],4.75,RO),K=giro([[6,9.1],[6,2.9],[E,.45]],5.5,RO),O=K[1];for(const[M,h]of[[O,-1.2],[K[0],-1.2],[L[0],-2.2],[L[1],-2.2]])re(M,0,M.l,B,h,PT,.09);
  finestra(O,O.l*.42,0,.7,1.25,0);re(O,O.l*.42-.5,O.l*.42+.5,-.16,-.09,GH,.1);so(L[0],L[0].l-.5,L[0].l,-2.2,4.6,0,.12,MA);so(L[1],0,.5,-2.2,4.6,0,.12,MA);finestra(L[0],2.2,2.6,.6,.9,0);
  so(O,.02,.12,-3.5,5.4,.05,.15,LE);
  falda([[E,-.05,5.5],[6.45,2.62,5.5],[E,4.5,7.1]]);falda([[6.45,2.62,5.5],[6.45,9.1,5.5],[E,9.1,7.1],[E,4.5,7.1]]);falda([[8.4,4.05,4.7],[8.4,9.3,4.7],[6,9.3,5.4],[6,4.05,5.4]]);
  const H=giro([[7.3,14.2],[7.3,9],[6,9]],4.9,RO);finestra(H[0],2.6,1.2,.7,1.1,LE);re(H[0],0,H[0].l,B,-2.2,PT,.09);falda([[7.7,9.05,4.85],[7.7,14.2,4.85],[E,14.2,7],[E,9.05,7]]);poli(T(E,9.08,6,9.08),[[0,4],[4.1,4],[4.1,5.4],[0,7]],RO)}
 // ---- campanile: cella aperta sui quattro lati, con la campana ----
 {const a=2.6,b=5.9,d=7.6,e=10.9,s=(a+b)/2,t=(d+e)/2,h0=8.7,hi=10,r=.52,H=11.35,lati=[T(b,d,a,d),T(a,d,a,e),T(a,e,b,e),T(b,e,b,d)];box(a,b,d,e,4,h0,RO);for(const[x,y]of[[a,d],[b-1.13,d],[a,e-1.13],[b-1.13,e-1.13]])box(x,x+1.13,y,y+1.13,h0,H,RO);
  for(const M of lati){const u=M.l/2,n=12,f=(k,o)=>M.P(u+r*Math.cos(k/n*Math.PI),G+hi+r*Math.sin(k/n*Math.PI),o),g=(k,o)=>M.P(u+r*Math.cos(k/n*Math.PI),G+H,o);for(let k=0;k<n;k++){for(const o of[0,-.45])q4(f(k,o),f(k+1,o),g(k+1,o),g(k,o),{c:RO});q4(f(k,0),f(k+1,0),f(k+1,-.45),f(k,-.45),{c:CH})}
   ghiera(M,u,hi,r,.17,.03,MA,12);for(const q of[-1,1])re(M,u+q*(r+.085)-.085,u+q*(r+.085)+.085,h0,hi,MA,.03);so(M,u-.75,u+.75,h0-.1,h0,0,.1,MA);so(M,-.05,M.l+.05,7.75,7.87,-.1,.06,CH);so(M,-.1,M.l+.1,H-.28,H,-.1,.12,MA);re(M,0,M.l,H-.6,H-.28,RO,.01,{y:G+H-.35,se:.2})}
  tornito(s,t,[[.42,9.1],[.36,9.2],[.25,9.55],[.2,9.8],[.05,9.92]],BR,14);box(s-1.6,s+1.6,t-.05,t+.05,9.9,10.02,FE);
  const q=[[a-.6,d-.6],[b+.6,d-.6],[b+.6,e+.6],[a-.6,e+.6]];q.forEach((v,k)=>{const w=q[(k+1)%4];falda([[...v,H],[...w,H],[s,t,12.5]])});box(s-.025,s+.025,t-.025,t+.025,12.4,13.4,FE);box(s-.24,s+.24,t-.025,t+.025,13.02,13.07,FE)}

 // ---- lato ovest: navatella bassa e locale con la porta ----
 {const M=giro([[W,8.5],[-5.3,8.5],[-5.3,17]],3.9,CE);for(const u of[2,4.4,6.8])finestra(M[1],u,1.3,.6,1.2,0);falda([[-5.7,8.2,3.85],[-5.7,17,3.85],[W,17,5],[W,8.2,5]]);const D=giro([[W,1.4],[-5.6,1.4],[-5.6,5.2],[W,5.2]],.15,c(.5,.54,.5,1),0);re(D[0],.5,1.35,-3.6,-1.5,c(.42,.24,.16,1),.04);box(-5.8,W,1.2,5.4,.15,.28,LE)}

 // ---- facciata neogotica sul cortile ----
 {const t1=17.6,N=T(-5.3,t1,3.9,t1),u=4.6,pin=(x,h,k=1)=>{const s=-5.3+x,t=t1-.2;box(s-.24*k,s+.24*k,t-.24*k,t+.24*k,h,h+.22*k,CE);box(s-.16*k,s+.16*k,t-.16*k,t+.16*k,h+.22*k,h+1.25*k,CE);box(s-.22*k,s+.22*k,t-.22*k,t+.22*k,h+1.25*k,h+1.75*k,CE);for(const M of[T(s-1,t+.22*k,s+1,t+.22*k)])M.ogiva(1,G+h+1.3*k,G+h+1.45*k,.1*k,SC,.01);cuspide(s,t,.22*k,h+1.75*k,h+2.45*k,CE)};
  // ali con balaustra
  for(const[a,b,x]of[[0,1.85,1.2],[7.35,9.2,8]]){so(N,a,b,-2,4.65,-.6,0,CE);so(N,a-.12,b+.12,4.65,4.88,-.7,.22,CC);so(N,a,b,4.88,5,-.35,0,CE);so(N,a,b,5.68,5.82,-.38,.03,CC);for(let k=0;k<7;k++){const y=a+.42+k*(b-a-.84)/6;so(N,y-.055,y+.055,5,5.68,-.24,-.12,CC)}const f=a?b-.36:a;so(N,f,f+.36,4.88,5.85,-.4,.04,CE);pin(f+.18,5.85,.85);
   re(N,x-.55,x+.55,.2,4.4,CC,.03);poli(N,arco(x,1.55,3.35,.4),CE,.05);poli(N,arco(x,1.65,3.35,.3),FI,.07);re(N,x-.014,x+.014,1.65,3.6,SC,.09);for(const h of[2.1,2.6,3.1])re(N,x-.3,x+.3,h,h+.025,SC,.09);so(N,x-.5,x+.5,1.42,1.55,0,.14,CC);re(N,x-.42,x+.42,.45,1.2,GH,.05);so(N,a,b,-2,.25,0,.1,GH);re(N,a,b,4.3,4.65,CE,.01,{y:G+4.55,se:.2})}
  // corpo centrale: due pilastri, frontone aguzzo con il traforo, rosone, portale con lunetta
  so(N,u-2.75,u+2.75,-2,7.45,-.6,0,CE);for(const q of[-1,1]){const x=u+q*2.25;so(N,x-.5,x+.5,-2,7.45,-.65,.24,CE);so(N,x-.4,x+.4,.5,4.4,.2,.27,CC);so(N,x-.4,x+.4,4.9,7.1,.2,.27,CC);so(N,x-.62,x+.62,7.45,7.65,-.75,.38,CC);so(N,x-.55,x+.55,4.6,4.78,-.6,.3,CC);so(N,x-.58,x+.58,-2,.3,-.6,.32,GH);pin(x,7.65)}
  {const h=x=>10.75-Math.abs(x)*1.86,U=[-1.75,-1,-.2,0,.2,1,1.75],qd=(a,b,ha,hb,ka,kb)=>{for(const o of[0,-.5])q4(N.P(u+a,G+ha,o),N.P(u+b,G+hb,o),N.P(u+b,G+kb,o),N.P(u+a,G+ka,o),{c:CE,n:N.n.map(v=>o?-v:v)})};for(let k=1;k<U.length;k++){const a=U[k-1],b=U[k];if(Math.abs(a+b)<.3){qd(a,b,7.4,7.4,9.05,9.05);qd(a,b,9.5,9.5,h(a),h(b))}else qd(a,b,7.4,7.4,h(a),h(b))}
   for(const q of[-1,1]){q4(N.P(u+q*1.85,G+h(1.75)-.1,.12),N.P(u,G+10.85,.12),N.P(u,G+10.85,-.6),N.P(u+q*1.85,G+h(1.75)-.1,-.6),{c:CC,up:1});barra(N,[u+q*1.8,h(1.75)-.12],[u,10.7],.2,CC,.12)}
   for(const q of[-1,1])q4(N.P(u+q*.2,G+9.05,0),N.P(u+q*.2,G+9.5,0),N.P(u+q*.2,G+9.5,-.5),N.P(u+q*.2,G+9.05,-.5),{c:CE});ghiera(N,u,9.28,.27,.09,.04,CC,16,2);pin(u,10.6,1.05)}
  for(const q of[-1,1]){barra(N,[u+q*1.7,6.35],[u,7.95],.16,CC,.08);barra(N,[u+q*1.55,6.15],[u+q*1.05,6.15],.14,CC,.08)}ghiera(N,u,5.95,1.02,.2,.1,CC);for(const q of[-1,1])re(N,u+q*1.12-.1,u+q*1.12+.1,4.2,5.95,CC,.05);
  disco(N,u,5.85,.88,CC,.06);disco(N,u,5.85,.76,FI,.09);for(let k=0;k<10;k++){const g=k/10*6.28319,f=(r,d=0)=>[u+r*Math.cos(g+d),5.85+r*Math.sin(g+d)];barra(N,f(.2),f(.78),.055,CC,.12);disco(N,...f(.66,.314),.045,CC,.12,6)}ghiera(N,u,5.85,.16,.07,.12,CC,16,2);ghiera(N,u,5.85,.74,.07,.12,CC,24,2);
  poli(N,arco(u,-.2,3.05,1.02),CC,.06);poli(N,arco(u,3.05,3.05,.84),c(.95,.94,.9,1),.09);re(N,u-.82,u+.82,-.2,2.98,LE,.09);re(N,u-.012,u+.012,0,2.98,SC,.11);for(const q of[-1,1])for(const h of[.35,1.25,2.15])re(N,u+q*.41-.28,u+q*.41+.28,h,h+.7,c(.31,.22,.15,1),.105);ghiera(N,u,3.05,1.02,.16,.12,CC);
  // figura chiara nella lunetta, indicativa
  poli(N,[[u-.16,3.1],[u+.16,3.1],[u+.09,3.52],[u-.09,3.52]],CE,.11);disco(N,u,3.62,.09,CE,.11,8);
  // croci in ferro ai lati della porta, scritta esclusa perché non leggibile
  for(const q of[-1,1]){const x=u+q*1.45;re(N,x-.045,x+.045,.95,2.15,FE,.09);re(N,x-.3,x+.3,1.68,1.77,FE,.09);disco(N,x,1.725,.12,FE,.1,8)}
  so(N,u-1.3,u+1.3,-1,.0,0,.75,GH);poli(T(E,17,W,17),[[0,4],[5.6,4],[5.6,HN],[2.8,9.2],[0,HN]],RO)}

 // ---- ala verso nord: corpo alto, corpo medio, casa in mattoni ----
 {const corpo=(s0,s1,t0,t1,h,sm,hc,col,capo=1)=>{const L=giro([[s1,t0],[s0,t0],[s0,t1],[s1,t1],[s1,t0]],h,col);const tim=(M,u)=>poli(M,[[0,h],[M.l,h],[u,hc-.12]],col);tim(L[0],s1-sm);tim(L[2],sm-s0);for(const[a,q]of[[s0-.45,-1],[s1+.45,1]])falda([[a,t0-.15,h-.12],[a,t1+capo,h-.12],[sm,t1+capo,hc],[sm,t0-.15,hc]]);return L},porta=(M,u,h,col=LE,w=1)=>{re(M,u-w/2-.12,u+w/2+.12,h-.3,h+2.27,CC,.03);re(M,u-w/2,u+w/2,h-.3,h+2.15,col,.05);so(M,u-.8,u+.8,h-1.2,h,0,1.25,GH)};
  const A=corpo(4.3,11.2,14.1,27,6.7,7.2,8.3,GI,.1),C=corpo(4.4,11.2,27,34.3,5.9,6.7,7.2,CH,.1),D=corpo(5.2,11.4,34.3,52,3,8.3,4.5,CH,.45);
  // lato cortile: posizioni di porte e finestre indicative
  for(const u of[5,8.2,11.2]){finestra(A[1],u,.9,.75,1.25);finestra(A[1],u,4.1,.75,1.25)}porta(A[1],6.6,.15);for(const u of[1.6,5.6]){finestra(C[1],u,3.6,.75,1.2);finestra(C[1],u,.9,.75,1.2)}porta(C[1],3.6,.05);for(const u of[2.6,7,11.4,15.6])finestra(D[1],u,.7,.75,1.1);porta(D[1],4.8,-.1);porta(D[1],13.4,-.25);
  so(D[1],0,D[1].l+.1,-2.5,-.4,0,1.2,GH);
  // lato strada: finestrelle sotto la gronda viste dalla vigna
  for(const u of[2.2,6.4,10.4]){finestra(A[3],u,4.9,.7,1);finestra(A[3],u,1.6,.75,1.2)}finestra(C[3],2,1.9,.75,1.2,0);finestra(C[3],5,4,.7,1);for(const u of[3,8,13])finestra(D[3],u,.8,.7,1,0);
  // testata in mattoni verso la strada bianca: archi ciechi, lesene, insegna, fioriera
  {const M=D[2],l=M.l,sm=3.1;poli(M,[[0,B],[l,B],[l,3],[sm,4.38],[0,3]],c(.7,.45,.33,3),.02);const MS=c(.6,.38,.28,3),MC=c(.8,.52,.39,3);for(const[a,b]of[[0,.5],[l-.5,l],[2.68,3.02]])so(M,a,b,-3,b-a>.4?2.75:2.3,0,.1,MC);
   for(const[u,hi,r]of[[1.62,2.2,.92],[4.18,2.35,1]]){poli(M,arco(u,hi,hi,r),MS,.03);for(let j=0;j<22;j++){const f=(j,r)=>[u+r*Math.cos(j/22*Math.PI),hi+r*Math.sin(j/22*Math.PI)];poli(M,[f(j,r),f(j+.75,r),f(j+.75,r+.2),f(j,r+.2)],MC,.07)}}
   for(const[a,b]of[[[0,3],[sm,4.38]],[[sm,4.38],[l,3]]])barra(M,[a[0],a[1]-.16],[b[0],b[1]-.16],.2,MC,.1);
   so(M,1.2,2.3,1.05,1.8,.1,.15,NE);scritta(M,'EREMO',1.75,1.5,.17,BI,.17);scritta(M,'S.ESPEDITO',1.75,1.2,.108,BI,.17,.17);
   so(M,1.8,5.6,-3.5,-.1,.05,1.05,c(.5,.49,.45,1));re(M,1.9,5.5,-.09,-.08,V3,.9);for(let k=0;k<7;k++){const q=T(0,52.6,1,52.6);tornito(7.4+k*.52,52.6,[[.3,-.12],[.38,.15+.1*(k%3)],[.12,.45+.12*(k%3)]],k%3==1?c(.7,.22,.2,1):V1,7)}}
  // comignoli
  for(const[s,t,h,col]of[[6,47,5.1,CC],[7.3,27.4,9.3,BI],[8.9,38,5.1,MA],[6.6,20.5,9,CC],[7.4,15.6,9.2,CC]]){box(s-.26,s+.26,t-.26,t+.26,3,h-.4,col);for(let k=0;k<3;k++)box(s-.36,s+.36,t-.32,t+.32,h-.4+k*.2,h-.26+k*.2,CO)}}

 // ---- terreno: ghiaia del cortile, terrapieno e muro in pietra lungo la strada ----
 {const GA=c(.68,.65,.58,1),GA2=c(.65,.62,.55,1),telo=(S,T0,T1,n,m,H)=>{for(let i=0;i<n;i++)for(let j=0;j<m;j++){const v=(i,j)=>{const t=T0+(T1-T0)*i/n,[a,b]=S(t),s=a+(b-a)*j/m;return[s,t,H(s,t)]};Q([v(i,j),v(i,j+1),v(i+1,j+1),v(i+1,j)],{c:Math.sin(i*2.1+j*1.3)>0?GA:GA2,up:1})}},piano=(s,t)=>Math.max(...[-1,1,3].map(s=>suolo(s,t)))+.12;
  // cortile in piano fino al ciglio, poi scarpata erbosa: la griglia a 5 m lo arrotonda
  telo(t=>[-3,4.4+(t>34?.8:0)],17.7,53,14,2,piano);for(let k=0;k<14;k++){const a=17.7+k*35.3/14,b=a+35.3/14;Q([[-3,a,piano(0,a)],[-3,b,piano(0,b)],[-5.2,b,suolo(-5.2,b)-.4],[-5.2,a,suolo(-5.2,a)-.4]],{c:c(.42,.47,.27,1),up:1})}
  telo(t=>[-3+(t-53)*.35,11.9],53,61,8,12,(s,t)=>Math.max(suolo(s,t),suolo(s-1.5,t),suolo(s+1.5,t),s<5.2?suolo(2,t):-9,t<53.1&&s<5.2?piano(s,t)-.24:-9)+.24);
  const L=[[5,-.6,-3.8],[7.6,1.3,-3.6],[9.5,4.2,-3.2],[10.6,8,-2.8],[10.9,12,-2.4],[11.2,14.1,-2.3]],I=[[4,1.6],[6,2.9],[8,4.4],[8,8.9],[7.3,12],[7.3,14.1]];
  for(let k=1;k<L.length;k++){const a=L[k-1],b=L[k],M=T(b[0],b[1],a[0],a[1]),f=(u,o,h)=>M.P(u?M.l:0,G+(u?a[2]:b[2])+h,o);q4(M.P(0,G-9,.2),M.P(M.l,G-9,.2),f(1,.2,-.15),f(0,.2,-.15),{c:PT});for(const o of[-.25,.27])q4(f(0,o,-.15),f(1,o,-.15),f(1,o,.12),f(0,o,.12),{c:GH});q4(f(0,-.25,.12),f(1,-.25,.12),f(1,.27,.12),f(0,.27,.12),{c:GH,up:1});
   Q([[a[0],a[1],a[2]-.12],[b[0],b[1],b[2]-.12],[...I[k],b[2]+.1],[...I[k-1],a[2]+.1]],{c:c(.42,.47,.27,1),up:1})}
  {const a=L[0],M=T(a[0],a[1],4,1.6);q4(M.P(0,G-9),M.P(M.l,G-9),M.P(M.l,G+a[2]),M.P(0,G+a[2]),{c:PT})}
  // cespugli sul terrapieno
  for(const[s,t,h,r]of[[6.9,2.2,1.5,.8],[8,3,1.2,.7],[8.9,4.6,1.7,.8],[9.3,6.6,1.3,.75],[9.5,8.8,1.5,.7],[9.4,11,1,.6]])tornito(s,t,[[r*.7,-4],[r,-3.2+h*.45],[r*.75,-3.2+h*.8],[.06,-3.2+h*1.1]],s*2%1>.5?V1:V2,8)}
 // ulivo davanti alla facciata, lavanda, bambù e bosco: posizioni dalle foto, altezze stimate
 chioma(...SE(2.4,-2.6),4.3,2,TO,OV);chioma(...SE(.9,-4.7),1.2,.85,SF,c(.36,.4,.36,1),0);
 for(const[s,t,h]of[[-5.4,49,8],[-5,52.5,9],[-4,56,8.5],[-6.8,55,9],[-6.6,51,8]])chioma(...SE(s,t),h,1.7,TO,c(.45,.55,.24,1));
 for(const[s,t,h,r]of[[-6.5,44,7,2.6],[-6.2,38.5,7.5,2.8],[-6,33,7,2.6],[-6.6,27.5,8,2.8],[-6.4,22,6.5,2.5],[-10,46,9,3.2],[-10.5,39,9,3.3],[-10.5,31,9.5,3.4],[-10,24,9,3.2],[-10,17,8.5,3],[-10,10,8,3],[-9.5,3,7.5,2.8],[-8.5,-4,6.5,2.5],[-14,-1,9,3.2],[-15,7,9,3.3],[-15,20,9.5,3.4],[-15,35,9.5,3.4],[-9,61,9,3.2],[19.5,2,7,2.6],[20,9,7.5,2.8],[20,16,7,2.6],[20.5,24,7.5,2.8],[20,32,7,2.6],[19,40,7,2.6],[18,47,7,2.6],[17.5,54,7.5,2.7],[24.5,6,8.5,3],[25,14,8.5,3.1],[25,28,8.5,3.1],[24,37,8,3],[23,50,8.5,3.1],[17.5,-6,7,2.6]])chioma(...SE(s,t),h,r,TO,Math.sin(s*3+t)>.1?V2:V1);
 chioma(...SE(-7.4,17.5),12,1.5,AB,V3)
}
/* ---------- castello di Badagnano: pianta dalle foto aeree regionali, altezze dal modello delle superfici del 2008, aspetto da foto pubbliche; lati non visibili dalla strada stimati ---------- */
// BD(a,b): a = metri lungo il fronte verso i campi, dalla torre verso sud-est; b = metri dal fronte verso la corte
const BD=(a,b)=>[10901.2+.737*a-.676*b,13992.8+.676*a+.737*b];
// edifici già presenti nei dati e sostituiti dal modello: torre, palazzo con l'ala, rustico, stalla
const bdQui=(x,z)=>[[10880.6,14043.2],[10905.2,13990.6],[10899,14013.3],[10879,14004.9]].some(q=>Math.hypot(x-q[0],z-q[1])<3);
function badagnano(tri){
 const{c,FE,FI,SC,q4,telaio}=arnesi(tri),{chioma,TO,AB,SF}=alberi(tri),G=218.2,B=-3;
 const PT=c(.7,.58,.42,3),PO=c(.76,.64,.46,3),PG=c(.6,.51,.4,3),MA=c(.72,.47,.34,3),CO=c(.66,.45,.33,4),CV=c(.56,.41,.32,4),ET=c(.47,.4,.35,1),LE=c(.27,.2,.15,1),PE=c(.42,.23,.17,1),CR=c(.93,.88,.76,1),CR2=c(.82,.76,.64,1),GR=c(.5,.58,.64,1),IN=c(.83,.72,.54,1),GH=c(.76,.72,.64,1),V1=c(.27,.4,.17,1),V2=c(.36,.47,.2,1),V3=c(.13,.23,.15,1),RO=c(.36,.2,.22,1),RU=c(.45,.27,.2,1);
 const p=(a,b,h)=>{const q=BD(a,b);return[q[0],G+h,q[1]]},T=(a0,b0,a1,b1)=>telaio(BD(a0,b0),BD(a1,b1)),Q=(L,o)=>q4(...L.map(a=>p(...a)),o),caso=(i,j=0)=>{const v=Math.sin(i*12.9898+j*78.233)*43758.5453;return v-Math.floor(v)};
 const re=(M,u0,u1,h0,h1,col,o=0,x)=>M.r(u0,G+h0,u1,G+h1,col,o,x),so=(M,u0,u1,h0,h1,o0,o1,col)=>M.blocco(u0,u1,G+h0,G+h1,o0,o1,col),X=T(0,0,1,0),box=(a0,a1,b0,b1,h0,h1,col)=>so(X,a0,a1,h0,h1,-b1,-b0,col),poli=(M,L,col,o=0)=>M.piatto(L.map(a=>[a[0],G+a[1]]),col,o);
 // muro con le lucine sotto la gronda; falda: i punti in ordine, con lo spessore della gronda
 const muro=(a0,b0,a1,b1,h,col=PT,luci=1,giu=B)=>{const M=T(a0,b0,a1,b1);re(M,0,M.l,giu,h,col,0,luci?{y:G+h,se:.2}:{});return M};
 const falda=(L,col=CO,sp=.16)=>{const g=L.map(a=>[a[0],a[1],a[2]-sp]);for(let k=2;k<L.length;k++){tri(p(...L[0]),p(...L[k-1]),p(...L[k]),{c:col,up:1});tri(p(...g[0]),p(...g[k-1]),p(...g[k]),{c:LE})}L.forEach((a,k)=>{const n=(k+1)%L.length;Q([g[k],g[n],L[n],a],{c:SC})})};
 const arco=(u,h0,hi,r,n=10)=>{const L=[[u-r,h0],[u+r,h0]];for(let k=0;k<=n;k++)L.push([u+r*Math.cos(k/n*Math.PI),hi+r*Math.sin(k/n*Math.PI)]);return L};
 const buche=(M,L,passo,u0,u1,no=()=>0)=>{L.forEach((h,j)=>{for(let u=u0+(j%2)*passo/2;u<u1;u+=passo)if(caso(u*3.7+M.l,h)>.55&&!no(u,h))re(M,u-.09,u+.09,h,h+.18,SC,.03)})};
 // finestra: cornice, vano, crocera e persiane (aperte, chiuse o assenti)
 const fin=(M,u,h,w,k,ante=0,cor=MA)=>{re(M,u-w/2-.12,u+w/2+.12,h-.1,h+k+.14,cor,.03);re(M,u-w/2,u+w/2,h,h+k,FI,.06);re(M,u-.03,u+.03,h,h+k,SC,.08);if(ante==1)for(const s of[-1,1])re(M,u+s*w*.77-w*.25,u+s*w*.77+w*.25,h-.03,h+k+.03,PE,.09);if(ante==2)for(const s of[-1,1])re(M,u+s*w*.25-w*.23,u+s*w*.25+w*.23,h,h+k,c(.2,.17,.15,1),.1)};
 const camino=(a,b,h,k,w=.36)=>{box(a-w,a+w,b-w,b+w,h-1,h+k,MA);box(a-w-.1,a+w+.1,b-w-.1,b+w+.1,h+k,h+k+.12,CV);for(const s of[-1,1])box(a+s*w-.07,a+s*w+.07,b-w,b+w,h+k+.12,h+k+.42,MA);box(a-w-.12,a+w+.12,b-w-.12,b+w+.12,h+k+.42,h+k+.52,CO)};
 // rampicante: manto a rilievo irregolare sopra una superficie P(u,v,o), presente dove dentro(u,v) è positivo
 const verde=[V1,V2,c(.33,.45,.16,1),c(.22,.35,.14,1),c(.45,.5,.2,1)];
 const manto=(P,nu,nv,dentro,sp,se=0)=>{const d=(i,j)=>{const w=dentro(i/nu,j/nv);return w<=0?0:sp*(.35+.65*caso(i+se*31,j))*Math.min(1,.35+w*3)},V=(i,j)=>P((i+(caso(i+se,j+9)-.5)*.7)/nu,(j+(caso(i+7,j+se)-.5)*.7)/nv,.05+d(i,j));
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const n=[d(i,j),d(i+1,j),d(i+1,j+1),d(i,j+1)].filter(q=>q>0).length;if(n<2)continue;const k=verde[Math.floor(caso(i+se*3,j*5+2)*5)],w=.8+.35*caso(i*3,j+se);q4(V(i,j),V(i+1,j),V(i+1,j+1),V(i,j+1),{c:[k[0]*w,k[1]*w,2+(k[2]-2)*w]})}};
 const suMuro=(M,u0,u1,h1,sp,dentro,se)=>manto((u,v,o)=>M.P(u0+(u1-u0)*u,G-.6+(h1+.6)*v,o),Math.round((u1-u0)/.55),Math.round(h1/.55),dentro,sp,se);

 // ---- torre: quattro muri vuoti in alto, col tetto a una falda nascosto più sotto ----
 {const a0=-.4,a1=8.4,b0=-.4,b1=10.8,H=14.9,s=.75,L=[[a0,b0],[a1,b0],[a1,b1],[a0,b1]],I=[[a0+s,b0+s],[a1-s,b0+s],[a1-s,b1-s],[a0+s,b1-s]];
  const N=T(...L[0],...L[1]),E=T(...L[1],...L[2]),S=T(...L[2],...L[3]),O=T(...L[3],...L[0]);
  for(const[M,col]of[[N,PG],[E,PO],[S,PO]])re(M,0,M.l,B,H,col,0,{y:G+H,se:.2});
  // muro verso la strada, traforato dalla finestrella ad arco da cui si vede il cielo
  {const u=O.l-5.1,w=.34,h0=11.9,h1=13.1;for(const[f,o]of[[O,0],[T(...I[0],...I[3]),0]]){const v=f==O?u:I[3][1]-I[0][1]-(f.l-(5.1-s))-0,m=f==O?u:5.1-s,l=f.l,x=f==O?{y:G+H,se:.2}:{};re(f,0,l,f==O?B:10,h0,PO,o);re(f,0,m-w,h0,H,PO,o,x);re(f,m+w,l,h0,H,PO,o,x);re(f,m-w,m+w,h1+w,H,PO,o);for(let k=0;k<6;k++){const A=k/6*Math.PI,D=(k+1)/6*Math.PI,x0=m+w*Math.cos(A),x1=m+w*Math.cos(D);poli(f,[[x0,h1+w*Math.sin(A)],[x0,h1+w+.01],[x1,h1+w+.01],[x1,h1+w*Math.sin(D)]],PO,o)}}
   for(const q of[-w,w])q4(O.P(u+q,G+h0,0),O.P(u+q,G+h0,-s),O.P(u+q,G+h1+.1,-s),O.P(u+q,G+h1+.1,0),{c:MA});q4(O.P(u-w,G+h0,0),O.P(u+w,G+h0,0),O.P(u+w,G+h0,-s),O.P(u-w,G+h0,-s),{c:MA,up:1})}
  for(const[i,j]of[[1,0],[2,1],[3,2]]){const M=T(...I[i],...I[j]);re(M,0,M.l,10,H,PG)}
  L.forEach((a,k)=>{const n=(k+1)%4;Q([[...a,H],[...L[n],H],[...I[n],H],[...I[k],H]],{c:CV,up:1})});
  // corsi di mattoni in sommità
  for(const M of[N,E,S,O]){so(M,-.12,M.l+.12,H-.02,H+.12,-.3,.14,CV);re(M,0,M.l,H-.28,H-.02,MA,.02)}
  Q([[a0+s,b0+s,10.9],[a1-s,b0+s,10.9],[a1-s,b1-s,12.3],[a0+s,b1-s,12.3]],{c:CO,up:1});
  buche(N,[13.3,11.3,9.2,6.9,4.5],1.75,1,8.2,(u,h)=>Math.abs(u-4.4)<.6&&h<11);re(S,5.2,5.42,13.4,13.62,SC,.03);{const D=Array.from({length:14},(_,k)=>[4.2+.36*Math.cos(k*.4488),11.6+.36*Math.sin(k*.4488)]);poli(S,D,c(.66,.63,.55,1),.06)}buche(O,[13.6,12.3,10.9],1.45,.8,10.8,u=>Math.abs(u-O.l+5.1)<.8);buche(E,[13.3,12.4],2.1,1,10.6);
  fin(N,4.3,8.8,.6,1.05);fin(N,4.5,5.5,.85,1.7,2);for(const u of[3.2,5.1])re(N,u-.14,u+.14,10.6,14.3,c(.74,.68,.58,3),.025);
  fin(S,1.7,4.3,1.1,1.15);
  // rampicanti: folti verso la strada e sull'angolo della corte, radi verso il giardino
  suMuro(O,-.3,O.l+.2,11.6,1.1,(u,v)=>(.86+.1*Math.sin(u*9)+.05*Math.sin(u*23)-(u>.85?(u-.85)*2:0))-v,1);suMuro(N,-.4,3.6,10.6,.8,(u,v)=>.93-u*1.05+.07*Math.sin(u*17)-v,3)}

 // ---- palazzo: fronte in pietra verso i campi, corte dall'altro lato ----
 {const a0=8.4,a1=28.3,b0=-1,b1=10.5,m=5.1,he=9.9,hi=10.1,hc=11.9,x=a=>a-a0,y=a=>a1-a;
  const N=muro(a0,b0,a1,b0,he),S=muro(a1,b1,a0,b1,hi,PO),E=T(a1,b0,a1,b1),O=T(a0,b1,a0,b0);poli(E,[[0,B],[E.l,B],[E.l,hi],[m-b0,hc],[0,he]],PO);poli(O,[[0,B],[O.l,B],[O.l,he],[b1-m,hc],[0,hi]],PG);
  falda([[a0,b0-.45,he-.1],[a1+.35,b0-.45,he-.1],[a1+.35,m,hc],[a0,m,hc]]);falda([[a1+.35,b1+.45,hi-.1],[a0,b1+.45,hi-.1],[a0,m,hc],[a1+.35,m,hc]]);so(T(a0,m,a1,m),0,a1-a0+.35,hc-.06,hc+.09,-.14,.14,CV);
  // fronte: marcapiano in mattoni, sopralzo più rosato, finestre rade come nelle foto
  re(N,0,N.l,7.45,he,c(.71,.55,.41,3),.015,{y:G+he,se:.2});re(N,0,N.l,7.4,7.58,MA,.05);
  fin(N,x(13.7),8.35,.85,1.3);fin(N,x(13.6),4.8,1.1,1.85,2);fin(N,x(19.5),4.4,.7,1.3);fin(N,x(9.6),5,.85,1.6,2,PE);fin(N,x(25),2.6,.8,.85);re(N,x(24.4),x(25.6),3.6,4.7,c(.76,.5,.38,3),.02);fin(N,x(19.3),1.5,.75,.95,0,PE);
  re(N,x(13),x(14.2),-.4,2.65,MA,.03);re(N,x(13.1),x(14.1),-.4,2.5,LE,.06);
  buche(N,[8.9,6.9,3.6],2.05,.8,19.6,(u,h)=>[[13.7,9],[13.6,6],[19.5,5],[25,3.6]].some(q=>Math.abs(u-x(q[0]))<1&&Math.abs(h-q[1])<1.4));
  // portico e tettoia
  Q([[13.4,b0,3.35],[17.8,b0,3.35],[17.8,-4,2.55],[13.4,-4,2.55]],{c:CO,up:1});Q([[13.4,b0,3.2],[17.8,b0,3.2],[17.8,-4,2.4],[13.4,-4,2.4]],{c:LE});for(const a of[13.6,17.6]){box(a-.1,a+.1,-3.9,-3.7,-1,2.45,LE)}box(13.4,17.8,-4,-3.85,2.35,2.55,LE);re(N,x(14.5),x(17.5),-.4,2.4,c(.3,.24,.2,1),.04);box(15,16.6,-3,-2.2,.35,.75,CR);
  Q([[8.5,b0,2.95],[11,b0,2.95],[11,-2.9,2.2],[8.5,-2.9,2.2]],{c:CV,up:1});for(const a of[8.6,10.9])box(a-.07,a+.07,-2.85,-2.7,-1,2.2,LE);
  // terrazza con ombrelloni chiusi e vasi
  box(10.5,26.2,-7.2,b0,-1,.06,GH);for(const a of[12.2,20.8]){box(a-.04,a+.04,-5.6,-5.52,0,2.7,LE);for(let k=0;k<7;k++){const v=(k,r)=>{const q=BD(a,-5.56);return[q[0]+r*Math.cos(k*.8976),0,q[1]+r*Math.sin(k*.8976)]},f=(k,r,h)=>{const q=v(k,r);q[1]=G+h;return q};q4(f(k,.24,1),f(k+1,.24,1),f(k+1,.05,2.6),f(k,.05,2.6),{c:CR})}}
  for(let k=0;k<13;k++){const a=11+k*1.22;box(a-.2,a+.2,-6.95,-6.55,0,.38,MA);chioma(...BD(a,-6.75),.95,.27,SF,k%3?V1:RU,0)}
  // verso la corte
  fin(S,y(14),4.5,1,1.8,1);fin(S,y(19.8),8.6,.85,1.2);re(S,y(15.9),y(15.82),7.6,8.9,SC,.03);fin(S,y(9.4),4.3,.9,1.15);for(const a of[12.1,15.8]){fin(S,y(a),1,.95,1.65,0,CR2);for(let k=-2;k<3;k++)re(S,y(a)+k*.17-.015,y(a)+k*.17+.015,1,2.65,FE,.11)}
  re(S,y(10.05),y(8.95),-.4,2.6,PE,.05);{const f=(a,d,h)=>p(a,b1+d,h);q4(f(8.6,.95,2.72),f(10.4,.95,2.72),f(10.4,0,3.1),f(8.6,0,3.1),{c:CO,up:1})}
  so(S,y(18.1),y(10.4),hi-.35,hi-.2,.3,.45,LE);
  // il grande rampicante: dalla torre al palazzo, con le finestre che restano libere; ortensie azzurre e cespugli al piede
  {const lin=(L,a)=>{for(let k=1;k<L.length;k++)if(a<=L[k][0])return L[k-1][1]+(L[k][1]-L[k-1][1])*(a-L[k-1][0])/(L[k][0]-L[k-1][0]);return L[L.length-1][1]},su=[[-.8,12.1],[1.5,12.5],[3.4,9.5],[5,10.3],[8,13.2],[10,12],[12,10.5],[13,9.5],[14.2,10.1],[15.2,9.7]],giu2=[[-.8,-1],[9.9,-1],[10.1,3.3],[11.4,3.9],[12.7,5.6],[13,6.7],[15.2,6.5]],M=T(15.2,10.85,-.8,10.85);
   manto((u,v,o)=>M.P(16*u,G-.6+14.2*v,o),30,27,(u,v)=>{const a=15.2-16*u,h=14.2*v-.6;if([6.7,9.4].some(q=>Math.abs(a-q)<.75)&&h>4&&h<5.7)return 0;return Math.min(lin(su,a)-h,h-lin(giu2,a)+.3)/3},1.3,2)}
  const BL=c(.42,.46,.72,1);for(let k=0;k<8;k++)chioma(...BD(3.4+k*.62,12.3+.25*caso(k)),.95,.42,SF,k%3==2?V1:BL,0);for(const[a,b,h,q]of[[10.9,11.4,2.1,.65],[13.2,11.5,2.4,.95],[14.6,11.3,2.7,.7],[17,11.4,1.7,.6]])chioma(...BD(a,b),h,q,SF,V2,0);
  fin(E,4,8,.5,.8);fin(E,8.6,4.6,.8,1.4,2);buche(E,[8.9,6.9,4.2,2],2.3,.9,11.2);
  camino(15.6,.2,10.4,1.3);camino(10,4.9,11.7,1.9,.26);camino(16.8,5,11.8,.9);camino(17.8,5.6,11.7,.9,.3)}

 // ---- ala verso la corte: corpo chiuso a est, portico profondo su pilastri a ovest, tetto a padiglione in fondo ----
 {const m=23.4,hc=8.9,k=.342,h=a=>hc-Math.abs(a-m)*k,E=muro(28.3,10.5,28.3,30,h(28.3)),O=muro(18.4,30,18.4,10.5,h(18.4),PO,0),S=T(28.3,30,18.4,30);re(S,0,S.l,B,7.15,PT);
  falda([[17.9,10.6,h(17.9)],[17.9,18.6,h(17.9)],[m,18.6,hc],[m,10.6,hc]]);falda([[12.7,18.6,h(12.7)],[12.7,30.3,h(12.7)],[18.6,30.3,h(18.6)],[m,25,hc],[m,18.6,hc]]);falda([[28.8,30.3,h(28.8)],[28.8,10.6,h(28.8)],[m,10.6,hc],[m,25,hc]]);falda([[18.6,30.3,h(18.6)],[28.8,30.3,h(28.8)],[m,25,hc]]);
  // pilastri in mattoni, travi e puntoni in legno
  for(const b of[19.1,24.4,29.7]){box(12.95,13.65,b-.35,b+.35,-1,h(13.3)-.25,MA);const M=T(13,b,18.4,b);q4(M.P(0,G+h(13)-.45,.1),M.P(5.4,G+h(18.4)-.45,.1),M.P(5.4,G+h(18.4)-.18,.1),M.P(0,G+h(13)-.18,.1),{c:LE});q4(M.P(0,G+h(13)-.45,-.1),M.P(5.4,G+h(18.4)-.45,-.1),M.P(5.4,G+h(18.4)-.18,-.1),M.P(0,G+h(13)-.18,-.1),{c:LE});so(M,0,5.4,4.5,4.72,-.1,.1,LE)}
  so(T(13.2,18.8,13.2,30),0,11.2,h(13.2)-.5,h(13.2)-.2,-.12,.12,LE);
  // verso la corte: gelosia in mattoni, passaggio scuro, porte sotto il portico
  re(O,14.7,18.3,3.3,5.9,MA,.03);re(O,14.9,18.1,3.5,5.7,SC,.05);for(let i=0;i<12;i++)for(let j=0;j<8;j++)if((i+j)%2)re(O,14.95+i*.265,15.2+i*.265,3.52+j*.27,3.78+j*.27,MA,.08);re(O,13,18.4,-.4,2.7,SC,.03);for(const u of[13,15.6,18.2])so(O,u-.25,u+.25,-1,3,0,.2,MA);so(O,12.7,18.7,2.65,2.95,0,.22,LE);
  poli(O,arco(3,-.4,2,1.2),SC,.04);poli(O,arco(8,-.4,1.6,.75),LE,.04);fin(O,5.7,1.3,.8,1.1);
  for(const u of[2.6,7,11.4,15.8]){fin(E,u,4.5,.75,1.15);u!=7?fin(E,u,1.3,.75,1.1):(re(E,u-.65,u+.65,-.5,2.3,MA,.03),re(E,u-.5,u+.5,-.5,2.2,LE,.06))}buche(E,[6.3,3.3],2.3,1.2,19)}

 {const ruota=(M,u,h,q,o)=>{for(const e of[o,o+.22])poli(M,Array.from({length:12},(_,k)=>[u+q*Math.cos(k*.5236),h+q*Math.sin(k*.5236)]),c(.08,.08,.09,1),e)};
  {const M=T(18,27.9,13.2,27.9),W=c(.94,.95,.96,1);so(M,.2,3.7,.4,2.4,-1,1,W);so(M,3.7,4.7,.4,1.3,-1,1,W);for(const e of[-1,1])q4(M.P(3.7,G+1.3,e),M.P(4.45,G+1.3,e),M.P(3.75,G+2.4,e),M.P(3.7,G+2.4,e),{c:W});q4(M.P(4.45,G+1.3,-1),M.P(4.45,G+1.3,1),M.P(3.75,G+2.4,1),M.P(3.75,G+2.4,-1),{c:FE});for(const u of[1,3.9])for(const o of[-1.05,.85])ruota(M,u,.34,.34,o)}
  {const M=T(17.8,21.8,13.8,21.8),W=c(.5,.53,.57,1);so(M,0,3.9,.35,.95,-.85,.85,W);so(M,.6,2.9,.95,1.5,-.75,.75,FE);so(M,.7,2.8,1.42,1.52,-.76,.76,W);for(const u of[.75,3.1])for(const o of[-.9,.7])ruota(M,u,.32,.32,o)}}
 // ---- stalla moderna intonacata: due falde sfalsate, finestre a nastro, portone sulla testata ----
 {const L=[13.9,14.6],R=[24.5,25.2],D=[31.1,31.9],b0=30.6,b1=56,hg=4.1,hc=7,h2=5.8,hd=4;
  const O=muro(L[1],b1,L[0],b0,hg,CR),E=muro(D[0],b0,D[1],b1,hd,CR),S=T(D[1],b1,L[1],b1),N=T(L[0],b0,D[0],b0),r=D[1]-R[1],l=S.l;
  poli(S,[[0,B],[r,B],[r,h2],[0,hd]],CR);poli(S,[[r,B],[l,B],[l,hg],[r,hc]],CR);poli(N,[[0,B],[R[0]-L[0],B],[R[0]-L[0],hc],[0,hg]],CR2);poli(N,[[R[0]-L[0],B],[N.l,B],[N.l,hd],[R[0]-L[0],h2]],CR2);{const M=T(R[0],b0,R[1],b1);re(M,0,M.l,h2-.1,hc,CR2)}
  falda([[L[0]-.5,b0-.1,hg-.12],[L[1]-.5,b1+.35,hg-.12],[R[1]+.25,b1+.35,hc+.06],[R[0]+.25,b0-.1,hc+.06]],ET);falda([[D[1]+.4,b1+.35,hd-.1],[D[0]+.4,b0-.1,hd-.1],[R[0],b0-.1,h2],[R[1],b1+.35,h2]],c(.68,.53,.42,1));
  for(let k=0;k<6;k++){const u=k*O.l/6;so(O,u-.02,u+.3,-1,hg-.15,0,.12,CR2);re(O,u+.45,u+O.l/6-.2,2.35,3.4,CR2,.03);for(let j=0;j<5;j++){const v=u+.55+j*.7;re(O,v,v+.56,2.45,3.3,FI,.05)}so(O,u+.4,u+.48,0,hg-.1,.05,.14,LE);re(E,u+.6,u+O.l/6-.5,2.3,3.2,FI,.04)}so(O,O.l-.3,O.l,-1,hg-.15,0,.12,CR2);
  // portone e porticina in lamiera grigia
  re(S,r+.15,r+4.65,-.4,4.3,GR,.05);for(let k=0;k<5;k++)re(S,r+.12+k*1.125,r+.2+k*1.125,-.4,4.3,c(.36,.42,.47,1),.07);for(const h of[.9,2.3,3.4])re(S,r+.15,r+4.65,h,h+.07,c(.4,.46,.51,1),.07);so(S,r-1.6,r+6.6,4.42,4.62,0,.18,CR2);re(S,l-2.5,l-.8,-.4,2.3,GR,.05);re(S,0,l,-1,.35,CR2,.02)}

 // ---- rustico in mattoni lungo la strada: corpo alto, fienile basso con la testata aperta, portichetto ----
 {const a0=-10.9,a1=-.9,m=-5.9,b0=19.6,b1=25.6,b2=36.2,H=7.6,HC=9.5,h=4.6,hc=6.6;
  const N=T(a0,b0,a1,b0),S=T(a1,b1,a0,b1),sag=(M,g,k)=>poli(M,[[0,B],[M.l,B],[M.l,g],[M.l/2,k],[0,g]],MA);sag(N,H,HC);sag(S,H,HC);const O=muro(a0,b1,a0,b0,H,MA),E=muro(a1,b0,a1,b1,H,MA);
  falda([[a0-.5,b0-.3,H-.18],[a0-.5,b1+.3,H-.18],[m,b1+.3,HC],[m,b0-.3,HC]],CV);falda([[a1+.5,b1+.3,H-.18],[a1+.5,b0-.3,H-.18],[m,b0-.3,HC],[m,b1+.3,HC]]);
  // lato strada: fascia intonacata in basso, archi ciechi, finestra e apertura sotto la gronda
  re(O,0,O.l,B,2.9,PG,.015);re(O,0,O.l,2.9,3.08,CR2,.05);for(const u of[0,O.l-.5])so(O,u,u+.5,B,H-.1,0,.12,MA);for(const u of[1.7,4.3])for(let j=0;j<8;j++){const f=(j,r)=>O.P(u+r*Math.cos(j/8*Math.PI),G+5.7+r*Math.sin(j/8*Math.PI),.05);q4(f(j,.95),f(j+1,.95),f(j+1,1.15),f(j,1.15),{c:c(.58,.32,.22,3)})}
  fin(O,3,4.3,.8,1.55);re(O,2.4,3.6,6.55,7.3,SC,.04);poli(O,arco(3.1,.2,1.3,.9),SC,.05);re(N,3.8,6.2,3.6,5.6,SC,.03);fin(E,3,4.2,.8,1.4);poli(E,arco(3,-.6,1.9,1.3),SC,.04);
  // fienile basso
  const O2=muro(a0+.15,b2,a0+.15,b1,h,MA),E2=muro(a1,b1,a1,31,h,MA),bf=31;{const M=T(a1,bf,a0+.15,bf);poli(M,[[0,B],[M.l,B],[M.l,h],[M.l/2,hc-.1],[0,h]],PG)}so(T(a1-.15,bf,a1-.15,b2),0,b2-bf,h-.42,h-.15,-.12,.12,LE);falda([[a0-.35,b1,h-.18],[a0-.35,b2+.4,h-.18],[m,b2+.4,hc],[m,b1,hc]],CV);falda([[a1+.5,b2+.4,h-.18],[a1+.5,b1,h-.18],[m,b1,hc],[m,b2+.4,hc]]);
  re(O2,4.2,O2.l-.6,-.5,3.5,IN,.02);re(O2,0,O2.l,3.5,3.62,MA,.06);for(const u of[0,3.6,7.2])so(O2,u,u+.55,B,h-.1,0,.13,MA);poli(O2,arco(8.6,.3,1.9,.5),CR2,.05);re(O2,1.6,2.2,2.7,3.5,SC,.04);re(O2,.6,3.5,-.5,2.6,PG,.02);
  poli(E2,arco(2.7,-.6,1.7,1.5),SC,.05);
  // testata aperta: piloni d'angolo, capriata, parete scura arretrata
  {const F=T(a1,b2,a0+.15,b2),l=F.l,u=l/2;for(const v of[0,l-.7])so(F,v,v+.7,B,h-.1,-.7,.03,MA);so(F,0,l,h-.45,h-.18,-.25,0,LE);so(F,u-.12,u+.12,h-.2,hc-.2,-.22,-.02,LE);for(const s of[-1,1])for(const[x,y,z,w]of[[l/2,h-.1,0,hc-.2],[l*.24,h-.2,0,h+.9]])q4(F.P(u+s*x,G+y-.13,.01),F.P(u+s*z,G+w-.13,.01),F.P(u+s*z,G+w+.1,.01),F.P(u+s*x,G+y+.1,.01),{c:LE});
   // portichetto davanti: due terzi coperti in coppi, il resto con le travi nude
   for(const v of[l-.35,l-3.4,l-6.6,.35])so(F,v-.32,v+.32,B,3.1,2.05,2.7,MA);so(F,0,l,3.1,3.35,2.25,2.5,LE);const w=l*.36;q4(F.P(w,G+4.2,0),F.P(l+.25,G+4.2,0),F.P(l+.25,G+3.35,2.95),F.P(w,G+3.35,2.95),{c:CO,up:1});q4(F.P(w,G+4.08,0),F.P(l+.25,G+4.08,0),F.P(l+.25,G+3.2,2.95),F.P(w,G+3.2,2.95),{c:LE});q4(F.P(w,G+3.2,2.95),F.P(l+.25,G+3.2,2.95),F.P(l+.25,G+3.35,2.95),F.P(w,G+3.35,2.95),{c:SC});
   for(const v of[.4,1.5,2.5])for(const e of[-.07,.07])q4(F.P(v+e,G+4,0),F.P(v+e,G+3.25,2.9),F.P(v+e,G+3.42,2.9),F.P(v+e,G+4.17,0),{c:LE});
   // il trattore rosso sotto la tettoia
   {const R=c(.78,.14,.1,1),NE=c(.09,.09,.1,1),M=T(-7.6,33.6,-3.2,33.2),ruota=(u,q,o)=>{const f=(k,e)=>M.P(u+q*Math.cos(k*.4488),G+q+q*Math.sin(k*.4488),e);for(let k=0;k<14;k++){tri(f(k,o),f(k+1,o),M.P(u,G+q,o),{c:NE});tri(f(k,o+.35),f(k+1,o+.35),M.P(u,G+q,o+.35),{c:k%2?NE:R});q4(f(k,o),f(k+1,o),f(k+1,o+.35),f(k,o+.35),{c:NE})}};
    for(const o of[-1,.65])ruota(.9,.8,o);for(const o of[-.85,.5])ruota(3.3,.5,o);so(M,1.7,3.9,.75,1.5,-.4,.4,R);so(M,3.9,3.98,.8,1.45,-.36,.36,NE);so(M,.3,1.7,.7,1.2,-.6,.6,R);for(const u of[.35,1.6])for(const o of[-.6,.54])so(M,u,u+.07,1.2,2.5,o,o+.07,NE);so(M,.2,1.8,2.5,2.62,-.7,.7,R)}}
  // rudere coperto d'edera verso l'ingresso e muro rosso accanto al passo carraio
  {const L=[[-10.5,14.6],[-4.4,14.6],[-4.4,19.6],[-10.5,19.6]];for(const[k,n]of[[0,1],[1,2],[3,0]]){const M=muro(...L[k],...L[n],5.3,k?MA:PT,0);suMuro(M,-.3,M.l+.3,6.1,.7,(u,v)=>.92+.08*Math.sin(u*9+k)-v-(k==0&&Math.abs(u-.45)<.13&&v<.45?1:0),6+k)}Q([[-10.5,14.6,5.3],[-4.4,14.6,5.3],[-4.4,19.6,5.9],[-10.5,19.6,5.9]],{c:CV,up:1});manto((u,v,o)=>p(-10.6+6.3*u,14.5+5.2*v,5.4+.5*v+o),11,9,()=>.5,.9,9);
   const M=T(-15.8,14.4,-12.2,14.1);poli(M,[[0,B],[M.l,B],[M.l,1.7],[M.l*.45,2.7],[0,1.9]],MA);re(M,0,M.l,B,.1,PT,.02);const R=T(-12.2,14.5,-15.8,14.8);poli(R,[[0,B],[R.l,B],[R.l,1.9],[R.l*.55,2.7],[0,1.7]],MA);for(const[u0,g0,u1,g1]of[[0,1.9,.45,2.7],[.45,2.7,1,1.7]])q4(M.P(u0*M.l,G+g0,0),M.P(u1*M.l,G+g1,0),M.P(u1*M.l,G+g1,-.4),M.P(u0*M.l,G+g0,-.4),{c:V1,up:1});suMuro(M,0,M.l,2.8,.35,(u,v)=>v-.72+.06*Math.sin(u*20)>0?(.98-Math.abs(u-.45)*.55-v>0?.4:0):0,11)}
  // edera: colata sul tetto del fienile e sullo spigolo del corpo alto
  manto((u,v,o)=>p(a0-.4+5.4*v,b1+.6+6*u,h-.15+2.05*v+o),12,10,(u,v)=>.95-Math.abs(u-.5)*1.4-.35*v*(u>.6?2:1)+.1*Math.sin(v*15),.35,12);suMuro(O2,5.2,8,4.7,.6,(u,v)=>v-.35*Math.abs(Math.sin(u*7))-.1,13);suMuro(N,-.3,6.5,8.4,.7,(u,v)=>.9-u*.75-v,14);suMuro(O,O.l-1,O.l+.3,7.4,.6,(u,v)=>.15+u*.9-v+.15,15)}

 // ---- siepi di lauro: volume a cinque facce irregolari lungo una spezzata in coordinate della mappa ----
 const siepe=(L,h,w,passo=1.3)=>{const P=[];for(let k=1;k<L.length;k++){const[a,b]=[L[k-1],L[k]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/passo));for(let j=0;j<n+(k==L.length-1);j++)P.push([a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n,(b[1]-a[1])/l,-(b[0]-a[0])/l])}
  const F=[[-1,0],[-1.05,.45],[-.8,.9],[0,1],[.8,.9],[1.05,.45],[1,0]],V=(i,j)=>{const q=P[i],r=.8+.4*caso(i*3+1,j+L.length),o=F[j][0]*w/2*r,y=quota(q[0],q[1]);return[q[0]+q[2]*o,y-(j%6?0:.5)+h*F[j][1]*(.88+.24*caso(i,j+5)),q[1]+q[3]*o]};
  for(let i=0;i<P.length-1;i++)for(let j=0;j<6;j++){const k=[V1,c(.24,.37,.15,1),c(.31,.43,.17,1)][Math.floor(caso(i,j)*3)],s=.82+.3*caso(j,i);q4(V(i,j),V(i+1,j),V(i+1,j+1),V(i,j+1),{c:[k[0]*s,k[1]*s,2+(k[2]-2)*s]})}
  for(const i of[0,P.length-1]){for(let j=1;j<5;j++)tri(V(i,0),V(i,j),V(i,j+1),{c:V1});tri(V(i,0),V(i,5),V(i,6),{c:V1})}};
 siepe([[10891.5,13994.5],[10886.8,13989.4],[10882,13984.8],[10881.5,13981.5],[10884.5,13977]],2.4,2.1);siepe([[10884.5,13977],[10889.8,13971.8],[10897,13966.8],[10905.5,13962.4],[10914.5,13959.4],[10925,13958],[10937.5,13958]],3.3,2.3);siepe([[10938.5,13959],[10933,13968.2],[10924.5,13978.3],[10918.5,13985.5]],3.6,2.6);siepe([[10874.2,13995.2],[10877.5,13991.6]],4.4,3.6,1);
 siepe([[10872.5,13998.5],[10867.8,14005.5],[10864.3,14013.5]],1.7,2.4);
 // ---- giardino, alberi e pilastrino votivo al bivio: posizioni dalle foto aeree, altezze stimate ----
 for(const[x,z,h,r,F,k]of[[10886.3,13980.8,5.6,2.9,TO,RO],[10898.6,13977.5,5,2.2,TO,V1],[10908.5,13969.5,5.2,2.4,TO,V1],[10916,13963.5,5,2.2,TO,V2],[10925.5,13963.5,5.4,2.7,TO,V2],[10932.5,13964,4,1.7,TO,V1],[10917.8,13974,4.4,1.8,TO,V1],[10922.5,13975.5,4.6,2.2,SF,V3],[10904.5,13976.5,3,1.3,TO,V2],[10890.5,13986.5,4,1.7,TO,V2],[10907.6,13989.2,5,1.7,TO,RU],[10911.8,13981,4.2,2.3,SF,c(.6,.66,.22,1)],[10921.8,14025.5,9,4.9,TO,V3],[10924,14036,4.5,2,TO,V1],[10933.5,14027.5,4.4,2.1,TO,V1],[10915.5,14020.5,1.7,1.1,SF,RU],[10901,14041.5,6,2.7,TO,V1],[10906,14044,5,2.2,TO,V2],[10887.5,14028,2.2,1.3,SF,V3],[10865.5,14020.5,3,1.7,TO,V2],[10862,14031,3.4,1.9,TO,V1]])chioma(x,z,h,r,F,k,F==SF?0:1);
 {const M=telaio([10877.4,13967.9],[10878.5,13969]),l=M.l,y=quota(10878,13968.4)-G,so2=(a,b,e,f,o,q,k)=>so(M,a,b,y+e,y+f,o,q,k);so2(-.1,l+.1,-.5,.15,-.95,.1,PG);so2(0,.3,.1,1.35,-.8,0,MA);so2(l-.3,l,.1,1.35,-.8,0,MA);so2(.3,l-.3,.1,1.4,-.8,-.55,PG);const n=8,f=(k,r,o)=>M.P(l/2+r*Math.cos(k/n*Math.PI),G+y+1.35+r*.85*Math.sin(k/n*Math.PI),o);for(let k=0;k<n;k++){q4(f(k,l/2-.3,0),f(k+1,l/2-.3,0),f(k+1,l/2,0),f(k,l/2,0),{c:MA,n:M.n});q4(f(k,l/2,0),f(k+1,l/2,0),f(k+1,l/2,-.8),f(k,l/2,-.8),{c:MA});tri(f(k,l/2,-.8),f(k+1,l/2,-.8),M.P(l/2,G+y+1.35,-.8),{c:MA});tri(f(k,l/2-.3,-.55),f(k+1,l/2-.3,-.55),M.P(l/2,G+y+1.35,-.55),{c:PG})}}
 {const h=quota(10904.9,13987.6)-G,M=telaio([10903.9,13987.6],[10905.9,13987.6]);so(M,0,2,h-.5,h+2,-1,1,LE);so(M,-.15,2.15,h+2,h+2.14,-1.15,1.15,CR);const k=quota(10912.7,13976.2)-G,D=telaio([10912,13976.2],[10913.4,13976.2]);so(D,0,1.4,k+.68,k+.76,-.5,.5,CR);for(const u of[.1,1.2])so(D,u,u+.1,k-.2,k+.7,-.1,.1,CR)}
 // resti di muri bassi del vecchio recinto a sud-est
 {const L=[[10909.3,14036.8],[10918.3,14043.8],[10911.5,14052.8]];for(let k=1;k<3;k++){const M=telaio(L[k-1],L[k]);so(M,0,M.l,-1.5,.9,-.2,.2,PG);so(M,-.05,M.l+.05,.9,1,-.27,.27,MA)}}
}
/* ---------- Castell'Arquato: piante dalle foto aeree regionali, altezze dal modello delle superfici del 2008, aspetto da foto pubbliche; lati non visibili e interni stimati ---------- */
// PD(a,b): Palazzo del Podestà, a = metri lungo il fronte sulla piazza da sud-ovest a nord-est, b = metri dal fronte principale verso il retro (negativi verso la piazza)
const PD=(a,b)=>[18423+.59*a-.807*b,13695.7-.807*a-.59*b];
// CO(s,t): Collegiata, s = metri dalla facciata verso le absidi, t = metri dal fianco destro della navata verso la piazza
const CO=(s,t)=>[18426.9+.815*s-.58*t,13735.4-.58*s-.815*t];
// parte del poligono L dove la funzione lineare f non è negativa
const taglia=(L,f)=>{const R=[];L.forEach((a,k)=>{const b=L[(k+1)%L.length],u=f(a),v=f(b);if(u>=0)R.push(a);if(u>=0!=v>=0){const t=u/(u-v);R.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}});return R};
function castellArquato(tri){
 const{c,FE,FI,SC,q4,telaio}=arnesi(tri),{chioma,TO,AB,SF}=alberi(tri),caso=(i,j=0)=>{const v=Math.sin(i*12.9898+j*78.233)*43758.5453;return v-Math.floor(v)};
 const BR=c(.67,.49,.35,7),BR2=c(.61,.43,.31,7),BP=c(.75,.55,.4,7),AR=c(.77,.67,.49,3),AR2=c(.7,.61,.47,3),SA=c(.7,.62,.48,3),SB=c(.6,.54,.45,3),CO1=c(.6,.46,.36,4),CO2=c(.68,.46,.35,4),LE=c(.26,.18,.13,1),PE=c(.42,.22,.17,1),CR=c(.86,.8,.68,1),IN=c(.8,.72,.6,1),GR=c(.62,.6,.55,1),ME=c(.72,.42,.3,1),BI=c(.93,.92,.88,1),VE=c(.2,.3,.15,1),VE2=c(.27,.38,.17,1),CE=c(.17,.27,.2,1),CI=c(.6,.575,.51,6),CI2=c(.45,.43,.39,6);
 // curva di un arco: c0 = 0 a tutto sesto, maggiore di zero a sesto acuto
 const curva=(r,c0=0,n=10)=>Array.from({length:n+1},(_,k)=>{const x=r*Math.cos(Math.PI*k/n);return[x,Math.sqrt(Math.max(0,(r+c0)**2-(Math.abs(x)+c0)**2))]});
 const vano=(u,h0,hi,r,c0=0,n=8)=>[[u-r,h0],[u+r,h0],...curva(r,c0,n).map(q=>[u+q[0],hi+q[1]])];
 // parete con aperture ad arco passanti; A: centro v, raggio r, imposta hi, acutezza c0, davanzale par
 const arcate=(M,u0,u1,h0,h1,A,col,sp=.5,co=ME)=>{A=[...A].sort((a,b)=>a.v-b.v);const Q=(a,b,e,f)=>{for(const o of[0,-sp])q4(M.P(a,e,o),M.P(b,e,o),M.P(b,f,o),M.P(a,f,o),{c:col,n:o?M.n.map(x=>-x):M.n})};let u=u0;
  for(const a of A){Q(u,a.v-a.r,h0,h1);if(a.par>h0)M.blocco(a.v-a.r,a.v+a.r,h0,a.par,-sp,0,a.cp||col);const L=curva(a.r,a.c0||0,10).map(q=>[a.v+q[0],a.hi+q[1]]);
   for(let k=1;k<L.length;k++){const[p,q]=[L[k-1],L[k]];for(const o of[0,-sp])q4(M.P(q[0],q[1],o),M.P(p[0],p[1],o),M.P(p[0],h1,o),M.P(q[0],h1,o),{c:col,n:o?M.n.map(x=>-x):M.n});q4(M.P(p[0],p[1],0),M.P(q[0],q[1],0),M.P(q[0],q[1],-sp),M.P(p[0],p[1],-sp),{c:co});
    const f=(q,d)=>{const x=q[0]-a.v,y=q[1]-a.hi,l=Math.hypot(x,y)||1;return M.P(q[0]+x/l*d,q[1]+y/l*d,.03)};q4(f(p,0),f(q,0),f(q,.28),f(p,.28),{c:co,n:M.n})}
   for(const s of[-1,1])q4(M.P(a.v+s*a.r,Math.max(h0,a.par||h0),0),M.P(a.v+s*a.r,Math.max(h0,a.par||h0),-sp),M.P(a.v+s*a.r,a.hi,-sp),M.P(a.v+s*a.r,a.hi,0),{c:co});u=a.v+a.r}Q(u,u1,h0,h1)};
 // merli ghibellini, a coda di rondine
 const merli=(M,u0,u1,h,n,w,alt,o0,o1,col)=>{const p=(u1-u0)/n;for(let k=0;k<n;k++){const u=u0+(k+.5)*p-w/2,A=[[0,0],[w,0],[w,alt],[w/2,alt*.66],[0,alt]];for(const o of[o0,o1])for(const f of[[0,1,3],[1,2,3],[0,3,4]])tri(...f.map(j=>M.P(u+A[j][0],h+A[j][1],o)),{c:col,n:o==o1?M.n:M.n.map(x=>-x)});for(const[i,j]of[[1,2],[2,3],[3,4],[4,0]])q4(M.P(u+A[i][0],h+A[i][1],o0),M.P(u+A[j][0],h+A[j][1],o0),M.P(u+A[j][0],h+A[j][1],o1),M.P(u+A[i][0],h+A[i][1],o1),{c:col,up:i==2||i==3?1:0})}};
 const buche=(M,u0,u1,h0,h1,no=()=>0)=>{for(let h=h0,j=0;h<h1;h+=1.75,j++)for(let u=u0+.6+(j%2)*.8;u<u1-.4;u+=1.9)if(caso(u*3.1+M.l,h)>.35&&!no(u,h))M.r(u-.1,h,u+.1,h+.2,SC,.03)};
 const lampione=(x,z)=>{const y=quota(x,z),M=telaio([x-.05,z],[x+.05,z]);M.blocco(0,.1,y-.3,y+3.4,-.05,.05,FE);M.blocco(-.14,.24,y+3.4,y+3.85,-.19,.19,c(1,.86,.5,2));M.blocco(-.2,.3,y+3.85,y+3.95,-.25,.25,FE)};
 // muretto lungo una spezzata, con copertina
 const muretto=(L,h,sp,col,cop=ME)=>{for(let k=1;k<L.length;k++){const M=telaio(L[k-1],L[k]),n=Math.max(1,Math.round(M.l/4));for(let j=0;j<n;j++){const u=j/n*M.l,v=(j+1)/n*M.l,q=[u,v].map(w=>{const p=M.P(w,0);return quota(p[0],p[2])}),f=(i,o,e)=>M.P(i?v:u,q[i]+e,o);for(const o of[-sp/2,sp/2])q4(f(0,o,-1.5),f(1,o,-1.5),f(1,o,h),f(0,o,h),{c:col,n:o>0?M.n:M.n.map(x=>-x)});q4(f(0,-sp/2-.05,h),f(1,-sp/2-.05,h),f(1,sp/2+.05,h),f(0,sp/2+.05,h),{c:cop,up:1})}for(const u of[0,M.l]){const p=M.P(u,0),y=quota(p[0],p[2]);q4(M.P(u,y-1.5,-sp/2),M.P(u,y-1.5,sp/2),M.P(u,y+h,sp/2),M.P(u,y+h,-sp/2),{c:col})}}};

 /* ---- case: ogni voce ha tipo di tetto, quota di gronda e di colmo, linea di colmo e pianta ---- */
 const CASE=(V.borgo||[]).map(b=>{const P=[];for(let k=7;k<b.length;k+=2)P.push([18000+b[k]/10,13000+b[k+1]/10]);const x=P.reduce((a,q)=>a+q[0],0)/P.length,z=P.reduce((a,q)=>a+q[1],0)/P.length;return{t:b[0]&7,s:b[0]>>3,e:b[1]/10,k:b[2]/10,r:[[18000+b[3]/10,13000+b[4]/10],[18000+b[5]/10,13000+b[6]/10]],P,x,z,R:Math.max(...P.map(q=>Math.hypot(q[0]-x,q[1]-z)))}});
 const dentro=(P,x,z)=>{let d=false;P.forEach((a,k)=>{const b=P[(k+1)%P.length];if(a[1]>z!=b[1]>z&&x<a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]))d=!d});return d};
 const TINTE=[SA,SA,SB,AR2,c(.72,.57,.43,7),c(.66,.58,.46,3),SA,c(.76,.68,.55,3)],INTO=[c(.88,.78,.58,1),c(.85,.7,.52,1),c(.84,.66,.52,1),c(.9,.84,.7,1),c(.8,.62,.45,1)],ANTE=[PE,PE,c(.33,.2,.14,1),c(.27,.35,.27,1),c(.5,.3,.2,1)];
 CASE.forEach((K,id)=>{
  const[a,b]=K.r,l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l,lato=q=>-(q[0]-a[0])*dz+(q[1]-a[1])*dx,lungo=q=>(q[0]-a[0])*dx+(q[1]-a[1])*dz,D=K.k-K.e,F=[];
  const mx=Math.max(...K.P.map(lato)),mn=Math.min(...K.P.map(lato)),u0=Math.min(...K.P.map(lungo)),u1=Math.max(...K.P.map(lungo));
  if(K.t==4){const w=Math.abs(mx)>Math.abs(mn)?mx:mn;F.push(q=>K.k-D*lato(q)/w)}
  else{const p=D/Math.max(1.5,(mx-mn)/2);F.push(q=>K.k-D*lato(q)/Math.max(1.5,mx),q=>K.k-D*lato(q)/Math.min(-1.5,mn));if(K.t&1)F.push(q=>K.e+(lungo(q)-u0)*p);if(K.t&2)F.push(q=>K.e+(u1-lungo(q))*p)}
  const alto=q=>Math.min(...F.map(f=>f(q)));K.alto=alto;
  // gronda: pianta allargata di 40 cm
  const n=K.P.length,G=K.P.map((q,k)=>{const p=K.P[(k+n-1)%n],r=K.P[(k+1)%n],N=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[(b[1]-a[1])/l,-(b[0]-a[0])/l]},s=N(p,q),t=N(q,r),m=1+s[0]*t[0]+s[1]*t[1],w=.4/Math.max(.5,m);return[q[0]+(s[0]+t[0])*w,q[1]+(s[1]+t[1])*w]});
  const gt=.88+.22*caso(id,3),CT=caso(id,5)>.86?CO2:[.62*gt,.475*gt,.37*gt+8],inta=K.z<13600&&!K.s,TI=K.s==1?c(.74,.58,.46,7):K.s==4?SB:K.s==5||K.s==6?AR2:inta&&caso(id,1)<.45?INTO[Math.floor(caso(id,2)*5)]:TINTE[Math.floor(caso(id,2)*8)],AN=K.s==1?c(.46,.27,.21,1):ANTE[Math.floor(caso(id,4)*5)];
  F.forEach((f,i)=>{let C=G;F.forEach((g,j)=>{if(j!=i&&C.length)C=taglia(C,q=>g(q)-f(q))});if(C.length>2)for(let k=1;k<C.length-1;k++)tri(...[C[0],C[k],C[k+1]].map(q=>[q[0],f(q)+.12,q[1]]),{c:CT,up:1})});
  G.forEach((q,k)=>{const r=G[(k+1)%n],T=[0,1];F.forEach((f,i)=>F.forEach((g,j)=>{if(j>i){const u=f(q)-g(q),v=f(r)-g(r);if(u*v<0)T.push(u/(u-v))}}));T.sort((a,b)=>a-b);const A=K.P[k],B=K.P[(k+1)%n],L=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],Lw=Math.hypot(B[0]-A[0],B[1]-A[1]);if(Lw<.4)return;
   const M=telaio(A,B),g0=Math.min(quota(...A),quota(...B),quota(...L(A,B,.5)))-1.5,no=(x,z,h)=>CASE.some(o=>o!=K&&Math.abs(o.x-x)<o.R&&Math.abs(o.z-z)<o.R&&o.e+(o.k-o.e)*.4>h&&dentro(o.P,x,z));
   const pt=(q,y)=>[q[0],y,q[1]],EF=(u,o=.8)=>{const p=M.P(u*Lw,0,o);return no(p[0],p[2],K.e-2)},cieco=EF(.5)&&EF(.2)&&EF(.8);
   for(let i=1;i<T.length;i++){const s=T[i-1],t=T[i];if(t-s<1e-6)continue;const q0=L(q,r,s),q1=L(q,r,t),a0=L(A,B,s),a1=L(A,B,t);q4(pt(q0,alto(q0)-.08),pt(q1,alto(q1)-.08),pt(q1,alto(q1)+.12),pt(q0,alto(q0)+.12),{c:SC});if(cieco)q4(pt(a0,g0),pt(a1,g0),pt(a1,alto(a1)),pt(a0,alto(a0)),{c:TI,n:M.n});else{q4(pt(q0,alto(q0)-.08),pt(q1,alto(q1)-.08),pt(a1,alto(a1)-.08),pt(a0,alto(a0)-.08),{c:LE});q4(pt(a0,g0),pt(a1,g0),pt(a1,alto(a1)),pt(a0,alto(a0)),{c:TI,n:M.n,y:Math.min(alto(a0),alto(a1)),se:.2})}}
   if(cieco||Lw<2.4||K.s==5)return;
   // finestre con persiane, porte e grate
   const nf=Math.max(1,Math.floor((Lw-.7)/(3+.8*caso(id,6)))),gx=u=>{const p=M.P(u,0,.3);return quota(p[0],p[2])},gm=gx(Lw/2),pi=Math.max(1,Math.round((K.e-gm)/3.1)),po=Math.floor(caso(id*3+k,7)*nf);
   for(let j=0;j<nf;j++){const u=(j+.5)/nf*Lw+(caso(id+j,k)-.5)*.5,x=M.P(u,0,.9);for(let i=0;i<pi;i++){const h=gm+1.05+i*(K.e-gm-.2)/pi,ul=i==pi-1&&pi>2,w=ul&&caso(id,8)>.5?.32:.45,k2=w<.4?.7:1.3,ca=caso(id*7+j*3+i,k);if(h+k2>K.e-(K.s==6&&K.R>8?6.5:.15)||no(x[0],x[2],h+.5))continue;
     if(i==0&&j==po&&Math.abs(gx(u)-gm)<1){const y=gx(u);M.r(u-.72,y-.4,u+.72,y+2.35,GR,.03);M.piatto(vano(u,y-.4,y+1.75,.56),LE,.06);continue}
     if(h<gx(u)+.7||ca<.12)continue;M.r(u-w-.1,h-.12,u+w+.1,h+k2+.1,ca>.6?GR:ME,.03);const ch=ca>.55&&i>0&&w>.4;if(ch){M.r(u-w,h,u+w,h+k2,AN,.07);M.r(u-.02,h,u+.02,h+k2,SC,.09)}else{M.r(u-w,h,u+w,h+k2,ca<.42?FI:FE,.06);M.r(u-.03,h,u+.03,h+k2,i?CR:SC,.08);if(i&&w>.4)for(const s of[-1,1])M.r(u+s*w*1.52-w*.48,h-.03,u+s*w*1.52+w*.48,h+k2+.03,AN,.09)}}}});
  // comignoli
  const nc=K.R>5.5?1+Math.floor(caso(id,9)*2.6):caso(id,9)>.5?1:0;for(let i=0;i<nc&&K.s<3;i++){const t=.2+.6*caso(id,10+i),o=(caso(id,20+i)-.5)*(mx-mn)*.55,q=[a[0]+dx*l*t-dz*o,a[1]+dz*l*t+dx*o];if(!dentro(K.P,...q))continue;const h=alto(q),M=telaio([q[0]-.3,q[1]],[q[0]+.3,q[1]]);M.blocco(0,.6,h-.3,h+1.05,-.28,.28,BR2);M.blocco(-.1,.7,h+1.05,h+1.17,-.38,.38,CO1);M.blocco(.12,.48,h+1.17,h+1.4,-.2,.2,SC);M.blocco(-.06,.66,h+1.4,h+1.5,-.34,.34,CO1)}});

 /* ---- Rocca Viscontea: quote assolute, spigoli in ordine orario ---- */
 {const p=(q,h)=>[q[0],h,q[1]],base=L=>Math.min(...L.map(q=>quota(...q)))-3;
  const torre=(L,h,o={})=>{const g=base(L),n=L.length,sp=o.sp||.9;L.forEach((a,k)=>{if(o.aperta==k)return;const M=telaio(a,L[(k+1)%n]),l=M.l;M.blocco(0,l,g,h,-sp,0,BR);
    if(o.scarpa){q4(M.P(-.7,g,.9),M.P(l+.7,g,.9),M.P(l,o.scarpa,.02),M.P(0,o.scarpa,.02),{c:BR2,n:M.n})}
    M.blocco(-.12,l+.12,h-1.35,h-1.2,0,.14,BR2);for(let u=.25;u<l-.1;u+=.5)M.blocco(u-.1,u+.1,h-1.6,h-1.35,0,.13,BR2);if(!o.rotta)merli(M,-.02,l+.02,h,Math.max(2,Math.round(l/1.95)),l/Math.max(2,Math.round(l/1.95))*.55,2,-.45,.05,BR);else for(let i=0;i<5;i++)M.blocco(i*l/5,(i+.8)*l/5,h,h+.25+.5*caso(i,k),-.5,0,BR);
    buche(M,.3,l-.2,Math.max(g+4,(o.scarpa||0)+.6),h-1.9,(u,y)=>(o.no||(()=>0))(k,u,y));if(o.lato)o.lato(M,k,l)});
   if(o.piano)for(const f of T.ShapeUtils.triangulateShape(L.map(q=>new T.Vector2(...q)),[]))tri(...f.map(k=>p(L[k],o.piano)),{c:CO2,up:1})};
  const cort=(a,b,h,o={})=>{const M=telaio(a,b),g=Math.min(quota(...a),quota(...b),quota((a[0]+b[0])/2,(a[1]+b[1])/2))-3;M.blocco(0,M.l,g,h,-.65,.65,BR);if(o.m!==0)merli(M,.2,M.l-.2,h,Math.max(2,Math.round(M.l/2)),1.05,1.7,.1,.6,BR);buche(M,.4,M.l-.4,g+4,h-.5);return M};
  const finA=(M,u,h,w,k,col=SC)=>{M.piatto(vano(u,h-.1,h+k,w+.16),ME,.03);M.piatto(vano(u,h,h+k,w),col,.06)};
  // mastio
  const MW=[18469.4,13750.5],MN=[18476.3,13745.4],ME_=[18481,13751.9],MS=[18474.3,13757.2];
  torre([MN,ME_,MS,MW],252.6,{piano:252.4,scarpa:221.5,no:(k,u,y)=>k==3&&y>236&&(u%3.2<.9),lato:(M,k,l)=>{if(k==3){for(const[u,h]of[[2.2,246.5],[6.1,246.8],[4.3,243],[4.6,239.2],[4.5,234.8]])finA(M,u,h,.35,.8,FI)}else if(k==1)for(const h of[246.6,240.5])finA(M,l*.45,h,.35,.8,FI);else for(const h of[246,239,232])finA(M,l*.55,h,.33,.75,h==239?FI:SC)}});
  // avancorpo d'ingresso, con la nicchia dei bolzoni e il ponticello sul fossato
  const A1=[18476.3,13744.3],A2=[18480.7,13741],A3=[18485.6,13747.6],A4=[18481.2,13751.4];
  torre([A2,A3,A4,A1],236.4,{piano:235.6,scarpa:219.5,no:(k,u)=>k==3&&Math.abs(u-2.75)<1.5,lato:(M,k,l)=>{if(k==0)for(const h of[230.5,225])finA(M,l*.5,h,.3,.7);if(k==3){const u=l/2,s=quota(18477,13741)+.15;M.piatto(vano(u,s+5.2,233.2,1.25),BR2,.03);for(const e of[-.55,.55])M.r(u+e-.17,s+5.8,u+e+.17,232.8,SC,.06);M.r(u-.15,s+5.4,u+.15,s+9,SC,.07);
    M.piatto(vano(u,s-.4,s+2.7,1.3,.2),ME,.04);M.piatto(vano(u,s-.4,s+2.6,1.05,.2),SC,.07);for(let i=-3;i<4;i++)M.r(u+i*.3-.03,s,u+i*.3+.03,s+3.4,FE,.1);for(let i=0;i<5;i++)M.r(u-1,s+.6+i*.6,u+1,s+.65+i*.6,FE,.1);
    M.blocco(u-1.15,u+1.15,s-.2,s,0,6.2,LE);for(const e of[-1.15,1.08]){M.blocco(u+e,u+e+.07,s+.95,s+1.05,0,6.2,PE);for(let o=.1;o<6.2;o+=2)M.blocco(u+e,u+e+.07,s,s+1,o,o+.08,PE)}M.r(u+1.55,s+1.7,u+2.05,s+2.4,GR,.05)}}});
  // ridotto fra mastio e cortina, con i tetti addossati
  const R1=[18480.4,13763.5],R2=[18489.6,13757];cort(R1,MS,232);cort(A3,[18489.4,13755.4],230);cort(R2,R1,226.5,{m:0});
  {const y=219.8,f=(x,z,h)=>[x,h,z];q4(f(18481.5,13752.5,y+2),f(18486,13749,y+2),f(18489.3,13754.8,y+1),f(18484.8,13757.6,y+1),{c:CO2,up:1});q4(f(18476,13757,y+4.6),f(18481.5,13753,y+4.6),f(18485.8,13758.2,y+3.2),f(18480.4,13762.3,y+3.2),{c:CO1,up:1})}
  // torre di nord-est, aperta verso il cortile, con i finestroni
  {const L=[[18492.3,13755.8],[18497.3,13762.8],[18494.5,13764.8],[18489.5,13757.7]],h=231;for(const k of[0,1,3]){const M=telaio(L[k],L[(k+1)%4]),g=base(L);if(k==0){arcate(M,0,M.l,226.2,h,[{v:M.l*.3,r:.5,hi:228},{v:M.l*.7,r:.5,hi:228}],BR,.8,BR2);M.blocco(0,M.l,g,226.2,-.8,0,BR)}else M.blocco(0,M.l,g,h,-.8,0,BR);merli(M,0,M.l,h,k?2:4,k?.95:1.1,1.9,-.45,.05,BR);M.blocco(-.1,M.l+.1,h-1.1,h-.95,0,.13,BR2);buche(M,.3,M.l-.3,g+4,225)}}
  cort([18495.6,13764.4],[18502.5,13773.4],223.4);
  const no2=(k,u,y)=>Math.abs(y%7-2)<.9&&Math.abs(u-3)<.7,fin2=(M,k,l)=>{for(const h of[223,216])finA(M,l*.5,h,.36,.9)};
  torre([[18505.8,13774.6],[18510,13778.8],[18504,13784.4],[18500.3,13779.6]],227.4,{scarpa:206,no:no2,lato:fin2,sp:.8});
  // cortina a valle, diroccata
  {const a=[18501.2,13781.2],b=[18486.4,13792],M=telaio(a,b),n=9,H=k=>[214.2,212.6,211.9,211.3,210.8,210.7,211,211.8,213,214.5][k];for(let k=0;k<n;k++){const u=k/n*M.l,v=(k+1)/n*M.l,q=M.P(u,0),g=quota(q[0],q[2])-6;for(const o of[-.6,.6])q4(M.P(u,g,o),M.P(v,g,o),M.P(v,H(k+1),o),M.P(u,H(k),o),{c:BR,n:o>0?M.n:M.n.map(x=>-x)});q4(M.P(u,H(k),-.6),M.P(v,H(k+1),-.6),M.P(v,H(k+1),.6),M.P(u,H(k),.6),{c:BR2,up:1})}buche(M,.5,M.l-.5,205,210)}
  torre([[18483.2,13788.4],[18487.2,13793.7],[18483.5,13797.4],[18479,13792.4]],228.2,{aperta:0,scarpa:207,no:no2,lato:fin2,sp:.8});
  cort([18480,13791],[18473.4,13780.4],222.6);cort([18467.8,13774.4],R1,227.6);
  // torre di ovest, dai merli consumati, aperta verso il cortile
  {const L=[[18467.3,13774.8],[18469.7,13773],[18474.4,13779.4],[18472,13781.2]],g=base(L);for(const[a,b]of[[3,0],[0,1],[2,3]]){const M=telaio(L[a],L[b]);if(a==3){arcate(M,0,M.l,225.8,230.6,[{v:M.l*.62,r:.5,hi:227.7}],BR,.8,BR2);M.blocco(0,M.l,g,225.8,-.8,0,BR);M.r(M.l*.6-.12,219.5,M.l*.6+.12,223,SC,.04);M.r(M.l*.88-.12,219,M.l*.88+.12,224.5,SC,.04)}else M.blocco(0,M.l,g,230.6,-.8,0,BR);for(let i=0;i<4;i++)M.blocco(i*M.l/4,(i+.7)*M.l/4,230.6,230.8+.5*caso(i,a),-.6,0,BR);buche(M,.3,M.l-.3,g+4,225)}}
  // parapetti del fossato e della strada
  muretto([[18464.8,13738.6],[18469.4,13734.6],[18472.5,13732.4],[18476,13731.6],[18479.5,13732.6],[18482.5,13735.8],[18487,13742],[18491.6,13749],[18493.6,13752.6]],.95,.42,BR2);muretto([[18474.2,13738.5],[18470.6,13733.8]],.95,.42,BR2);
  muretto([[18493.6,13754.4],[18505,13748.8],[18517,13742.4],[18530,13736],[18541,13728],[18552,13724],[18563,13721],[18572,13716]],.85,.45,SB,GR)}

 /* ---- strumenti per i corpi in coordinate locali: F verso la piazza, K sul retro, D e S sulle testate ---- */
 const corpo=(O,G)=>{const p=(a,b,h)=>{const q=O(a,b);return[q[0],G+h,q[1]]},Q=(L,o)=>q4(...L.map(a=>p(...a)),o);
  const W=(k,f,lo,hi)=>{const M=k=='F'?telaio(O(hi,f),O(lo,f)):k=='K'?telaio(O(lo,f),O(hi,f)):k=='D'?telaio(O(f,hi),O(f,lo)):telaio(O(f,lo),O(f,hi)),x=k=='F'||k=='D'?v=>hi-v:v=>v-lo;
   return{M,x,l:M.l,r:(a,b,h0,h1,col,o=0,e)=>{const[u,v]=[x(a),x(b)].sort((a,b)=>a-b);M.r(u,G+h0,v,G+h1,col,o,e)},so:(a,b,h0,h1,o0,o1,col)=>{const[u,v]=[x(a),x(b)].sort((a,b)=>a-b);M.blocco(u,v,G+h0,G+h1,o0,o1,col)},po:(L,col,o=0)=>M.piatto(L.map(q=>[x(q[0]),G+q[1]]),col,o),
    ar:(a,b,h0,h1,A,col,sp,co)=>{const[u,v]=[x(a),x(b)].sort((a,b)=>a-b);arcate(M,u,v,G+h0,G+h1,A.map(q=>({...q,v:x(q.v),hi:G+q.hi,par:q.par==null?undefined:G+q.par})),col,sp,co)},me:(a,b,h,n,w,alt,o0,o1,col)=>{const[u,v]=[x(a),x(b)].sort((a,b)=>a-b);merli(M,u,v,G+h,n,w,alt,o0,o1,col)},
    fi:(a,h,r,k,c0=0,col=FI,co=ME,b=.18)=>{const u=x(a);M.piatto(vano(u,G+h-.1,G+h+k,r+b,c0),co,.03);M.piatto(vano(u,G+h,G+h+k,r,c0),col,.06)},
    pe:(a,h,w,k,col=PE)=>{const u=x(a);M.r(u-w-.1,G+h-.12,u+w+.1,G+h+k+.1,ME,.03);M.r(u-w,G+h,u+w,G+h+k,col,.07);M.r(u-.02,G+h,u+.02,G+h+k,SC,.09)},bu:(a,b,h0,h1,no=()=>0)=>{const[u,v]=[x(a),x(b)].sort((a,b)=>a-b);buche(M,u,v,G+h0,G+h1,(u,h)=>no(x(0)>x(1)?x(0)-u:u-x(0),h-G))}}};
  const falda=(L,col=CO1,sp=.16)=>{const g=L.map(a=>[a[0],a[1],a[2]-sp]);for(let k=2;k<L.length;k++){tri(p(...L[0]),p(...L[k-1]),p(...L[k]),{c:col,up:1});tri(p(...g[0]),p(...g[k-1]),p(...g[k]),{c:LE})}L.forEach((a,k)=>{const n=(k+1)%L.length;Q([g[k],g[n],L[n],a],{c:SC})})};
  const box=(a0,a1,b0,b1,h0,h1,col)=>telaio(O(a0,b0),O(a1,b0)).blocco(0,a1-a0,G+h0,G+h1,0,b1-b0,col);return{p,Q,W,falda,box}};

 /* ---- Palazzo del Podestà ---- */
 {const G=quota(...PD(12,-6)),{p,Q,W,falda,box}=corpo(PD,G),L=22.3,B=10.9,H=17.3,g0=-4;
  const F=W('F',0,0,L),K=W('K',B,0,L),S=W('S',0,0,B),D=W('D',L,0,B);
  for(const[w,l]of[[F,L],[K,L],[S,B],[D,B]]){w.r(0,l,g0,H,BP);w.r(0,l,H-1.7,H-1.45,ME,.05);for(let v=.35;v<l-.1;v+=.62)w.r(v-.16,v+.16,H-1.4,H-1.05,SC,.03);w.so(0,l,H-.95,H-.8,0,.12,BR2);const i=l>15?11:6;w.me(0,l,H,i,l/i*.62,1.75,-.45,0,BP);w.so(0,l,H-.02,H+.1,-.5,.02,BR2)}
  // camminamento e tetto fra i merli
  falda([[.5,.5,H-.3],[L-.5,.5,H-.3],[L-3.5,B/2,H+1.35],[4,B/2,H+1.35]],CO1);falda([[L-.5,B-.5,H-.3],[.5,B-.5,H-.3],[4,B/2,H+1.35],[L-3.5,B/2,H+1.35]],CO1);falda([[.5,B-.5,H-.3],[.5,.5,H-.3],[4,B/2,H+1.35]],CO1);falda([[L-.5,.5,H-.3],[L-.5,B-.5,H-.3],[L-3.5,B/2,H+1.35]],CO1);
  F.fi(3.4,8.3,.62,1.5);F.fi(3.5,13,.35,1);F.fi(7,13,.35,1);F.r(5.1,5.4,10.6,11.4,SC,.05);F.fi(4.3,4.1,.4,.9);F.bu(0,10,4,15,(a,h)=>[[3.4,9.5],[3.5,13.7],[7,13.7],[4.3,5]].some(q=>Math.abs(a-q[0])<1.2&&Math.abs(h-q[1])<1.5));
  for(const v of[2.6,5.5,8.4]){S.fi(v,12.6,.4,1.1);}for(let v=2.5;v<L;v+=3.6){K.pe(v,4.4,.5,1.4);K.fi(v,9,.5,1.4,.15);K.fi(v,13,.35,.9)}K.fi(10.5,-.4,1.1,2.4,.3,LE);K.bu(0,L,3.4,15);
  // torre dell'orologio
  {const a0=17.9,a1=23.5,b0=-.5,b1=5,h=24.7,F=W('F',b0,a0,a1),K=W('K',b1,a0,a1),S=W('S',a0,b0,b1),D=W('D',a1,b0,b1),cx=(a0+a1)/2;for(const[w,l0,l1]of[[F,a0,a1],[K,a0,a1],[S,b0,b1],[D,b0,b1]]){const m=(l0+l1)/2;w.r(l0,l1,w==D?-4:14,22,BP);w.ar(l0,l1,22,h,[{v:m,r:.62,hi:23.2}],BP,.45);w.so(l0,l1,21.85,22,0,.08,BR2)}
   box(cx-.5,cx+.5,2,2.9,22.3,23.4,FE);Q([[a0,b0,22],[a1,b0,22],[a1,b1,22],[a0,b1,22]],{c:SC});const m=[cx,(b0+b1)/2,h+2],e=.65,R=[[a0-e,b0-e],[a1+e,b0-e],[a1+e,b1+e],[a0-e,b1+e]].map(q=>[...q,h]);R.forEach((q,k)=>falda([q,R[(k+1)%4],m],CO2));
   const dis=(r,o,col)=>F.po(Array.from({length:20},(_,k)=>[cx+r*Math.cos(k*.31416),19.9+r*Math.sin(k*.31416)]),col,o);dis(1.25,.05,ME);dis(1.08,.08,c(.96,.95,.9,2));for(let k=0;k<12;k++){const g=k*.5236,x=cx+.88*Math.cos(g),y=19.9+.88*Math.sin(g);F.r(x-.05,x+.05,y-.07,y+.07,FE,.1)}F.po([[cx-.05,19.9],[cx+.05,19.9],[cx+.05,20.65],[cx-.05,20.65]],FE,.11);F.po([[cx,19.84],[cx,19.94],[cx+.5,20.12],[cx+.52,20.05]],FE,.11);F.bu(a0,a1,16.5,18.4)}
  // corpo avanzato con il portone ad arco e la Loggia dei Notari
  {const a0=10,a1=21.9,b0=-5,h=14.6,F=W('F',b0,a0,a1),S=W('S',a0,b0,0),D=W('D',a1,b0,0),am=14.2;
   F.ar(a0,a1,g0,12.1,[{v:am,r:1.95,hi:3.1,c0:.7}],BP,.7);for(const w of[S,D])w.r(b0,0,g0,12.1,BP);
   // androne: pareti, fondo e volta
   for(const s of[-1,1])Q([[am+s*2,b0+.1,-1],[am+s*2,0,-1],[am+s*2,0,4],[am+s*2,b0+.1,4]],{c:IN});Q([[am-2,-.05,-1],[am+2,-.05,-1],[am+2,-.05,5.8],[am-2,-.05,5.8]],{c:BR2});F.M&&0;{const P=W('F',-.06,a0,a1);P.po([[am-1.1,-1],[am+1.1,-1],[am+1.1,2.6],[am+.75,3.4],[am,3.75],[am-.75,3.4],[am-1.1,2.6]],SC,.05)}
   F.so(a0,a1,7.15,7.35,0,.13,ME);for(let v=a0+.2;v<a1;v+=.42)F.so(v-.09,v+.09,6.95,7.15,0,.1,ME);
   for(const v of[12.6,15.9,19.3])F.fi(v,7.5,.52,1.35,.5,FI,ME,.4);F.r(13.55,14.85,9.5,11.4,IN,.04);F.po([[13.75,10.6],[14.65,10.6],[14.65,11.2],[13.75,11.2]],c(.78,.45,.3,1),.06);F.po([[13.8,10.6],[14,9.85],[14.4,9.85],[14.6,10.6]],c(.78,.45,.3,1),.06);
   F.pe(17.9,3.5,.45,1.6);F.pe(20.5,3.5,.42,1.5);F.pe(17.9,.6,.45,1.5,LE);F.pe(20.5,.7,.42,1.3,FE);F.bu(a0,a1,7.8,12,(a,h)=>h<10.6);
   // loggia aperta: pilastrini, parapetto, buio dietro
   F.so(a0,a1,12.05,12.2,-.5,.12,BR2);Q([[a0,b0,12.1],[a1,b0,12.1],[a1,0,12.1],[a0,0,12.1]],{c:BR2,up:1});for(let k=0;k<=5;k++){const v=a0+.25+k*(a1-a0-.5)/5;box(v-.22,v+.22,b0+.05,b0+.45,12.1,h,k%5?AR2:BP)}for(const a of[a0,a1-.4]){box(a,a+.4,-.5,0,12.1,h,BP);box(a+.05,a+.35,b0,0,12.1,12.75,BP)}box(a0,a1,b0+.1,b0+.35,12.1,12.7,BP);box(a0,a1,b0+.05,b0+.4,h-.3,h,LE);
   falda([[a0-.4,b0-.7,h-.2],[a1+.3,b0-.7,h-.2],[a1+.3,.05,16.1],[a0-.4,.05,16.1]],CO1)}
  // corpo d'angolo verso il Municipio
  {const a0=21.7,a1=30,b0=-10.3,b1=-.8,h=10.9,F=W('F',b0,a0,a1),K=W('K',b1,a0,a1),S=W('S',a0,b0,b1),D=W('D',a1,b0,b1);for(const[w,l0,l1]of[[F,a0,a1],[K,a0,a1],[S,b0,b1],[D,b0,b1]]){w.r(l0,l1,g0,7.2,BP);w.r(l0,l1,7.2,h,c(.77,.66,.53,1),0,{y:G+h,se:.2});w.so(l0,l1,7.1,7.3,0,.1,ME)}
   F.fi(25.9,7.9,.5,1.35,.4,FI,ME,.35);S.fi(-8,7.9,.45,1.25,.4,FI,ME,.3);for(const[v,q]of[[23.4,.45],[27.6,.45]]){F.pe(v,3.7,q,1.6);F.pe(v,.7,q,1.4,LE)}S.pe(-7.3,3.7,.42,1.6);S.fi(-8.7,-.3,.5,2,0,LE);D.pe(-7.5,4,.42,1.4);D.pe(-3.5,4,.42,1.4);F.fi(25.6,4.1,.4,.7,0,IN);
   const e=.7,m0=[(a0+a1)/2,b0+4.4,h+1.75],m1=[(a0+a1)/2,b1,h+1.75];falda([[a0-e*.6,b0-e,h],[a1+e,b0-e,h],m0]);falda([[a1+e,b0-e,h],[a1+e,b1,h],m1,m0]);falda([[a0-e*.6,b1,h],[a0-e*.6,b0-e,h],m0,m1])}
  // scalone coperto addossato al fronte
  {const b0=-2.9,F=W('F',b0,0,10),f=a=>1.1+a*.52;F.po([[0,g0],[10,g0],[10,f(10)+.95],[0,f(0)+.95]],BP);for(let k=0;k<10;k++)F.po([[k,f(k)+.72],[k+1,f(k+1)+.72],[k+1,f(k+1)+1],[k,f(k)+1]],ME,.07);Q([[0,b0,f(0)+.95],[10,b0,f(10)+.95],[10,b0+.35,f(10)+.95],[0,b0+.35,f(0)+.95]],{c:ME,up:1});for(let k=0;k<17;k++){const a=k*10/17;box(a,a+.62,b0+.3,0,f(a)-1.2,f(a),GR)}
   for(const a of[2.6,5.2,7.8,9.8])box(a-.15,a+.15,b0+.02,b0+.32,f(a)+.9,f(a)+3.1,BP);falda([[-.2,b0-.55,f(-.2)+2.95],[10,b0-.55,f(10)+2.95],[10,.02,f(10)+3.9],[-.2,.02,f(-.2)+3.9]],CO1);F.fi(7.3,.6,.5,1.1,0,FE);F.r(4.4,5.4,-.4,1.7,LE,.05)}
  // portico d'angolo a due piani
  {const a0=-5.1,b0=-2.6,b1=10,h=6.9,t=9.7,F=W('F',b0,a0,0),S=W('S',a0,b0,b1),K=W('K',b1,a0,0);F.ar(a0,0,g0,h,[{v:-2.55,r:1.75,hi:3,c0:.5}],BP,.7);S.ar(b0,b1,g0,h,[0,1,2].map(k=>({v:b0+2.1+k*4.2,r:1.6,hi:3.1,c0:.45,par:1.1})),BP,.7);K.ar(a0,0,g0,h,[{v:-2.55,r:1.6,hi:3.1,c0:.45}],BP,.7);
   for(const w of[F,S,K]){const[l0,l1]=w==S?[b0,b1]:[a0,0];w.so(l0,l1,h-.55,h-.4,0,.1,ME);w.so(l0,l1,h-.1,h+.1,-.6,.14,ME)}Q([[a0,b0,h],[0,b0,h],[0,b1,h],[a0,b1,h]],{c:ME,up:1});Q([[a0,b0,.2],[0,b0,.2],[0,b1,.2],[a0,b1,.2]],{c:ME,up:1});Q([[a0+.1,b0+.1,5.9],[0,b0+.1,5.9],[0,b1-.1,5.9],[a0+.1,b1-.1,5.9]],{c:IN});
   box(a0,a0+.3,b0,b1,h,h+.85,BP);box(a0,0,b0,b0+.3,h,h+.85,BP);box(a0,0,b1-.3,b1,h,h+.85,BP);for(const b of[b0+.3,1.6,5.8,b1-.3])box(a0,a0+.6,b-.3,b+.3,h,t,BP);box(-.6,0,b0,b0+.6,h,t,BP);
   falda([[a0-.8,b0-.8,t-.1],[.05,b0-.8,t-.1],[.05,b0+2.5,t+1.7]],CO2);falda([[a0-.8,b1+.6,t-.1],[a0-.8,b0-.8,t-.1],[.05,b0+2.5,t+1.7],[.05,b1-1.5,t+1.7]],CO2);falda([[.05,b1+.6,t-.1],[a0-.8,b1+.6,t-.1],[.05,b1-1.5,t+1.7]],CO2)}
  // tavolini, ombrelloni chiusi e fioriere
  for(let k=0;k<6;k++){const[x,z]=PD(10.5+k*1.9,-9.3-(k>4?3:0)-.4*caso(k)),y=quota(x,z),M=telaio([x-.6,z],[x+.6,z]);if(k<5){M.blocco(0,1.2,y-.2,y+.45,-.25,.25,c(.55,.16,.2,1));chioma(x,z,.95,.6,SF,VE2,0)}const q=PD(11+k*2,-7.2),yy=quota(...q),N=telaio([q[0]-.4,q[1]],[q[0]+.4,q[1]]);if(k<5){N.blocco(0,.8,yy+.68,yy+.74,-.4,.4,FE);N.blocco(.36,.44,yy,yy+.7,-.04,.04,FE);for(const s of[-.45,1])N.blocco(s,s+.3,yy+.38,yy+.44,-.18,.18,FE)}if(k%2==0){const w=PD(12+k*2.1,-8.2),h=quota(...w);const C=telaio([w[0]-.12,w[1]],[w[0]+.12,w[1]]);C.blocco(.09,.15,h,h+2.9,-.03,.03,LE);C.blocco(0,.24,h+1.2,h+2.7,-.12,.12,BI)}}}

 /* ---- Collegiata di Santa Maria ---- */
 {const G=quota(...CO(-3,4)),{p,Q,W,falda,box}=corpo(CO,G),L=27.3,g0=-6,N=8.3,m=N/2,he=13.4,hc=16.2;
  const archetti=(w,a,b,ha,hb,col=AR2)=>{const n=Math.max(2,Math.round(Math.abs(b-a)/.62));for(let k=0;k<n;k++){const v=a+(b-a)*(k+.5)/n,h=ha+(hb-ha)*(k+.5)/n;w.po(vano(v,h-.55,h-.42,.2),SC,.05)}};
  // navata maggiore
  const S=W('F',0,0,L),P=W('K',N,0,L),FA=W('S',0,0,N),AB_=W('D',L,0,N);S.r(0,L,g0,he,AR);P.r(0,L,g0,he,AR);
  for(const w of[FA,AB_])w.po([[0,g0],[N,g0],[N,he],[m,hc],[0,he]],w==FA?AR:AR);
  falda([[-.1,-.5,he-.2],[L+.2,-.5,he-.2],[L+.2,m,hc+.1],[-.1,m,hc+.1]]);falda([[L+.2,N+.5,he-.2],[-.1,N+.5,he-.2],[-.1,m,hc+.1],[L+.2,m,hc+.1]]);
  for(const w of[S,P]){archetti(w,.2,L-.2,he-.05,he-.05);w.so(0,L,he-.35,he-.2,0,.12,AR2);for(const v of[4,9,14,19])w.fi(v,10.9,.22,1,0,FI,AR2,.12)}
  for(const w of[FA,AB_]){archetti(w,.3,m,he-.25,hc-.15);archetti(w,m,N-.3,hc-.15,he-.25);const h=w==FA?14:14.6;w.r(m-.09,m+.09,h-.35,h+.4,SC,.05);w.r(m-.3,m+.3,h-.02,h+.16,SC,.05)}
  // facciata: contrafforti, portale, bifora, buche pontaie
  for(const[t,h]of[[-.35,15.2],[N+.35,15.2]]){FA.so(t-.6,t+.6,g0,8.9,0,1.05,AR);FA.so(t-.75,t+.75,8.9,9.15,0,1.2,GR);FA.so(t-.5,t+.5,9.1,h,-1,.55,AR);FA.so(t-.62,t+.62,h,h+.2,-1.1,.7,GR)}
  FA.po(vano(m,-.8,2.9,1.32),AR2,.05);FA.po(vano(m,-.8,2.9,1.05),LE,.08);FA.po(vano(m,-.8,1.9,.5,0,2),SC,.11);FA.r(m-1.05,m+1.05,2.8,2.95,SC,.12);FA.so(m-1.9,m+1.9,-1,.02,0,1.1,GR);for(const v of[-.32,.32])FA.fi(m+v,11.2,.2,.75,0,SC,AR2,.08);FA.bu(.6,N-.6,3.5,13.5,(a,h)=>Math.abs(a-m)<1.6&&(h<4.5||h>10.6));
  // croce sul colmo
  {const M=FA.M,u=m;M.blocco(u-.04,u+.04,G+hc+.1,G+hc+1.1,-.2,-.12,FE);M.blocco(u-.32,u+.32,G+hc+.7,G+hc+.78,-.2,-.12,FE)}
  // navate laterali
  {const F=W('K',12.7,0,24),S1=W('S',0,N,12.7);F.r(0,24,g0,8.2,AR);S1.po([[N,g0],[12.7,g0],[12.7,8],[N,10.1]],AR);falda([[-.1,13,8.1],[24,13,8.1],[24,N,10.3],[-.1,N,10.3]]);archetti(S1,N+.9,12.4,9.6,8);S1.so(12.1,13,g0,7.6,0,.8,AR);S1.so(12,13.1,7.6,7.8,0,.95,GR);S1.r(10.3,10.6,7.2,8,SC,.05);S1.r(10.1,10.8,7.5,7.7,SC,.05);
   const F2=W('F',-4.6,0,L),S2=W('S',0,-4.6,0),D2=W('D',L,-4.6,0);F2.r(0,L,g0,8.2,AR);for(const w of[S2,D2])w.po([[-4.6,g0],[0,g0],[0,10.1],[-4.6,8]],AR);falda([[L+.2,-4.9,8.1],[-.1,-4.9,8.1],[-.1,0,10.3],[L+.2,0,10.3]]);archetti(S2,-4.3,-.9,8,9.6);archetti(D2,-4.3,-.3,8,9.7);S2.so(-5,-4,g0,7.6,0,.8,AR);S2.so(-5.1,-3.9,7.6,7.8,0,.95,GR)}
  // absidi: cilindro a lesene con finestre e nicchie sotto la gronda
  const abside=(s,t,r,h,al,nf,lo)=>{const n=20,V=(k,d=0)=>{const g=-Math.PI/2+k/n*Math.PI;return[s+(r+d)*Math.cos(g),t+(r+d)*Math.sin(g)]},q=(k,d,y)=>p(...V(k,d),y);
   const no=k=>{const a=CO(...V(k,0)),b=CO(...V(k,1));return[b[0]-a[0],0,b[1]-a[1]]};for(let k=0;k<n;k++){const o={c:AR,n:no(k+.5)};q4(q(k,0,g0),q(k+1,0,g0),q(k+1,0,h),q(k,0,h),o);q4(q(k,.28,g0),q(k+1,.28,g0),q(k+1,.28,-.3),q(k,.28,-.3),{...o,c:SB});q4(q(k,0,-.3),q(k+1,0,-.3),q(k+1,.28,-.3),q(k,.28,-.3),{c:GR,up:1});
     q4(q(k,.1,h-.35),q(k+1,.1,h-.35),q(k+1,.1,h-.12),q(k,.1,h-.12),{...o,c:AR2});tri(q(k,.45,h),q(k+1,.45,h),p(s,t,h+al),{c:CO1,up:1});q4(q(k,.45,h-.13),q(k+1,.45,h-.13),q(k+1,.45,h),q(k,.45,h),{c:SC});q4(q(k,0,h-.13),q(k+1,0,h-.13),q(k+1,.45,h-.13),q(k,.45,h-.13),{c:LE})}
   const su=(k,w,h0,h1,col,d)=>{const e=w/r/Math.PI*n;q4(q(k-e,d,h0),q(k+e,d,h0),q(k+e,d,h1),q(k-e,d,h1),{c:col,n:no(k)});tri(q(k-e,d,h1),q(k+e,d,h1),q(k,d,h1+w),{c:col,n:no(k)})};
   const nn=lo?14:Math.round(r*5);for(let k=0;k<nn;k++){const x=(k+.5)/nn*n;if(lo)su(x,.24,h-1.75,h-.85,SC,.05);else su(x,.13,h-.75,h-.6,SC,.05)}
   for(let k=1;k<=nf+0;k++){const x=k/(nf+1)*n;su(x,lo?.42:.34,h*.4-.15,h*.4+(lo?2.7:1.3),AR2,.03);su(x,lo?.17:.13,h*.4+.1,h*.4+(lo?2.4:1.1),SC,.06)}
   for(let k=0;k<=nf+1;k++){const x=k/(nf+1)*n+(k?k>nf?-.5:0:.5)-(k&&k<=nf?n/(nf+1)/2:0),w=.14/r/Math.PI*n;if(k>nf+1)continue;q4(q(x-w,.2,-.3),q(x+w,.2,-.3),q(x+w,.2,h-(lo?1.9:.8)),q(x-w,.2,h-(lo?1.9:.8)),{c:AR2,n:no(x)});for(const e of[-w,w])q4(q(x+e,0,-.3),q(x+e,.2,-.3),q(x+e,.2,h-.8),q(x+e,0,h-.8),{c:AR2})}};
  abside(L,m-.1,3.75,11.6,1.5,3,1);abside(L+.8,10.5,1.75,5.6,.9,1);abside(L,-2.4,1.95,6.8,.9,1);
  // cappella con la sua abside e il tettuccio
  {const s0=17,s1=26.2,t0=-11.2,t1=-4.6,M=(t0+t1)/2,F=W('F',t0,s0,s1),D=W('D',s1,t0,t1);F.r(s0,s1,g0,6.7,AR);D.po([[t0,g0],[t1,g0],[t1,6.7],[M,8.9],[t0,6.7]],AR);falda([[s0,t0-.3,6.6],[s1+.3,t0-.3,6.6],[s1+.3,M,9],[s0,M,9]]);falda([[s1+.3,t1+.1,6.6],[s0,t1+.1,6.6],[s0,M,9],[s1+.3,M,9]]);archetti(D,t0+.2,M,6.7,8.7);archetti(D,M,t1-.2,8.7,6.7);D.r(M-.08,M+.08,7.1,7.8,SC,.05);D.r(M-.26,M+.26,7.4,7.55,SC,.05);abside(s1,M-.1,2.7,5.2,1,3)}
  // portichetto a pilastri e sacrestia in cotto
  {const s0=17,s1=25.4,t0=-17,t1=-11.2;const D=W('D',s0,t0,t1),F=W('F',t0,s0-6,s0+4);D.r(t0,t1,g0,6.2,IN);falda([[s1+.6,t0,4.7],[s1+.6,t1,5.2],[s0,t1,6.7],[s0,t0,6.2]]);for(const t of[-13.8,-11.8]){box(s1-.6,s1-.1,t-.25,t+.25,g0,4.4,c(.72,.5,.38,7));box(s1-.7,s1,t-.35,t+.35,4.4,4.65,GR)}box(s1-.8,s1+.1,t0,t1,-3.2,-.9,SB);Q([[s0,t0,-.9],[s1,t0,-.9],[s1,t1,-.9],[s0,t1,-.9]],{c:GR,up:1});
   const E=W('D',s1-1.6,-20.5,t0),E2=W('F',-20.5,12,s1-1.6);E.r(-20.5,t0,g0,3.8,BP);E2.r(12,s1-1.6,g0,3.8,BP);W('K',t0,s0,s1-1.6).r(s0,s1-1.6,g0,3.8,BP);falda([[s1-1.2,-20.8,3.7],[s1-1.2,t0+.2,3.7],[12,t0+.2,5.6],[12,-20.8,5.6]]);E.fi(-18.6,.5,.35,1.1)}
  // campanile
  {const s0=22.9,s1=28,t0=6.2,t1=11,h=25.4,T4=[['F',t0,s0,s1],['K',t1,s0,s1],['S',s0,t0,t1],['D',s1,t0,t1]];for(const[k,f,a,b]of T4){const w=W(k,f,a,b),v=(a+b)/2;w.r(a,b,k=='D'||k=='K'?g0:9,21.2,AR2);w.ar(a,b,21.2,h,[{v:v-.62,r:.5,hi:23.2},{v:v+.62,r:.5,hi:23.2}],AR2,.5,AR);w.so(a,b,21,21.15,0,.07,AR);archetti(w,a+.2,b-.2,h-.05,h-.05);w.so(a,b,h-.35,h-.2,0,.1,ME);w.r(v-.25,v+.25,12.6,13.5,SC,.05);w.r(v-.1,v+.1,16.6,17.5,SC,.05);w.bu(a,b,10.5,20.5,(a,q)=>Math.abs(a-v)<.7)}
   box((s0+s1)/2-.45,(s0+s1)/2+.45,(t0+t1)/2-.45,(t0+t1)/2+.45,22,23.1,c(.45,.36,.2,1));Q([[s0,t0,21.2],[s1,t0,21.2],[s1,t1,21.2],[s0,t1,21.2]],{c:SC});const e=.4,R=[[s0-e,t0-e],[s1+e,t0-e],[s1+e,t1+e],[s0-e,t1+e]].map(q=>[...q,h]);R.forEach((q,k)=>falda([q,R[(k+1)%4],[(s0+s1)/2,(t0+t1)/2,h+2.1]],CO2))}
  // portico del Paradiso: cinque arcate, protiro con guglia, testata ad arco e gradinate
  {const t0=12.7,t1=17,s0=1.6,s1=28.2,h=6.1,F=W('K',t1,s0,s1),S=W('S',s0,t0,t1),D=W('D',s1,t0,t1),A=[[3.9,1.45],[7.3,1.45],[16.4,1.9],[20.8,1.9],[25.2,1.9]].map(([v,r])=>({v,r,hi:5.2-r,par:.95,cp:SB}));
   F.ar(s0,s1,g0,h,[...A,{v:11.6,r:1.5,hi:3.6}],BR,.6);S.ar(t0,t1,g0,h,[{v:14.8,r:1.4,hi:3.4,par:.9,cp:SB}],BR,.6);D.ar(t0,t1,g0,h,[{v:14.8,r:1.3,hi:3.1,c0:.4}],AR,.7);Q([[s0,t0,.03],[s1,t0,.03],[s1,t1,.03],[s0,t1,.03]],{c:GR,up:1});
   for(const w of[F,S,D]){const[a,b]=w==F?[s0,s1]:[t0,t1];w.so(a,b,h-.3,h-.12,0,.14,ME)}
   falda([[s0-.4,t1+.5,h-.05],[9.4,t1+.5,h-.05],[9.4,t0,7.6],[s0-.4,t0,7.6]]);falda([[13.8,t1+.5,h-.05],[s1+.4,t1+.5,h-.05],[s1+.4,t0,7.6],[13.8,t0,7.6]]);const m0=W('K',t0+.02,s0,s1);m0.r(s0,s1,0,7.4,SB);for(const v of[16.4,20.8]){m0.fi(v,1.3,.4,1.5,0,GR,AR2,.2)}
   // protiro
   const v=11.6,z=t1+.45,PF=W('K',z,v-2.35,v+2.35);PF.ar(v-2.35,v+2.35,g0,6.7,[{v,r:1.5,hi:3.6}],BR,.55);PF.po([[v-2.35,6.7],[v+2.35,6.7],[v,8.4]],BR);for(const s of[-1,1]){const w=s<0?W('S',v-2.35,t0,z):W('D',v+2.35,t0,z);w.r(t1-.2,z,g0,6.7,BR);w.r(t0,z,6,6.7,BR);falda([[v+s*2.65,t0,6.6],[v+s*2.65,z+.35,6.6],[v,z+.35,8.6],[v,t0,8.6]]);PF.so(v+s*2.05-.3,v+s*2.05+.3,g0,6.5,0,.22,BR2)}
   PF.so(v-2.5,v+2.5,6.55,6.72,0,.2,ME);m0.po(vano(v,0,3.4,1.42),AR2,.05);m0.po(vano(v,0,3.4,1.15),GR,.09);m0.po(vano(v,0,3.4,.9),AR2,.12);m0.r(v-.8,v+.8,0,3.2,PE,.15);m0.r(v-.03,v+.03,0,3.2,SC,.17);
   for(const[a,b,r]of[[8.2,8.9,.42],[8.9,9.1,.52],[9.1,10,.34],[10,10.2,.46],[10.2,10.9,.26],[10.9,11.3,.16]])box(v-r,v+r,z-.5-r,z-.5+r,a,b,AR2);
   // gradinate: verso la piazza in tre lati e di testa verso le absidi
   const gp=quota(...CO(v,z+4))-G,n1=Math.max(3,Math.round(-gp/.17)+1);for(let k=0;k<n1;k++){const e=.36*(k+1);box(v-1.8-e,v+1.8+e,z-.3,z+.4+e,-9,-.02-k*.17,GR)}
   const gd=quota(...CO(s1+5,14.8))-G,n2=Math.max(3,Math.round(-gd/.17)+1);for(let k=0;k<n2;k++)box(s1-.2,s1+.35+.36*(k+1),t0+.7,t1-.1,-9,-.02-k*.17,GR);box(s1,s1+.35*n2*.6,t0-.2,t0+.7,-9,-.3,SB)}
  // ala del chiostro in cotto con la porta del museo
  {const M=telaio([18421.4,13744.4],[18430.1,13739.2]),y=quota(18424,13740),l=M.l;M.r(0,y-2,l,y+6.6,BR,.04);M.r(0,y+4.3,l,y+4.45,ME,.1);for(let u=.4;u<l;u+=2.35){M.blocco(u-.2,u+.2,y-1,y+4.3,0,.14,BR);for(let e=.3;e<2;e+=.38)M.blocco(u+e,u+e+.14,y+4.05,y+4.3,.04,.14,ME)}for(const u of[2,4.3,6.7,8.8]){M.piatto(vano(u,y+4.9,y+5.8,.5),ME,.07);M.piatto(vano(u,y+5,y+5.8,.34),u==6.7?FI:u>8?GR:SC,.1)}M.piatto(vano(1.7,y-.5,y+2.7,.85),ME,.09);M.piatto(vano(1.7,y-.5,y+2.7,.6),SC,.12);for(let k=0;k<3;k++)M.blocco(.5-k*.3,2.9+k*.3,y-1,y+.5-k*.17,0,.6+k*.35,GR)}}

 /* ---- Municipio: portone ad arco, balcone, bandiere ---- */
 {const M=telaio([18474.4,13714.7],[18453.9,13685.7]),y=u=>{const q=M.P(u,0,1);return quota(q[0],q[2])},u=M.l*.72,h=y(u);M.piatto(vano(u,h-.4,h+2.5,1),AR2,.08);M.piatto(vano(u,h-.4,h+2.4,.75),LE,.12);[[c(.15,.25,.6,1)],[c(.1,.5,.25,1),BI,c(.8,.12,.15,1)],[BI,c(.8,.12,.15,1)]].forEach((L,k)=>{const v=u-2.6+k*2.6,z=h+5.4;q4(M.P(v,z,0),M.P(v+.05,z,0),M.P(v+.05,z+.9,1.3),M.P(v,z+.9,1.3),{c:LE});L.forEach((k2,i)=>q4(M.P(v,z-.8,.45+.8*i/L.length),M.P(v,z-.8,.45+.8*(i+1)/L.length),M.P(v,z+.3+.55*(i+1)/L.length,.45+.8*(i+1)/L.length),M.P(v,z+.3+.55*i/L.length,.45+.8*i/L.length),{c:k2}))});
  const b=M.l*.24,k=y(b);M.blocco(b-1.2,b+1.2,k+4.2,k+4.4,0,1,GR);for(const e of[-1.2,1.08])M.blocco(b+e,b+e+.12,k+4.4,k+5.3,0,1,GR);for(let e=-1.1;e<1.1;e+=.3)M.blocco(b+e,b+e+.12,k+4.4,k+5.2,.86,.98,GR);M.blocco(b-1.2,b+1.2,k+5.2,k+5.35,.82,1.02,GR);M.piatto(vano(b,k-.3,k+2,.6),LE,.1);
  // ristorante in sasso all'angolo: tettoia sull'ingresso e fioriere
  const R=telaio([18480.7,13724.4],[18474.6,13714.9]),g=quota(18476,13722);R.piatto(vano(1.7,g-.4,g+2.1,.75),GR,.08);R.piatto(vano(1.7,g-.4,g+2.1,.58),LE,.12);q4(R.P(.2,g+3,1.3),R.P(3.6,g+3,1.3),R.P(3.6,g+3.6,.05),R.P(.2,g+3.6,.05),{c:CO1,up:1});q4(R.P(.2,g+2.9,1.3),R.P(3.6,g+2.9,1.3),R.P(3.6,g+3.5,.05),R.P(.2,g+3.5,.05),{c:LE});for(let k=0;k<4;k++){const q=R.P(4.6+k*1.6,0,1.7);const z=quota(q[0],q[2]);R.blocco(4+k*1.6,5.3+k*1.6,z-.2,z+.5,1.4,2,ME);chioma(q[0],q[2],1.15,.65,SF,k%2?VE2:c(.62,.4,.36,1),0)}}

 /* ---- casa con altana lungo via Magno, chiese di San Pietro e di Santo Stefano ---- */
 {const L=[[18521.65,13712.2],[18529.15,13708.9],[18534.65,13724.9],[18526.15,13727.7]],K=CASE.find(k=>k.s==6&&Math.hypot(k.x-18528,k.z-13718.5)<4);if(K)for(let k=0;k<4;k++){const M=telaio(L[k],L[(k+1)%4]),n=Math.max(2,Math.round(M.l/3.6));M.r(0,K.e-3,M.l,K.e-2.8,AR,.06);for(let j=0;j<n;j++){const u=(j+.5)/n*M.l;M.piatto(vano(u,K.e-2.3,K.e-1.25,1.05,.0).map(q=>[q[0],Math.min(q[1],K.e-.45)]),ME,.04);M.piatto(vano(u,K.e-2.2,K.e-1.3,.88).map(q=>[q[0],Math.min(q[1],K.e-.6)]),SC,.07);M.piatto(vano(u,K.e-6.3,K.e-4.8,.62,.45),ME,.04);M.piatto(vano(u,K.e-6.2,K.e-4.8,.4,.3),FI,.07)}}
  const W2=telaio([18526,13727.6],[18510.7,13732.3]);for(const[u,h,r]of[[3,4.6,.38],[6,4.6,.38],[9.5,4.4,.38],[12.5,4.4,.38],[5.5,1.2,.3],[8,1.3,.3]]){const y=quota(18518,13731);W2.piatto(vano(u,y+h-.1,y+h+1.1,r+.2,.2),ME,.04);W2.piatto(vano(u,y+h,y+h+1.1,r,.2),FI,.07)}
  // campanili: fusto quadrato, cella ad archi, cupolino
  const campanile=(x,z,g,h,col,w,d)=>{const L=[[x-w,z-w*.4],[x+w*.4,z-w],[x+w,z+w*.4],[x-w*.4,z+w]],V=telaio(L[0],L[1]);L.forEach((a,k)=>{const M=telaio(a,L[(k+1)%4]),l=M.l;M.r(0,g,l,g+h,col);M.blocco(-.1,l+.1,g+h-.1,g+h+.12,-.1,.15,CR);arcate(M,0,l,g+h,g+h+2.9,[{v:l/2,r:l*.24,hi:g+h+1.6}],col,.3,CR);M.blocco(-.15,l+.15,g+h+2.9,g+h+3.1,-.3,.2,CR)});V.r;const n=12,y=g+h+3.1,Pf=d?[[0,w*.95],[.6,w*1.02],[1.2,w*.75],[1.6,w*.3],[2.4,w*.22],[3,.03]]:[[0,w*.95],[1.2,w*.6],[1.4,w*.42],[3.8,.03]],f=(k,i)=>[x+Pf[i][1]*Math.cos(k*6.28319/n),y+Pf[i][0],z+Pf[i][1]*Math.sin(k*6.28319/n)];for(let i=0;i<Pf.length-1;i++)for(let k=0;k<n;k++)q4(f(k,i),f(k+1,i),f(k+1,i+1),f(k,i+1),{c:d?c(.5,.52,.5,1):c(.78,.68,.5,1),up:1})};
  campanile(18525.2,13688,quota(18525,13688)-2,19,c(.8,.7,.52,1),1.35,1);campanile(18534.8,13635.8,quota(18535,13636)-2,14.5,c(.88,.74,.45,1),1.45,0);
  // facciata di San Pietro sulla strada
  const Kp=CASE.find(k=>k.s==5&&k.z>13670),F=telaio([18539.15,13678.7],[18545.65,13690.9]);if(Kp){const y=quota(18543,13684),l=F.l;F.piatto([[0,y-1],[l,y-1],[l,Kp.e+.3],[l/2,Kp.k+.7],[0,Kp.e+.3]],c(.84,.74,.56,1),.15);for(const u of[.5,3.4,l-3.4,l-.5])F.blocco(u-.3,u+.3,y-1,Kp.e-.5,.1,.32,CR);F.blocco(0,l,Kp.e-.5,Kp.e-.1,.1,.45,CR);F.r(l/2-1,y-.5,l/2+1,y+3.1,CR,.2);F.r(l/2-.75,y-.5,l/2+.75,y+2.9,LE,.24);F.piatto(vano(l/2,y+4.6,y+6,.8),CR,.2);F.piatto(vano(l/2,y+4.7,y+6,.6),FI,.24)}
  // porta e palazzetto merlato sulla strada verso il basso
  const y=quota(18526,13628),q=[[18522.4,13623.4],[18527.2,13621.4],[18529.7,13627.9],[18524.8,13630.2]];q.forEach((a,k)=>{const M=telaio(a,q[(k+1)%4]),v=M.l/2,h=y+8.6;if(k%2==0)arcate(M,0,M.l,y-3,h,[{v,r:1.75,hi:y+2.5,c0:.4}],AR2,.6);else M.blocco(0,M.l,y-3,h,-.6,0,AR2);merli(M,0,M.l,h,3,1,1.5,-.4,.05,AR2)});q4(...q.map(a=>[a[0],y+8.4,a[1]]),{c:CO1,up:1});q4(...q.map(a=>[a[0],y+5.8,a[1]]),{c:LE});
  const K1=CASE.find(k=>Math.hypot(k.x-18518.3,k.z-13628.2)<2.5);if(K1){const M=telaio([18524.9,13630],[18514.6,13634.3]);M.blocco(0,M.l,K1.e-1.2,K1.e+.9,-.1,.35,AR2);merli(M,0,M.l,K1.e+.9,6,1,1.4,-.1,.35,AR2)}}

 /* ---- giardini: fontana, colonna di Luigi Illica, muretti, panchine, alberi ---- */
 {const x=18434.6,z=13774.3,y=quota(x,z),ott=(r0,h0,r1,h1,col,n=8,g=.39)=>{for(let k=0;k<n;k++){const f=(k,r,h)=>[x+r*Math.cos(k*6.28319/n+g),y+h,z+r*Math.sin(k*6.28319/n+g)];q4(f(k,r0,h0),f(k+1,r0,h0),f(k+1,r1,h1),f(k,r1,h1),{c:col,...(h0==h1?{up:1}:{})})}},AC=c(.42,.52,.44,1);
  ott(3,-.5,3,.14,GR);ott(3,.14,2.35,.14,GR);ott(2.35,.1,2.35,.62,SB);ott(2.35,.62,1.95,.62,GR);ott(1.95,.62,1.95,.4,SB);ott(1.95,.45,0,.45,AC);ott(.45,.4,.32,1,GR,10);ott(.32,1,1.45,1.35,GR,12);ott(1.45,1.35,1.5,1.55,GR,12);ott(1.5,1.55,1.3,1.55,GR,12);ott(1.3,1.5,0,1.5,AC,12);ott(.4,1.5,.3,2.3,GR,10);ott(.3,2.3,.52,2.5,GR,10);ott(.52,2.5,.52,2.85,c(.36,.4,.42,1),10);ott(.52,2.85,.22,3.05,GR,10);ott(.22,3.05,.3,3.5,GR,7);ott(.3,3.5,.2,3.95,GR,7);ott(.2,3.95,0,4.1,GR,7);
  const L=[];for(let k=0;k<=11;k++){const g=2.5+k/11*3.3;L.push([x+6.2*Math.cos(g),z+6.2*Math.sin(g)])}muretto(L,.5,.35,BR2);
  // muro panoramico verso l'Arda e vialetto
  muretto([[18437.5,13806.2],[18446,13797.3],[18455,13788.4],[18461.5,13782],[18467,13777.6]],.95,.5,SB,GR);muretto([[18436.5,13798],[18444,13790],[18450.5,13784]],.55,.35,BR2);
  {const X=18452.4,Z=13779.4,y=quota(X,Z),M=telaio([X-.3,Z],[X+.3,Z]);M.blocco(-.1,.7,y-.3,y+.35,-.4,.4,BI);M.blocco(.1,.5,y+.35,y+2.3,-.2,.2,BI);M.blocco(.02,.58,y+2.3,y+2.42,-.28,.28,BI);M.blocco(.16,.44,y+2.42,y+2.95,-.14,.14,c(.4,.42,.36,1))}
  for(const[a,b,e,f]of[[18428,13794,18429.8,13793],[18433,13789.5,18434.8,13788.4],[18442.5,13786.5,18443.8,13785.2]]){const M=telaio([a,b],[e,f]),y=quota(a,b);M.blocco(0,M.l,y+.42,y+.48,-.25,.25,LE);M.blocco(0,M.l,y+.55,y+.9,-.3,-.25,LE);for(const u of[.15,M.l-.2])M.blocco(u,u+.06,y-.2,y+.45,-.25,.25,FE)}
  // cedro: palchi larghi e sfrangiati; posizioni dalle foto aeree
  const CD=[[.16,.55],[.2,1],[.38,.62],[.42,.88],[.58,.5],[.62,.68],[.78,.32],[.81,.44],[1,.03]];
  for(const[a,b,h,r]of[[18461.5,13757.5,20,6.2],[18457.5,13766,18,5.6],[18466,13763,16.5,5],[18431,13797,19,6],[18421,13799,18,5.6],[18413,13797,16,4.8],[18428,13789,15,4.4]])chioma(a,b,h,r,CD,r>5.5?CE:VE);
  for(const[a,b,h,r]of[[18461.2,13735,13,2.7],[18441.5,13764,13,1.9],[18444.5,13765.5,13.5,1.9],[18447,13762.5,11,1.6],[18452,13748,10,2.6]])chioma(a,b,h,r,AB,VE,1);
  for(const[a,b,h,r,F,k]of[[18424.5,13776.5,6,2.6,TO,VE2],[18444,13779,7.5,3,TO,VE2],[18425.5,13784.5,3,1.6,TO,VE2],[18439.5,13768.6,1.5,1.2,SF,VE2],[18431,13768,1.4,1.2,SF,VE],[18441.5,13773,1.6,1.2,SF,VE2],[18440,13777.5,1.3,1,SF,VE],[18499.5,13731,8.5,3.6,TO,CE],[18505.5,13732.5,7.5,3.2,TO,VE2],[18490,13727.5,4,2,TO,VE2],[18514,13703,8,3,TO,VE2],[18521,13717.3,1.2,.9,SF,VE],[18482,13623,14,4.6,TO,c(.4,.33,.24,1)],[18488,13629,15,5,TO,c(.42,.35,.25,1)],[18494,13636,15,5,TO,c(.38,.31,.23,1)],[18499,13645,14,4.6,TO,c(.42,.34,.24,1)],[18478,13612,13,4.4,AB,CE]])chioma(a,b,h,r,F,k,F==SF?0:1)}

 /* ---- piazza e strade: acciottolato steso sul terreno, con le guide in pietra scura ---- */
 {const f=(P,col,al,guide)=>{const xs=P.map(q=>q[0]),zs=P.map(q=>q[1]),pa=2.5;for(let i=Math.floor(Math.min(...xs)/pa);i*pa<Math.max(...xs);i++)for(let j=Math.floor(Math.min(...zs)/pa);j*pa<Math.max(...zs);j++){let C=P;for(const g of[q=>q[0]-i*pa,q=>(i+1)*pa-q[0],q=>q[1]-j*pa,q=>(j+1)*pa-q[1]])if(C.length)C=taglia(C,g);if(C.length>2)for(let k=1;k<C.length-1;k++)tri(...[C[0],C[k],C[k+1]].map(q=>[q[0],quota(...q)+al,q[1]]),{c:col,up:1})}};
  const PZ=[[18407,13704.5],[18411,13692],[18420.5,13700.5],[18424,13697],[18449.5,13676.5],[18454,13686],[18475,13715.5],[18481,13725],[18489,13731],[18499,13737.6],[18508,13736.5],[18530,13727],[18552,13719.5],[18563,13717.5],[18563,13720.6],[18552,13723.6],[18541,13727.6],[18530,13735.6],[18517,13742],[18505,13748.4],[18494,13753.6],[18482.8,13735.4],[18479.6,13732.2],[18476,13731.2],[18472.3,13732],[18464.6,13738.2],[18456,13737],[18449,13724],[18441,13713],[18428,13717],[18414,13723],[18408,13713]];f(PZ,CI,.13);
  for(let k=0;k<9;k++){const a=[18429+k*3.4,13704.5+k*3.05],b=[a[0]+24.5,a[1]-17.4];const M=telaio(a,b),n=12;for(let j=0;j<n;j++){const u=M.l*j/n,v=M.l*(j+1)/n,m=M.P((u+v)/2,0);if(!dentro(PZ,m[0],m[2]))continue;const g=(w,o)=>{const q=M.P(w,0,o);q[1]=quota(q[0],q[2])+.17;return q};q4(g(u,-.16),g(v,-.16),g(v,.16),g(u,.16),{c:CI2,up:1})}}
  f([[18401.5,13729],[18409,13740],[18413.5,13749.5],[18421.5,13744],[18430,13739],[18426,13733],[18419.5,13722],[18418,13730]],CI,.13);
  for(const q of[[18484,13738],[18510,13745],[18536,13731.5],[18452,13793],[18463,13782],[18445,13771]])lampione(...q)}
}
/* ---------- mura e torri merlate di Vigoleno: piante dalle foto aeree, altezze stimate ---------- */
function fortezza(tri,m){const H=m[1]/10,p=[];for(let k=2;k<m.length;k+=2)p.push([m[k]/10,m[k+1]/10]);const torre=m[0]==1,n=p.length,PI={c:[.7,.64,.54+6]},PI2={c:[.7,.64,.54+6],up:1},g=p.map(q=>quota(...q)),yt=Math.max(...g)+H,q4=(a,b,c,d,o)=>{tri(a,b,c,o);tri(a,c,d,o)};
 for(let i=0;i<(torre?n:n-1);i++){const a=p[i],b=p[(i+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.5)continue;const ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L,s=torre?.5:1.3,y=torre?yt:Math.max(g[i],g[(i+1)%n])+H,y0=Math.min(g[i],g[(i+1)%n],quota((a[0]+b[0])/2,(a[1]+b[1])/2))-3;
  const P=(t,o,h)=>[a[0]+ux*t-uz*o,h,a[1]+uz*t+ux*o],h=s/2;
  for(const o of[-h,h])q4(P(-h,o,y0),P(L+h,o,y0),P(L+h,o,y),P(-h,o,y),PI);q4(P(-h,-h,y),P(L+h,-h,y),P(L+h,h,y),P(-h,h,y),PI2);for(const t of[-h,L+h])q4(P(t,-h,y0),P(t,h,y0),P(t,h,y),P(t,-h,y),PI);
  // merli a coda di rondine
  const N=Math.max(1,Math.round(L/2.1)),w=L/N*.52;for(let k=0;k<N;k++){const t=(k+.5)*L/N-w/2,A=[[0,0],[w,0],[w,1.5],[w/2,.95],[0,1.5]];for(const o of torre?[-.25,.25]:[-h,-h+.5])for(const f of[[0,1,3],[1,2,3],[0,3,4]])tri(...f.map(j=>P(t+A[j][0],o,y+A[j][1])),PI);
   const o0=torre?-.25:-h,o1=o0+.5;for(const[c,d]of[[1,2],[2,3],[3,4],[4,0]])q4(P(t+A[c][0],o0,y+A[c][1]),P(t+A[d][0],o0,y+A[d][1]),P(t+A[d][0],o1,y+A[d][1]),P(t+A[c][0],o1,y+A[c][1]),c==1||c==4?PI:PI2)}}
 if(torre)for(const f of T.ShapeUtils.triangulateShape(p.map(q=>new T.Vector2(q[0],q[1])),[]))tri(...f.map(k=>[p[k][0],yt-.1,p[k][1]]),PI2)}
const MURA=new Map();for(const m of V.mura||[]){const id=Math.floor(m[2]/10/TS)+Math.floor(m[3]/10/TS)*NX;(MURA.get(id)||MURA.set(id,[]).get(id)).push(m)}
// triangoli raccolti in una maglia sola
function raccolta(){const P=[],N=[],K=[],BO=[];const tri=(a,b,c,col)=>{const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...n)||1;let s=1/l;if(col.up&&n[1]<0)s=-s;if(col.n){n=col.n;s=1/Math.hypot(...n)}for(const q of[a,b,c]){const m=col.nn&&col.nn(q);BO.push(col.y==null?99:Math.max(0,col.y-q[1]),col.se||0);P.push(q[0]-9600,q[1],q[2]-14720);m?N.push(...m):N.push(n[0]*s,n[1]*s,n[2]*s);K.push(...col.cc?col.cc(q):col.c)}};
 return{tri,maglia:()=>{const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('normal2',new T.Float32BufferAttribute(N,3));G.setAttribute('color',new T.Float32BufferAttribute(K,3));G.setAttribute('bordo',new T.Float32BufferAttribute(BO,2));const m=new T.Mesh(G,matC);m.frustumCulled=false;return m}}}
// Veleia: i resti di oggi oppure la citta' ricostruita; si parte sempre da oggi
const FORO={romano:false,oggi:null,roma:null};
function epoca(r){FORO.romano=r;FORO.oggi.visible=!r;FORO.roma.visible=r;$('#epoca').textContent=r?'Torna agli scavi di oggi':'Vedi la città romana';$('#epoca').setAttribute('aria-pressed',r);tocca()}
{const per=new Map();for(const b of V.edifici){const n=(b.length-2)/2;let x=0,z=0;for(let k=0;k<n;k++){x+=b[2+2*k]/10/n;z+=b[3+2*k]/10/n}const id=Math.floor(x/TS)+Math.floor(z/TS)*NX;(per.get(id)||per.set(id,[]).get(id)).push(b)}
 for(const[id,L]of per){const R=raccolta(),tri=R.tri;let foro=null;
  const SMT=SM(8,12);if(id==Math.floor(SMT[0]/TS)+Math.floor(SMT[1]/TS)*NX)chiesa(tri);if(id==Math.floor(MG[0]/TS)+Math.floor(MG[1]/TS)*NX)magnano(tri);if(id==Math.floor(TV[0]/TS)+Math.floor(TV[1]/TS)*NX)travazzano(tri);if(id==Math.floor(OL[0]/TS)+Math.floor(OL[1]/TS)*NX)olmeto(tri);if(id==Math.floor(CB(15,8)[0]/TS)+Math.floor(CB(15,8)[1]/TS)*NX)caseBruciate(tri);if(id==Math.floor(SA(3,7)[0]/TS)+Math.floor(SA(3,7)[1]/TS)*NX)santAndrea(tri);if(id==Math.floor(SE(3,20)[0]/TS)+Math.floor(SE(3,20)[1]/TS)*NX)santEspedito(tri);if(id==Math.floor(BD(10,10)[0]/TS)+Math.floor(BD(10,10)[1]/TS)*NX)badagnano(tri);if(id==Math.floor(PD(0,0)[0]/TS)+Math.floor(PD(0,0)[1]/TS)*NX)castellArquato(tri);if(id==Math.floor(UC(6,0)[0]/TS)+Math.floor(UC(6,0)[1]/TS)*NX)uccellaia(tri);if(id==Math.floor(VR[0]/TS)+Math.floor(VR[1]/TS)*NX){foro=[raccolta(),raccolta()];veleia(tri,foro[0].tri,foro[1].tri)}for(const m of MURA.get(id)||[])fortezza(tri,m);
  for(const b of L){const H=b[0]/10,cr=b[1],tetto={up:1,c:[(cr>>16)/255*1.02,(cr>>8&255)/255,(cr&255)/255]},muro={c:[.86,.79,.68]};let p=[];for(let k=2;k<b.length;k+=2)p.push([b[k]/10,b[k+1]/10]);
   if(smQui(p.reduce((a,q)=>a+q[0],0)/p.length,p.reduce((a,q)=>a+q[1],0)/p.length)){(window.__sm=window.__sm||[]).push(b);continue}
   const bx=p.reduce((a,q)=>a+q[0],0)/p.length,bz=p.reduce((a,q)=>a+q[1],0)/p.length;if(mgQui(bx,bz)||vrQui(bx,bz)||ucQui(bx,bz)||cbQui(bx,bz)||seQui(bx,bz)||bdQui(bx,bz)||Math.hypot(bx-SA(3,7)[0],bz-SA(3,7)[1])<12||Math.hypot(bx-TV[0],bz-TV[1])<15||Math.hypot(bx-OL[0],bz-OL[1])<35)continue;
   let ar=0;p.forEach((a,k)=>{const c=p[(k+1)%p.length];ar+=a[0]*c[1]-c[0]*a[1]});if(ar<0)p.reverse();
   const g=p.map(q=>quota(q[0],q[1])),g0=Math.min(...g)-1,y=g.reduce((a,b)=>a+b)/g.length+H,n=p.length,gronda={c:muro.c,y,se:(p[0][0]*7.31+p[0][1]*3.17)%1};
   p.forEach((a,k)=>{const c=p[(k+1)%n],A=[a[0],g0,a[1]],B=[c[0],g0,c[1]],A2=[a[0],y,a[1]],B2=[c[0],y,c[1]];tri(A,A2,B,gronda);tri(B,A2,B2,gronda)});
   if(n==4&&H<9){let q=p;const l=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);if(l(p[0],p[1])<l(p[1],p[2]))q=[p[1],p[2],p[3],p[0]];const w=l(q[1],q[2]),r=y+Math.min(3.2,w*.19),m1=[(q[1][0]+q[2][0])/2,r,(q[1][1]+q[2][1])/2],m2=[(q[3][0]+q[0][0])/2,r,(q[3][1]+q[0][1])/2],e=q.map(a=>[a[0],y,a[1]]);
    tri(e[0],e[1],m1,tetto);tri(e[0],m1,m2,tetto);tri(e[2],e[3],m2,tetto);tri(e[2],m2,m1,tetto);tri(e[1],e[2],m1,muro);tri(e[3],e[0],m2,muro)}
   else for(const f of T.ShapeUtils.triangulateShape(p.map(q=>new T.Vector2(q[0],q[1])),[]))tri(...f.map(k=>[p[k][0],y,p[k][1]]),tetto)}
  const m=R.maglia();m.visible=false;S.add(m);tasselli[id].casa=m;if(foro){m.add(FORO.oggi=foro[0].maglia(),FORO.roma=foro[1].maglia());epoca(false)}}}

/* ---------- etichette ---------- */
const pv=(a,b)=>[VELP[0]+a/1932*409.6,VELP[1]+b/1932*409.6];
const CAVALIERE='<svg xmlns="http://www.w3.org/2000/svg" width="288" height="400" viewBox="0 0 72 100"><defs><linearGradient id="a" x1="0" x2="1"><stop offset="0" stop-color="#f4f7fa"/><stop offset=".45" stop-color="#b9c4ce"/><stop offset="1" stop-color="#6d7b88"/></linearGradient></defs><g stroke="#1b1f26" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M37 12C36 3 47 0 57 5C64 9 66 18 62 25C59 17 50 12 39 16Z" fill="#c4161c"/><path d="M12 97V8" stroke-width="4.6"/><path d="M12 96V9" stroke="#8a5a2b" stroke-width="2.2"/><path d="M12 1L16 12H8Z" fill="url(#a)"/><path d="M25 64L23 90L16 97H34L36 72L38 97H56L49 90L48 64Z" fill="url(#a)"/><path d="M24 80H35M37.5 80H49" fill="none"/><path d="M22 40L18 72Q37 79 55 72L51 40Z" fill="#8e1b1b"/><path d="M21 37Q36 30 52 37L49 60Q36 65 24 60Z" fill="url(#a)"/><path d="M36.500 35V62" fill="none"/><path d="M22 37Q13 38 13 47L10 56L16 60L24 50Z" fill="url(#a)"/><circle cx="12.500" cy="57" r="4.200" fill="url(#a)"/><path d="M24 14Q25 8 36 8Q48 8 49 15L48 31Q37 38 25 31Z" fill="url(#a)"/><path d="M23 19H50V24H39V34H34V24H23Z" fill="#dfe6ec"/><path d="M27 21.500H34M39 21.500H46" stroke-width="2.600"/><path d="M40 42Q53 44 66 42Q68 66 53 78Q38 66 40 42Z" fill="#c4161c"/><path d="M53 45V74M43 55H63.500" stroke="#fff6e0" stroke-width="5" stroke-linecap="butt"/><path d="M40 42Q53 44 66 42Q68 66 53 78Q38 66 40 42Z" fill="none"/></g></svg>';
const E2=[];const ag=(n,x,z,t,r,max,extra={})=>E2.push({n,x,z,t,r,max,h:quota(x,z),...extra});
ag('Veleia Romana',...pv(1045,985),'veleia',1000,1e9);
ag('Foro',...pv(1045,985),'scavo',900,1100);ag('Terme',...pv(830,1330),'scavo',890,1100);ag('Quartiere di abitazioni',...pv(965,1250),'scavo',880,900);ag('Case',7107,21116,'scavo',868,700);ag('Cisterna',7148,21152,'scavo',870,1100);
for(const[n,k,pop,x,z,ele]of V.luoghi){if(/^Vel+eia Romana$|^Castello di Case Bruciate$/.test(n))continue;const monte=k=='peak'||k=='saddle'||k=='pass';if(monte&&/^(inferno|sbarrata)$/.test(n))continue;
 const g=/^(Carpaneto|Gropparello|Lugagnano|Morfasso|Castell'Arq|Vernasca|Vigoleno|Fiorenzuola|Roveleto)/.test(n);const t=monte?'monte':/castle|ruins/.test(k)?'rocca':g?'centro':'luogo';
 const N=n[0].toUpperCase()+n.slice(1),mag=n=='castello di Magnano',cav=mag?{cav:1,h:quota(x,z)+10}:/^(Castell'Arquato|Vigoleno)$/.test(n)?{cav:1}:{};ag(t=='monte'?`${N}  ${ele||Math.round(quota(x,z))}`:N,x,z,t,g?800:mag?9000:monte?(+ele>1000||/Guselli/.test(n)?500:200):100+pop+(n=='Rustigazzo'||n=='Chero'?350:0)+(t=='rocca'?80:0),g?60000:mag?16000:/Obolo|Guselli/.test(n)?30000:pop>=60||/Mignano|Vezzolacca/.test(n)||n=='Chero'||n=='Rustigazzo'||n=='Magnano'?16000:monte?9000:pop>12?6500:t=='rocca'?6000:3500,cav)}
// nomi indicati da chi conosce la valle, assenti in OpenStreetMap
ag('Chiesa di San Michele',...SM(1.7,10.1),'luogo',360,5000,{rosso:1,h:quota(...SM(-2,5))+25});ag('Presepe',...SM(-9,5.4),'scavo',355,260,{nat:1,h:quota(...SM(-9,5.4))+9});ag('Castello di Travazzano',...TV,'luogo',8900,16000,{cav:1,h:quota(...TV)+15});ag('Castello di Olmeto',...OL,'luogo',8800,16000,{cav:1,h:quota(9634,15272)+15.5});ag('Castello di Case Bruciate',...CB(15,8),'luogo',8700,16000,{cav:1,h:quota(...CB(14,-1))+18.5});ag('Palazzo del Podestà',...PD(20.7,2),'luogo',858,1500,{h:quota(...PD(12,-6))+28});ag('Collegiata di Santa Maria',...CO(25.4,8.6),'luogo',857,1500,{h:quota(...CO(-3,4))+29});ag('Piazza del Municipio',18457,13706,'scavo',856,420,{h:quota(18457,13706)+2});ag('Castello di Badagnano',...BD(4,5.2),'luogo',8600,16000,{cav:1,h:218.2+16.5});ag('Antica chiesa di Sant\'Andrea',...SA(3.6,7),'luogo',850,9000,{h:quota(...SA(3.6,7))+15});ag('Eremo di Sant\'Espedito',...SE(1,12),'luogo',855,9000,{h:263.5});ag('Mulino romano',7030.1,21158.6,'scavo',875,260,{h:quota(7030.1,21158.6)+2});ag('Pieve di Sant\'Antonino',7066.9,21165.2,'luogo',860,6000,{h:504,ep:1});ag('Tempio (ipotesi)',7064.5,21027.7,'scavo',895,900,{ep:2,h:468});ag('Uccellaia',...UC(6,-2.7),'luogo',330,9000,{h:quota(...UC(2,1.5))+10.5});ag('Pedrini',5318,22325,'luogo',340,9000);ag('Lago',6848,22156,'luogo',335,9000);
E2.sort((a,b)=>b.r-a.r);
const CHP=[];for(let k=0;k<V.chero.length;k+=2)CHP.push([V.chero[k],V.chero[k+1]]);
// quote sulle curve direttrici: punti calcolati dove il terreno attraversa davvero quella quota
const qCache={};
function punti(I){if(qCache[I])return qCache[I];const L=[],B=260;for(let z=B/2;z<LZ;z+=B)for(let x=B/2;x<LX;x+=B){if(!FT.has(Math.floor(x/TS)+Math.floor(z/TS)*NX))continue;
  let best=null;for(let a=0;a<5&&!best;a++){const zz=z+[0,-60,60,-110,110][a];let p=quota(x-B/2,zz);for(let s=-B/2+10;s<=B/2;s+=10){const q=quota(x+s,zz),k=Math.floor(Math.max(p,q)/I);if(k*I>Math.min(p,q)&&p!=q){const xx=x+s-10+10*(k*I-p)/(q-p),gx=(quota(xx+10,zz)-quota(xx-10,zz))/20,gz=(quota(xx,zz+10)-quota(xx,zz-10))/20,m=Math.hypot(gx,gz);if(m>.03&&m<1.2){best={x:xx,z:zz,h:k*I,tx:-gz/m,tz:gx/m,r:((x*7+z*13)|0)%97};break}}p=q}}
  if(best)L.push(best)}L.sort((a,b)=>a.r-b.r);return qCache[I]=L}
const v3=new T.Vector3();let vw=1,vh=1,dpr=1;
const pr=(x,y,z)=>{v3.set(x-9600,y*stato.ex,z-14720).project(cam);return v3.z>1||v3.z<-1?null:[(v3.x+1)*vw/2,(1-v3.y)*vh/2]};
const visti=new Map();
function coperto(x,y,z,alza){if(!stato.libero())return coperto0(x,y,z,alza);const k=x*31+z,o=visti.get(k);if(o&&cicli-o[0]<o[2])return o[1];if(visti.size>4000)visti.clear();const c=coperto0(x,y,z,alza);visti.set(k,[cicli,c,8+((x+z)&7)]);return c}
function coperto0(x,y,z,alza){const p=cam.position,X=x-9600,Y=y*stato.ex+alza,Z=z-14720,d=Math.hypot(X-p.x,Y-p.y,Z-p.z),n=Math.min(90,12+(d/110|0));for(let k=1;k<n;k++){const f=Math.pow(k/n,.8)*.985,a=p.x+(X-p.x)*f+9600,b=p.z+(Z-p.z)*f+14720;if(dentro(a,b)&&quota(a,b)*stato.ex>p.y+(Y-p.y)*f+d*.0012)return true}return false}
// cavaliere in armatura accanto ai nomi dei borghi medievali
const CAV=new Image();CAV.onload=()=>tocca();CAV.src='data:image/svg+xml,'+encodeURIComponent(CAVALIERE);
function disegna(){cx.setTransform(dpr,0,0,dpr,0,0);cx.clearRect(0,0,vw,vh);const occ=[],libero=(a,b,c,d)=>{for(const o of occ)if(a<o[2]&&c>o[0]&&b<o[3]&&d>o[1])return false;occ.push([a,b,c,d]);return true};
 cx.textBaseline='middle';cx.lineJoin='round';const p=cam.position;
 if(stato.luoghi)for(const e of E2){if(e.nat&&U.uNeve.value<.5||e.ep==1&&FORO.romano||e.ep==2&&!FORO.romano)continue;const d=Math.hypot(e.x-9600-p.x,e.h*stato.ex-p.y,e.z-14720-p.z);if(d>e.max||(e.t=='veleia'&&d<1000))continue;const s=pr(e.x,e.h,e.z);if(!s||s[0]<-60||s[0]>vw+60||s[1]<0||s[1]>vh)continue;
  const ve=e.t=='veleia',alto=ve?46:e.t=='scavo'?30:e.t=='centro'?20:12;cx.font=ve?'600 19px Palatino Linotype,Palatino,Georgia,serif':e.t=='centro'?'600 14px Palatino Linotype,Georgia,serif':e.t=='monte'?'italic 12.5px Palatino Linotype,Georgia,serif':e.t=='scavo'?'600 13.5px Palatino Linotype,Georgia,serif':(e.rosso?'700 15px':'13px')+' Palatino Linotype,Georgia,serif';
  const w=cx.measureText(e.n).width,x=s[0],y=s[1]-alto,m=ve?10:4,ch=e.cav&&CAV.naturalWidth?(d<1500?62:d<9000?52:44):0,cw=ch*.72;if(occ.some(o=>x-w/2-m-cw<o[2]&&x+w/2+m>o[0]&&y-10<o[3]&&s[1]>o[1]))continue;if(!ve&&coperto(e.x,e.h,e.z,12))continue;libero(x-w/2-m,y-11,x+w/2+m,y+11);if(ch){occ.push([x-w/2-m-cw,y+11-ch,x-w/2-m,y+11]);cx.drawImage(CAV,x-w/2-3-cw,y+11-ch,cw,ch)}
  cx.strokeStyle=ve||e.t=='scavo'?'#f6cc5b':'rgba(255,250,235,.85)';cx.lineWidth=ve?2:1.1;cx.beginPath();cx.moveTo(x,s[1]);cx.lineTo(x,y+9);cx.stroke();cx.fillStyle=cx.strokeStyle;cx.beginPath();if(e.t=='monte'){cx.moveTo(x,s[1]-5);cx.lineTo(x+4,s[1]+2);cx.lineTo(x-4,s[1]+2)}else cx.arc(x,s[1],ve?4.5:2.4,0,7);cx.fill();
  if(ve){cx.fillStyle='#7c1f1a';cx.beginPath();cx.roundRect(x-w/2-m,y-14,w+2*m,28,4);cx.fill();cx.strokeStyle='#f6cc5b';cx.lineWidth=1.3;cx.stroke();cx.fillStyle='#fff3d2'}else{cx.strokeStyle=e.rosso?'rgba(255,250,240,.96)':'rgba(24,26,20,.82)';cx.lineWidth=e.rosso?4.6:3.4;cx.strokeText(e.n,x-w/2,y);cx.fillStyle=e.rosso?'#c4161c':e.t=='scavo'?'#ffe08a':'#fffaf0'}cx.fillText(e.n,x-w/2,y+(ve?1:0))}
 if(curveSu()&&stato.quote){const I=U.uPasso.value*U.uOgni.value;cx.font='600 11.5px Georgia,serif';let n=0,prove=0;const scuro=stato.modo==0;
  for(const q of punti(I)){if(n>70||prove>260)break;const s=pr(q.x,q.h,q.z);if(!s||s[0]<10||s[0]>vw-10||s[1]<10||s[1]>vh-10)continue;const d=Math.hypot(q.x-9600-p.x,q.h*stato.ex-p.y,q.z-14720-p.z);const mpx=d/vh*.77;if(I/mpx<9||mpx>9)continue;
   const a=pr(q.x-q.tx*18*mpx,q.h,q.z-q.tz*18*mpx),b=pr(q.x+q.tx*18*mpx,q.h,q.z+q.tz*18*mpx);if(!a||!b)continue;let ux=b[0]-a[0],uy=b[1]-a[1];if(Math.hypot(ux,uy)<15)continue;const x=s[0],y=s[1];if(occ.some(o=>x-44<o[2]&&x+44>o[0]&&y-26<o[3]&&y+26>o[1]))continue;prove++;if(coperto(q.x,q.h,q.z,3))continue;occ.push([x-20,y-12,x+20,y+12]);n++;
   if(ux<0){ux=-ux;uy=-uy}cx.save();cx.translate(x,y);cx.rotate(Math.atan2(uy,ux));const t=String(q.h),w=cx.measureText(t).width;cx.lineWidth=4;cx.strokeStyle=scuro?'rgba(38,34,20,.85)':'rgba(250,244,230,.92)';cx.strokeText(t,-w/2,0);cx.fillStyle=scuro?'#ffe9ae':'#5a2f12';cx.fillText(t,-w/2,0);cx.restore()}}
 if(gps){const s=pr(gps.x,gps.h,gps.z);if(s){cx.beginPath();cx.arc(s[0],s[1],9,0,7);cx.fillStyle='#1b6ca8';cx.fill();cx.lineWidth=3;cx.strokeStyle='#fff';cx.stroke();cx.font='600 13px Georgia,serif';cx.lineWidth=3.4;cx.strokeStyle='rgba(20,30,40,.85)';const w=cx.measureText('Tu sei qui').width;cx.strokeText('Tu sei qui',s[0]-w/2,s[1]-20);cx.fillStyle='#fff';cx.fillText('Tu sei qui',s[0]-w/2,s[1]-20)}}
 // bussola e scala
 const az=stato.libero()?VL.yaw:ctl.getAzimuthalAngle();$('#ago').style.transform=`rotate(${az}rad)`;
 const mpx=cam.position.distanceTo(ctl.target)*2*Math.tan(cam.fov*Math.PI/360)/vh,L=[2,5,10,20,50,100,200,500,1000,2000,5000,10000].find(k=>k/mpx>60)||10000;$('#scala i').style.width=L/mpx+'px';$('#scala b').textContent=L<1000?L+' m':L/1000+' km'}

/* ---------- viste e volo ---------- */
let anim=null;const W3=(x,z,a=0)=>new T.Vector3(x-9600,quota(x,z)*stato.ex+a,z-14720);
function vai(x,z,dist,az,alt,ms=2600){const t1=W3(x,z),a=az*Math.PI/180,b=alt*Math.PI/180,p1=t1.clone().add(new T.Vector3(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)).multiplyScalar(dist));const p0=cam.position.clone(),t0=ctl.target.clone(),salto=Math.min(3500,p0.distanceTo(p1)*.13),t=performance.now();
 if(!ms||matchMedia('(prefers-reduced-motion:reduce)').matches){cam.position.copy(p1);ctl.target.copy(t1);anim=null;tocca();return}
 anim=n=>{const k=Math.min(1,(n-t)/ms),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;cam.position.lerpVectors(p0,p1,e);cam.position.y+=Math.sin(Math.PI*e)*salto;ctl.target.lerpVectors(t0,t1,e);return k<1}}
const VISTE={valle:()=>vai(8300,15900,32000,-34,42),arquato:()=>vai(18457,13724,mobile&&innerWidth<innerHeight?230:175,38,27),veleia:()=>vai(7050,21118,185,-28,33),citta:()=>{epoca(true);vai(7054,21112,mobile&&innerWidth<innerHeight?300:190,152,42)},roma:()=>{epoca(true);vai(7057.5,21090,mobile&&innerWidth<innerHeight?104:70,152,34)},foro:()=>{epoca(false);vai(7060,21087,mobile&&innerWidth<innerHeight?62:46,38,13)},iscrizione:()=>vai(7059.4,21088.2,mobile&&innerWidth<innerHeight?31:15,-6.5,mobile&&innerWidth<innerHeight?52:46),pieve:()=>{epoca(false);vai(7053,21174,mobile&&innerWidth<innerHeight?62:44,-125+75,10)},mulino:()=>{epoca(false);vai(7030.1,21158.6,mobile&&innerWidth<innerHeight?9:7,-30,17)},terme:()=>{epoca(false);vai(7022,21156,mobile&&innerWidth<innerHeight?72:50,-68,31)},conca:()=>vai(6300,20600,8200,28,27),sorgenti:()=>vai(3300,24700,4300,25,26),pianura:()=>vai(14600,5200,9000,200,30),chiesa:()=>vai(...SM(2,11),82,-104,13),presepe:()=>vai(...SM(-8,5.4),mobile&&innerWidth<innerHeight?34:21,-74,9)};
const ris=[];{let ac=0;ris.push(CHP[0]);for(let k=1;k<CHP.length;k++){let[a,b]=CHP[k-1],[c,d]=CHP[k],l=Math.hypot(c-a,d-b),s=60-ac;while(s<=l){ris.push([a+(c-a)*s/l,b+(d-b)*s/l]);s+=60}ac=l-(s-60)}}
const lis=ris.map((_,k)=>{let x=0,z=0,n=0;for(let a=Math.max(0,k-11);a<=Math.min(ris.length-1,k+11);a++){x+=ris[a][0];z+=ris[a][1];n++}return[x/n,z/n]}).reverse();
const suP=u=>{u=Math.min(Math.max(u,0),lis.length-1.001);const i=u|0,f=u-i;return[lis[i][0]*(1-f)+lis[i+1][0]*f,lis[i][1]*(1-f)+lis[i+1][1]*f]};
function volo(){const b=$('#volo');if(anim&&anim.volo){anim=null;b.textContent='Risali il Chero in volo';return}const t0=performance.now(),D=110000,p0=cam.position.clone(),g0=ctl.target.clone();let ys=null;
 const f=n=>{const s=(n-t0)/1000,u=(n-t0)/D*(lis.length-1),a=suP(u-9),c=suP(u+13);let y=0;for(let k=-9;k<=13;k+=2){const q=suP(u+k);y=Math.max(y,quota(...q))}ys=ys==null?y:ys+(y-ys)*.02;const P=new T.Vector3(a[0]-9600,ys*stato.ex+300,a[1]-14720),G=W3(...c),e=Math.min(1,s/4),w=e*e*(3-2*e);cam.position.lerpVectors(p0,P,w);ctl.target.lerpVectors(g0,G,w);if(n-t0>=D){b.textContent='Risali il Chero in volo';return false}return true};f.volo=1;anim=f;b.textContent='Ferma il volo'}
const ferma=()=>{if(anim){anim=null;$('#volo').textContent='Risali il Chero in volo'}};canvas.addEventListener('pointerdown',ferma);canvas.addEventListener('wheel',ferma,{passive:true});
function colpisci(mx,my){const o=cam.position,d=new T.Vector3(mx/vw*2-1,1-my/vh*2,.5).unproject(cam).sub(o).normalize();let t=5,pt=0;for(let k=0;k<700&&t<70000;k++){const x=o.x+d.x*t+9600,y=o.y+d.y*t,z=o.z+d.z*t+14720;const g=dentro(x,z)?quota(x,z)*stato.ex:-1e4,h=y-g;if(h<0&&g>-1e3){let a=pt,b=t;for(let q=0;q<14;q++){const m=(a+b)/2;o.y+d.y*m<quota(o.x+d.x*m+9600,o.z+d.z*m+14720)*stato.ex?b=m:a=m}return[o.x+d.x*b+9600,o.z+d.z*b+14720]}pt=t;t+=Math.max(2,Math.min(h*.4,250),t*.0015);if(d.y>0&&y>1500*stato.ex)break}return null}
let mouse=null;canvas.addEventListener('pointermove',e=>{if(!VL.on)mouse=[e.clientX,e.clientY]});canvas.addEventListener('dblclick',e=>{if(VL.on)return;const q=colpisci(e.clientX,e.clientY);if(q){const d=cam.position.distanceTo(ctl.target);vai(q[0],q[1],Math.max(250,d*.4),ctl.getAzimuthalAngle()*180/Math.PI,Math.max(22,90-ctl.getPolarAngle()*180/Math.PI),1500)}});

/* ---------- comandi ---------- */
$('#epoca').onclick=()=>epoca(!FORO.romano);document.querySelectorAll('[data-vista]').forEach(b=>b.onclick=()=>{atterra();ferma();VISTE[b.dataset.vista]();document.body.classList.remove('aperto')});$('#volo').onclick=()=>{atterra();document.body.classList.remove('aperto');volo()};canvas.addEventListener('pointerdown',()=>document.body.classList.remove('aperto'));$('#chiudi').onclick=()=>document.body.classList.remove('aperto');
document.querySelectorAll('[name=modo]').forEach(r=>r.onchange=()=>{stato.modo=+r.value;U.uModo.value=+r.value;tocca()});
for(const k of['curve','quote','luoghi','case','bacino'])$('#'+k).onchange=e=>{stato[k]=e.target.checked;U.uCurve.value=+curveSu();U.uBac.value=+stato.bacino;$('#sub').disabled=!stato.curve;tocca()};
$('#passo').onchange=e=>{stato.passo=+e.target.value;tocca()};
document.querySelectorAll('[name=ex]').forEach(r=>r.onchange=()=>{const o=stato.ex;stato.ex=U.uEx.value=+r.value;ferma();const g=quota(ctl.target.x+9600,ctl.target.z+14720),dy=g*(stato.ex-o);ctl.target.y+=dy;cam.position.y+=dy;tocca()});
/* ---------- dove sono: la posizione resta sul telefono ---------- */
function utm(lat,lon){const a=6378137,f=1/298.257222101,n=f/(2-f),A=a/(1+n)*(1+n*n/4+n**4/64),al=[n/2-2*n*n/3+5*n**3/16,13*n*n/48-3*n**3/5,61*n**3/240],p=lat*Math.PI/180,l=(lon-9)*Math.PI/180,s=Math.sin(p),c=2*Math.sqrt(n)/(1+n),t=Math.sinh(Math.atanh(s)-c*Math.atanh(c*s)),xi=Math.atan2(t,Math.cos(l)),et=Math.atanh(Math.sin(l)/Math.sqrt(1+t*t));let E=et,N=xi;for(let j=0;j<3;j++){const k=2*(j+1);E+=al[j]*Math.cos(k*xi)*Math.sinh(k*et);N+=al[j]*Math.sin(k*xi)*Math.cosh(k*et)}return[5e5+.9996*A*E,.9996*A*N]}
let gps=null,seg=null;const posto=(lat,lon)=>{const[e,n]=utm(lat,lon);return[e-550082.5,4980482.5-n]};
function trovami(){if(!navigator.geolocation){avviso('Questo telefono non comunica la posizione al browser.');return}if(seg!=null){if(gps)vai(gps.x,gps.z,900,ctl.getAzimuthalAngle()*180/Math.PI,38,1600);return}avviso('Cerco la tua posizione…',15000);let primo=true;
 seg=navigator.geolocation.watchPosition(p=>{const[x,z]=posto(p.coords.latitude,p.coords.longitude);if(!dentro(x,z)){if(primo)avviso('Sei fuori dalla zona del modello: la posizione si vede solo in Val Chero e dintorni.');navigator.geolocation.clearWatch(seg);seg=null;gps=null;tocca();return}gps={x,z,r:p.coords.accuracy,h:quota(x,z)};tocca();if(primo){primo=false;avviso(`Sei a ${Math.round(gps.h)} m di quota, posizione precisa entro ${Math.round(gps.r)} m.`);if(!VL.on)vai(x,z,900,ctl.getAzimuthalAngle()*180/Math.PI,38,1800)}},
 e=>{navigator.geolocation.clearWatch(seg);seg=null;avviso(e.code==1?'Permesso negato: consenti la posizione nelle impostazioni del browser.':'Posizione non trovata: riprova all’aperto.')},{enableHighAccuracy:true,timeout:20000,maximumAge:5000})}
$('#dove').onclick=trovami;
/* ---------- installazione ---------- */
if(WEB&&!matchMedia('(display-mode:standalone)').matches&&!navigator.standalone){const B=[$('#installa'),$('#installa2')],C=[$('#comeinst'),$('#comeinst2')],mostra=v=>B.forEach(b=>b.hidden=!v),ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform=='MacIntel'&&navigator.maxTouchPoints>1),pronto=()=>{if(window.VC_INST)mostra(true)};
 pronto();addEventListener('vc-inst',pronto);if(ios||mobile)mostra(true);
 // due tasti uguali: nel pannello dei comandi e sulla schermata iniziale, dove il tocco non deve far partire il volo
 C[1].onclick=e=>e.stopPropagation();B.forEach((b,i)=>b.onclick=async e=>{e.stopPropagation();const c=C[i],p=window.VC_INST;if(p){window.VC_INST=null;p.prompt();const r=await p.userChoice;if(r.outcome=='accepted')mostra(false);return}
  c.textContent=ios?'Tocca Condividi (il quadrato con la freccia), poi «Aggiungi alla schermata Home». Se non trovi la voce, apri questa pagina in Safari.':'Apri il menu del browser (i tre puntini) e scegli «Installa app» o «Aggiungi a schermata Home».';c.hidden=false});
 addEventListener('appinstalled',()=>{mostra(false);C.forEach(c=>c.hidden=true);avviso('Installata: trovi Val Chero fra le tue app.')})}
$('#bussola').onclick=()=>{if(VL.on){VL.yaw=0;tocca();return}ferma();const d=cam.position.distanceTo(ctl.target);vai(ctl.target.x+9600,ctl.target.z+14720,d,0,90-ctl.getPolarAngle()*180/Math.PI,900)};
$('#apri2').onclick=$('#apri3').onclick=e=>{document.body.classList.toggle('aperto');e.currentTarget.blur()};
function misura(){vw=innerWidth;vh=innerHeight;dpr=Math.min(devicePixelRatio,2);R.setSize(vw,vh,false);ov.width=vw*dpr;ov.height=vh*dpr;cam.aspect=vw/vh;cam.fov=vw<vh?58:42;const sp=vw>900&&!mobile&&!stato.libero()?140:0;sp?cam.setViewOffset(vw,vh,-sp,0,vw,vh):cam.clearViewOffset();cam.updateProjectionMatrix();tocca()}addEventListener('resize',misura);misura();
const PASSI={5:5,10:5,25:4,50:5,100:5};
/* ---------- volo libero: mouse per guardare, W A S D per muoversi ---------- */
const VL={on:false,preso:false,yaw:0,pitch:0,v:new T.Vector3(),molt:1,linee:'spente',t:0,k:new Set(),trascina:false};
const TASTI={KeyW:'av',ArrowUp:'av',KeyS:'in',ArrowDown:'in',KeyA:'sx',ArrowLeft:'sx',KeyD:'dx',ArrowRight:'dx',KeyE:'su',Space:'su',KeyQ:'giu',ShiftLeft:'turbo',ShiftRight:'turbo'};
const suolo=()=>quota(cam.position.x+9600,cam.position.z+14720)*stato.ex,aTerra=()=>cam.position.y-suolo();
// in volo le linee di altitudine partono spente, qualunque sia la scelta nel pannello; il tasto le accende, prima rade e poi fitte
const curveSu=()=>VL.on?VL.linee!='spente':stato.curve,GIRO={spente:'poche',poche:'fitte',fitte:'spente'};
function lineeVolo(v){VL.linee=v;U.uCurve.value=+curveSu();$('#linee').textContent='Linee: '+(v=='poche'?'100 m':v);tocca()}
// velocità: cursore, rotella e tasti agiscono sullo stesso moltiplicatore, da ×0,05 a ×4
function velocita(m,daCursore){VL.molt=Math.min(4,Math.max(.05,m));if(Math.abs(VL.molt-1)<.04)VL.molt=1;const l=Math.log(VL.molt);if(!daCursore)$('#vr').value=Math.round(100*l/(l<0?-Math.log(.05):Math.log(4)));$('#vx').textContent='×'+VL.molt.toLocaleString('it',{maximumFractionDigits:VL.molt<1?2:1})}
$('#vr').oninput=e=>{const v=e.target.value/100;velocita(Math.exp(v*(v<0?-Math.log(.05):Math.log(4))),true)};$('#linee').onclick=e=>{lineeVolo(GIRO[VL.linee]);e.target.blur()};
const distVista=()=>VL.on?Math.max(60,aTerra()*2.2):cam.position.distanceTo(ctl.target);
const aggancia=()=>{try{const q=canvas.requestPointerLock();q&&q.catch&&q.catch(()=>{})}catch(e){}};
function decolla(e){if(VL.on)return;ferma();document.activeElement?.blur?.();
 if(aTerra()>2500){const a=[9238,15657],b=[7026,21085];cam.position.copy(W3(...a,330));VL.yaw=Math.atan2(-(b[0]-a[0]),-(b[1]-a[1]));VL.pitch=-.16}
 else{const d=cam.getWorldDirection(new T.Vector3());VL.yaw=Math.atan2(-d.x,-d.z);VL.pitch=Math.asin(Math.max(-1,Math.min(1,d.y)))}
 VL.on=true;VL.v.set(0,0,0);VL.k.clear();VL.t=0;lineeVolo('spente');ctl.enabled=false;document.body.classList.add('libero');misura();document.body.classList.remove('aperto');if(!mobile&&e)aggancia()}
function atterra(){if(!VL.on)return;VL.k.clear();VL.trascina=false;lev.m=[0,0];lev.g=[0,0];let q=colpisci(vw/2,vh/2);const p=cam.position,h=Math.max(150,aTerra());
 if(q&&Math.hypot(q[0]-9600-p.x,q[1]-14720-p.z)>h*8)q=null;
 if(!q){const d=Math.max(300,h*2.5);q=[p.x+9600-Math.sin(VL.yaw)*d,p.z+14720-Math.cos(VL.yaw)*d]}
 q=[Math.min(LX,Math.max(0,q[0])),Math.min(LZ,Math.max(0,q[1]))];ctl.target.copy(W3(...q));VL.on=false;U.uCurve.value=+curveSu();ctl.enabled=true;document.body.classList.remove('libero');
 if(document.pointerLockElement)document.exitPointerLock();VL.preso=false;misura()}
document.addEventListener('pointerlockchange',()=>{const ora=document.pointerLockElement===canvas;if(!ora&&VL.preso){VL.preso=false;atterra()}else VL.preso=ora;document.body.classList.toggle('preso',VL.preso)});
addEventListener('keydown',e=>{if(!VL.on||e.ctrlKey||e.metaKey||e.altKey)return;if(e.code=='Escape'){atterra();return}if(e.code=='KeyL'){if(!e.repeat)lineeVolo(GIRO[VL.linee]);return}if(e.key=='+'||e.key=='-'){velocita(VL.molt*(e.key=='+'?1.2:1/1.2));e.preventDefault();return}const c=TASTI[e.code];if(c){VL.k.add(c);e.preventDefault()}});
addEventListener('keyup',e=>{const c=TASTI[e.code];if(c){VL.k.delete(c);if(VL.on)e.preventDefault()}});addEventListener('blur',()=>VL.k.clear());
canvas.addEventListener('pointerdown',()=>{if(VL.on){VL.trascina=true;if(!VL.preso&&!mobile)aggancia()}});addEventListener('pointerup',()=>{VL.trascina=false});
addEventListener('mousemove',e=>{if(!VL.on||!(VL.preso||VL.trascina)||Math.abs(e.movementX)>400||Math.abs(e.movementY)>400)return;VL.yaw-=e.movementX*.0021;VL.pitch=Math.max(-1.5,Math.min(1.5,VL.pitch-e.movementY*.0021));tocca()});
canvas.addEventListener('wheel',e=>{if(VL.on){e.preventDefault();velocita(VL.molt*(e.deltaY<0?1.2:1/1.2))}},{passive:false});
// levette sullo schermo: a sinistra ci si muove, a destra si guarda
const lev={m:[0,0],g:[0,0]};for(const[id,k]of[['#lm','m'],['#lg','g']]){const e=$(id),p=e.firstElementChild;let pid=null;const su=ev=>{const b=e.getBoundingClientRect(),r=b.width/2;let x=(ev.clientX-b.left-r)/(r*.75),y=(ev.clientY-b.top-r)/(r*.75);const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}lev[k]=[x,y];p.style.transform=`translate(${x*r*.55}px,${y*r*.55}px)`};
 e.addEventListener('pointerdown',ev=>{pid=ev.pointerId;try{e.setPointerCapture(pid)}catch(_){}su(ev);ev.preventDefault()});e.addEventListener('pointermove',ev=>{if(ev.pointerId===pid)su(ev)});const via=ev=>{if(ev.pointerId!==pid)return;pid=null;lev[k]=[0,0];p.style.transform=''};e.addEventListener('pointerup',via);e.addEventListener('pointercancel',via)}
for(const[id,c]of[['#su','su'],['#giu','giu']]){const e=$(id);e.addEventListener('pointerdown',ev=>{VL.k.add(c);ev.preventDefault()});for(const n of['pointerup','pointercancel','pointerleave'])e.addEventListener(n,()=>VL.k.delete(c))}
const curva=v=>Math.sign(v)*v*v;
const vv=new T.Vector3(),av=new T.Vector3(),lt=new T.Vector3();
function pilota(n){const dt=Math.min(.1,VL.t?(n-VL.t)/1000:0);VL.t=n;const p=cam.position,h=Math.max(0,aTerra()),k=VL.k,base=Math.min(1400,Math.max(22,h*.42))*3.8*VL.molt*(k.has('turbo')?3:1);
 if(lev.g[0]||lev.g[1]){VL.yaw-=curva(lev.g[0])*1.5*dt;VL.pitch=Math.max(-1.5,Math.min(1.5,VL.pitch-curva(lev.g[1])*1.1*dt));tocca()}
 av.set(-Math.sin(VL.yaw)*Math.cos(VL.pitch),Math.sin(VL.pitch),-Math.cos(VL.yaw)*Math.cos(VL.pitch));lt.set(Math.cos(VL.yaw),0,-Math.sin(VL.yaw));vv.set(0,0,0);
 vv.addScaledVector(av,k.has('av')-k.has('in')).addScaledVector(lt,k.has('dx')-k.has('sx'));vv.y+=k.has('su')-k.has('giu');vv.addScaledVector(av,-lev.m[1]).addScaledVector(lt,lev.m[0]);if(vv.lengthSq()>1)vv.normalize();vv.multiplyScalar(base);
 VL.v.lerp(vv,1-Math.exp(-dt*(vv.lengthSq()?3.2:4.5)));if(VL.v.length()<.05)VL.v.set(0,0,0);else{p.addScaledVector(VL.v,dt);tocca()}
 p.x=Math.min(LX-9610,Math.max(-9590,p.x));p.z=Math.min(14710,Math.max(-14710,p.z));p.y=Math.min(14000,Math.max(suolo()+6,p.y));
 const roll=Math.max(-.12,Math.min(.12,-VL.v.dot(lt)/Math.max(base,1)*.07));cam.rotation.set(VL.pitch,VL.yaw,roll,'YXZ');mouse=[vw/2,vh/2];
 $('#vq').textContent=Math.round(p.y/stato.ex)+' m s.l.m.';$('#va').textContent=Math.round((p.y-suolo())/stato.ex)+' m dal suolo';$('#vv').textContent=Math.round(VL.v.length()*3.6)+' km/h'}
stato.libero=()=>VL.on;$('#libero').onclick=decolla;$('#esci').onclick=atterra;$('#vola2').onclick=decolla;
function passo(){const d=distVista(),fx=VL.on?cam.position:ctl.target,piano=quota(fx.x+9600,fx.z+14720)<170,rade=VL.on&&VL.linee=='poche',I=rade?100:stato.passo||(d<1100?5:d<4500?(piano?5:10):d<13000?(piano?10:25):50);const og=rade?1:PASSI[I];if(U.uPasso.value!=I||U.uOgni.value!=og){U.uPasso.value=I;U.uOgni.value=og;tocca()}$('#eq').textContent=`Una curva ogni ${I} m, più marcata ogni ${I*PASSI[I]} m`}
let giro=0,um='',pn=0,lento=0,ridotto=false,fermoDa=0;const pieno=()=>Math.min(devicePixelRatio,mobile?1.6:2);
function ciclo(n){requestAnimationFrame(ciclo);natale(n);if(VL.on)pilota(n);else{if(anim){if(!anim(n))anim=null;tocca()}ctl.update();}
 const tx=Math.min(LX,Math.max(0,ctl.target.x+9600)),tz=Math.min(LZ,Math.max(0,ctl.target.z+14720));if(!anim&&!VL.on){const g=quota(tx,tz)*stato.ex,dy=(g-ctl.target.y)*.2;ctl.target.x=tx-9600;ctl.target.z=tz-14720;if(Math.abs(dy)>.05){ctl.target.y+=dy;cam.position.y+=dy;tocca()}}
 const X=cam.position.x+9600,Z=cam.position.z+14720;if(dentro(X,Z)){const m=quota(X,Z)*stato.ex+(VL.on?12:Math.min(12,1.6+Math.max(0,cam.position.distanceTo(ctl.target)-20)*.35));if(cam.position.y<m){cam.position.y=m;tocca()}}
 for(const t of tasselli)if(t.st==2&&t.own.uHaFoto.value<1){t.own.uHaFoto.value=Math.min(1,(n-t.t0)/350+.01);tocca()}
 if(sporco>0){const dt=n-pn;if(pn&&dt<400)lento=lento*.85+dt*.15;if(!soloCielo)fermoDa=n;if(!soloCielo&&!ridotto&&lento>45&&pieno()>1){ridotto=true;R.setPixelRatio(1)}sporco--;const q=distVista();cam.near=Math.max(1,Math.min(q*.02,60));cam.updateProjectionMatrix();cam.updateMatrixWorld();passo();aggiorna();R.render(S,cam);disegna()}
 else if(ridotto&&n-fermoDa>250){ridotto=false;lento=0;R.setPixelRatio(pieno());sporco=1}pn=n;
 if(mouse){const k=mouse.join();if((k!=um||sporco)&&(!VL.on||(++giro%5==0))){um=k;const c=colpisci(...mouse);$('#quota').textContent=c?`${Math.round(quota(...c))} m s.l.m.`:'fuori dal modello'}}}
/* ---------- edizione natalizia: neve e Babbo Natale ---------- */
const NAT={on:false,t:0,n:0,prossimo:0,giro:null,verso:1,scia:[]};
const nc=document.createElement('canvas'),nx=nc.getContext('2d');nc.id='neve';nc.setAttribute('aria-hidden','true');nc.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;display:none';cx.canvas.after(nc);
// ogni fiocco vive in un cubo che segue la vista: volando lo si attraversa davvero
const FIO=Array.from({length:mobile?1400:2600},()=>[Math.random(),Math.random(),Math.random(),.45+Math.random()**2*1.1,Math.random()*6.28]),vPrec=new T.Vector3(),nv=new T.Vector3(),PV=new T.Matrix4(),off=[0,0,0];
const babbo=(()=>{ // modello a poche facce, unità in metri, muso verso +x
 const unisci=L=>{const P=[],N=[],K=[],c=new T.Color();for(const[g0,col,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1]of L){const g=g0.index?g0.toNonIndexed():g0.clone();g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz)));P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);c.setHex(col,T.LinearSRGBColorSpace);for(let k=0;k<g.attributes.position.count;k++)K.push(c.r,c.g,c.b)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(K,3));return g};
 const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:U,vertexShader:`attribute vec3 color;varying vec3 vC,vN;void main(){vC=color;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`,fragmentShader:`uniform vec3 uSole;uniform float uGiorno;varying vec3 vC,vN;void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;gl_FragColor=vec4(vC*(.62+.5*max(0.,dot(n,uSole))+.1*n.y)*mix(vec3(.62,.66,.80),vec3(1.),uGiorno),1.);}`});
 const B=new T.BoxGeometry(1,1,1),O=new T.SphereGeometry(1,10,8),Y=new T.CylinderGeometry(1,1,1,7),Q=new T.ConeGeometry(1,1,9),G=new T.Group(),mesh=(g,p=G)=>{const o=new T.Mesh(g,m);o.frustumCulled=false;p.add(o);return o};
 const rosso=0xb3201c,oro=0xe8b84a,bianco=0xf7f4ee,legno=0x6b3f22,pelo=0x8a5a34,corno=0xd9c39a,pelle=0xf0c09a,nero2=0x2a2320;
 // slitta, sacco, Babbo Natale
 const L=[[B,rosso,0,.75,0,0,0,0,2.5,.5,1.3],[B,rosso,-1.15,1.25,0,0,0,.18,.22,1.1,1.3],[B,rosso,1.25,1.05,0,0,0,-.45,.16,.75,1.3],[B,oro,0,1.02,.66,0,0,0,2.5,.09,.07],[B,oro,0,1.02,-.66,0,0,0,2.5,.09,.07],[B,oro,-1.26,1.82,0,0,0,.18,.28,.1,1.36]];
 for(const s of[-.55,.55]){L.push([B,oro,.1,.08,s,0,0,0,3.3,.09,.1],[B,oro,1.9,.32,s,0,0,.95,.65,.09,.1]);for(const x of[-.9,.8])L.push([B,oro,x,.3,s,0,0,0,.08,.5,.08])}
 L.push([O,0x7a4a2a,-.72,1.6,0,0,0,0,.62,.72,.58],[Y,oro,-.68,2.18,0,0,0,0,.2,.1,.2],[B,0x2f7d4f,-.3,1.3,.38,0,.4,0,.42,.42,.36],[B,0x2b6ca3,-.32,1.3,-.38,0,-.3,0,.4,.4,.36]);
 L.push([O,rosso,.32,1.55,0,0,0,0,.44,.56,.46],[Y,nero2,.32,1.42,0,0,0,0,.47,.1,.49],[O,pelle,.38,2.24,0,0,0,0,.27,.28,.26],[O,bianco,.5,2.08,0,0,0,0,.25,.3,.26],[O,0xd9806a,.65,2.25,0,0,0,0,.06,.06,.06],[Y,bianco,.34,2.44,0,0,0,.1,.31,.12,.31],[Q,rosso,.26,2.74,0,0,0,.35,.26,.58,.26],[O,bianco,.12,3.02,0,0,0,0,.1,.1,.1],[B,nero2,.42,1.05,.2,0,0,0,.7,.2,.22],[B,nero2,.42,1.05,-.2,0,0,0,.7,.2,.22]);
 for(const s of[-.42,.42])L.push([Y,rosso,.62,1.72,s,0,0,1.25,.13,.72,.13],[O,bianco,.98,1.84,s,0,0,0,.13,.13,.13]);
 mesh(unisci(L));
 // renne, a coppie; la prima ha il naso rosso
 const corpo=capo=>{const R=[[O,pelo,0,1.25,0,0,0,0,.78,.36,.32],[O,bianco,-.74,1.36,0,0,0,0,.13,.15,.1],[Y,pelo,.78,1.62,0,0,0,-.62,.15,.8,.15],[O,pelo,1.1,2,0,0,0,-.25,.32,.17,.16],[O,capo?0xe5231b:nero2,1.42,1.93,0,0,0,0,capo?.11:.07,capo?.11:.07,capo?.11:.07],[Y,rosso,.6,1.42,0,0,0,-.62,.24,.1,.26]];
  for(const s of[-1,1])R.push([Y,corno,.92,2.42,s*.2,s*.4,0,.3,.035,.75,.035],[Y,corno,1.05,2.55,s*.3,s*.3,0,-.7,.03,.4,.03],[Y,corno,.8,2.66,s*.36,s*.5,0,.9,.03,.38,.03],[Q,pelo,.92,2.14,s*.2,s*1.2,0,0,.06,.22,.06]);return unisci(R)};
 const zampe=x=>{const R=[];for(const s of[-.17,.17])R.push([Y,pelo,x*.12,-.42,s,0,0,x*.28,.07,.85,.07],[Y,nero2,x*.25,-.86,s,0,0,x*.28,.075,.12,.075]);return unisci(R)};
 const g1=corpo(true),g2=corpo(false),zA=zampe(1),zP=zampe(-1),renne=[];
 for(let r=0;r<4;r++)for(const s of[-.62,.62]){const o=new T.Group();o.position.set(3.6+r*2.55,0,s);mesh(r==3&&s>0?g1:g2,o);const a=mesh(zA,o),b=mesh(zP,o);a.position.set(.5,1.1,0);b.position.set(-.5,1.1,0);G.add(o);renne.push({o,a,b,f:r*.9+(s>0?.5:0)})}
 mesh(unisci([[B,nero2,6.2,1.42,.28,0,0,0,10.6,.035,.035],[B,nero2,6.2,1.42,-.28,0,0,0,10.6,.035,.035]]));
 G.visible=false;S.add(G);return{G,renne}})();
const LUNGO=13.5;
function incontra(){if(!NAT.on||NAT.giro)return;cam.updateMatrixWorld();const f=cam.getWorldDirection(new T.Vector3()),r=new T.Vector3(1,0,0).applyQuaternion(cam.quaternion).setY(0).normalize(),su=new T.Vector3(0,1,0).applyQuaternion(cam.quaternion),D=VL.on?Math.min(700,Math.max(70,aTerra()*.9)):Math.max(60,cam.position.distanceTo(ctl.target)*.5),
 H=2*D*Math.tan(cam.fov*Math.PI/360),W=H*cam.aspect,len=W*(cam.aspect<1?.5:.27),b=cam.position.clone().addScaledVector(f,D).addScaledVector(su,H*(VL.on?.27:.16));NAT.verso*=-1;
 const c=r.multiplyScalar(NAT.verso),v=new T.Vector3(-f.x,0,-f.z).normalize().multiplyScalar(.22);NAT.giro={t:0,b,c:c.add(v).normalize(),amp:W*.5+len*1.3,s:len/LUNGO,len};babbo.G.scale.setScalar(NAT.giro.s);tocca()}
const DUR=15;
/* ---------- lucine di Natale sui bordi della chiesa di San Michele ---------- */
const lucine=(()=>{const P=[],F=[],y0=quota(...SM(-2,5)),W=8.4,w=3.4,x=w/2,ct=W+x;
 const filo=(a,b,passo=.38)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),n=Math.max(1,Math.round(l/passo));for(let k=0;k<=n;k++){const f=k/n,q=SM(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f);P.push(q[0]-9600,y0+a[2]+(b[2]-a[2])*f,q[1]-14720);F.push(P.length*2.399%6.283)}};
 // facciata: spigoli e spioventi
 const o=-.42;filo([o,0,.2],[o,0,8.7]);filo([o,W-.05,.2],[o,W-.05,8.7]);filo([o,-.4,8.75],[o,W/2,11.75]);filo([o,W/2,11.75],[o,W+.3,8.75]);
 // campanile: quattro spigoli, cornicione, parapetto, costoloni della guglia
 const e=.14;for(const[s,t]of[[-e,W-e],[-e,W+w+e],[w+e,W-e],[w+e,W+w+e]])filo([s,t,.2],[s,t,15.9]);
 const giro=(d,h)=>{const q=[[-d,W-d],[-d,W+w+d],[w+d,W+w+d],[w+d,W-d]];q.forEach((a,k)=>filo([...a,h],[...q[(k+1)%4],h]))};giro(.5,16.4);giro(.18,17.6);
 for(let k=0;k<8;k++){const g=(k+.5)*Math.PI/4;filo([x+1.42*Math.cos(g),ct+1.42*Math.sin(g),17.7],[x+.1*Math.cos(g),ct+.1*Math.sin(g),23.3])}
 // croce in cima
 filo([x,ct,23.4],[x,ct,24.85],.18);filo([x,ct-.42,24.28],[x,ct+.42,24.28],.16);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('fase',new T.Float32BufferAttribute(F,1));
 const m=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...U,uT:{value:0},uPx:{value:900}},
  vertexShader:`${comune} attribute float fase;uniform float uT,uPx;varying float vL;void main(){vec3 q=vec3(position.x,position.y*uEx,position.z);vec3 v=uCam-q;float d=length(v);q+=v/d*min(.3,d*.2);gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);float s=mix(.42,.8,1.-uGiorno)*uPx/d;gl_PointSize=clamp(s,3.,60.);vL=(.78+.22*sin(uT*2.6+fase*3.))*min(1.,mix(.45,1.,s/3.))*smoothstep(6000.,3500.,d);}`,
  fragmentShader:`uniform float uGiorno;varying float vL;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float nu=1.-smoothstep(.22,.42,r),al=pow(1.-r,2.)*mix(.75,.5,uGiorno);gl_FragColor=vec4(mix(vec3(1.,.66,.2),vec3(1.,.96,.8),nu),max(nu,al)*vL);}`}));
 m.frustumCulled=false;m.visible=false;m.renderOrder=5;S.add(m);const c=SM(1.7,ct),id=Math.floor(c[0]/TS)+Math.floor(c[1]/TS)*NX;
 let ult=0;return{m,n:F.length,passo:n=>{const casa=tasselli[id]&&tasselli[id].casa,d=Math.hypot(cam.position.x-c[0]+9600,cam.position.z-c[1]+14720,cam.position.y-y0*U.uEx.value);m.visible=NAT.on&&!!casa&&casa.visible&&d<6000;if(!m.visible)return;
  m.material.uniforms.uT.value=n/1000%1000;m.material.uniforms.uPx.value=R.domElement.height/2/Math.tan(cam.fov*Math.PI/360);if(d<1200&&sporco<=0&&n-ult>62){ult=n;sporco=1;soloCielo=true}}}})();
/* ---------- presepe sul piazzale di San Michele, solo nell'edizione natalizia ---------- */
// assi locali: x verso destra di chi guarda la chiesa, y in alto, z verso chi guarda
const presepe=(()=>{const P=[],N=[],K=[],V=T.Vector3,M4=T.Matrix4,ME=(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>new M4().compose(new V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),new V(sx,sy,sz));
 const B=new T.BoxGeometry(1,1,1),O=new T.SphereGeometry(1,16,12),Y=new T.CylinderGeometry(1,1,1,10),Q=new T.ConeGeometry(1,1,12),CAL=new T.SphereGeometry(1,16,10,0,6.2832,0,1.75),AN=new T.TorusGeometry(1,.09,6,24);
 // tipo: 0 normale, 1 prende la neve, 2 luminoso
 const metti=(g0,col,m,tipo=0)=>{const g=g0.index?g0.toNonIndexed():g0.clone();g.applyMatrix4(m);P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);const c=[(col>>16)/255,(col>>8&255)/255,(col&255)/255+2*tipo];for(let k=0;k<g.attributes.position.count;k++)K.push(...c)};
 const tornio=(L,a=0,b=6.2832)=>new T.LatheGeometry(L.map(q=>new T.Vector2(...q)),22,a,b);
 const PELLE=0xe8b892,ORO=0xe9b840,LEGNO=0x6f4a2b,LEG2=0x54361f,PAGLIA=0xd9b45c;
 // tra due punti
 const asta=(p,a,b,r,col,tipo)=>{const A=new V(...a),D=new V(...b).sub(A),l=D.length();metti(Y,col,p.clone().multiply(new M4().compose(A.addScaledVector(D,.5),new T.Quaternion().setFromUnitVectors(new V(0,1,0),D.divideScalar(l)),new V(r,l,r))),tipo)};
 const veste0=tornio([[.33,0],[.30,.12],[.25,.55],[.21,.88],[.20,1],[.225,1.2],[.2,1.34],[.1,1.42],[.065,1.47]]),inG=tornio([[.40,0],[.37,.1],[.3,.3],[.23,.5],[.225,.72],[.2,.86],[.1,.94],[.065,.99]]);
 // il mantello lascia aperto il davanti (z positivo)
 const man0=tornio([[.40,.03],[.36,.3],[.31,.7],[.27,1.05],[.265,1.24],[.22,1.38],[.1,1.46]],.62,5.04),manG=tornio([[.52,.02],[.45,.14],[.35,.4],[.27,.62],[.265,.76],[.22,.9],[.1,.98]],.62,5.04);
 const pers=(x,z,ry,o)=>{const p=ME(x,o.y||0,z,0,ry,0,o.s||1),f=(...a)=>p.clone().multiply(ME(...a)),g=o.ginocchio,sp=g?.84:1.32,te=g?1.1:1.6;
  metti(g?inG:veste0,o.veste,p);if(o.manto)metti(g?manG:man0,o.manto,p);
  metti(O,PELLE,f(0,te,.03,.12,0,0,.1,.13,.108));metti(O,PELLE,f(0,te-.02,.135,0,0,0,.018,.025,.022));
  for(const q of[-1,1])metti(O,0x2a2019,f(q*.036,te+.02,.124,0,0,0,.011));
  if(o.capelli)metti(CAL,o.capelli,f(0,te+.022,.005,-.55,0,0,.117,.13,.122));
  if(o.barba)metti(O,o.barba,f(0,te-.085,.085,.2,0,0,.07,.085,.055));
  if(o.velo){metti(CAL,o.velo,f(0,te+.02,-.004,-.62,0,0,.135,.15,.145));metti(tornio([[.13,.12],[.17,0],[.235,-.2],[.27,-.34]],.75,4.78),o.velo,f(0,te-.05,-.01))}
  if(o.cappello){metti(Q,o.cappello,f(0,te+.14,-.01,-.1,0,0,.12,.13,.12));metti(Y,o.cappello,f(0,te+.085,0,-.1,0,0,.2,.02,.2))}
  if(o.corona){metti(new T.CylinderGeometry(1,.9,1,12,1,true),ORO,f(0,te+.13,0,0,0,0,.115,.09,.115));for(let k=0;k<6;k++)metti(Q,ORO,f(.11*Math.cos(k*1.047),te+.2,.11*Math.sin(k*1.047),0,0,0,.028,.07,.028))}
  if(o.turbante){metti(O,o.turbante,f(0,te+.1,-.01,0,0,0,.145,.085,.14));metti(O,ORO,f(0,te+.12,.13,0,0,0,.025))}
  if(o.aureola)metti(AN,0xffdf86,f(0,te+.05,-.12,0,0,0,.2),2);
  const man=o.mani||[0,sp-.2,.29];for(const q of[-1,1]){const sx=o.bastone&&q>0?[.3,sp-.18,.22]:[man[0]+q*.028,man[1],man[2]],go=[q*.27,sp-.24,.08];asta(p,[q*.19,sp-.02,0],go,.062,o.manto||o.veste);metti(O,o.manto||o.veste,p.clone().multiply(ME(...go,0,0,0,.062)));asta(p,go,sx,.05,o.veste);metti(O,PELLE,p.clone().multiply(ME(...sx,0,0,0,.042)))}
  if(o.bastone){asta(p,[.3,0,.24],[.3,1.75,.22],.018,LEG2);if(o.uncino)metti(new T.TorusGeometry(.09,.018,6,14,3.6),LEG2,f(.21,1.75,.22))}
  if(o.dono){metti(o.dono==2?O:o.dono==3?Y:B,ORO,f(0,sp-.12,.33,0,0,0,o.dono==1?.2:.075,o.dono==1?.13:.12,o.dono==1?.14:.075));metti(Q,ORO,f(0,sp+.02,.33,0,0,0,.06,.09,.06))}
  if(o.ali)for(const q of[-1,1]){metti(O,0xfaf6ea,f(q*.34,1.35,-.2,.1,q*.5,q*-.75,.15,.5,.035));metti(O,0xf1e8d2,f(q*.3,1.08,-.2,.1,q*.5,q*-.45,.12,.42,.03))}};
 // base di terra e paglia
 metti(new T.CylinderGeometry(1,1.75,1,40),0x6d5a42,ME(0,-.92,.6,0,0,0,5.4,2,3.5),1);metti(Y,PAGLIA,ME(0,.085,0,0,0,0,2.15,.03,1.45));
 // capanna
 for(const x of[-2.1,2.1])for(const z of[-1.35,1.25])asta(ME(0,0,0),[x,0,z],[x,2.55,z],.085,LEGNO);
 for(const z of[-1.35,1.25]){asta(ME(0,0,0),[-2.35,2.52,z],[2.35,2.52,z],.075,LEGNO);asta(ME(0,0,0),[0,2.5,z],[0,3.6,z],.06,LEGNO);for(const q of[-1,1])asta(ME(0,0,0),[q*2.55,2.36,z],[0,3.68,z],.07,LEGNO)}
 for(let k=0;k<14;k++)metti(B,k%2?LEGNO:0x7a5433,ME(-2+k*.308,1.28,-1.4,0,0,0,.29,2.5,.05));
 for(const q of[-1,1]){for(let k=0;k<5;k++)metti(B,k%2?LEGNO:0x7a5433,ME(q*2.1,.3+k*.31,-.55,0,0,0,.05,.29,1.6));metti(B,PAGLIA,ME(q*1.36,3.1,-.05,0,0,-q*.477,3.1,.13,3.1),1)}
 // mangiatoia con il Bambino
 {const p=ME(0,0,.42);for(const z of[-.3,.3])for(const q of[-1,1])asta(p,[-q*.3,0,z],[q*.3,.62,z],.028,LEG2);for(const q of[-1,1])metti(B,LEGNO,p.clone().multiply(ME(q*.2,.46,0,0,0,-q*.75,.03,.36,.86)));metti(O,PAGLIA,p.clone().multiply(ME(0,.5,0,0,0,0,.27,.1,.46)));
  metti(O,0xfbf8f0,p.clone().multiply(ME(0,.62,.06,.12,0,0,.115,.085,.25)));metti(O,PELLE,p.clone().multiply(ME(0,.69,-.23,0,0,0,.085)));metti(CAL,0x8a5c34,p.clone().multiply(ME(0,.695,-.24,-1.3,0,0,.088)));for(const q of[-1,1])asta(p,[q*.09,.67,-.08],[q*.2,.78,.02],.024,PELLE);metti(AN,0xffdf86,p.clone().multiply(ME(0,.74,-.3,-.5,0,0,.15)),2)}
 pers(-.82,.35,.95,{ginocchio:1,veste:0xc9566a,manto:0x2f5fa8,velo:0xf4f1ea,aureola:1});
 pers(.88,.12,-.75,{veste:0x8c6a3c,manto:0x6b4023,capelli:0x5a3a22,barba:0x5a3a22,bastone:1,aureola:1});
 // bue e asinello accucciati
 const bestia=(x,z,ry,c,asino)=>{const p=ME(x,.1,z,0,ry,0),f=(...a)=>p.clone().multiply(ME(...a)),mu=asino?0xd8cfc2:0xd9b99a;metti(O,c,f(0,.38,-.35,0,0,0,.34,.36,.68));metti(O,c,f(0,.62,.22,-.6,0,0,.19,.24,.38));metti(O,c,f(0,.86,.52,.35,0,0,asino?.13:.17,asino?.15:.17,.27));metti(O,mu,f(0,.78,.74,.35,0,0,asino?.09:.125,.095,.1));
  for(const q of[-1,1]){metti(O,0x1d1713,f(q*(asino?.115:.15),.93,.55,0,0,0,.022));asino?metti(O,c,f(q*.09,1.13,.36,-.2,0,-q*.22,.045,.2,.03)):(metti(O,c,f(q*.24,.94,.38,0,0,q*-.3,.11,.05,.04)),metti(Q,0xe8dcc0,f(q*.17,1.06,.38,0,0,-q*.7,.04,.24,.04)));metti(O,c,f(q*.22,.1,.3,0,q*.15,0,.075,.08,.3))}
  if(asino)metti(B,0x3b322c,f(0,.92,.18,-.6,0,0,.05,.16,.42))};
 bestia(-1.35,-.62,.55,0x9a6440,false);bestia(1.4,-.62,-.55,0x8b8580,true);
 // pastori e pecore a sinistra
 pers(-2.95,1.35,1.0,{veste:0x7d6a4a,manto:0x4d5b3a,capelli:0x3c2a1c,barba:0x3c2a1c,cappello:0x6e5232,bastone:1,uncino:1});
 pers(-2.15,2.35,1.9,{ginocchio:1,veste:0xa58c62,manto:0x7a3f2a,capelli:0x7a5a38});
 const pecora=(x,z,ry,s=1)=>{const p=ME(x,.08,z,0,ry,0,s),f=(...a)=>p.clone().multiply(ME(...a));metti(O,0xf0eadc,f(0,.42,0,0,0,0,.2,.2,.32));for(let k=0;k<9;k++)metti(O,k%2?0xf6f1e6:0xe6dfcf,f(.13*Math.sin(k*2.4),.46+.07*Math.cos(k*1.7),-.24+k*.06,0,0,0,.11));metti(O,0x4a3f38,f(0,.55,.37,.4,0,0,.072,.085,.12));for(const a of[-1,1]){metti(O,0x4a3f38,f(a*.09,.58,.33,0,0,a*-.5,.05,.022,.03));for(const b of[-.18,.18])asta(p,[a*.1,0,b],[a*.1,.3,b],.028,0x4a3f38)}};
 pecora(-3.75,1.75,1.2);pecora(-3.3,2.55,1.9,.95);pecora(-1.55,1.95,2.3,.62);pecora(-4.15,.75,.7,.9);
 // Re Magi a destra
 pers(1.75,2.2,-2.0,{ginocchio:1,veste:0xe2d2a4,manto:0x9c1f2e,capelli:0xe8e4da,barba:0xe8e4da,corona:1,dono:1});
 pers(2.75,1.75,-1.45,{veste:0x3b7a57,manto:0x5b2f7d,capelli:0x5a3820,barba:0x5a3820,corona:1,dono:2});
 pers(3.65,1.25,-1.2,{veste:0xd98f2b,manto:0x1f5f7a,turbante:0xf3efe4,barba:0x1d1511,dono:3});
 // angelo sul colmo e stella cometa
 pers(0,1.15,0,{y:3.35,s:.8,veste:0xf5f0e2,capelli:0xd8a84e,aureola:1,ali:1});
 {const f=(...a)=>ME(0,6,.9).multiply(ME(...a));for(let k=0;k<8;k++){const a=k*Math.PI/4;metti(Q,0xffe89a,f(-Math.sin(a)*.3,Math.cos(a)*.3,0,0,0,a,.1,k%2?.5:.85,.05),2)}metti(O,0xfff6cf,f(0,0,0,0,0,0,.2,.2,.1),2);for(let k=0;k<5;k++)metti(Q,0xffd36a,f(1.05+k*.09,.42+(k-2)*.17,-.02,0,0,-1.2-(k-2)*.11,.085,2-Math.abs(k-2)*.35,.03),2)}
 const g=new T.BufferGeometry();for(const[n,a]of[['position',P],['normal',N],['color',K]])g.setAttribute(n,new T.Float32BufferAttribute(a,3));
 const m=new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...U,uT:{value:0}},vertexShader:`${comune} attribute vec3 color;varying vec3 vC,vN,vP;void main(){vC=color;vP=position;vN=mat3(modelMatrix)*normal;vec4 q=modelMatrix*vec4(position,1.);vW=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
  fragmentShader:`${comune} uniform float uT;varying vec3 vC,vN,vP;void main(){float tp=floor(vC.b*.5+.01);vec3 c=vC-vec3(0.,0.,2.*tp);vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;if(tp>1.5){gl_FragColor=vec4(c*mix(.93+.07*sin(uT*2.),1.,uGiorno),1.);return;}
   if(tp>.5)c=mix(c,vec3(.97,.98,1.),step(.3,n.y)*.92);float l=max(0.,dot(n,uSole));vec3 r=aria(c*(.6+.5*l+.08*n.y));vec3 L=vec3(0.,2.1,1.5)-vP;float d=length(L);r+=c*vec3(1.,.78,.47)*(1.-uGiorno)*(.62+.38*n.y)*1.15/(1.+d*d*.09);gl_FragColor=vec4(min(r,vec3(1.)),1.);}`}));
 const s=-9,t=5.4,c=SM(s,t),y=Math.max(...[[0,0],[-3,-4],[3,-4],[-3,4],[3,4]].map(q=>quota(...SM(s+q[0],t+q[1]))))+.05;
 m.matrixAutoUpdate=false;m.frustumCulled=false;m.visible=false;S.add(m);const k=1.3;let ue=0;
 const posa=()=>{ue=U.uEx.value;m.matrix.makeBasis(new V(.471*k,0,.882*k),new V(0,k,0),new V(-.882*k,0,.471*k)).setPosition(c[0]-9600,y*ue,c[1]-14720);m.matrixWorldNeedsUpdate=true};posa();
 return{m,c,y,tri:P.length/9,passo:n=>{const d=Math.hypot(cam.position.x-c[0]+9600,cam.position.y-y*U.uEx.value,cam.position.z-c[1]+14720);m.visible=NAT.on&&d<2500;if(m.visible){if(ue!=U.uEx.value)posa();m.material.uniforms.uT.value=n/1000%1000}}}})();
/* ---------- fascio di luce dal cielo al Bambino: tutto il 25 dicembre, ora italiana ---------- */
// a dicembre l'Italia è sempre un'ora avanti su UTC, qualunque sia il fuso del telefono; con ?fascio nell'indirizzo si vede anche negli altri giorni
const eNatale=ms=>{const d=new Date(ms+36e5);return d.getUTCMonth()==11&&d.getUTCDate()==25};
const fascio=(()=>{const H=6500,P=[],I=[],n=72,prova=new URLSearchParams(location.search).has('fascio');
 for(let k=0;k<=n;k++)for(const x of[-1,1])P.push(x,k/n,0);for(let k=0;k<n;k++){const a=k*2;I.push(a,a+1,a+2,a+1,a+3,a+2)}
 const base=new T.Vector3(presepe.c[0]-9600-.482,0,presepe.c[1]-14720+.257),un={...U,uT:{value:0},uPx:{value:900},uB:{value:base},uF:{value:0}};
 const testa=`uniform vec3 uCam,uB;uniform float uPx,uT,uF,uGiorno;varying vec2 vP;varying float vA,vL,vH;`,G=new T.Group();
 const pezzo=(g,vs,fs)=>{const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:un,vertexShader:testa+vs,fragmentShader:testa+fs}));m.frustumCulled=false;m.renderOrder=4;G.add(m)};
 // colonna sempre rivolta verso chi guarda, mai più sottile di qualche pixel, spostata appena in avanti perché il tetto della capanna non la tagli
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);
 pezzo(g,`void main(){float t=position.y,h=${H}.*t*t*t;vec3 q=uB+vec3(0.,h,0.);vec3 v=uCam-q;float d=length(v),o=length(v.xz),r=max(3.2+h*.012,15.*d/uPx);vec3 la=vec3(v.z,0.,-v.x)/max(o,.01);
   q+=la*position.x*r+v/d*min(4.,d*.2);vP=vec2(position.x,t);vH=h;vL=smoothstep(20.,400.,d);vA=(1.-smoothstep(.3,1.,h/${H}.))*smoothstep(.4,1.6,o/r);gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`,
  `void main(){float x=abs(vP.x),bo=(1.-x*x)*(1.-x*x),nu=exp(-x*x*30.),al=exp(-x*x*5.)*bo;float mo=1.+.10*sin(vP.x*23.+uT*.5)*sin(vP.x*9.-uT*.8)+.05*sin(vH*.05+uT*1.6);
   float a=(nu*mix(mix(.42,.62,uGiorno),.9,vL)+al*mix(.30,mix(.42,.52,uGiorno),vL))*mo*vA*uF*smoothstep(0.,1.2,vH);vec3 c=mix(vec3(.80,.89,1.),mix(vec3(.42,.56,.80),vec3(1.),smoothstep(.05,.5,nu)),uGiorno);gl_FragColor=vec4(mix(c,vec3(1.),nu),min(a,.96));}`);
 // alone dove la luce tocca la mangiatoia
 pezzo(new T.PlaneGeometry(2,2),`void main(){vec3 q=uB+vec3(0.,.85,0.),v=uCam-q;float d=length(v),r=max(3.4,20.*d/uPx);q+=v/d*min(4.,d*.2);vP=position.xy;vH=0.;vA=1.;vL=smoothstep(20.,400.,d);vec4 e=viewMatrix*vec4(q,1.);e.xy+=position.xy*r;gl_Position=projectionMatrix*e;}`,
  `void main(){float r=length(vP);if(r>1.)discard;float a=(pow(1.-r,2.5)*mix(.55,.95,vL))*(1.+.06*sin(uT*1.6))*uF*mix(1.,.8,uGiorno);gl_FragColor=vec4(1.,1.,1.,min(a,.96));}`);
 G.visible=false;S.add(G);let f=0,pt=0;
 const spegni=()=>{f=pt=0;G.visible=false;U.uFascio.value.w=0};
 return{G,spegni,passo:n=>{const v=+(prova||eNatale(Date.now())),dt=pt?Math.min(.1,(n-pt)/1000):0;pt=n;if(f!=v){f=v>f?Math.min(1,f+dt/4):Math.max(0,f-dt/4);tocca()}G.visible=f>0;const e=f*f*(3-2*f);un.uF.value=e;if(!f){U.uFascio.value.w=0;return}
  base.y=presepe.y*U.uEx.value;U.uFascio.value.set(base.x,base.y+4,base.z,e);un.uT.value=n/1000%1000;un.uPx.value=vh/2/Math.tan(cam.fov*Math.PI/360)}}})();
function natale(n){invito(n);if(!NAT.on)return;tempo(n);lucine.passo(n);presepe.passo(n);fascio.passo(n);musica(n);const dt=Math.min(.1,NAT.t?(n-NAT.t)/1000:0);NAT.t=n;
 if(!NAT.prossimo||!INV.da)NAT.prossimo=n+7000;if(n>NAT.prossimo&&!NAT.giro)incontra();
 const g=NAT.giro;if(g){g.t+=dt/DUR;const k=g.t*2-1,G=babbo.G,s=g.s,x=g.b.clone().addScaledVector(g.c,k*g.amp);x.y+=Math.sin(g.t*9)*g.len*.05+g.len*.1*(1-k*k);const X=x.x+9600,Z=x.z+14720;if(dentro(X,Z)){const m=quota(X,Z)*stato.ex+g.len*.12;if(x.y<m)x.y=m}
  G.position.copy(x).addScaledVector(g.c,-g.len*.5);G.rotation.set(0,Math.atan2(-g.c.z,g.c.x),Math.cos(g.t*9)*.07,'YXZ');G.visible=true;
  for(const q of babbo.renne){const a=n*.011+q.f;q.o.position.y=Math.sin(a)*.14;q.a.rotation.z=Math.sin(a)*.65;q.b.rotation.z=-Math.sin(a+.5)*.65}
  if(NAT.scia.length<70)NAT.scia.push([G.position.x+(Math.random()-.5)*s*2,G.position.y+Math.random()*s,G.position.z+(Math.random()-.5)*s*2,0,Math.random()]);
  suona(g);parla(g);if(g.t>=1){NAT.giro=null;zitto();G.visible=false;NAT.prossimo=n+40000+Math.random()*30000}tocca()}
 const mosso=!vPrec.equals(cam.position)||VL.on||g;if(!mosso&&n-NAT.n<30)return;const d2=Math.min(.1,(n-NAT.n)/1000);NAT.n=n;
 const w=vw,h=vh;if(nc.width!=Math.round(w)||nc.height!=Math.round(h)){nc.width=w;nc.height=h}nx.clearRect(0,0,w,h);
 const L=VL.on?Math.min(400,Math.max(40,aTerra()*.8)):Math.max(40,distVista()*.25),dx=(cam.position.x-vPrec.x)/L,dy=(cam.position.y-vPrec.y)/L,dz=(cam.position.z-vPrec.z)/L;vPrec.copy(cam.position);
 if(Math.abs(dx)+Math.abs(dy)+Math.abs(dz)<3){off[0]+=dx-.035*d2;off[1]+=dy+.085*d2;off[2]+=dz}for(let k=0;k<3;k++)off[k]-=Math.floor(off[k]);
 PV.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);const e=PV.elements,fr=q=>q-Math.floor(q)-.5,px=h/(2*Math.tan(cam.fov*Math.PI/360)),t=n/1000;nx.fillStyle='#fff';
 for(const q of FIO){const x=fr(q[0]-off[0]+Math.sin(t*.7+q[4])*.012)*L,y=fr(q[1]-off[1])*L,z=fr(q[2]-off[2]+Math.cos(t*.6+q[4])*.012)*L;const X=x+cam.position.x,Y=y+cam.position.y,Z=z+cam.position.z,W=e[3]*X+e[7]*Y+e[11]*Z+e[15];if(W<L*.03)continue;const sx=((e[0]*X+e[4]*Y+e[8]*Z+e[12])/W+1)*w/2,sy=(1-(e[1]*X+e[5]*Y+e[9]*Z+e[13])/W)*h/2;if(sx<-9||sy<-9||sx>w+9||sy>h+9)continue;
  const r=Math.min(5,Math.max(1.2,q[3]*L*.0021*px/W));nx.globalAlpha=Math.min(.92,Math.max(.4,1.15-W/L))*(.62+.38*U.uGiorno.value);nx.beginPath();nx.arc(sx,sy,r,0,7);nx.fill()}
 // scia dorata e saluto
 NAT.scia=NAT.scia.filter(q=>(q[3]+=d2)<1.8);nx.fillStyle='#ffe08a';for(const q of NAT.scia){nv.set(q[0],q[1],q[2]).project(cam);if(nv.z>1||nv.z<-1)continue;nx.globalAlpha=(1-q[3]/1.8)*.95;const r=1.2+q[4]*2.2,X=(nv.x+1)*w/2,Y=(1-nv.y)*h/2;nx.beginPath();nx.moveTo(X,Y-r*2);nx.lineTo(X+r*.6,Y);nx.lineTo(X,Y+r*2);nx.lineTo(X-r*.6,Y);nx.closePath();nx.fill()}
 nx.globalAlpha=1;if(g&&g.t>.36&&g.t<.68){nv.copy(babbo.G.position);nv.y+=g.s*(VL.on&&w<700?-2.6:4.6);nv.project(cam);if(nv.z<1){nx.font='italic 600 20px Palatino Linotype,Palatino,Georgia,serif';nx.textAlign='center';nx.lineJoin='round';nx.lineWidth=4;nx.strokeStyle='rgba(90,15,12,.9)';const mz=nx.measureText('Oh oh oh! Buon Natale!').width/2+10,X=Math.max(mz,Math.min(w-mz,(nv.x+1)*w/2)),Y=Math.max(30,(1-nv.y)*h/2);nx.strokeText('Oh oh oh! Buon Natale!',X,Y);nx.fillStyle='#fff';nx.fillText('Oh oh oh! Buon Natale!',X,Y)}}}
/* ---------- coro e arpa: quattro sezioni di voci sintetiche (sorgente ricca, formanti della vocale, vibrato), riverbero e arpa; nessuna registrazione ---------- */
// melodie tradizionali di pubblico dominio: semitoni dal do e durata in tempi; accordi con la loro durata
const BRANI=[
 {b:.7,d:60,p:3,m:'7 1.5 9 .5 7 1 4 3 7 1.5 9 .5 7 1 4 3 14 2 14 1 11 3 12 2 12 1 7 3 9 2 9 1 12 1.5 11 .5 9 1 7 1.5 9 .5 7 1 4 3 9 2 9 1 12 1.5 11 .5 9 1 7 1.5 9 .5 7 1 4 3 14 2 14 1 17 1.5 14 .5 11 1 12 3 16 3 12 1.5 7 .5 4 1 7 1.5 5 .5 2 1 0 6',a:'C12 G6 C6 F6 C6 F6 C6 G6 C9 G3 C6'},
 {b:.56,d:67,p:4,m:'0 1 0 2 -5 1 0 1 2 2 -5 2 4 1 2 1 4 1 5 1 4 2 2 1 0 1 0 2 -1 1 -3 1 -1 1 0 1 2 1 4 1 -1 2 -3 1.5 -5 .5 -5 4 7 2 5 1 4 1 5 2 4 2 2 1 4 1 0 1 2 1 -1 1.5 -3 .5 -5 1 0 1 0 1 -1 1 0 1 2 1 0 2 -5 1 4 1 4 1 2 1 4 1 5 1 4 2 2 1 4 1 5 1 4 1 2 1 0 1 -1 2 0 1 5 1 4 2 2 1.5 0 .5 0 4',a:'C5 G4 C1 G1 C1 F1 C2 G1 C1 a2 G1 D1 G1 a1 G1 C1 G2 D2 G4 C2 G1 C1 G2 C2 G1 C1 a1 G1 G2 C3 G1 C1 G1 C5 G1 C1 F1 C2 G1 C1 F1 C1 G1 a1 G2 C1 F1 C2 G2 C4'},
 {b:.42,d:65,p:4,m:'7 1.5 5 .5 4 1 2 1 0 1 2 1 4 1 0 1 2 .5 4 .5 5 .5 2 .5 4 1.5 2 .5 0 1 -1 1 0 2 7 1.5 5 .5 4 1 2 1 0 1 2 1 4 1 0 1 2 .5 4 .5 5 .5 2 .5 4 1.5 2 .5 0 1 -1 1 0 2 2 1.5 4 .5 5 1 2 1 4 1.5 5 .5 7 1 2 1 4 .5 6 .5 7 1 9 .5 11 .5 12 1 11 1 9 1 7 2 7 1.5 5 .5 4 1 2 1 0 1 2 1 4 1 0 1 9 .5 9 .5 9 .5 9 .5 7 1.5 5 .5 4 1 2 1 0 3',a:'C5 G1 C2 G2 C3 G1 C7 G1 C2 G2 C3 G1 C2 G4 C3 G1 C1 G1 D2 G1 D1 G2 C5 G1 C2 F2 C3 G1 C3'}];
const HZ=24000;
// tutto il suono nasce qui, in un filo separato per non rallentare la grafica: canale sinistro, destro e note della melodia
function canta(B,HZ){const GRADI={C:[0,4,7],F:[5,9,0],G:[7,11,2],a:[9,0,4],D:[2,6,9]},hz=n=>440*2**((n-69)/12);let s=B.d*97+13;const caso=()=>(s=s*16807%2147483647)/2147483647;
 const q=B.m.split(' ').map(Number),V=[[],[],[],[]],t0=.6;let t=0;for(let i=0;i<q.length;i+=2){V[0].push([t,B.d+q[i],q[i+1]]);t+=q[i+1]}
 // contralti, tenori e bassi seguono gli accordi stando sotto la melodia
 let u=0,basso=B.d-17;const metti=(v,t,n,l)=>{const z=V[v][V[v].length-1];if(z&&z[1]==n)z[2]+=l;else V[v].push([t,n,l])};
 const A=B.a.split(' ').map(x=>{const g=GRADI[x[0]].map(y=>(y+B.d)%12),l=+x.slice(1),r={t:u,l,g},giu=(m,min)=>{for(let n=m;n>=min;n--)if(g.includes(n%12))return n;return null};let m=99;for(const z of V[0])if(z[0]<u+l&&z[0]+z[2]>u)m=Math.min(m,z[1]);
  const c=giu(m-3,53)??giu(m,48),d=giu(c-3,46)??giu(c,43);let b=0;for(let n=40;n<56;n++)if(n%12==g[0]&&Math.abs(n-basso)<Math.abs(b-basso))b=n;basso=b;metti(1,u,c,l);metti(2,u,d,l);metti(3,u,b,l);r.b=b;u+=l;return r});
 const N=Math.ceil((t0+t*B.b+3.2)*HZ),S=new Float32Array(N),D=new Float32Array(N),TAU=2*Math.PI;
 // formanti fra «o» e «a» morbida: frequenza, larghezza, ampiezza
 const F=[[[560,110,1.5],[980,130,.63],[2750,260,.15]],[[540,110,1.5],[930,130,.63],[2650,260,.14]],[[470,90,1.5],[860,110,.6],[2500,240,.14]],[[430,80,1.5],[800,110,.54],[2400,240,.12]]];
 V.forEach((L,v)=>{const X=new Float32Array(N);
  // tre cantori per sezione, mai perfettamente insieme: onda ricca, vibrato che arriva dopo l'attacco
  const top=hz(Math.max(...L.map(x=>x[1]))),nh=Math.min(25,Math.floor(HZ*.46/top)),W=new Float32Array(2049);for(let h=1;h<=nh;h++)for(let i=0;i<2049;i++)W[i]+=Math.sin(TAU*h*i/2048)/h**1.25;
  // ogni nota ha la sua emissione, intonata dal primo istante: nessuno scivolamento, la precedente si spegne mentre la nuova si apre
  const gv=1-Math.exp(-1/(.22*HZ));L.forEach(([t,n,l],i)=>{const a=t0+t*B.b,z=a+l*B.b,ult=i==L.length-1,fr=!v&&l>=3,forte=(v?.8:1)*(.86+.14*Math.min(1,l/2)),ka=1-Math.exp(-1/(.045*HZ)),kr=1-Math.exp(-1/((ult?.3:.05)*HZ)),stop=(z-(ult?.25:fr?.16:.05))*HZ;
   for(let k=0;k<3;k++){const passo=hz(n)*2**(([-7,1,8][k]+caso()*3)/1200)*2048/HZ,lf=TAU*(4.7+caso()*.9)/HZ,da=l*B.b>.5?(a+.3)*HZ:1e12,vm=v==3?.004:.007,i0=Math.max(0,Math.round((a-.03+caso()*.02)*HZ)),i1=Math.min(N,Math.round(stop+(ult?2:.4)*HZ));let ph=caso()*2048,vi=0,lo=0,on=0,e=0;
    for(let i=i0;i<i1;i++){e+=i<stop?(forte-e)*ka:-e*kr;if(i>da){vi+=(vm-vi)*gv;lo+=lf;if(!(i&15))on=vi*Math.sin(lo)}ph+=passo*(1+on);if(ph>=2048)ph-=2048;const c=ph|0;X[i]+=(W[c]+(W[c+1]-W[c])*(ph-c))*.3*e}}});
  const g=[1,.42,.48,.58][v],p=[-.18,.3,-.34,.2][v],gs=g*Math.cos((p+1)*Math.PI/4),gd=g*Math.sin((p+1)*Math.PI/4);
  const filtra=(b0,b1,b2,a1,a2,a)=>{let x1=0,x2=0,y1=0,y2=0;for(let i=0;i<N;i++){const x=X[i],y=b0*x+b1*x1+b2*x2-a1*y1-a2*y2;x2=x1;x1=x;y2=y1;y1=y;S[i]+=y*a*gs;D[i]+=y*a*gd}};
  for(const[f,l,a]of F[v]){const w=TAU*f/HZ,al=Math.sin(w)*l/f/2,a0=1+al;filtra(al/a0,0,-al/a0,-2*Math.cos(w)/a0,(1-al)/a0,a)}
  {const w=TAU*[900,750,600,480][v]/HZ,al=Math.sin(w)*.6,c=Math.cos(w),a0=1+al;filtra((1-c)/2/a0,(1-c)/a0,(1-c)/2/a0,-2*c/a0,(1-al)/a0,.34)}});
 // arpa: accordi spezzati
 const passo=B.b<.5?1:.5;for(const c of A)for(let t=0,i=0;t<c.l-.01;t+=passo,i++){const T=[0,1,2].map(j=>{let n=c.b+12;while(n%12!=c.g[j])n++;return n}).sort((x,y)=>x-y),n=[...T,T[0]+12,T[2],T[1]][i%6],a=Math.round((t0+(c.t+t)*B.b+caso()*.012)*HZ),M=Math.min(N-a,HZ*2.4|0),v=.13*(i?.75:1);
  for(let h=1;h<7;h++){const w=TAU*hz(n)*h/HZ;if(w>2.8)break;const r=2*Math.cos(w),dec=Math.exp(-(1.5+h*.75)/HZ);let e=v*Math.sin(Math.PI*h*.28)/h**1.35,y1=0,y2=-Math.sin(w);for(let i=0;i<M;i++){const x=y1*e*(i<70?i/70:1);S[a+i]+=x*.51;D[a+i]+=x*.86;e*=dec;const y=r*y1-y2;y2=y1;y1=y}}}
 // riverbero di una piccola chiesa: otto echi intrecciati per lato e due passaggi che li sfumano
 const O=[S,D].map((Q,c)=>{const R=new Float32Array(N);for(const n of[1116,1188,1277,1356,1422,1491,1557,1617]){const m=Math.round((n+c*23)*HZ/44100*1.25),b=new Float32Array(m);let j=0,lp=0;for(let i=0;i<N;i++){const y=b[j];R[i]+=y;lp=y*.72+lp*.28;b[j]=(S[i]+D[i])*.5+lp*.84;if(++j==m)j=0}}
  for(const n of[556,441,341]){const m=Math.round((n+c*23)*HZ/44100),b=new Float32Array(m);let j=0;for(let i=0;i<N;i++){const y=b[j],x=R[i];R[i]=y-x*.5;b[j]=x+R[i]*.5;if(++j==m)j=0}}
  for(let i=0;i<N;i++)R[i]=Q[i]*.7+R[i]*.075;return R});
 // stesso volume medio per tutti i brani, con entrata e uscita in dissolvenza
 let z=0,mx=0;for(const d of O)for(let i=0;i<N;i++){z+=d[i]*d[i];mx=Math.max(mx,Math.abs(d[i]))}const k=Math.min(.16/Math.sqrt(z/2/N),.92/mx);for(const d of O)for(let i=0;i<N;i++)d[i]*=k*Math.min(1,i/HZ/.5,(N-i)/HZ/1.5);
 return{O,V,t0,tempi:[t,u]}}
function coro(B){return new Promise((si,no)=>{const qui=()=>{try{si(canta(B,HZ))}catch(e){no(e)}};let w,u;
 try{u=URL.createObjectURL(new Blob([canta+';onmessage=e=>{const r=canta(e.data[0],e.data[1]);postMessage(r,r.O.map(x=>x.buffer))}'],{type:'text/javascript'}));w=new Worker(u)}catch(e){qui();return}
 const via=()=>{w.terminate();URL.revokeObjectURL(u)};w.onmessage=e=>{via();si(e.data)};w.onerror=()=>{via();qui()};w.postMessage([B,HZ])})}
/* ---------- campanelle: ritornello di Jingle Bells (1857, pubblico dominio) sintetizzato qui, nessuna registrazione ---------- */
const HC=32000,BATT=.36;
function componi(){const o=new Float32Array(HC*15),M=[[76,1],[76,1],[76,2],[76,1],[76,1],[76,2],[76,1],[79,1],[72,1.5],[74,.5],[76,4],[77,1],[77,1],[77,1.5],[77,.5],[77,1],[76,1],[76,1],[76,.5],[76,.5],[79,1],[79,1],[77,1],[74,1],[72,4]];
 const nota=(t0,f,v,d,P)=>{const a=Math.round(t0*HC);for(const[m,g,k]of P){const w=2*Math.PI*f*m/HC,n=Math.min(o.length-a,Math.round(d*k*5*HC)),dec=Math.exp(-1/(d*k*HC));const r=2*Math.cos(w);let e=v*g,y1=0,y2=-Math.sin(w);for(let i=0;i<n;i++){o[a+i]+=y1*e*(i<60?i/60:1);e*=dec;const y=r*y1-y2;y2=y1;y1=y}}};
 let t=1.4;for(const[n,b]of M){nota(t,440*2**((n+12-69)/12),.3,.32,[[1,1,1],[2.76,.45,.45],[5.4,.18,.2]]);t+=b*BATT}
 // sonagli della slitta: trin trin a ogni mezzo tempo, più forte sul tempo
 let s=7;const caso=()=>(s=s*16807%2147483647)/2147483647;for(let k=0,q=.32;q<14.7;k++,q+=BATT/2)for(let j=0;j<5;j++)nota(q+caso()*.018,4300+caso()*4200,(k%2?.022:.045),.045,[[1,1,1]]);
 let mx=0;for(const v of o)mx=Math.max(mx,Math.abs(v));for(let i=0;i<o.length;i++)o[i]*=.8/mx*Math.min(1,i/HC/.3,(o.length-i)/HC/.6);return o}
const SUO={ctx:null,buf:null,src:null,vol:null,pan:null,on:true};
// i telefoni permettono l'audio solo dopo un tocco: al primo gesto si prepara tutto
function sblocca(){if(!NAT.on||!(SUO.on||MUS.on||(VOCE.on&&!!VOCE.dati)))return;try{if(!SUO.ctx){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const c=SUO.ctx=new A();SUO.vol=c.createGain();SUO.vol.gain.value=0;SUO.pan=c.createStereoPanner?.();if(SUO.pan)SUO.vol.connect(SUO.pan).connect(c.destination);else SUO.vol.connect(c.destination);
  setTimeout(()=>{const d=componi(),b=c.createBuffer(1,d.length,HC);b.getChannelData(0).set(d);SUO.buf=b},50)}
 if(SUO.ctx.state!='running'&&!document.hidden)SUO.ctx.resume().catch(()=>{})}catch(e){}}
for(const e of['pointerdown','pointerup','touchend','click','keydown'])addEventListener(e,sblocca,{capture:true,passive:true});
// iPhone e iPad non contano come gesto un dito che trascina, cioè le levette (WebKit 212117): finché l'audio è bloccato un tasto invita a toccare
const INV={da:0};/* da=0: siamo ancora sulla schermata iniziale */$('#audio').onclick=()=>{INV.da=performance.now()+4000};
function invito(n){const v=INV.da&&NAT.on&&(SUO.on||MUS.on)&&SUO.ctx?.state!='running'&&n>INV.da,b=$('#audio');if(b.hidden==!!v)b.hidden=!v}
document.addEventListener('visibilitychange',()=>{if(!SUO.ctx)return;if(document.hidden)SUO.ctx.suspend();else if(NAT.on&&(SUO.on||MUS.on||(VOCE.on&&!!VOCE.dati)))SUO.ctx.resume().catch(()=>{})});
function zitto(){if(SUO.src){try{SUO.src.stop()}catch(e){}SUO.src=null}}
function suona(g){if(!SUO.on||!SUO.buf||SUO.ctx.state!='running')return;const c=SUO.ctx;if(!SUO.src&&!g.suonato){g.suonato=true;const s=SUO.src=c.createBufferSource();s.buffer=SUO.buf;s.connect(SUO.vol);s.onended=()=>{if(SUO.src==s)SUO.src=null};s.start(0,Math.min(14.5,g.t*DUR))}
 // più forte quando la slitta è vicina al centro, e dal lato in cui si trova
 nv.copy(babbo.G.position).project(cam);const x=nv.z<1?nv.x:Math.sign(nv.x)*-1.5;SUO.vol.gain.setTargetAtTime((VOCE.src?.22:.9)*Math.max(.22,1-Math.abs(x)*.55),c.currentTime,.12);SUO.pan?.pan.setTargetAtTime(Math.max(-.7,Math.min(.7,x*.6)),c.currentTime,.12)}
/* ---------- voce di Babbo Natale: registrazione in base64, vuota finché non c'è ---------- */
const VOCE64='';
const VOCE={dati:VOCE64,buf:null,src:null,on:true,fa:false};
function caricaVoce(){if(!VOCE.dati||VOCE.buf||VOCE.fa||!SUO.ctx)return;VOCE.fa=true;try{const b=atob(VOCE.dati),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);SUO.ctx.decodeAudioData(a.buffer,d=>{VOCE.buf=d},()=>{VOCE.dati=''})}catch(e){VOCE.dati=''}}
// parla quando compare la scritta; intanto le campanelle si abbassano
function parla(g){caricaVoce();if(!VOCE.on||!VOCE.buf||g.detto||g.t<.36||g.t>.6||SUO.ctx.state!='running')return;g.detto=true;const c=SUO.ctx,s=VOCE.src=c.createBufferSource(),v=c.createGain();v.gain.value=1;s.buffer=VOCE.buf;s.connect(v).connect(c.destination);s.onended=()=>{if(VOCE.src==s)VOCE.src=null};s.start()}
function muto(){if(VOCE.src){try{VOCE.src.stop()}catch(e){}VOCE.src=null}}
$('#rigavoce').dataset.c=VOCE64?1:'';$('#voce').onchange=e=>{VOCE.on=e.target.checked;try{localStorage.setItem('vc-voce',+VOCE.on)}catch(_){}if(VOCE.on)sblocca();else muto()};
try{if(localStorage.getItem('vc-voce')=='0'){VOCE.on=false;$('#voce').checked=false}}catch(e){}
$('#suono').onchange=e=>{SUO.on=e.target.checked;try{localStorage.setItem('vc-suono',+SUO.on)}catch(_){}if(SUO.on)sblocca();else zitto()};
try{if(localStorage.getItem('vc-suono')=='0'){SUO.on=false;$('#suono').checked=false}}catch(e){}
/* ---------- musica di sottofondo ---------- */
const MUS={on:true,src:null,g:null,k:0,poi:0,buf:[],fa:false};
function fermaMusica(s=.5){const q=MUS.src,g=MUS.g;MUS.src=null;if(!q)return;const t=SUO.ctx.currentTime;try{g.gain.setTargetAtTime(0,t,s/4);q.stop(t+s)}catch(e){}}
// tace mentre passa Babbo Natale con la sua musica, poi riprende dal brano seguente
function musica(n){const k=MUS.k;
 // il brano si compone già prima del primo tocco, così poi parte senza attesa
 if(MUS.on&&!MUS.buf[k]&&!MUS.fa){MUS.fa=true;coro(BRANI[k]).then(r=>{MUS.buf=[];MUS.buf[k]=r;MUS.fa=false},()=>{MUS.on=false})}
 if(!INV.da||!MUS.on||!SUO.ctx||SUO.ctx.state!='running'){if(MUS.src&&!MUS.on)fermaMusica();return}
 if((SUO.on||(VOCE.on&&VOCE.dati))&&(NAT.giro||SUO.src||VOCE.src)){if(MUS.src){fermaMusica(3);MUS.k=(MUS.k+1)%BRANI.length}MUS.poi=n+900;return}
 if(MUS.src||n<MUS.poi||k!=MUS.k||!MUS.buf[k])return;const c=SUO.ctx;if(MUS.buf[k].O){const O=MUS.buf[k].O,b=c.createBuffer(2,O[0].length,HZ);O.forEach((d,i)=>b.getChannelData(i).set(d));MUS.buf[k]=b}
 const s=MUS.src=c.createBufferSource(),g=MUS.g=c.createGain();g.gain.value=0;g.gain.setTargetAtTime(.24,c.currentTime,.7);s.buffer=MUS.buf[k];s.connect(g).connect(c.destination);s.onended=()=>{if(MUS.src==s){MUS.src=null;MUS.k=(k+1)%BRANI.length;MUS.poi=performance.now()+2500}};s.start()}
$('#musica').onchange=e=>{MUS.on=e.target.checked;try{localStorage.setItem('vc-musica',+MUS.on)}catch(_){}if(MUS.on)sblocca();else fermaMusica(.3)};
try{if(localStorage.getItem('vc-musica')=='0'){MUS.on=false;$('#musica').checked=false}}catch(e){}
/* ---------- giorno e notte: un ciclo intero ogni 3 minuti ---------- */
const CICLO=180000,GIO=.55,gr=Math.PI/180,versoCielo=(az,el,v)=>v.set(Math.sin(az*gr)*Math.cos(el*gr),Math.sin(el*gr),-Math.cos(az*gr)*Math.cos(el*gr));
const SOLE0=U.uSole.value.clone(),lS=new T.Vector3(),lL=new T.Vector3();Object.assign(NAT,{ciclo:true,fase:.62,tc:0,c:0});// si parte appena fatta notte: circa un minuto di buio, poi l'alba
const stelle=(()=>{const n=mobile?1100:1700,P=[],A=[];for(let i=0;i<n;i++){const y=Math.random()*2-1,a=Math.random()*6.2832,r=Math.sqrt(1-y*y);P.push(r*Math.cos(a),y,r*Math.sin(a));A.push(Math.random()**5*2.6+1.1,Math.random()*6.28)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('dati',new T.Float32BufferAttribute(A,2));
 const m=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...U,uT:{value:0},uPx:{value:1}},vertexShader:`attribute vec2 dati;uniform vec3 uCam,uLunaD;uniform float uGiorno,uT,uPx;varying float vA;void main(){vec3 d=normalize(mat3(modelMatrix)*position);vec4 p=projectionMatrix*viewMatrix*vec4(d*70000.+uCam,1.);gl_Position=vec4(p.xy,p.w*.99999,p.w);gl_PointSize=dati.x*uPx*1.7;vA=smoothstep(.45,.0,uGiorno)*smoothstep(.0,.10,d.y)*(.72+.28*sin(uT*1.7+dati.y))*min(1.,dati.x*.62)*step(dot(d,uLunaD),.9992);}`,
  fragmentShader:`varying float vA;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(.95,.97,1.,vA*smoothstep(.5,.18,r));}`}));m.frustumCulled=false;m.visible=false;m.rotation.order='ZYX';S.add(m);return m})();
const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
function luce(p){const di=p<GIO,k=di?p/GIO:(p-GIO)/(1-GIO),el=di?22*Math.sin(Math.PI*k):-20*Math.sin(Math.PI*k);
 versoCielo(di?122+116*k:238+244*k,el,U.uSoleD.value);versoCielo(di?250+220*k:110+140*k,di?-15:26*Math.sin(Math.PI*k)-2,U.uLunaD.value);
 const g=sm(-7,5,el);U.uGiorno.value=g;U.uTram.value=Math.exp(-(((el-.5)/5)**2));lS.copy(U.uSoleD.value);lS.y=Math.max(.05,lS.y)+.38;lL.copy(U.uLunaD.value);lL.y=Math.max(.05,lL.y)+.4;U.uSole.value.copy(lL.normalize()).lerp(lS.normalize(),g).normalize();
 stelle.visible=g<.5;stelle.rotation.set(.8,p*2.2,0);stelle.material.uniforms.uPx.value=R.getPixelRatio();U.uAstri.value=1}
function cieloFisso(){U.uGiorno.value=1;U.uTram.value=0;U.uAstri.value=0;U.uSole.value.copy(SOLE0);stelle.visible=false}
function tempo(n){if(!NAT.ciclo)return;const dt=NAT.tc&&INV.da?Math.min(200,n-NAT.tc):0;NAT.tc=n;/* il tempo scorre solo dal decollo: chi si ferma sulla schermata iniziale parte comunque di notte */NAT.fase=(NAT.fase+dt/CICLO)%1;if(sporco<=0&&n-NAT.c<62)return;NAT.c=n;luce(NAT.fase);stelle.material.uniforms.uT.value=n/1000%1000;if(sporco<=0){sporco=1;soloCielo=true}}
$('#ciclo').onchange=e=>{NAT.ciclo=e.target.checked;NAT.tc=0;try{localStorage.setItem('vc-ciclo',+NAT.ciclo)}catch(_){}if(!NAT.ciclo)cieloFisso();tocca()};
try{if(localStorage.getItem('vc-ciclo')=='0'){NAT.ciclo=false;$('#ciclo').checked=false}}catch(e){}
function festa(v,ricorda){NAT.on=v;NAT.t=0;NAT.prossimo=0;U.uNeve.value=+v;nc.style.display=v?'block':'none';$('#natale').checked=v;$('#alpresepe').hidden=$('#chiama').hidden=$('#rigamusica').hidden=$('#rigasuono').hidden=$('#rigaciclo').hidden=!v;NAT.tc=0;$('#rigavoce').hidden=!v||!VOCE.dati;if(!v){zitto();muto();fermaMusica();cieloFisso();NAT.giro=null;NAT.scia=[];babbo.G.visible=false;lucine.m.visible=presepe.m.visible=false;fascio.spegni()}if(ricorda)try{localStorage.setItem('vc-natale',+v)}catch(e){}tocca()}
$('#natale').onchange=e=>festa(e.target.checked,true);$('#chiama').onclick=()=>{document.body.classList.remove('aperto');incontra()};
// dall'8 dicembre all'Epifania parte da sola, salvo scelta diversa di chi la usa
{let v=null;try{v=localStorage.getItem('vc-natale')}catch(e){}const o=new Date(),g=(o.getMonth()+1)*100+o.getDate();festa(v!=null?v=='1':(g>=1208||g<=106)&&!matchMedia('(prefers-reduced-motion:reduce)').matches)}
{const t=W3(8300,15900),a=-34*Math.PI/180,b=42*Math.PI/180;ctl.target.copy(t);cam.position.copy(t).add(new T.Vector3(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)).multiplyScalar(32000))}
window.__vista={SM,VOCE,MUS,BRANI,componi,canta,coro,presepe,fascio,eNatale,lucine,luce,stelle,SUO,L:VL,NAT,festa,incontra,babbo,U,lev,posto,trovami,decolla,atterra,vai,VISTE,quota,cam,ctl,R,stato,tasselli,colpisci,volo,E2,punti,tocca,occupato:()=>incarico,fermo:()=>!anim&&!incarico&&sporco<=0};
// si parte già in volo sopra la valle; il mouse si aggancia al primo clic, come vogliono i browser
// il tocco sulla schermata iniziale apre il volo e insieme sblocca la musica
function entra(){if(INV.da)return;INV.da=performance.now()+2500;sblocca();$('#avvio').classList.add('via');$('#entra').blur();if(!mobile)aggancia()}
$('#avvio').onclick=entra;addEventListener('keydown',e=>{if(INV.da||e.ctrlKey||e.metaKey||e.altKey||e.key=='Tab'||(e.target.id=='installa2'&&(e.code=='Enter'||e.code=='Space')))return;e.stopImmediatePropagation();if(e.code=='Enter'||e.code=='NumpadEnter'||e.code=='Space'){e.preventDefault();entra()}},true);
decolla();requestAnimationFrame(ciclo);$('#avvio').classList.add('pronto');$('#avvio').classList.toggle('notte',NAT.on&&NAT.ciclo);$('#entra').hidden=false;if(WEB)caricaSfondo();
