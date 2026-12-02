/* Studio Ciné V3 — moteur de retouche et de montage (WebGL 2) */
{
const $=id=>document.getElementById(id);
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
const toast=(t,ms=2600)=>{const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),ms)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

/* ================= couleur ================= */
const s2l=x=>x<=0.04045?x/12.92:Math.pow((x+0.055)/1.055,2.4);
const l2s=x=>x<=0.0031308?12.92*x:1.055*Math.pow(x,1/2.4)-0.055;
const fl=t=>t>0.008856?Math.cbrt(t):7.787*t+16/116;
const fi=t=>{const c=t*t*t;return c>0.008856?c:(t-16/116)/7.787};
function rgb2lab(r,g,b){r=s2l(r);g=s2l(g);b=s2l(b);
  const x=(0.4124*r+0.3576*g+0.1805*b)/0.95047,y=0.2126*r+0.7152*g+0.0722*b,z=(0.0193*r+0.1192*g+0.9505*b)/1.08883;
  const fx=fl(x),fy=fl(y),fz=fl(z);return[116*fy-16,500*(fx-fy),200*(fy-fz)]}
function lab2rgb(L,a,b){const fy=(L+16)/116,fx=fy+a/500,fz=fy-b/200;
  const x=fi(fx)*0.95047,y=fi(fy),z=fi(fz)*1.08883;
  let r=3.2406*x-1.5372*y-0.4986*z,g=-0.9689*x+1.8758*y+0.0415*z,bb=0.0557*x-0.2040*y+1.0570*z;
  const m=Math.min(r,g,bb);if(m<0){const Y=0.2126*r+0.7152*g+0.0722*bb;if(Y>0){const t=Y/(Y-m);r=Y+(r-Y)*t;g=Y+(g-Y)*t;bb=Y+(bb-Y)*t}else{r=g=bb=0}}
  return[clamp(l2s(Math.max(r,0)),0,1),clamp(l2s(Math.max(g,0)),0,1),clamp(l2s(Math.max(bb,0)),0,1)]}
const luma=(r,g,b)=>0.2126*r+0.7152*g+0.0722*b;
const DEG=Math.PI/180;
const angd=(a,b)=>{let d=a-b;while(d>180)d-=360;while(d<-180)d+=360;return d};
function hsv2rgb(h,s,v){h=((h%360)+360)%360/60;const i=Math.floor(h),f=h-i,p=v*(1-s),q=v*(1-s*f),t=v*(1-s*(1-f));return[[v,t,p],[q,v,p],[p,v,t],[p,q,v],[t,p,v],[v,p,q]][i%6]}

/* ================= looks ================= */
/* Modèle d'étalonnage en Lab : courbe à pivot, teintes ombres/moyens/hautes lumières,
   attracteurs de teinte, saturation dépendant de la luminance, densité « pellicule ». */
const LOOKS=[
 {id:'none',cat:'all',name:'Original',sub:'sans look'},
 {id:'dune',cat:'cine',name:'Dune',sub:'sable, monochrome chaud',p:{con:.25,piv:.45,fade:.05,sh:[3,8],mid:[4,14],hi:[3,12],hues:[[72,.55]],sat:.62,satHi:.5,dens:.25}},
 {id:'matrix',cat:'cine',name:'Matrix',sub:'vert, froid, dense',p:{con:.45,piv:.42,fade:.01,sh:[-9,3],mid:[-12,7],hi:[-6,9],hues:[[140,.35]],sat:.55,satHi:.4,dens:.3}},
 {id:'gladiator',cat:'cine',name:'Gladiator',sub:'acier et or',p:{con:.5,piv:.45,fade:.02,sh:[-3,-8],mid:[1,4],hi:[3,14],hues:[[65,.3],[220,.25]],sat:.7,satHi:.5,dens:.35}},
 {id:'cyberpunk',cat:'cine',name:'Cyberpunk',sub:'néons cyan, magenta',p:{con:.4,piv:.4,fade:.03,sh:[-6,-16],mid:[6,-8],hi:[14,-4],hues:[[330,.35],[215,.35]],sat:1.35,satHi:.8,dens:.15}},
 {id:'madmax',cat:'cine',name:'Mad Max: Fury Road',sub:'orange brûlant, ciel sarcelle',p:{con:.6,piv:.45,fade:0,sh:[-7,-10],mid:[4,10],hi:[6,18],hues:[[62,.5],[220,.45]],sat:1.45,satHi:.7,dens:.4}},
 {id:'br2049',cat:'cine',name:'Blade Runner 2049',sub:'brume orange',p:{con:.3,piv:.45,fade:.06,sh:[5,10],mid:[8,20],hi:[7,22],hues:[[58,.65]],sat:.85,satHi:.5,dens:.2}},
 {id:'amelie',cat:'cine',name:'Amélie',sub:'rouge, vert et or',p:{con:.35,piv:.45,fade:.02,sh:[-7,4],mid:[-2,8],hi:[1,14],hues:[[150,.3],[35,.25]],sat:1.3,satHi:.7,dens:.3}},
 {id:'revenant',cat:'cine',name:'The Revenant',sub:'lumière naturelle froide',p:{con:.35,piv:.45,fade:.02,sh:[-2,-9],mid:[-1,-4],hi:[-1,-2],hues:[[235,.2]],sat:.58,satHi:.5,dens:.2}},
 {id:'joker',cat:'cine',name:'Joker',sub:'vert sale, peau chaude',p:{con:.35,piv:.45,fade:.04,sh:[-7,1],mid:[-3,6],hi:[4,11],hues:[[120,.25],[55,.2]],sat:.85,satHi:.6,dens:.3}},
 {id:'blockbuster',cat:'cine',name:'Blockbuster',sub:'orange et sarcelle',p:{con:.45,piv:.45,fade:.01,sh:[-7,-11],mid:[2,4],hi:[5,13],hues:[[62,.35],[215,.35]],sat:1.15,satHi:.7,dens:.3}},
 {id:'sincity',cat:'cine',name:'Sin City',sub:'noir et blanc dur',p:{bw:true,con:.9,piv:.45,fade:0}},
 {id:'portra',cat:'film',name:'Kodak Portra 400',sub:'peaux douces, pastel chaud',p:{con:.15,piv:.42,fade:.04,sh:[2,4],mid:[3,6],hi:[1,8],hues:[[45,.15]],sat:.85,satHi:.7,dens:.15}},
 {id:'ektar',cat:'film',name:'Kodak Ektar 100',sub:'saturé, rouges profonds',p:{con:.35,piv:.45,fade:0,sh:[0,-2],mid:[2,3],hi:[1,6],hues:[[30,.15],[240,.1]],sat:1.35,satHi:.9,dens:.35}},
 {id:'gold',cat:'film',name:'Kodak Gold 200',sub:'jaune doré, nostalgique',p:{con:.2,piv:.45,fade:.05,sh:[2,6],mid:[2,12],hi:[0,14],hues:[[75,.2]],sat:1.05,satHi:.7,dens:.2}},
 {id:'pro400h',cat:'film',name:'Fuji Pro 400H',sub:'verts menthe, tons froids',p:{con:.12,piv:.42,fade:.05,sh:[-4,-2],mid:[-3,0],hi:[-1,4],hues:[[160,.25]],sat:.85,satHi:.6,dens:.1}},
 {id:'cinestill',cat:'film',name:'Cinestill 800T',sub:'tungstène, halos rouges',fx:{hal:.55},p:{con:.3,piv:.42,fade:.03,sh:[-4,-14],mid:[-2,-8],hi:[4,2],hues:[[200,.25]],sat:1.05,satHi:.7,dens:.2}},
 {id:'vision3',cat:'film',name:'Kodak Vision3 + 2383',sub:'pellicule cinéma et copie',p:{con:.45,piv:.45,fade:.02,sh:[-3,-5],mid:[2,5],hi:[3,10],hues:[[55,.2],[205,.2]],sat:.95,satHi:.55,dens:.45}},
 {id:'eterna',cat:'film',name:'Fuji Eterna',sub:'cinéma doux, désaturé',p:{con:.1,piv:.45,fade:.06,sh:[-3,-3],mid:[-2,1],hi:[0,4],hues:[[150,.15]],sat:.68,satHi:.5,dens:.15}},
 {id:'hp5',cat:'film',name:'Ilford HP5',sub:'noir et blanc argentique',fx:{grain:.35},p:{bw:true,con:.35,piv:.45,fade:.03}}
];
function tone(x,con,piv){x=clamp(x,0,1);const k=1+con*1.6;return x<piv?piv*Math.pow(x/piv,k):1-(1-piv)*Math.pow((1-x)/(1-piv),k)}
function lookFn(p){const sh=p.sh||[0,0],mi=p.mid||[0,0],hi=p.hi||[0,0],hues=p.hues||[];
  return(r,g,b)=>{let[L,a,bb]=rgb2lab(r,g,b);let x=L/100;
    x=tone(x,p.con||0,p.piv||.45);x=(p.fade||0)+x*(1-(p.fade||0)*1.2);
    if(p.bw)return lab2rgb(x*100,0,0);
    let C=Math.hypot(a,bb),h=Math.atan2(bb,a)/DEG;
    for(const[t,s] of hues){const d=angd(t,h);h+=d*s*Math.exp(-((d/70)**2))*Math.min(1,C/12)}
    C*=(p.sat??1)*(1-(1-(p.satHi??1))*x*x);
    x-=(p.dens||0)*Math.min(C,60)/60*0.08*(1-x*0.5);
    a=C*Math.cos(h*DEG);bb=C*Math.sin(h*DEG);
    const ws=(1-x)*(1-x),wh=x*x,wm=Math.max(0,1-ws-wh);
    a+=sh[0]*ws+mi[0]*wm+hi[0]*wh;bb+=sh[1]*ws+mi[1]*wm+hi[1]*wh;
    return lab2rgb(clamp(x,0,1)*100,a,bb)}}

/* mesure d'un film : transfert de colorimétrie par zones */
const ZC=[20,50,80];
function stats(data,skipBlack){
  const hist=new Float64Array(101),z=ZC.map(()=>({w:0,a:0,b:0,aa:0,bb:0}));
  const n=data.length/4,step=Math.max(1,Math.floor(n/60000));let tot=0;
  for(let i=0;i<n;i+=step){const o=i*4;const[L,a,b]=rgb2lab(data[o]/255,data[o+1]/255,data[o+2]/255);
    if(skipBlack&&L<1.5)continue;hist[Math.round(L)]++;tot++;
    for(let k=0;k<3;k++){const w=Math.exp(-(((L-ZC[k])/20)**2));const q=z[k];q.w+=w;q.a+=w*a;q.b+=w*b;q.aa+=w*a*a;q.bb+=w*b*b}}
  const cdf=[];let acc=0;for(let i=0;i<=100;i++){acc+=hist[i];cdf.push(tot?acc/tot:i/100)}
  return{cdf,z:z.map(q=>{const w=q.w||1,ma=q.a/w,mb=q.b/w;return{ma,mb,sa:Math.max(2,Math.sqrt(Math.max(0,q.aa/w-ma*ma))),sb:Math.max(2,Math.sqrt(Math.max(0,q.bb/w-mb*mb)))}})}}
function transferFn(ref,src){
  const map=[];for(let L=0;L<=100;L++){const p=src.cdf[L];let j=0;while(j<100&&ref.cdf[j]<p)j++;
    const p0=j?ref.cdf[j-1]:0,p1=ref.cdf[j],t=p1>p0?(p-p0)/(p1-p0):0;map.push(clamp(j-1+t,0,100))}
  return(r,g,b)=>{const[L,a,bb]=rgb2lab(r,g,b);const Li=clamp(L,0,100),i0=Math.floor(Li),i1=Math.min(100,i0+1);
    const Lm=map[i0]+(map[i1]-map[i0])*(Li-i0),L2=L+(Lm-L)*0.8;
    let ws=0,a2=0,b2=0;for(let k=0;k<3;k++){const w=Math.exp(-(((L-ZC[k])/20)**2))+1e-6,R=ref.z[k],S=src.z[k];
      a2+=w*((a-S.ma)*clamp(R.sa/S.sa,.5,2)+R.ma);b2+=w*((bb-S.mb)*clamp(R.sb/S.sb,.5,2)+R.mb);ws+=w}
    return lab2rgb(L2,a2/ws,b2/ws)}}

/* looks perso, LUT importées, préréglages (stockés sur le téléphone) */
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||'null')??d}catch(e){return d}};
const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){toast('Mémoire du téléphone pleine pour les looks');return false}};
let custom=load('sc_looks',[]);
let presets=load('sc_presets',[]);
const allLooks=()=>LOOKS.concat(custom);

/* ================= LUT 3D ================= */
const N=33;let texDji=null,djiReady=false;
const f32=new Float32Array(1),u32=new Uint32Array(f32.buffer);
function toHalf(v){f32[0]=v;const x=u32[0],s=(x>>>16)&0x8000;let e=((x>>>23)&0xff)-112,m=x&0x7fffff;if(e<=0)return s;if(e>=31)return s|0x7c00;return s|(e<<10)|(m>>>13)}
function halfOf(f){const h=new Uint16Array(N*N*N*4);for(let i=0,j=0;i<f.length;i+=3){h[j++]=toHalf(f[i]);h[j++]=toHalf(f[i+1]);h[j++]=toHalf(f[i+2]);h[j++]=0x3c00}return h}
function buildLUT(fn){const f=new Float32Array(N*N*N*3);let o=0;
  for(let b=0;b<N;b++)for(let g=0;g<N;g++)for(let r=0;r<N;r++){const c=fn(r/(N-1),g/(N-1),b/(N-1));f[o++]=c[0];f[o++]=c[1];f[o++]=c[2]}
  return{f,h:halfOf(f)}}
function sampleLUT(f,r,g,b,n=N){r*=n-1;g*=n-1;b*=n-1;const r0=Math.min(n-2,Math.max(0,r|0)),g0=Math.min(n-2,Math.max(0,g|0)),b0=Math.min(n-2,Math.max(0,b|0)),fr=r-r0,fg=g-g0,fb=b-b0,out=[0,0,0];
  for(let k=0;k<8;k++){const dr=k&1,dg=(k>>1)&1,db=(k>>2)&1,w=(dr?fr:1-fr)*(dg?fg:1-fg)*(db?fb:1-fb);if(!w)continue;const i=((b0+db)*n*n+(g0+dg)*n+(r0+dr))*3;out[0]+=w*f[i];out[1]+=w*f[i+1];out[2]+=w*f[i+2]}
  return out}
const lutCache=new Map();
function lutFor(look){
  if(lutCache.has(look.id))return lutCache.get(look.id);
  let d;
  if(look.cube){const bin=atob(look.cube),u=new Uint16Array(bin.length/2);for(let i=0;i<u.length;i++)u[i]=bin.charCodeAt(2*i)|(bin.charCodeAt(2*i+1)<<8);
    const f=new Float32Array(u.length);for(let i=0;i<u.length;i++)f[i]=u[i]/65535;d={f,h:halfOf(f)}}
  else if(look.ref){if(!srcStats)return null;d=buildLUT(transferFn(look.ref,srcStats))}
  else if(look.p)d=buildLUT(lookFn(look.p));
  else d=buildLUT((r,g,b)=>[r,g,b]);
  lutCache.set(look.id,d);return d}
const clearRefLuts=()=>{for(const k of [...lutCache.keys()])if(k.startsWith('ref_'))lutCache.delete(k)};
function parseCube(txt){let size=0,dmin=[0,0,0],dmax=[1,1,1];const vals=[];
  for(const raw of txt.split(/\r?\n/)){const l=raw.trim();if(!l||l[0]==='#')continue;
    if(/^LUT_3D_SIZE/i.test(l)){size=parseInt(l.split(/\s+/)[1]);continue}
    if(/^DOMAIN_MIN/i.test(l)){dmin=l.split(/\s+/).slice(1,4).map(Number);continue}
    if(/^DOMAIN_MAX/i.test(l)){dmax=l.split(/\s+/).slice(1,4).map(Number);continue}
    if(/^[A-Za-z]/.test(l))continue;const p=l.split(/\s+/).map(Number);if(p.length>=3&&!p.slice(0,3).some(isNaN))vals.push(p[0],p[1],p[2])}
  if(!size||vals.length<size*size*size*3)throw new Error('cube');
  const src=new Float32Array(vals.slice(0,size*size*size*3));const out=new Float32Array(N*N*N*3);let o=0;
  for(let b=0;b<N;b++)for(let g=0;g<N;g++)for(let r=0;r<N;r++){
    const c=[r/(N-1),g/(N-1),b/(N-1)].map((x,i)=>clamp((x-dmin[i])/((dmax[i]-dmin[i])||1),0,1));
    const v=sampleLUT(src,c[0],c[1],c[2],size);out[o++]=clamp(v[0],0,1);out[o++]=clamp(v[1],0,1);out[o++]=clamp(v[2],0,1)}
  const u=new Uint16Array(out.length);for(let i=0;i<out.length;i++)u[i]=Math.round(out[i]*65535);
  let s='';const bytes=new Uint8Array(u.buffer);for(let i=0;i<bytes.length;i+=0x8000)s+=String.fromCharCode.apply(null,bytes.subarray(i,i+0x8000));
  return btoa(s)}

/* ================= état d'édition ================= */
const HSLN=['Rouge','Orange','Jaune','Vert','Aqua','Bleu','Violet','Magenta'];
const HSLC=['#e0433a','#f08a2c','#e9cf3a','#4cb050','#3fc6c6','#3b6fe0','#8a52d6','#d64fb0'];
/* profils de rendu (équivalent des profils Adobe / LUT de conversion DJI) */
const PROF={none:{id:0,k:1,s:0,l:1,n:'Neutre'},std:{id:1,k:1.2,s:.08,l:1,n:'Standard'},vivid:{id:2,k:1.38,s:.24,l:1,n:'Vif'},land:{id:3,k:1.28,s:.16,l:1.05,n:'Paysage'},
  dlog:{id:4,k:1,s:0,l:1,n:'Log drone · LUT DJI'},dlogv:{id:4,k:1.12,s:.14,l:1,n:'Log drone · vif'}};
const BDEF={smooth:0,glow:0,slim:0,chin:0,nose:0,eyes:0,eyeB:0,teeth:0};
const DEFV={exp:0,con:0,hi:0,sh:0,wh:0,bl:0,temp:0,tint:0,vib:0,sat:0,skinU:0,skinH:0,tex:0,cla:0,deh:0,vig:0,grain:0,hal:0,bloom:0,sharp:0,nr:0,ang:0,ox:0,oy:0,gpos:.45,gfeat:.18,gexp:0,gtemp:0,gsat:0,blend:.5,bal:0,ws:0,wm:0,wh2:0,wg:0};
const flatCurve=()=>[[0,0],[1,1]];
function defM(){return{sky:{exp:0,temp:0,sat:0,con:0,cla:0},sub:{exp:0,temp:0,sat:0,con:0,cla:0},bg:{exp:0,temp:0,sat:0,con:0,cla:0,blur:0}}}
function defE(){return{m:defM(),b:{...BDEF},flt:null,prof:'none',look:'none',mix:1,skinProt:true,box:false,gsize:1,v:{...DEFV},hsl:HSLN.map(()=>[0,0,0]),
  wheels:{s:[200,0],m:[30,0],h:[40,0],g:[0,0]},curve:{m:flatCurve(),r:flatCurve(),g:flatCurve(),b:flatCurve()},asp:'orig',r90:0,crop:{x:0,y:0,w:1,h:1}}}
let E=defE();
const clone=o=>JSON.parse(JSON.stringify(o));

/* annuler / rétablir */
let hist=[JSON.stringify(E)],hpos=0,histT=0;
function commit(){clearTimeout(histT);histT=setTimeout(()=>{const s=JSON.stringify(E);if(s===hist[hpos])return;hist=hist.slice(0,hpos+1);hist.push(s);if(hist.length>80)hist.shift();hpos=hist.length-1;updUndo();rememberEdits()},350)}
function updUndo(){$('bUndo').disabled=hpos<=0;$('bRedo').disabled=hpos>=hist.length-1}
function restore(s){E=JSON.parse(s);if(!E.m)E.m=defM();if(!E.crop)E.crop={x:0,y:0,w:1,h:1};applyEToUI();onLookChanged(false);bakeCurve();geomChanged();redraw()}
$('bUndo').onclick=()=>{if(hpos>0){hpos--;restore(hist[hpos]);updUndo()}};
$('bRedo').onclick=()=>{if(hpos<hist.length-1){hpos++;restore(hist[hpos]);updUndo()}};
function resetHist(){hist=[JSON.stringify(E)];hpos=0;updUndo()}

/* ================= WebGL ================= */
const cv=$('cv');
const gl=cv.getContext('webgl2',{preserveDrawingBuffer:true,premultipliedAlpha:false,antialias:false});
if(!gl){$('hint').innerHTML='<strong>WebGL 2 indisponible</strong>'}
const VS=`#version 300 es
in vec2 p;out vec2 v;uniform vec4 uTile;void main(){v=uTile.xy+vec2(p.x*.5+.5,.5-p.y*.5)*uTile.zw;gl_Position=vec4(p,0.,1.);}`;
const FS=`#version 300 es
precision highp float;precision highp sampler3D;
in vec2 v;out vec4 o;
uniform sampler2D T;uniform sampler3D L;uniform sampler3D D;uniform sampler2D Cv;uniform sampler2D Mk;uniform sampler2D T2;uniform sampler2D Tx;
uniform vec4 uMSky,uMSub,uMBg;uniform vec3 uMCla;uniform float uBgBlur,uLodBlur,uMaskShow,uX,uTxA;uniform vec2 uTexel;
uniform vec2 uImg,uCS,uOff,uGCells;uniform float uA,uR90;
uniform float uBase,uLodC,uLodT,uLodB,uLodS,uLin,uOrig;
uniform float uExp,uCon,uHi,uSh,uWh,uBl,uTemp,uTint,uVib,uSat;
uniform float uTex,uCla,uDeh,uSharp,uNR;
uniform vec3 uHSL[8];
uniform vec3 uWS,uWM,uWH,uWG;uniform float uBal,uBlend;
uniform float uSkinU,uSkinH,uSkin,uMix;
uniform float uHal,uBloom,uGrain,uGA,uVig;
uniform float uGPos,uGFeat,uGExp,uGTemp,uGSat,uShowMask;
uniform float uBox,uSeed,uFade,uFlash,uCurveOn,uProf,uPK,uPS,uPL;
const float CEN[8]=float[8](0.,30.,60.,120.,180.,225.,270.,315.);
float lu(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float hash(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
vec3 toS(vec3 l){return mix(l*12.92,1.055*pow(max(l,0.),vec3(1./2.4))-.055,step(.0031308,l));}
vec3 toL(vec3 s){return mix(s/12.92,pow((max(s,0.)+.055)/1.055,vec3(2.4)),step(.04045,s));}
float sh1(float x){return x<.8?x:.8+.2*(1.-exp(-(x-.8)/.2));}
vec3 djl(vec3 c){return texture(D,clamp(c,0.,1.)*(32./33.)+.5/33.).rgb;}
vec3 lin(vec3 c){return uProf>3.5?toL(djl(c)):uLin>.5?c:toL(c);}
vec3 pcurve(vec3 c){vec3 a=.45*pow(c/.45,vec3(uPK)),b=1.-.55*pow(max(1.-c,0.)/.55,vec3(uPK));return mix(a,b,step(.45,c));}
vec3 rgb2hsv(vec3 c){vec4 K=vec4(0.,-1./3.,2./3.,-1.);vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g));vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r));float d=q.x-min(q.w,q.y);float e=1e-10;return vec3(abs(q.z+(q.w-q.y)/(6.*d+e)),d/(q.x+e),q.x);}
vec3 hsv2rgb(vec3 c){vec3 p=abs(fract(c.xxx+vec3(1.,2./3.,1./3.))*6.-3.);return c.z*mix(vec3(1.),clamp(p-1.,0.,1.),c.y);}
vec2 geo(vec2 vv){vec2 p=(vv-.5)*uCS+uOff;float c=cos(uA),s=sin(uA);p=vec2(c*p.x-s*p.y,s*p.x+c*p.y);vec2 q;
 if(uR90<.5)q=p;else if(uR90<1.5)q=vec2(p.y,-p.x);else if(uR90<2.5)q=-p;else q=vec2(-p.y,p.x);
 return(q+uImg*.5)/uImg;}
void main(){
 vec2 uv=geo(v);
 if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.){o=vec4(0.,0.,0.,1.);return;}
 vec4 mk=texture(Mk,uv);float wSky=mk.r,wSub=mk.g,wBg=mk.b;vec3 W3=vec3(wSky,wSub,wBg);
 vec3 s0=textureLod(T,uv,uBase).rgb;
 if(uX>0.)s0=mix(s0,texture(T2,uv).rgb,uX);
 if(uBgBlur>0.&&wBg>0.){float lb=max(uLodBlur,uBase);vec3 b=.5*(textureLod(T,uv,lb).rgb+textureLod(T,uv,lb+1.).rgb);s0=mix(s0,b,clamp(wBg*uBgBlur*1.3,0.,1.));}
 vec3 l=lin(s0);
 if(uOrig>.5){if(uProf>3.5){o=vec4(s0,1.);return;}l=vec3(sh1(l.r),sh1(l.g),sh1(l.b));o=vec4(clamp(toS(l),0.,1.),1.);return;}
 if(uNR>0.){vec2 tx=uTexel*exp2(uBase)*1.5;vec3 acc=l;float ws=1.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){if(i==0&&j==0)continue;vec3 q=lin(textureLod(T,uv+vec2(float(i),float(j))*tx,uBase).rgb);vec3 dq=q-l;float w=exp(-dot(dq,dq)*(300./(uNR+.05)));acc+=q*w;ws+=w;}
  l=mix(l,acc/ws,clamp(uNR*1.2,0.,1.));
  vec3 b=lin(textureLod(T,uv,uBase+1.5).rgb);float d=abs(lu(l)-lu(b));l=mix(l,b,uNR*.6*exp(-d*25.));}
 if(uSharp>0.){vec3 b=lin(textureLod(T,uv,uLodS).rgb);l=max(l+(l-b)*uSharp*1.6,0.);}
 if(uDeh!=0.){vec3 bl=lin(textureLod(T,uv,uLodC).rgb);float dk=min(bl.r,min(bl.g,bl.b));
  if(uDeh>0.){float t=clamp(1.-uDeh*dk*1.3,.25,1.);l=max((l-.85*(1.-t))/t,0.);}else l=mix(l,vec3(.7),-uDeh*.35);}
 float ex=exp2(uExp);
 l*=ex*exp2(dot(vec3(uMSky.x,uMSub.x,uMBg.x),W3));float tt=uTemp+dot(vec3(uMSky.y,uMSub.y,uMBg.y),W3);l*=vec3(1.+tt*.22,1.-uTint*.12,1.-tt*.22);
 float gm=1.-smoothstep(uGPos-uGFeat,uGPos+uGFeat,v.y);
 l*=exp2(uGExp*gm);l*=vec3(1.+uGTemp*gm*.22,1.,1.-uGTemp*gm*.22);
 if(uPL!=1.){float yl=lu(l);l=max(mix(vec3(yl),l,uPL),0.);}
 l=vec3(sh1(l.r),sh1(l.g),sh1(l.b));
 vec3 c=clamp(toS(l),0.,1.);
 if(uProf>.5){c=clamp(pcurve(c),0.,1.);float yp=lu(c);c=clamp(mix(vec3(yp),c,1.+uPS),0.,1.);}
 float lo=-uBl*.08,hi=1.-uWh*.15;c=clamp((c-lo)/(hi-lo),0.,1.);
 float y=lu(c);
 float y2=y+uSh*.4*(1.-smoothstep(0.,.6,y))*y*(1.-y)*2.5+uHi*.35*smoothstep(.4,1.,y)*(uHi<0.?y:1.-y);
 c=y>.002?c*(y2/y):c+(y2-y);c=clamp(c,0.,1.);
 float cla=uCla+dot(uMCla,W3);
 if(cla!=0.||uTex!=0.){y=lu(c);float m=4.*y*(1.-y);
  float yb0=lu(toS(clamp(lin(s0)*ex,0.,1.)));
  float yc=lu(toS(clamp(lin(textureLod(T,uv,uLodC).rgb)*ex,0.,1.)));
  float yt=lu(toS(clamp(lin(textureLod(T,uv,max(uLodT,uBase+.6)).rgb)*ex,0.,1.)));
  float ny=y+cla*(yb0-yc)*m*1.3+uTex*(yb0-yt)*1.6;c=y>.002?c*max(ny,0.)/y:c;c=clamp(c,0.,1.);}
 y=lu(c);float cc=uCon+dot(vec3(uMSky.w,uMSub.w,uMBg.w),W3);float k=cc>=0.?1.+cc*1.4:1./(1.-cc*1.2),pv=.45;float yc2=y<pv?pv*pow(y/pv,k):1.-(1.-pv)*pow((1.-y)/(1.-pv),k);
 c=y>.002?c*(yc2/y):c;c=clamp(c,0.,1.);
 if(uCurveOn>.5)c=vec3(texture(Cv,vec2(c.r,.5)).r,texture(Cv,vec2(c.g,.5)).g,texture(Cv,vec2(c.b,.5)).b);
 vec3 hv=rgb2hsv(c);float hd=hv.x*360.;vec3 acc=vec3(0.);
 for(int i=0;i<8;i++){float d=abs(mod(hd-CEN[i]+540.,360.)-180.);float w=max(0.,1.-d/45.);acc+=uHSL[i]*w;}
 if(dot(abs(acc),vec3(1.))>0.){hv.x=fract((hd+acc.x*30.)/360.);hv.y=clamp(hv.y*max(0.,1.+acc.y),0.,1.);vec3 c3=hsv2rgb(hv);c3*=max(.2,1.+acc.z*.5*hv.y);c=clamp(c3,0.,1.);}
 float y6=dot(c,vec3(.299,.587,.114));float cb=-.169*c.r-.331*c.g+.5*c.b,cr=.5*c.r-.419*c.g-.081*c.b;
 float sk=(1.-smoothstep(.02,.07,abs(cb+.07)))*(1.-smoothstep(.03,.09,abs(cr-.08)))*smoothstep(.08,.22,y6);
 if(uSkinU>0.||uSkinH!=0.){float ncb=mix(cb,-.075,uSkinU*sk*.8)-uSkinH*sk*.02,ncr=mix(cr,.085,uSkinU*sk*.8)+uSkinH*sk*.02;
  c=clamp(vec3(y6+1.402*ncr,y6-.344*ncb-.714*ncr,y6+1.772*ncb),0.,1.);}
 y=lu(c);float ch=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
 c=clamp(mix(vec3(y),c,max(0.,1.+uSat+uVib*(1.-ch)*1.2*(1.-sk*.6))),0.,1.);
 float ls=dot(vec3(uMSky.z,uMSub.z,uMBg.z),W3);if(ls!=0.){y=lu(c);c=clamp(mix(vec3(y),c,max(0.,1.+ls)),0.,1.);}
 y=lu(c);float bal=uBal*.25;float ws=1.-smoothstep(0.,.45+bal+uBlend*.3,y),wh=smoothstep(.55+bal-uBlend*.3,1.,y),wm=clamp(1.-ws-wh,0.,1.);
 c=clamp(c+uWS*ws+uWM*wm+uWH*wh+uWG,0.,1.);
 vec3 g=texture(L,c*(32./33.)+.5/33.).rgb;c=mix(c,g,uMix*(1.-uSkin*sk*.7));
 if(uGSat!=0.){y=lu(c);c=clamp(mix(vec3(y),c,max(0.,1.+uGSat*gm)),0.,1.);}
 if(uHal>0.||uBloom>0.){vec3 b=lin(textureLod(T,uv,uLodB).rgb)*ex;float hl=max(lu(b)-.5,0.)*2.;
  vec3 add=uBloom*hl*vec3(1.)*.55+uHal*hl*vec3(1.,.28,.1)*1.1;c=1.-(1.-c)*(1.-clamp(add,0.,1.));}
 vec2 d=(v-.5)*vec2(1.,uCS.y/uCS.x);c*=1.-uVig*.6*smoothstep(.2,.85,length(d)*1.3);
 if(uGrain>0.){vec2 px=floor(v*uGCells);float n=hash(px+uSeed)+hash(px*1.37+uSeed+7.)-1.;float yy=lu(c);c+=n*uGrain*.11*uGA*(.35+yy*(1.-yy)*2.6);}
 c=mix(c*uFade,vec3(1.),uFlash);
 if(uShowMask>.5){float mm=uShowMask<1.5?wSky:uShowMask<2.5?wSub:uShowMask<3.5?wBg:gm;c=mix(c,vec3(1.,.15,.1),mm*.5);}
 if(uTxA>0.){vec4 tx=texture(Tx,v);c=mix(c,tx.rgb,tx.a*uTxA);}
 if(uBox>.5){float as=uCS.x/uCS.y;if(as<2.39){float b=(1.-as/2.39)*.5;if(v.y<b||v.y>1.-b)c=vec3(0.);}}
 o=vec4(clamp(c,0.,1.),1.);
}`;
const UN=['Mk','T2','Tx','uMSky','uMSub','uMBg','uMCla','uBgBlur','uLodBlur','uMaskShow','uX','uTxA','uTexel','T','L','Cv','uTile','uImg','uCS','uOff','uGCells','uA','uR90','uBase','uLodC','uLodT','uLodB','uLodS','uLin','uOrig','uExp','uCon','uHi','uSh','uWh','uBl','uTemp','uTint','uVib','uSat','uTex','uCla','uDeh','uSharp','uNR','uHSL','uWS','uWM','uWH','uWG','uBal','uBlend','uSkinU','uSkinH','uSkin','uMix','uHal','uBloom','uGrain','uGA','uVig','uGPos','uGFeat','uGExp','uGTemp','uGSat','uShowMask','uBox','uSeed','uFade','uFlash','uCurveOn','uProf','uPK','uPS','uPL','D'];
let prog,U={},texImg,texOrig,texBeauty,texVid,texLut,texCurve,texMask,texVid2,texTitle,CBF=false,MAXT=4096;
if(gl){
  const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x};
  prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(prog,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  for(const n of UN)U[n]=gl.getUniformLocation(prog,n==='uHSL'?'uHSL[0]':n);
  gl.uniform1i(U.T,0);gl.uniform1i(U.L,1);gl.uniform1i(U.Cv,3);gl.uniform1i(U.Mk,4);gl.uniform1i(U.T2,5);gl.uniform1i(U.Tx,6);gl.uniform1i(U.D,7);
  const mk=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);return t};
  texOrig=mk();texImg=texOrig;texBeauty=mk();texVid=mk();
  gl.activeTexture(gl.TEXTURE4);texMask=mk();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
  gl.activeTexture(gl.TEXTURE5);texVid2=mk();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
  gl.activeTexture(gl.TEXTURE6);texTitle=mk();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]));
  gl.activeTexture(gl.TEXTURE0);
  gl.activeTexture(gl.TEXTURE3);texCurve=mk();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.activeTexture(gl.TEXTURE0);
  texLut=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_3D,texLut);
  for(const p of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(gl.TEXTURE_3D,p,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.activeTexture(gl.TEXTURE0);
  texDji=gl.createTexture();gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_3D,texDji);
  for(const p of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(gl.TEXTURE_3D,p,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  {const id=new Uint16Array(N*N*N*4);let o=0;for(let b=0;b<N;b++)for(let g=0;g<N;g++)for(let r=0;r<N;r++){id[o++]=toHalf(r/(N-1));id[o++]=toHalf(g/(N-1));id[o++]=toHalf(b/(N-1));id[o++]=0x3c00}
   gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA16F,N,N,N,0,gl.RGBA,gl.HALF_FLOAT,id)}
  gl.activeTexture(gl.TEXTURE0);
  fetch('luts/dji_dlogm_rec709.cube').then(r=>r.text()).then(t=>{const b=atob(parseCube(t)),by=new Uint8Array(b.length);for(let i=0;i<b.length;i++)by[i]=b.charCodeAt(i);const v=new Uint16Array(by.buffer);const h=new Uint16Array(N*N*N*4);
    for(let i=0,o=0;i<N*N*N;i++){h[o++]=toHalf(v[i*3]/65535);h[o++]=toHalf(v[i*3+1]/65535);h[o++]=toHalf(v[i*3+2]/65535);h[o++]=0x3c00}
    gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_3D,texDji);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA16F,N,N,N,0,gl.RGBA,gl.HALF_FLOAT,h);gl.activeTexture(gl.TEXTURE0);djiReady=true;redraw()}).catch(e=>console.warn('LUT DJI',e));
  CBF=!!gl.getExtension('EXT_color_buffer_float');
  MAXT=Math.min(8192,gl.getParameter(gl.MAX_TEXTURE_SIZE));
}
function uploadLut(d){if(!gl||!d)return;gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_3D,texLut);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA16F,N,N,N,0,gl.RGBA,gl.HALF_FLOAT,d.h);gl.activeTexture(gl.TEXTURE0)}
function mipmap(lin){if(!lin||CBF){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)}else gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)}

/* courbes : interpolation monotone (Fritsch-Carlson) */
function curveTable(pts){const p=[...pts].sort((a,b)=>a[0]-b[0]),n=p.length,t=new Float32Array(256);
  if(n<2){for(let i=0;i<256;i++)t[i]=i/255;return t}
  const dx=[],dy=[],m=[];for(let i=0;i<n-1;i++){dx.push(p[i+1][0]-p[i][0]||1e-6);dy.push((p[i+1][1]-p[i][1])/(dx[i]))}
  m.push(dy[0]);for(let i=1;i<n-1;i++)m.push(dy[i-1]*dy[i]<=0?0:(dy[i-1]+dy[i])/2);m.push(dy[n-2]);
  for(let i=0;i<n-1;i++){if(dy[i]===0){m[i]=m[i+1]=0;continue}const a=m[i]/dy[i],b=m[i+1]/dy[i],s=a*a+b*b;if(s>9){const k=3/Math.sqrt(s);m[i]=k*a*dy[i];m[i+1]=k*b*dy[i]}}
  for(let i=0;i<256;i++){const x=i/255;let j=0;if(x<=p[0][0]){t[i]=p[0][1];continue}if(x>=p[n-1][0]){t[i]=p[n-1][1];continue}
    while(j<n-2&&x>p[j+1][0])j++;const h=dx[j],u=(x-p[j][0])/h,u2=u*u,u3=u2*u;
    t[i]=clamp((2*u3-3*u2+1)*p[j][1]+(u3-2*u2+u)*h*m[j]+(-2*u3+3*u2)*p[j+1][1]+(u3-u2)*h*m[j+1],0,1)}
  return t}
const isFlat=c=>c.length===2&&c[0][0]===0&&c[0][1]===0&&c[1][0]===1&&c[1][1]===1;
let curveOn=false;
function bakeCurve(){if(!gl)return;const M=curveTable(E.curve.m),R=curveTable(E.curve.r),G=curveTable(E.curve.g),B=curveTable(E.curve.b),d=new Uint8Array(1024);
  for(let i=0;i<256;i++){const m=Math.round(M[i]*255);d[i*4]=Math.round(R[m]*255);d[i*4+1]=Math.round(G[m]*255);d[i*4+2]=Math.round(B[m]*255);d[i*4+3]=255}
  curveOn=!['m','r','g','b'].every(k=>isFlat(E.curve[k]));
  gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,texCurve);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,1,0,gl.RGBA,gl.UNSIGNED_BYTE,d);gl.activeTexture(gl.TEXTURE0)}

/* ================= source, géométrie, vue ================= */
let src=null;           // {kind:'img'|'vid', w,h (texels), linear}
let photo=null,srcStats=null,seed=0,fadeVal=1,flashVal=0,jit={x:0,y:0,e:0};
const ASP={orig:null,'3:2':1.5,'16:9':16/9,'4:5':.8,'1:1':1,'2.39':2.39,'9:16':9/16};
const aspVal=()=>{let r=ASP[E.asp];if(!r)return r;if(E.asp==='4:5')r=1.25;return E.port?1/r:r};
let G={cs:[1,1],off:[0,0],img:[1,1]};
let cropEdit=false;
function innerFrame(){const W0=src.w,H0=src.h,odd=E.r90%2===1,Wr=odd?H0:W0,Hr=odd?W0:H0,A=Wr/Hr,a=E.v.ang*DEG,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));
  const IH=Math.min(Wr/(A*c+s),Hr/(A*s+c));return[A*IH,IH]}
let noEdit=false;const geoTabOn=()=>{const b=document.querySelector('#tabs button.on');return!!b&&b.dataset.p==='pGeo'};
function geomChanged(){if(!src)return;if(!E.crop)E.crop={x:0,y:0,w:1,h:1};const was=cropEdit;cropEdit=!noEdit&&geoTabOn();if(was&&!cropEdit)commit();const[IW,IH]=innerFrame(),cr=E.crop;
  G=cropEdit?{cs:[IW,IH],off:[0,0],img:[src.w,src.h]}:{cs:[Math.max(2,cr.w*IW),Math.max(2,cr.h*IH)],off:[(cr.x+cr.w/2-.5)*IW,(cr.y+cr.h/2-.5)*IH],img:[src.w,src.h]};
  fitCanvas();redraw();placeCrop()}
/* rapport largeur/hauteur imposé par le format choisi (en unités normalisées du cadre) */
function cropRatio(){const[IW,IH]=innerFrame();if(E.asp==='free')return null;const R=E.asp==='orig'?IW/IH:aspVal();return R*IH/IW}
function fitCropToRatio(){const rn=cropRatio(),c=E.crop;if(!rn)return;const cx=c.x+c.w/2,cy=c.y+c.h/2;let h=Math.min(1,1/rn),w=h*rn;if(w>1){w=1;h=1/rn}
  E.crop={w,h,x:clamp(cx-w/2,0,1-w),y:clamp(cy-h/2,0,1-h)}}
function placeCrop(){const o=$('crop');if(!cropEdit||!src){o.style.display='none';return}const r=cv.getBoundingClientRect(),sr=$('stage').getBoundingClientRect(),c=E.crop;
  const[IW,IH]=innerFrame(),pxw=Math.round(c.w*IW),pxh=Math.round(c.h*IH);$('cropLbl').textContent=pxw+' × '+pxh;
  o.style.display='block';o.style.left=(r.left-sr.left+c.x*r.width)+'px';o.style.top=(r.top-sr.top+c.y*r.height)+'px';o.style.width=(c.w*r.width)+'px';o.style.height=(c.h*r.height)+'px'}
function setCropEdit(){Z.z=1;Z.x=Z.y=0;geomChanged();placeCrop()}
{const o=$('crop');let drag=null;
  o.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();o.setPointerCapture(e.pointerId);const h=e.target.dataset.h||'move';drag={h,x0:e.clientX,y0:e.clientY,c:{...E.crop}}});
  const mv=e=>{if(!drag)return;e.stopPropagation();const r=cv.getBoundingClientRect(),dx=(e.clientX-drag.x0)/r.width,dy=(e.clientY-drag.y0)/r.height,c0=drag.c,m=.06;let c={...c0};
    if(drag.h==='move'){c.x=clamp(c0.x+dx,0,1-c0.w);c.y=clamp(c0.y+dy,0,1-c0.h)}
    else{const hh=drag.h,L=hh.includes('l'),Rr=hh.includes('r'),T=hh.includes('t'),B=hh.includes('b');let x1=c0.x,y1=c0.y,x2=c0.x+c0.w,y2=c0.y+c0.h;
      if(L)x1=clamp(x1+dx,0,x2-m);if(Rr)x2=clamp(x2+dx,x1+m,1);if(T)y1=clamp(y1+dy,0,y2-m);if(B)y2=clamp(y2+dy,y1+m,1);
      const rn=cropRatio();if(rn){let w=x2-x1,h=y2-y1;const side=(L||Rr)!==(T||B);
        if(side){if(L||Rr)h=w/rn;else w=h*rn}else{if(w/h>rn)w=h*rn;else h=w/rn}
        const ax=L?c0.x+c0.w:Rr?c0.x:c0.x+c0.w/2,ay=T?c0.y+c0.h:B?c0.y:c0.y+c0.h/2;
        const mw=L?ax:Rr?1-ax:2*Math.min(ax,1-ax),mh=T?ay:B?1-ay:2*Math.min(ay,1-ay);if(w>mw){w=mw;h=w/rn}if(h>mh){h=mh;w=h*rn}
        x1=L?ax-w:Rr?ax:ax-w/2;x2=x1+w;y1=T?ay-h:B?ay:ay-h/2;y2=y1+h}
      c={x:x1,y:y1,w:x2-x1,h:y2-y1}}
    E.crop=c;placeCrop()};o.addEventListener('pointermove',mv);
  $('stage').addEventListener('pointerdown',e=>{if(!cropEdit||e.target.closest('button')||e.target.closest('#crop'))return;e.stopImmediatePropagation();e.preventDefault();$('stage').setPointerCapture(e.pointerId);drag={h:'move',x0:e.clientX,y0:e.clientY,c:{...E.crop},stage:true}},true);
  $('stage').addEventListener('pointermove',e=>{if(drag&&drag.stage){e.stopImmediatePropagation();mv(e)}},true);
  $('stage').addEventListener('pointerup',e=>{if(drag&&drag.stage){drag=null;commit()}},true);
  const end=e=>{if(drag){drag=null;commit()}};o.addEventListener('pointerup',end);o.addEventListener('pointercancel',end)}
$('bCropReset').onclick=()=>{E.crop={x:0,y:0,w:1,h:1};fitCropToRatio();geomChanged();commit()};
const Z={z:1,x:0,y:0};
function fitCanvas(){if(!src)return;const st=$('stage'),dpr=window.devicePixelRatio||1,bw=(st.clientWidth||400)*dpr,bh=(st.clientHeight||300)*dpr;
  const[w,h]=G.cs,k=Math.min(bw/w,bh/h);cv.width=Math.max(2,Math.round(w*k));cv.height=Math.max(2,Math.round(h*k));clampZoom();updZoomLabel()}
function clampZoom(){if(cropEdit){Z.z=1;Z.x=Z.y=0;return}const max=Math.max(4,2*G.cs[0]/cv.width);Z.z=clamp(Z.z,1,max);Z.x=clamp(Z.x,0,1-1/Z.z);Z.y=clamp(Z.y,0,1-1/Z.z)}
function updZoomLabel(){const p=Math.round(cv.width*Z.z/G.cs[0]*100);$('zoomI').textContent=Z.z<=1.001?'Ajusté':p+' %'}

function setUniforms(o){
  const v=E.v,ga=o.ga??1;
  gl.uniform4f(U.uTile,o.x/o.W,o.y/o.H,o.tw/o.W,o.th/o.H);
  gl.uniform2f(U.uImg,G.img[0],G.img[1]);gl.uniform2f(U.uCS,G.cs[0],G.cs[1]);gl.uniform2f(U.uOff,G.off[0]+jit.x,G.off[1]+jit.y);
  gl.uniform1f(U.uA,v.ang*DEG);gl.uniform1f(U.uR90,E.r90);
  const cells=3000/(E.gsize||1);gl.uniform2f(U.uGCells,cells,cells*G.cs[1]/G.cs[0]);gl.uniform1f(U.uGA,Math.min(1,o.W/cells)*ga);
  const mx=Math.max(src.w,src.h),base=Math.max(0,Math.log2(G.cs[0]/o.W));
  gl.uniform1f(U.uBase,base);gl.uniform1f(U.uLodC,Math.log2(mx/90));gl.uniform1f(U.uLodT,Math.log2(mx/700));gl.uniform1f(U.uLodB,Math.log2(mx/140));gl.uniform1f(U.uLodS,base+1);
  gl.uniform1f(U.uLin,src.linear?1:0);gl.uniform1f(U.uOrig,o.orig?1:0);
  gl.uniform1f(U.uExp,v.exp+jit.e);gl.uniform1f(U.uCon,v.con);gl.uniform1f(U.uHi,v.hi);gl.uniform1f(U.uSh,v.sh);gl.uniform1f(U.uWh,v.wh);gl.uniform1f(U.uBl,v.bl);
  gl.uniform1f(U.uTemp,v.temp);gl.uniform1f(U.uTint,v.tint);gl.uniform1f(U.uVib,v.vib);gl.uniform1f(U.uSat,v.sat);
  gl.uniform1f(U.uTex,v.tex);gl.uniform1f(U.uCla,v.cla);gl.uniform1f(U.uDeh,v.deh);gl.uniform1f(U.uSharp,v.sharp);gl.uniform1f(U.uNR,v.nr);
  gl.uniform3fv(U.uHSL,new Float32Array(E.hsl.flat()));
  const wv=(k,l)=>{const[h,a]=E.wheels[k],c=hsv2rgb(h,1,1),y=luma(...c);return[(c[0]-y)*a*.22+l*.12,(c[1]-y)*a*.22+l*.12,(c[2]-y)*a*.22+l*.12]};
  gl.uniform3fv(U.uWS,wv('s',v.ws));gl.uniform3fv(U.uWM,wv('m',v.wm));gl.uniform3fv(U.uWH,wv('h',v.wh2));gl.uniform3fv(U.uWG,wv('g',v.wg));
  gl.uniform1f(U.uBal,v.bal);gl.uniform1f(U.uBlend,v.blend);
  gl.uniform1f(U.uSkinU,v.skinU);gl.uniform1f(U.uSkinH,v.skinH);gl.uniform1f(U.uSkin,E.skinProt?1:0);
  const lk=allLooks().find(l=>l.id===E.look);gl.uniform1f(U.uMix,lk&&lk.id!=='none'&&lutFor(lk)?E.mix:0);
  gl.uniform1f(U.uHal,v.hal);gl.uniform1f(U.uBloom,v.bloom);gl.uniform1f(U.uGrain,v.grain);gl.uniform1f(U.uVig,v.vig);
  gl.uniform1f(U.uGPos,v.gpos);gl.uniform1f(U.uGFeat,Math.max(.01,v.gfeat));gl.uniform1f(U.uGExp,v.gexp);gl.uniform1f(U.uGTemp,v.gtemp);gl.uniform1f(U.uGSat,v.gsat);
  const ML=src.kind==='img'?masks:{};const mv=k=>[E.m[k].exp,E.m[k].temp,E.m[k].sat,E.m[k].con];const z4=[0,0,0,0];
  gl.uniform4fv(U.uMSky,ML.sky?mv('sky'):z4);gl.uniform4fv(U.uMSub,ML.sub?mv('sub'):z4);gl.uniform4fv(U.uMBg,ML.sub?mv('bg'):z4);
  gl.uniform3f(U.uMCla,ML.sky?E.m.sky.cla:0,ML.sub?E.m.sub.cla:0,ML.sub?E.m.bg.cla:0);gl.uniform1f(U.uBgBlur,ML.sub?E.m.bg.blur:0);gl.uniform1f(U.uLodBlur,Math.log2(mx/220));
  gl.uniform2f(U.uTexel,1/src.w,1/src.h);gl.uniform1f(U.uX,o.xf||0);gl.uniform1f(U.uTxA,o.title||0);
  gl.uniform1f(U.uShowMask,o.mask||0);gl.uniform1f(U.uBox,0);gl.uniform1f(U.uSeed,seed);gl.uniform1f(U.uFade,o.fade??1);gl.uniform1f(U.uFlash,o.flash??0);gl.uniform1f(U.uCurveOn,curveOn?1:0);
  const pf=PROF[E.prof||'none']||PROF.none;gl.uniform1f(U.uProf,pf.id);gl.uniform1f(U.uPK,pf.k);gl.uniform1f(U.uPS,pf.s);gl.uniform1f(U.uPL,pf.l)}
function drawWith(o){
  if(!gl||!src)return;
  if(!o.off)gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.viewport(0,0,o.tw,o.th);gl.useProgram(prog);
  gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,texMask);gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,texVid2);gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,texTitle);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,src.kind==='vid'?texVid:texImg);
  setUniforms(o);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
let showMask=false,orig=false;
function drawPreview(extra){const W=cv.width*Z.z,H=cv.height*Z.z;
  drawWith(Object.assign({x:Z.x*W,y:Z.y*H,tw:cv.width,th:cv.height,W,H,orig,mask:showMask?maskShowIdx():0},extra||{}))}
let raf=0;
const redraw=()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;if(!src)return;if(src.kind==='img'||vidReady)drawPreview();schedHisto()})};

/* rendu hors écran par tuiles (export, histogramme) */
function renderTiles(W,H,f16,onTile,extra){
  const T=1024,fb=gl.createFramebuffer(),tx=gl.createTexture();
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,tx);
  gl.texImage2D(gl.TEXTURE_2D,0,f16?gl.RGBA16F:gl.RGBA8,T,T,0,gl.RGBA,f16?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tx,0);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(fb);gl.deleteTexture(tx);throw new Error('fbo')}
  const buf=f16?new Float32Array(T*T*4):new Uint8Array(T*T*4);
  for(let y=0;y<H;y+=T)for(let x=0;x<W;x+=T){const tw=Math.min(T,W-x),th=Math.min(T,H-y);
    drawWith(Object.assign({x,y,tw,th,W,H,off:true},extra||{}));gl.readPixels(0,0,tw,th,gl.RGBA,f16?gl.FLOAT:gl.UNSIGNED_BYTE,buf);onTile(x,y,tw,th,buf)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(fb);gl.deleteTexture(tx);gl.activeTexture(gl.TEXTURE0)}

/* histogramme */
let histoOn=false,histoT=0;
function schedHisto(){if(!histoOn)return;clearTimeout(histoT);histoT=setTimeout(drawHisto,180)}
function drawHisto(){if(!src||!histoOn)return;const W=240,H=Math.max(2,Math.round(240*G.cs[1]/G.cs[0]));const h=[new Float32Array(64),new Float32Array(64),new Float32Array(64)];
  try{renderTiles(W,H,false,(x,y,tw,th,b)=>{for(let i=0;i<tw*th*4;i+=4)for(let c=0;c<3;c++)h[c][b[i+c]>>2]++})}catch(e){return}
  drawPreview();
  const c=$('histo'),x=c.getContext('2d'),mx=Math.max(...h.map(a=>Math.max(...a.subarray(1,63))))||1;x.clearRect(0,0,256,112);x.globalCompositeOperation='lighter';
  ['#ff3b30','#34c759','#2f7dff'].forEach((col,ci)=>{x.fillStyle=col+'aa';x.beginPath();x.moveTo(0,112);for(let i=0;i<64;i++)x.lineTo(i*4,112-Math.min(1,h[ci][i]/mx)*104);x.lineTo(256,112);x.closePath();x.fill()});
  x.globalCompositeOperation='source-over';
  if(h[0][63]+h[1][63]+h[2][63]>W*H*.003){x.fillStyle='#ff3b30';x.fillRect(248,0,8,8)}
  if(h[0][0]+h[1][0]+h[2][0]>W*H*.01){x.fillStyle='#2f7dff';x.fillRect(0,0,8,8)}}
$('bHisto').onclick=()=>{histoOn=!histoOn;$('histo').classList.toggle('on',histoOn);if(histoOn)drawHisto()};

/* ================= gestes : pincer pour zoomer, glisser, double-tap ================= */
{const st=$('stage'),pts=new Map();let start=null,lastTap=0;
  const rel=(e)=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]};
  st.addEventListener('pointerdown',e=>{if(e.target.closest('button,#info,#details'))return;st.setPointerCapture(e.pointerId);pts.set(e.pointerId,rel(e));
    if(pts.size===1&&!tapMode&&!brush.mode){const now=Date.now();if(now-lastTap<300){zoomToggle(rel(e));lastTap=0}else lastTap=now}
    start={z:Z.z,x:Z.x,y:Z.y,pts:new Map(pts)}});
  st.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId)||!src)return;pts.set(e.pointerId,rel(e));
    const a=[...pts.values()],b=[...start.pts.values()];
    if(a.length>=2&&b.length>=2){const d0=Math.hypot(b[0][0]-b[1][0],b[0][1]-b[1][1])||.01,d1=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);
      const m0=[(b[0][0]+b[1][0])/2,(b[0][1]+b[1][1])/2],m1=[(a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2];
      const z=start.z*d1/d0,fx=start.x+m0[0]/start.z,fy=start.y+m0[1]/start.z;Z.z=z;clampZoom();Z.x=fx-m1[0]/Z.z;Z.y=fy-m1[1]/Z.z}
    else if(a.length===1&&b.length>=1&&Z.z>1&&!brush.mode){Z.x=start.x-(a[0][0]-b[0][0])/Z.z;Z.y=start.y-(a[0][1]-b[0][1])/Z.z}
    clampZoom();updZoomLabel();redraw()});
  let downAt=null;st.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;if(pts.size===0)downAt={t:Date.now(),p:rel(e)};else downAt=null},true);
  const up=e=>{const p=pts.get(e.pointerId);pts.delete(e.pointerId);
    if(tapMode&&downAt&&p&&pts.size===0&&Date.now()-downAt.t<400&&Math.hypot(p[0]-downAt.p[0],p[1]-downAt.p[1])<.02&&p[0]>=0&&p[0]<=1&&p[1]>=0&&p[1]<=1)onMaskTap(p[0],p[1]);downAt=null;
    start={z:Z.z,x:Z.x,y:Z.y,pts:new Map(pts)}};
  st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);
  st.addEventListener('wheel',e=>{if(!src)return;e.preventDefault();const p=rel(e),fx=Z.x+p[0]/Z.z,fy=Z.y+p[1]/Z.z;Z.z*=e.deltaY<0?1.15:1/1.15;clampZoom();Z.x=fx-p[0]/Z.z;Z.y=fy-p[1]/Z.z;clampZoom();updZoomLabel();redraw()},{passive:false})}
function zoomToggle(p){if(!src)return;p=p||[.5,.5];const one=G.cs[0]/cv.width;
  if(Z.z>1.01){Z.z=1;Z.x=Z.y=0}else{const fx=p[0],fy=p[1];Z.z=Math.max(2,one);Z.x=fx-p[0]/Z.z;Z.y=fy-p[1]/Z.z}
  clampZoom();updZoomLabel();redraw()}
$('zoomI').onclick=()=>zoomToggle([.5,.5]);
const hold=$('hold');
hold.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();orig=true;redraw()});
['pointerup','pointercancel','pointerleave'].forEach(t=>hold.addEventListener(t,()=>{orig=false;redraw()}));

/* ================= curseurs ================= */
const SLD={
 slLight:[['exp','Exposition',-3,3,.05],['con','Contraste',-1,1,.02],['hi','Hautes lum.',-1,1,.02],['sh','Ombres',-1,1,.02],['wh','Blancs',-1,1,.02],['bl','Noirs',-1,1,.02]],
 slColor:[['temp','Température',-1,1,.02],['tint','Teinte',-1,1,.02],['vib','Vibrance',-1,1,.02],['sat','Saturation',-1,1,.02]],
 slSkin:[['skinU','Uniformité',0,1,.02],['skinH','Teinte peau',-1,1,.02]],
 slGrade:[['ws','Lum. ombres',-1,1,.02],['wm','Lum. moyens',-1,1,.02],['wh2','Lum. hautes',-1,1,.02],['wg','Lum. globale',-1,1,.02],['blend','Mélange',0,1,.02],['bal','Équilibre',-1,1,.02]],
 slFx:[['tex','Texture',-1,1,.02],['cla','Clarté',-1,1,.02],['deh','Correction voile',-1,1,.02],['vig','Vignette',0,1,.02]],
 slFilm:[['grain','Grain',0,1,.02],['hal','Halation',0,1,.02],['bloom','Bloom',0,1,.02]],
 slDetail:[['sharp','Netteté',0,1,.02],['nr','Réduction bruit',0,1,.02]],
 slGeo:[['ang','Redresser',-20,20,.1]],
 slSky:[['gpos','Position',0,1,.01],['gfeat','Fondu',.01,.6,.01],['gexp','Exposition',-2,2,.05],['gtemp','Température',-1,1,.02],['gsat','Saturation',-1,1,.02]]
};
const GEO=new Set(['ang']);
const fmt=(k,v)=>k==='exp'||k==='gexp'?(v>0?'+':'')+v.toFixed(1):k==='ang'?v.toFixed(1)+'°':k==='gpos'||k==='gfeat'||k==='blend'?Math.round(v*100)+'':Math.round(v*100)+'';
for(const[box,list] of Object.entries(SLD)){const el=$(box);
  for(const[k,label,mn,mx,st] of list){const r=document.createElement('div');r.className='row';
    r.innerHTML=`<label for="s_${k}">${label}</label><input type="range" id="s_${k}" min="${mn}" max="${mx}" step="${st}"><output id="o_${k}"></output>`;el.append(r);
    const inp=r.querySelector('input');
    inp.oninput=()=>{E.v[k]=+inp.value;$('o_'+k).textContent=fmt(k,E.v[k]);if(GEO.has(k))geomChanged();else redraw()};
    inp.onchange=commit;
    r.querySelector('label').onclick=()=>{E.v[k]=DEFV[k];syncSliders();if(GEO.has(k))geomChanged();else redraw();commit()}}}
function syncSliders(){for(const list of Object.values(SLD))for(const[k] of list){$('s_'+k).value=E.v[k];$('o_'+k).textContent=fmt(k,E.v[k])}}

/* mélangeur TSL */
let hslSel=0;
{const ch=$('hslChips');HSLN.forEach((n,i)=>{const b=document.createElement('button');b.className='sw'+(i?'':' on');b.style.background=HSLC[i];b.title=n;b.onclick=()=>{hslSel=i;ch.querySelectorAll('button').forEach((x,j)=>x.classList.toggle('on',j===i));syncHsl()};ch.append(b)});
  const box=$('slHsl');[['Teinte',0],['Saturation',1],['Luminance',2]].forEach(([lab,j])=>{const r=document.createElement('div');r.className='row';
    r.innerHTML=`<label>${lab}</label><input type="range" min="-1" max="1" step="0.02"><output></output>`;box.append(r);const inp=r.querySelector('input'),out=r.querySelector('output');
    inp.oninput=()=>{E.hsl[hslSel][j]=+inp.value;out.textContent=Math.round(inp.value*100);redraw()};inp.onchange=commit;
    r.querySelector('label').onclick=()=>{E.hsl[hslSel][j]=0;syncHsl();redraw();commit()}})}
function syncHsl(){const rows=$('slHsl').querySelectorAll('.row');rows.forEach((r,j)=>{const v=E.hsl[hslSel][j];r.querySelector('input').value=v;r.querySelector('output').textContent=Math.round(v*100);r.querySelector('label').textContent=HSLN[hslSel]+' · '+['teinte','saturation','luminance'][j]})}

/* roues chromatiques (ombres, tons moyens, hautes lumières, global) */
const WHN=[['s','Ombres'],['m','Tons moyens'],['h','Hautes lumières'],['g','Global']];
const wheelCanvases={};
{const box=$('wheels');for(const[k,lab] of WHN){const d=document.createElement('div');d.className='wh';const c=document.createElement('canvas');c.width=224;c.height=224;d.append(c);
  const s=document.createElement('span');s.textContent=lab;d.append(s);box.append(d);wheelCanvases[k]=c;
  const set=e=>{const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*2-1,y=(e.clientY-r.top)/r.height*2-1;let a=Math.min(1,Math.hypot(x,y)/.88);
    const h=(Math.atan2(-y,x)/DEG+360)%360;E.wheels[k]=[h,a<.04?0:a];drawWheel(k);redraw()};
  c.addEventListener('pointerdown',e=>{c.setPointerCapture(e.pointerId);set(e)});c.addEventListener('pointermove',e=>{if(e.buttons||e.pressure)set(e)});c.addEventListener('pointerup',commit);
  c.addEventListener('dblclick',()=>{E.wheels[k]=[E.wheels[k][0],0];drawWheel(k);redraw();commit()})}}
let wheelBg=null;
function drawWheel(k){const c=wheelCanvases[k],x=c.getContext('2d'),R=112;
  if(!wheelBg){wheelBg=x.createImageData(224,224);for(let j=0;j<224;j++)for(let i=0;i<224;i++){const dx=(i-R)/R/.88,dy=(j-R)/R/.88,r=Math.hypot(dx,dy),o=(j*224+i)*4;
      if(r>1){wheelBg.data[o+3]=0;continue}const h=(Math.atan2(-dy,dx)/DEG+360)%360,c3=hsv2rgb(h,r*.75,.62);wheelBg.data[o]=c3[0]*255;wheelBg.data[o+1]=c3[1]*255;wheelBg.data[o+2]=c3[2]*255;wheelBg.data[o+3]=255}}
  x.putImageData(wheelBg,0,0);x.strokeStyle='#ffffff40';x.lineWidth=2;x.beginPath();x.arc(R,R,R*.88,0,7);x.stroke();x.beginPath();x.moveTo(R-8,R);x.lineTo(R+8,R);x.moveTo(R,R-8);x.lineTo(R,R+8);x.stroke();
  const[h,a]=E.wheels[k],px=R+Math.cos(h*DEG)*a*R*.88,py=R-Math.sin(h*DEG)*a*R*.88;x.fillStyle='#fff';x.strokeStyle='#000';x.lineWidth=3;x.beginPath();x.arc(px,py,11,0,7);x.fill();x.stroke()}

/* éditeur de courbes */
let curCh='m';
{const ch=$('curveCh');[['m','Luminance'],['r','Rouge'],['g','Vert'],['b','Bleu']].forEach(([k,l],i)=>{const b=document.createElement('button');b.textContent=l;if(!i)b.className='on';b.onclick=()=>{curCh=k;ch.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));drawCurve()};ch.append(b)});
  const c=$('curve');let drag=-1,lastT=0;
  const pos=e=>{const r=c.getBoundingClientRect();return[clamp((e.clientX-r.left)/r.width,0,1),clamp(1-(e.clientY-r.top)/r.height,0,1)]};
  c.addEventListener('pointerdown',e=>{c.setPointerCapture(e.pointerId);const p=pos(e),pts=E.curve[curCh];let best=-1,bd=.06;
    pts.forEach((q,i)=>{const d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(d<bd){bd=d;best=i}});
    const now=Date.now();if(best>=0&&now-lastT<300&&best>0&&best<pts.length-1){pts.splice(best,1);drag=-1;bakeCurve();drawCurve();redraw();commit();return}lastT=now;
    if(best<0){pts.push(p);pts.sort((a,b)=>a[0]-b[0]);best=pts.indexOf(p)}drag=best;bakeCurve();drawCurve();redraw()});
  c.addEventListener('pointermove',e=>{if(drag<0)return;const p=pos(e),pts=E.curve[curCh];
    const lo=drag>0?pts[drag-1][0]+.01:0,hi=drag<pts.length-1?pts[drag+1][0]-.01:1;pts[drag]=[drag===0?Math.min(p[0],hi):drag===pts.length-1?Math.max(p[0],lo):clamp(p[0],lo,hi),p[1]];bakeCurve();drawCurve();redraw()});
  c.addEventListener('pointerup',()=>{if(drag>=0)commit();drag=-1})}
function drawCurve(){const c=$('curve'),x=c.getContext('2d'),S=600;x.clearRect(0,0,S,S);x.strokeStyle='#ffffff18';x.lineWidth=2;
  for(let i=1;i<4;i++){x.beginPath();x.moveTo(i*S/4,0);x.lineTo(i*S/4,S);x.moveTo(0,i*S/4);x.lineTo(S,i*S/4);x.stroke()}
  x.beginPath();x.moveTo(0,S);x.lineTo(S,0);x.stroke();
  const col={m:'#ecebe7',r:'#ff5a4f',g:'#4cd964',b:'#4a8cff'};
  for(const k of['m','r','g','b']){if(k!==curCh&&isFlat(E.curve[k]))continue;const t=curveTable(E.curve[k]);x.strokeStyle=k===curCh?col[k]:col[k]+'55';x.lineWidth=k===curCh?4:2;x.beginPath();
    for(let i=0;i<256;i++){const px=i/255*S,py=(1-t[i])*S;i?x.lineTo(px,py):x.moveTo(px,py)}x.stroke()}
  x.fillStyle=col[curCh];for(const p of E.curve[curCh]){x.beginPath();x.arc(p[0]*S,(1-p[1])*S,12,0,7);x.fill()}}
$('bCurveReset').onclick=()=>{E.curve[curCh]=flatCurve();bakeCurve();drawCurve();redraw();commit()};

/* format et géométrie */
{const ch=$('aspChips');[['free','Libre'],['orig','Original'],['1:1','1:1'],['4:5','4:5'],['3:2','3:2'],['16:9','16:9'],['2.39','2,39:1']].forEach(([k,l])=>{const b=document.createElement('button');b.textContent=l;b.dataset.k=k;b.onclick=()=>{E.asp=k;syncAsp();fitCropToRatio();geomChanged();commit()};ch.append(b)})}
function syncAsp(){$('aspChips').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.k===E.asp));$('bOrient').textContent=E.port?'Portrait ⇅':'Paysage ⇄';$('bOrient').disabled=E.asp==='free'||E.asp==='orig'||E.asp==='1:1'}
$('bOrient').onclick=()=>{E.port=!E.port;syncAsp();fitCropToRatio();geomChanged();commit()};
$('bRot90').onclick=()=>{E.r90=(E.r90+1)%4;const c=E.crop;E.crop={x:1-c.y-c.h,y:c.x,w:c.h,h:c.w};fitCropToRatio();Z.z=1;Z.x=Z.y=0;geomChanged();commit()};
$('bLevel').onclick=()=>{if(!src)return;const a=detectHorizon();if(a===null){toast('Pas de ligne d\'horizon nette détectée');return}E.v.ang=+a.toFixed(1);syncSliders();geomChanged();commit();toast('Horizon redressé de '+a.toFixed(1)+'°')};
function detectHorizon(){
  const s=srcCanvasForAnalysis();if(!s)return null;const sw=s.videoWidth||s.width,shh=s.videoHeight||s.height;const w=ana.width=Math.round(320*Math.min(1,sw/shh)),h=ana.height=Math.round(320*Math.min(1,shh/sw));
  actx.drawImage(s,0,0,w,h);const d=actx.getImageData(0,0,w,h).data,gy=new Float32Array(w*h);for(let i=0;i<w*h;i++)gy[i]=luma(d[i*4],d[i*4+1],d[i*4+2]);
  const bins=new Float64Array(161);let tot=0;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;
    const gx=(gy[i-w+1]+2*gy[i+1]+gy[i+w+1])-(gy[i-w-1]+2*gy[i-1]+gy[i+w-1]),gyy=(gy[i+w-1]+2*gy[i+w]+gy[i+w+1])-(gy[i-w-1]+2*gy[i-w]+gy[i-w+1]);
    const m=gx*gx+gyy*gyy;if(m<4000)continue;
    let th;if(Math.abs(gyy)>Math.abs(gx)){th=Math.atan2(-gx,gyy)/DEG;if(th>90)th-=180;if(th<-90)th+=180}else{th=Math.atan2(gyy,gx)/DEG;if(th>90)th-=180;if(th<-90)th+=180}
    if(Math.abs(th)>20)continue;bins[Math.round((th+20)*4)]+=m;tot+=m}
  if(!tot)return null;let best=0,bv=-1;for(let i=2;i<159;i++){const v=bins[i-2]+2*bins[i-1]+3*bins[i]+2*bins[i+1]+bins[i+2];if(v>bv){bv=v;best=i}}
  const a=best/4-20;return Math.abs(a)<.15?0:a}

/* ================= analyse, vignettes, suggestions ================= */
const ana=document.createElement('canvas'),actx=ana.getContext('2d',{willReadFrequently:true});
function analyse(s,w,h){const k=256/Math.max(w,h);ana.width=Math.max(1,Math.round(w*k));ana.height=Math.max(1,Math.round(h*k));actx.drawImage(s,0,0,ana.width,ana.height);return actx.getImageData(0,0,ana.width,ana.height).data}
const TW=184,TH=124,thumb=document.createElement('canvas');thumb.width=TW;thumb.height=TH;const tctx=thumb.getContext('2d',{willReadFrequently:true});
let thumbData=null,autoVals=null;
function srcCanvasForAnalysis(){return src?(src.kind==='vid'?vid:(photo.linear?photo.preview:photo.canvas)):null}
let srcStatsRaw=null;
function detectLog(d){if(!d)return false;const ys=[];let C=0,n=0;for(let i=0;i<d.length;i+=16){const r=d[i]/255,g=d[i+1]/255,b=d[i+2]/255;ys.push(luma(r,g,b));C+=Math.max(r,g,b)-Math.min(r,g,b);n++}
  ys.sort((a,b)=>a-b);const p1=ys[Math.floor(ys.length*.01)],p99=ys[Math.floor(ys.length*.99)];return p1>.09&&C/n<.07&&p99<.93}
function onNewSource(){const s=srcCanvasForAnalysis(),w=s.videoWidth||s.width,h=s.videoHeight||s.height;
  const d=analyse(s,w,h);srcStatsRaw=d;srcStats=stats(d,false);clearRefLuts();
  const k=Math.max(TW/w,TH/h);tctx.drawImage(s,(TW-w*k)/2,(TH-h*k)/2,w*k,h*k);thumbData=tctx.getImageData(0,0,TW,TH);
  renderLooks();suggest(d);const lk=curLook();if(lk&&lk.ref)uploadLut(lutFor(lk))}
function suggest(d){let R=0,Gg=0,B=0,Y=0,C=0,n=0;for(let i=0;i<d.length;i+=16){const r=d[i]/255,g=d[i+1]/255,b=d[i+2]/255;R+=r;Gg+=g;B+=b;Y+=luma(r,g,b);C+=Math.max(r,g,b)-Math.min(r,g,b);n++}
  R/=n;Gg/=n;B/=n;Y/=n;C/=n;let ids;
  if(Y<0.22)ids=['cyberpunk','cinestill','br2049'];else if(R-B>0.08&&C>0.08)ids=['dune','gold','br2049'];else if(B>R+0.04&&B>=Gg-0.02)ids=['blockbuster','madmax','vision3'];
  else if(Gg>R+0.02&&Gg>B)ids=['amelie','pro400h','revenant'];else if(C<0.07)ids=['gladiator','eterna','revenant'];else ids=['vision3','portra','blockbuster'];
  const box=$('sugg');box.innerHTML='';const t=document.createElement('span');t.textContent='Suggéré :';box.append(t);
  for(const id of ids){const lk=LOOKS.find(l=>l.id===id);const b=document.createElement('button');b.textContent=lk.name;b.onclick=()=>{setLook(id);scrollToLook(id)};box.append(b)}
  autoVals={R,G:Gg,B,d}}
const scrollToLook=id=>{const e=document.querySelector('.lk[data-id="'+id+'"]');e&&e.scrollIntoView({behavior:'smooth',inline:'center',block:'nearest'})};
/* Auto : mesure le rendu réel (profil compris) et règle exposition, balance, plage, contraste, couleur, clarté, voile */
function measureRender(){const W=160,H=Math.max(2,Math.round(W*G.cs[1]/G.cs[0])),ys=[];let R=0,Gg=0,B=0,nw=0,C=0,dc=0,n=0,hot=0;
  renderTiles(W,H,false,(x,y,tw,th,b)=>{for(let i=0;i<tw*th*4;i+=4){const r=b[i]/255,g=b[i+1]/255,bb=b[i+2]/255,yy=luma(r,g,b2(bb));ys.push(yy);
    const ch=Math.max(r,g,bb)-Math.min(r,g,bb);C+=ch;dc+=Math.min(r,g,bb);n++;if(yy>.96)hot++;
    if(yy>.15&&yy<.85&&ch<.1){R+=s2l(r);Gg+=s2l(g);B+=s2l(bb);nw++}}});drawPreview();
  ys.sort((a,b)=>a-b);const q=p=>ys[Math.floor(p*(ys.length-1))];let m=0;for(const y of ys)m+=y;m/=ys.length;let v=0;for(const y of ys)v+=(y-m)*(y-m);
  return{q,med:q(.5),sd:Math.sqrt(v/ys.length),ch:C/n,dc:dc/n,hot:hot/n,R:R/(nw||1),G:Gg/(nw||1),B:B/(nw||1),nw}}
const b2=x=>x;
let autoUndo=null;
function setAutoBtn(on){for(const id of['bAuto','bAutoV'])$(id).textContent=on?'Auto ✓':'Auto'}
function auto(){if(!src){toast('Ouvre d\'abord une image');return}
  if(autoUndo&&autoUndo.src===src){Object.assign(E.v,autoUndo.v);autoUndo=null;setAutoBtn(false);syncSliders();redraw();commit();toast('Correction auto retirée');return}
  autoUndo={src,v:{...E.v}};
  const v=E.v,mix=E.mix;E.mix=0;for(const k of['exp','con','hi','sh','wh','bl','temp','tint','vib','sat','tex','cla','deh','sharp'])v[k]=0;
  const isV=src.kind==='vid';
  let m=measureRender();
  const fixExp=t=>{for(let it=0;it<3;it++){m=measureRender();let d=Math.log2(s2l(t)/Math.max(s2l(Math.max(m.med,.01)),1e-4));if(d<0)d=Math.max(d*.6,m.hot>.15?-.8:-.3);if(Math.abs(d)<.04)break;v.exp=+clamp(v.exp+d*.8,isV||src.linear?-1:(m.hot>.1?-.2:0),2.5).toFixed(2)}};
  fixExp(isV?.42:.46);
  if(isV&&m.nw>200){const rb=m.B/Math.max(m.R,1e-4);v.temp=+clamp((rb-1)/(.22*(rb+1))*.5,-.25,.25).toFixed(2);
    const gt=1-(m.R+m.B)/2/Math.max(m.G,1e-4);v.tint=+clamp(gt/.12*.4,-.2,.2).toFixed(2)}
  m=measureRender();const p0=m.q(.005),p1=m.q(.995);
  const bT=isV?.045:.01,wT=isV?.95:.985;if(p0>bT+.015)v.bl=+clamp(-(p0-bT)/.08,-.6,0).toFixed(2);
  const lo=-v.bl*.08,hi=lo+(p1-lo)/wT;v.wh=+clamp((1-hi)/.15*.7,-.3,.5).toFixed(2);
  if(m.hot>.02)v.hi=-.45;else v.hi=isV?-.3:-.15;if(m.q(.1)<.09)v.sh=.35;else v.sh=.12;
  m=measureRender();
  v.con=+clamp((.24-m.sd)*3,-.2,isV?.2:.45).toFixed(2);if(isV)v.sh=Math.max(v.sh,.25);
  v.vib=+clamp((.18-m.ch)*5,.1,isV?.45:.7).toFixed(2);v.sat=m.ch<.07?.1:0;
  v.cla=.2;v.tex=isV?.1:.15;v.sharp=isV?.15:.25;v.deh=isV?.12:(m.q(.01)>.06?.15:0);
  fixExp(isV?.43:.46);E.mix=mix;
  const bad=!(m.nw>=0)||!isFinite(m.med)||m.med<.01||m.q(.995)<.02;
  if(bad){Object.assign(v,autoUndo.v);autoUndo=null;toast('Analyse impossible sur cet appareil : image laissée telle quelle');syncSliders();redraw();return}
  if(!isV&&!src.linear){// photo déjà développée (JPEG, iPhone…) : correction douce, sans accentuer le bruit
    const lim={exp:[-.3,.5],con:[-.1,.15],hi:[-.3,0],sh:[0,.2],wh:[-.15,.2],bl:[-.25,0],vib:[0,.25],sat:[0,0],tex:[0,0],cla:[0,.05],deh:[0,0],sharp:[0,.08],temp:[0,0],tint:[0,0]};
    for(const[k,[a,b]] of Object.entries(lim))v[k]=+clamp(v[k],a,b).toFixed(2);
    if(faces.length){v.con=Math.min(v.con,.05);v.cla=0;v.sharp=0}}
  setAutoBtn(true);syncSliders();redraw();commit();toast('Correction auto appliquée — touche encore « Auto ✓ » pour la retirer',4000)}
function Y_hazy(d){let mn=0,n=0;for(let i=0;i<d.length;i+=32){mn+=Math.min(d[i],d[i+1],d[i+2])/255;n++}return mn/n>0.32}
$('bAuto').onclick=auto;$('bAutoV').onclick=auto;

/* profil de rendu : chips dans l'onglet Lumière */
function syncProf(){const b=$('profChips');if(!b)return;b.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.p===(E.prof||'none')))}
{const b=$('profChips');for(const[k,p] of Object.entries(PROF)){const x=document.createElement('button');x.textContent=p.n;x.dataset.p=k;
  x.onclick=()=>{E.prof=k;if(src&&src.kind==='vid')vProfSet=true;syncProf();redraw();commit()};b.append(x)}}
/* ================= looks : vignettes, catégories ================= */
let lookCat='all';
{const ch=$('lookCats');[['all','Tous'],['cine','Cinéma'],['film','Pellicules'],['mine','Mes looks']].forEach(([k,l])=>{const b=document.createElement('button');b.textContent=l;b.dataset.k=k;if(k==='all')b.className='on';b.onclick=()=>{lookCat=k;ch.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));renderLooks()};ch.append(b)})}
const curLook=()=>allLooks().find(l=>l.id===E.look);
function renderLooks(){const box=$('looks'),sc=box.scrollLeft;box.innerHTML='';
  const list=[...allLooks().filter(l=>lookCat==='all'||(lookCat==='mine'?(l.ref||l.cube):l.cat===lookCat)||l.id==='none'),...(lookCat==='all'||lookCat==='mine'?presets.map(p=>({id:'preset_'+p.id,name:p.name,preset:p})):[])];
  for(const lk of list){const b=document.createElement('button');b.className='lk'+(lk.id===E.look?' on':'');b.dataset.id=lk.id;
    const c=document.createElement('canvas');c.width=TW;c.height=TH;b.append(c);
    const n=document.createElement('span');n.textContent=lk.name;const s=document.createElement('small');s.textContent=lk.preset?'préréglage':lk.ref?'mesuré sur le film':lk.cube?'LUT importée':lk.sub;b.append(n,s);
    if(lk.ref||lk.cube||lk.preset){const x=document.createElement('button');x.className='del';x.textContent='×';x.onclick=e=>{e.stopPropagation();
      if(lk.preset){presets=presets.filter(p=>'preset_'+p.id!==lk.id);store('sc_presets',presets)}else{custom=custom.filter(k=>k.id!==lk.id);store('sc_looks',custom);lutCache.delete(lk.id);if(E.look===lk.id)setLook('none')}renderLooks()};b.append(x)}
    b.onclick=()=>lk.preset?applyPreset(lk.preset):setLook(lk.id);box.append(b);
    const cx=c.getContext('2d'),lut=lk.preset?(allLooks().find(l=>l.id===lk.preset.e.look)||null):lk;const L=lut&&lut.id!=='none'?lutFor(lut):null;
    if(thumbData){const out=cx.createImageData(TW,TH),sd=thumbData.data,o=out.data;
      for(let i=0;i<sd.length;i+=4){if(L){const v=sampleLUT(L.f,sd[i]/255,sd[i+1]/255,sd[i+2]/255);o[i]=v[0]*255;o[i+1]=v[1]*255;o[i+2]=v[2]*255}else{o[i]=sd[i];o[i+1]=sd[i+1];o[i+2]=sd[i+2]}o[i+3]=255}cx.putImageData(out,0,0)}
    else{for(let y=0;y<TH;y+=4)for(let x=0;x<TW;x+=4){const t=x/TW,u=y/TH;let r=.25+.6*t*(1-u*.3),g=.2+.55*t+.08*(1-u),bb=.3+.45*t*u+.15*(1-t);
      if(L){const v=sampleLUT(L.f,clamp(r,0,1),clamp(g,0,1),clamp(bb,0,1));r=v[0];g=v[1];bb=v[2]}cx.fillStyle=`rgb(${clamp(r,0,1)*255|0},${clamp(g,0,1)*255|0},${clamp(bb,0,1)*255|0})`;cx.fillRect(x,y,4,4)}}}
  box.scrollLeft=sc}
function onLookChanged(applyFx){const lk=curLook();if(lk&&lk.id!=='none')uploadLut(lutFor(lk));
  if(applyFx&&lk&&lk.fx){for(const[k,v] of Object.entries(lk.fx))if(!E.v[k])E.v[k]=v;syncSliders()}
  document.querySelectorAll('.lk').forEach(e=>e.classList.toggle('on',e.dataset.id===E.look))}
function setLook(id){E.look=id;onLookChanged(true);redraw();commit()}
$('s_mix').oninput=e=>{E.mix=+e.target.value;$('o_mix').textContent=Math.round(E.mix*100);redraw()};$('s_mix').onchange=commit;
$('cSkin').onchange=e=>{E.skinProt=e.target.checked;redraw();commit()};
$('cBox').onchange=e=>{E.box=e.target.checked;redraw();commit()};
$('cShowMask').onchange=e=>{showMask=e.target.checked;redraw()};
const maskShowIdx=()=>({sky:1,sub:2,bg:3,grad:4})[maskSel]||0;
$('sGrainSize').onchange=e=>{E.gsize=+e.target.value;redraw();commit()};
function applyEToUI(){if(!E.m)E.m=defM();if(!E.prof)E.prof="none";if(!E.b)E.b={...BDEF};syncProf();syncBeauty();if(src&&src.kind==="img")applyBeauty();syncMask();syncSliders();syncHsl();syncAsp();for(const[k] of WHN)drawWheel(k);drawCurve();
  $('s_mix').value=E.mix;$('o_mix').textContent=Math.round(E.mix*100);$('cSkin').checked=E.skinProt;$('cBox').checked=E.box;$('sGrainSize').value=String(E.gsize||1)}

/* mesurer un film, importer une LUT, préréglages, copier/coller */
$('bMeasure').onclick=()=>{$('measure').classList.add('on');$('presetBox').classList.remove('on');$('mName').focus()};
$('mCancel').onclick=()=>$('measure').classList.remove('on');
$('fRef').onchange=async e=>{const fs=[...e.target.files];e.target.value='';if(!fs.length)return;
  const name=($('mName').value||'').trim()||'Film '+(custom.length+1);toast('Mesure de '+fs.length+' capture(s)…');
  const parts=[];for(const f of fs){try{const b=await createImageBitmap(f);parts.push(analyse(b,b.width,b.height));b.close()}catch(err){}}
  if(!parts.length){toast('Aucune capture lisible');return}
  const all=new Uint8ClampedArray(parts.reduce((s,p)=>s+p.length,0));let o=0;for(const p of parts){all.set(p,o);o+=p.length}
  const lk={id:'ref_'+Date.now(),name,ref:stats(all,true)};custom.push(lk);store('sc_looks',custom);
  $('measure').classList.remove('on');$('mName').value='';renderLooks();setLook(lk.id);scrollToLook(lk.id);toast('Look « '+name+' » créé à partir de '+parts.length+' capture(s)',3500)};
$('fCube').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const cube=parseCube(await f.text());const lk={id:'cube_'+Date.now(),name:f.name.replace(/\.cube$/i,''),cube};custom.push(lk);if(!store('sc_looks',custom)){custom.pop();return}
    renderLooks();setLook(lk.id);scrollToLook(lk.id);toast('LUT « '+lk.name+' » importée',3000)}catch(err){toast('Fichier .cube illisible',3500)}};
$('bPreset').onclick=()=>{$('presetBox').classList.add('on');$('measure').classList.remove('on');$('pName').focus()};
$('pCancel').onclick=()=>$('presetBox').classList.remove('on');
$('pSave').onclick=()=>{const name=($('pName').value||'').trim()||'Préréglage '+(presets.length+1);const e=clone(E);delete e.asp;delete e.r90;e.v.ang=0;delete e.crop;
  presets.push({id:Date.now(),name,e});store('sc_presets',presets);$('presetBox').classList.remove('on');$('pName').value='';renderLooks();toast('Préréglage « '+name+' » enregistré')};
function applyPreset(p){const keep={asp:E.asp,r90:E.r90,ang:E.v.ang,crop:E.crop,prof:E.prof};E=Object.assign(defE(),clone(p.e));E.asp=keep.asp;E.r90=keep.r90;E.v.ang=keep.ang;E.crop=keep.crop;E.prof=keep.prof;
  applyEToUI();onLookChanged(false);bakeCurve();geomChanged();commit();toast('Préréglage « '+p.name+' » appliqué')}
let clip=null;
$('bCopy').onclick=()=>{clip=clone(E);toast('Réglages copiés')};
$('bPaste').onclick=()=>{if(!clip){toast('Rien à coller');return}applyPreset({name:'collé',e:clip})};

/* ================= photo : JPEG, RAW (LibRaw), aperçu intégré ================= */
let LibRawMod=null;
/* fiche détaillée : définition, poids, boîtier, objectif, réglages de prise de vue */
function rawMeta(m){if(!m)return{};const k=m.k||1,w=(m.flip>=5?m.height:m.width)*k,h=(m.flip>=5?m.width:m.height)*k;
  return{w,h,make:m.camera_make,model:m.camera_model,iso:m.iso_speed,exp:m.shutter,f:m.aperture,fl:m.focal_len,date:m.timestamp?new Date(m.timestamp):null,lens:m.lens&&m.lens.Lens||''}}
async function readExif(file){try{const b=new DataView(await file.slice(0,262144).arrayBuffer());if(b.getUint16(0)!==0xFFD8)return{};let o=2;
    while(o<b.byteLength-4){const mk=b.getUint16(o),len=b.getUint16(o+2);if(mk===0xFFE1&&b.getUint32(o+4)===0x45786966)return parseTiff(b,o+10);if((mk&0xFF00)!==0xFF00)break;o+=2+len}}catch(e){}return{}}
function parseTiff(b,t){const le=b.getUint16(t)===0x4949,u16=o=>b.getUint16(o,le),u32=o=>b.getUint32(o,le),out={};
  const str=(o,n)=>{let s='';for(let i=0;i<n;i++){const c=b.getUint8(o+i);if(!c)break;s+=String.fromCharCode(c)}return s.trim()};
  const rat=o=>u32(o)/(u32(o+4)||1);
  const ifd=(off,cb)=>{const n=u16(t+off);for(let i=0;i<n;i++){const e=t+off+2+i*12,tag=u16(e),ty=u16(e+2),cnt=u32(e+4),vo=cnt*([0,1,1,2,4,8,1,1,2,4,8,4,8][ty]||1)>4?t+u32(e+8):e+8;cb(tag,ty,cnt,vo)}};
  let exifOff=0;ifd(u32(t+4),(tag,ty,cnt,vo)=>{if(tag===0x10F)out.make=str(vo,cnt);else if(tag===0x110)out.model=str(vo,cnt);else if(tag===0x8769)exifOff=u32(vo)});
  if(exifOff)ifd(exifOff,(tag,ty,cnt,vo)=>{if(tag===0x829A)out.exp=rat(vo);else if(tag===0x829D)out.f=rat(vo);else if(tag===0x8827)out.iso=u16(vo);else if(tag===0x920A)out.fl=rat(vo);
    else if(tag===0xA434)out.lens=str(vo,cnt);else if(tag===0x9003){const d=str(vo,cnt).match(/(\d+):(\d+):(\d+) (\d+):(\d+)/);if(d)out.date=new Date(+d[1],d[2]-1,+d[3],+d[4],+d[5])}
    else if(tag===0xA002)out.pw=ty===3?u16(vo):u32(vo);else if(tag===0xA003)out.ph=ty===3?u16(vo):u32(vo)});
  return out}
function photoDetails(){if(!photo)return null;const m=photo.meta||{},rows=[];
  const W=m.w||(photo.linear?photo.w*2:photo.canvas.width),H=m.h||(photo.linear?photo.h*2:photo.canvas.height),mp=W*H/1e6;
  const fmt=photo.linear?'RAW '+((photo.file.name.split('.').pop()||'').toUpperCase())+' · 16 bits':photo.embedded?'Aperçu JPEG intégré au RAW':((photo.file.type||'').split('/')[1]||'image').toUpperCase()+' · 8 bits';
  rows.push(['Fichier',photo.file.name],['Format',fmt],['Définition',W+' × '+H+' px · '+mp.toFixed(1).replace('.',',')+' Mpx'+(mp<3?' (réduite)':'')]);
  if(photo.file.size)rows.push(['Poids',(photo.file.size/1048576).toFixed(1).replace('.',',')+' Mo']);
  if(curLib&&curLib.it.folder)rows.push(['Album',curLib.it.folder]);
  if(m.make||m.model)rows.push(['Boîtier',[m.make,m.model].filter(Boolean).join(' ').replace(/^(NIKON CORPORATION|NIKON) NIKON/i,'Nikon')]);
  if(m.lens)rows.push(['Objectif',m.lens]);
  const sp=[];if(m.exp)sp.push(m.exp>=1?m.exp.toFixed(1).replace('.',',')+' s':'1/'+Math.round(1/m.exp)+' s');if(m.f)sp.push('f/'+(+m.f.toFixed(1)).toString().replace('.',','));if(m.iso)sp.push('ISO '+m.iso);if(m.fl)sp.push(Math.round(m.fl)+' mm');
  if(sp.length)rows.push(['Prise de vue',sp.join(' · ')]);
  if(m.date&&!isNaN(m.date))rows.push(['Date',m.date.toLocaleString('fr-FR',{dateStyle:'long',timeStyle:'short'})]);
  const cw=Math.round(E.crop.w*W),ch=Math.round(E.crop.h*H);rows.push(['Export',(photo.linear?'développement pleine définition, ':'')+(E.asp==='orig'&&E.crop.w>=.999&&E.crop.h>=.999?W+' × '+H:'recadré ≈ '+cw+' × '+ch)+' px']);
  if(photo.embedded)rows.push(['Attention','RAW non développé ici : retouche sur l\'aperçu JPEG intégré, plus petit']);
  return rows}
function showDetails(){const box=$('details');if(box.classList.contains('on')){box.classList.remove('on');return}
  let rows=null;if(src&&src.kind==='vid'&&sel>=0){const c=clips[sel];rows=[['Fichier',c.name],['Définition',vid.videoWidth+' × '+vid.videoHeight+' px'],['Durée',fmtT(c.dur)],['Profil',(PROF[E.prof]||PROF.none).n]]}else rows=photoDetails();
  if(!rows){toast('Ouvre d\'abord une photo');return}box.innerHTML='';for(const[k,v] of rows){const d=document.createElement('div');const a=document.createElement('b');a.textContent=k;const c=document.createElement('span');c.textContent=v;d.append(a,c);box.append(d)}
  box.classList.add('on')}
$('info').onclick=showDetails;$('details').onclick=()=>$('details').classList.remove('on');
async function decodeRaw(file,half){
  if(!LibRawMod)LibRawMod=(await import('./libraw/index.js')).default;
  const raw=new LibRawMod();
  try{await raw.open(new Uint8Array(await file.arrayBuffer()),{useCameraWb:true,outputBps:16,gamm:[1,1],noAutoBright:false,autoBrightThr:0.003,halfSize:!!half,userQual:half?0:3,highlight:2,outputColor:1});
    const img=await raw.imageData();if(!img||!img.width)throw new Error('raw');try{img.meta=await raw.metadata(false);img.meta.k=half?2:1}catch(e){}return img}
  finally{try{raw.dispose()}catch(e){}}}
let HALF_LUT=null;
function rawToTexture(img){if(!HALF_LUT){HALF_LUT=new Uint16Array(65536);for(let i=0;i<65536;i++)HALF_LUT[i]=toHalf(i/65535)}
  const n=img.width*img.height,s=img.data,cols=img.colors||3,is16=img.bits===16||s instanceof Uint16Array;
  const s16=is16&&!(s instanceof Uint16Array)?new Uint16Array(s.buffer,s.byteOffset,s.byteLength>>1):s;const out=new Uint16Array(n*4);
  for(let i=0,j=0,o=0;i<n;i++,j+=cols){out[o++]=HALF_LUT[is16?s16[j]:s[j]*257];out[o++]=HALF_LUT[is16?s16[j+1]:s[j+1]*257];out[o++]=HALF_LUT[is16?s16[j+2]:s[j+2]*257];out[o++]=0x3c00}
  return out}
function linPreviewCanvas(img){const w=img.width,h=img.height,k=Math.min(1,1024/Math.max(w,h)),pw=Math.max(1,Math.round(w*k)),ph=Math.max(1,Math.round(h*k));
  const c=document.createElement('canvas');c.width=pw;c.height=ph;const x=c.getContext('2d'),id=x.createImageData(pw,ph),cols=img.colors||3,s=img.data,is16=img.bits===16||s instanceof Uint16Array,s16=is16&&!(s instanceof Uint16Array)?new Uint16Array(s.buffer,s.byteOffset,s.byteLength>>1):s;
  for(let y=0;y<ph;y++)for(let xx=0;xx<pw;xx++){const j=(Math.floor(y/k)*w+Math.floor(xx/k))*cols,o=(y*pw+xx)*4;for(let ch=0;ch<3;ch++)id.data[o+ch]=l2s(clamp(is16?s16[j+ch]/65535:s[j+ch]/255,0,1))*255;id.data[o+3]=255}
  x.putImageData(id,0,0);return c}
async function decodeEmbedded(file){const buf=new Uint8Array(await file.arrayBuffer());const pos=[];
  for(let i=0;i<buf.length-3;i++)if(buf[i]===0xFF&&buf[i+1]===0xD8&&buf[i+2]===0xFF){pos.push(i);if(pos.length>12)break}
  let best=null;for(const p of pos){try{const b=await createImageBitmap(new Blob([buf.subarray(p)],{type:'image/jpeg'}));if(!best||b.width>best.width){if(best)best.close();best=b}else b.close()}catch(e){}}
  if(!best)throw new Error('nef');return best}
function bmpToCanvas(bmp){let w=bmp.width,h=bmp.height;const k=Math.min(1,MAXT/Math.max(w,h),window.StudioNative?1:Math.sqrt(16e6/(w*h)));w=Math.round(w*k);h=Math.round(h*k);
  const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(bmp,0,0,w,h);bmp.close&&bmp.close();return c}
const isRawName=n=>/\.(nef|nrw|dng|arw|cr2|cr3|raf|rw2|orf|pef)$/i.test(n);
function setPhotoTex(){if(!gl||!photo)return;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texOrig);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  if(photo.linear)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,photo.w,photo.h,0,gl.RGBA,gl.HALF_FLOAT,photo.pix);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,photo.canvas);
  mipmap(photo.linear);src={kind:'img',w:photo.linear?photo.w:photo.canvas.width,h:photo.linear?photo.h:photo.canvas.height,linear:photo.linear};origDim=[src.w,src.h,src.linear];applyBeauty()}
function showPhoto(fresh){if(fresh){autoUndo=null;setAutoBtn(false);faces=[];faceKey=null;bMaskOk=false;setTimeout(()=>{fltThumbs();if($('pBeauty').classList.contains('on'))detectFaces()},300)}setPhotoTex();if(fresh){E.port=src.h>src.w;syncAsp()}$('hint').style.display='none';Z.z=1;Z.x=Z.y=0;if(fresh){masks={};skyArr=subArr=null;MW=0;setTap(null);setBrush(null);detectSky(true)}else uploadMask();geomChanged();onNewSource();redraw()}
async function openPhoto(file){
  const name=file.name.replace(/\.[^.]+$/,'');
  const keepGeo=()=>{E.prof=photo&&photo.linear?'std':'none';E.asp='orig';E.r90=0;E.v.ang=0;E.crop={x:0,y:0,w:1,h:1};E.port=false;syncSliders();syncAsp();syncProf()};
  if(isRawName(file.name)){$('busy').classList.add('on');$('busy').textContent='Développement du RAW…';
    try{const img=await decodeRaw(file,true);photo={name,file,linear:true,w:img.width,h:img.height,pix:rawToTexture(img),preview:linPreviewCanvas(img),meta:rawMeta(img.meta)};keepGeo();showPhoto(true);
      $('info').textContent=file.name+' · RAW 16 bits';$('busy').classList.remove('on');resetHist();return}catch(e){console.warn('LibRaw',e)}
    try{const c=bmpToCanvas(await decodeEmbedded(file));photo={name,file,linear:false,canvas:c,embedded:true,meta:await readExif(file)};keepGeo();showPhoto(true);
      $('info').textContent=file.name+' · aperçu intégré';toast('Ce RAW n\'a pas pu être développé (format High Efficiency ?). Ouverture de son aperçu JPEG.',4500)}
    catch(e){toast('Impossible de lire ce fichier RAW',3500)}
    $('busy').classList.remove('on');resetHist();return}
  try{const c=bmpToCanvas(await createImageBitmap(file,{imageOrientation:'from-image'}));photo={name,file,linear:false,canvas:c,meta:await readExif(file)};keepGeo();showPhoto(true);$('info').textContent=file.name;resetHist()}
  catch(e){toast('Format non lu (essaie un JPEG)',3500)}}
$('fPhoto').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f){curLib=null;syncRate();openPhoto(f)}};

/* export photo : rendu par tuiles, JPEG max, PNG, TIFF 16 bits */
function tiff16(W,H){const off=140,ab=new ArrayBuffer(off+W*H*6),dv=new DataView(ab);
  dv.setUint16(0,0x4949,true);dv.setUint16(2,42,true);dv.setUint32(4,8,true);dv.setUint16(8,10,true);
  [[256,4,1,W],[257,4,1,H],[258,3,3,134],[259,3,1,1],[262,3,1,2],[273,4,1,off],[277,3,1,3],[278,4,1,H],[279,4,1,W*H*6],[284,3,1,1]].forEach((t,i)=>{const o=10+i*12;dv.setUint16(o,t[0],true);dv.setUint16(o+2,t[1],true);dv.setUint32(o+4,t[2],true);if(t[1]===3&&t[2]===1)dv.setUint16(o+8,t[3],true);else dv.setUint32(o+8,t[3],true)});
  dv.setUint32(130,0,true);dv.setUint16(134,16,true);dv.setUint16(136,16,true);dv.setUint16(138,16,true);return{ab,px:new Uint16Array(ab,off,W*H*3)}}
async function exportPhoto(fmt,quiet){
  if(!photo){toast('Ouvre d\'abord une photo');return}
  if(fmt==='tiff'&&!CBF){toast('TIFF 16 bits non pris en charge par ce téléphone');return}
  const ce=cropEdit;if(ce){noEdit=true;geomChanged()}
  $('busy').classList.add('on');$('busy').textContent='Préparation de l\'export…';await sleep(30);
  let restore=false,note='';const prevSrc=src,prevG=G;
  try{
    if(photo.linear){$('busy').textContent='Développement pleine définition…';
      try{const img=await decodeRaw(photo.file,false);if(Math.max(img.width,img.height)>MAXT)throw new Error('size');const pix=rawToTexture(img);
        gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texOrig);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,img.width,img.height,0,gl.RGBA,gl.HALF_FLOAT,pix);mipmap(true);origDim=[img.width,img.height,true];applyBeauty();
        const k=img.width/src.w;src={kind:'img',w:img.width,h:img.height,linear:true};G={cs:[G.cs[0]*k,G.cs[1]*k],off:[G.off[0]*k,G.off[1]*k],img:[img.width,img.height]};restore=true}
      catch(e){note=' (taille de l\'aperçu)'}}
    else if(photo.embedded)note=' (aperçu intégré au NEF)';
    const W=Math.round(G.cs[0]),H=Math.round(G.cs[1]);
    $('busy').textContent='Rendu '+W+'×'+H+'…';await sleep(30);seed=0;let blob,ext,mime;
    if(fmt==='tiff'){const t=tiff16(W,H),px=t.px;
      renderTiles(W,H,true,(x,y,tw,th,buf)=>{for(let r=0;r<th;r++){const so=(th-1-r)*tw*4,dst=((y+r)*W+x)*3;for(let c=0;c<tw;c++){const s=so+c*4,d=dst+c*3;px[d]=clamp(buf[s],0,1)*65535+.5|0;px[d+1]=clamp(buf[s+1],0,1)*65535+.5|0;px[d+2]=clamp(buf[s+2],0,1)*65535+.5|0}}});
      blob=new Blob([t.ab],{type:'image/tiff'});ext='tif';mime='image/tiff'}
    else{const c=document.createElement('canvas');c.width=W;c.height=H;const cx=c.getContext('2d');
      renderTiles(W,H,false,(x,y,tw,th,buf)=>{const id=cx.createImageData(tw,th);for(let r=0;r<th;r++)id.data.set(buf.subarray((th-1-r)*tw*4,(th-r)*tw*4),r*tw*4);cx.putImageData(id,x,y)});
      mime=fmt==='png'?'image/png':'image/jpeg';ext=fmt==='png'?'png':'jpg';blob=await new Promise(r=>c.toBlob(r,mime,1));c.width=c.height=1}
    if(restore){setPhotoTex();src=prevSrc;G=prevG}
    if(ce){noEdit=false;geomChanged()}
    $('busy').classList.remove('on');redraw();
    const lk=curLook();if(quiet)toast.q=true;await saveBlob(blob,photo.name+'_'+(lk&&lk.id!=='none'?lk.name.replace(/[^\w]+/g,'-'):'retouche')+'.'+ext,mime,null,' · '+W+'×'+H+' · '+(W*H/1e6).toFixed(1)+' Mpx'+note)}
  catch(e){$('busy').classList.remove('on');if(restore){setPhotoTex();src=prevSrc;G=prevG}redraw();toast('Échec de l\'export : '+e.message,4000)}}
$('bSavePhoto').onclick=()=>{if(!photo){toast('Ouvre d\'abord une photo');return}$('sheet').classList.add('on')};
$('sheet').onclick=e=>{const b=e.target.closest('button[data-f]');if(e.target===$('sheet')||b)$('sheet').classList.remove('on');if(b)exportPhoto(b.dataset.f)};

/* enregistrement dans la galerie (pont Android) ou téléchargement */
function b64(blob){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]||'');r.onerror=rej;r.readAsDataURL(blob)})}
async function saveBlob(blob,name,mime,onProg,extra){extra=extra||'';const nat=window.StudioNative;
  if(nat){try{const id=nat.begin(name,mime);if(!id)throw 0;const CH=3*1024*1024;
      for(let o=0;o<blob.size;o+=CH){nat.append(id,await b64(blob.slice(o,o+CH)));onProg&&onProg(o/blob.size)}
      const where=nat.end(id);toast(where?'Enregistré dans '+where+extra:'Échec de l\'enregistrement',5000)}catch(e){toast('Échec de l\'enregistrement',5000)}return}
  const file=new File([blob],name,{type:mime||blob.type});
  if(navigator.canShare&&navigator.canShare({files:[file]})){const sh=$('shareSheet');$('shareName').textContent=name+' · '+(blob.size/1048576).toFixed(1).replace('.',',')+' Mo'+extra;sh.classList.add('on');
    $('shareGo').onclick=async()=>{try{await navigator.share({files:[file]});sh.classList.remove('on')}catch(e){if(e&&e.name!=='AbortError')dl()}};$('shareDl').onclick=()=>{dl();sh.classList.remove('on')};$('shareX').onclick=()=>sh.classList.remove('on');return}
  dl();function dl(){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();toast('Fichier exporté : '+name+extra,5000)}}

/* ================= vidéo ================= */
const vid=$('vid');let clips=[],sel=-1,vidReady=false,playing=false,music=null,exporting=false,beat=null;
const fmtT=t=>{t=Math.max(0,t);const m=Math.floor(t/60),s=(t%60).toFixed(1);return m+':'+(s<10?'0':'')+s};
/* courbes de vitesse (inspirées de CapCut) : [progression, vitesse] */
const SPEEDS={'1':'Vitesse normale','0.5':'Ralenti ½','0.4':'Ralenti 0,4','0.25':'Ralenti ¼','2':'Accéléré ×2',
  montage:'Courbe « Montage »',hero:'Courbe « Héros »',bullet:'Courbe « Bullet time »',jump:'Courbe « Jump cut »',flashin:'Courbe « Flash in »',flashout:'Courbe « Flash out »'};
const CURVES={montage:[[0,2],[.35,2],[.45,.4],[.6,.4],[.7,2],[1,2]],hero:[[0,1.2],[.4,1.2],[.5,.25],[.6,1.2],[1,1.2]],bullet:[[0,2.5],[.3,2.5],[.4,.2],[.7,.2],[.8,2.5],[1,2.5]],
  jump:[[0,.5],[.45,.5],[.5,3],[.55,.5],[1,.5]],flashin:[[0,3],[.3,3],[.6,.6],[1,.6]],flashout:[[0,.6],[.4,.6],[.7,3],[1,3]]};
function rateAt(c,t){const sp=c.speed;if(!CURVES[sp])return+sp;const p=clamp((t-c.a)/Math.max(.01,c.b-c.a),0,1),k=CURVES[sp];
  for(let i=0;i<k.length-1;i++)if(p<=k[i+1][0]){const u=(p-k[i][0])/((k[i+1][0]-k[i][0])||1);return k[i][1]+(k[i+1][1]-k[i][1])*u}return k[k.length-1][1]}
function clipDur(c){if(!CURVES[c.speed])return(c.b-c.a)/(+c.speed);let d=0;const n=200,dt=(c.b-c.a)/n;for(let i=0;i<n;i++)d+=dt/rateAt(c,c.a+(i+.5)*dt);return d}
const totalDur=()=>clips.reduce((s,c)=>s+clipDur(c),0);
function meta(url){return new Promise((res,rej)=>{const v=document.createElement('video');v.preload='metadata';v.muted=true;v.onloadedmetadata=()=>res(v.duration);v.onerror=()=>rej(new Error('video'));v.src=url})}
$('fVideo').onchange=async e=>{const fs=[...e.target.files];e.target.value='';if(LIB.pick){LIB.pick=false;LIB.sel.clear();updSelBar();setMode('video');clickTab('pClips')}
  for(const f of fs){const url=URL.createObjectURL(f);try{const d=await meta(url);clips.push({name:f.name,url,dur:d,a:0,b:d,speed:'1'})}catch(err){toast('Vidéo illisible : '+f.name)}}
  renderClips();if(sel<0&&clips.length)selectClip(0)};
$('fMusic').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;music={name:f.name,url:URL.createObjectURL(f),file:f,offset:0};beat=null;$('musicInfo').textContent='Musique : '+f.name;$('bpmInfo').textContent='Calage sur le rythme'};
function renderClips(){const box=$('clips');box.innerHTML='';
  if(!clips.length){box.innerHTML='<div class="empty">Ajoute tes vidéos de drone avec « + Clips ». Elles seront montées dans l\'ordre.</div>';$('dur').textContent='0:00.0';renderSimple();return}
  clips.forEach((c,i)=>{const d=document.createElement('div');d.className='clip'+(i===sel?' on':'');
    d.innerHTML=`<div class="top"><b></b><span style="display:flex;gap:6px"><select></select><button data-a="up">↑</button><button data-a="del">✕</button></span></div>
    <div class="rr"><span>Début</span><input type="range" min="0" step="0.05"><output></output></div><div class="rr"><span>Fin</span><input type="range" min="0" step="0.05"><output></output></div>`;
    d.querySelector('b').textContent=(i+1)+'. '+c.name+' · '+fmtT(clipDur(c));
    const sp=d.querySelector('select');for(const[k,l] of Object.entries(SPEEDS)){const o=document.createElement('option');o.value=k;o.textContent=l;sp.append(o)}sp.value=String(c.speed);
    sp.onchange=()=>{c.speed=sp.value;renderClips()};
    const[ra,rb]=d.querySelectorAll('input[type=range]'),[oa,ob]=d.querySelectorAll('output');
    ra.max=rb.max=c.dur.toFixed(2);ra.value=c.a;rb.value=c.b;oa.textContent=fmtT(c.a);ob.textContent=fmtT(c.b);
    ra.oninput=()=>{c.a=Math.min(+ra.value,c.b-0.3);ra.value=c.a;oa.textContent=fmtT(c.a);if(i===sel)vid.currentTime=c.a;$('dur').textContent=fmtT(totalDur())};
    rb.oninput=()=>{c.b=Math.max(+rb.value,c.a+0.3);rb.value=c.b;ob.textContent=fmtT(c.b);if(i===sel)vid.currentTime=c.b;$('dur').textContent=fmtT(totalDur())};
    ra.onchange=rb.onchange=()=>renderClips();
    d.querySelector('[data-a=del]').onclick=ev=>{ev.stopPropagation();clips.splice(i,1);if(sel>=clips.length)sel=clips.length-1;renderClips();if(sel>=0)selectClip(sel)};
    d.querySelector('[data-a=up]').onclick=ev=>{ev.stopPropagation();if(i>0){[clips[i-1],clips[i]]=[clips[i],clips[i-1]];if(sel===i)sel=i-1;else if(sel===i-1)sel=i;renderClips()}};
    d.onclick=ev=>{if(ev.target.closest('select,button,input'))return;selectClip(i)};box.append(d)});
  $('dur').textContent=fmtT(totalDur());renderSimple()}
function loadInto(url,t){return new Promise((res,rej)=>{vidReady=false;
  const ok=()=>{vid.onloadeddata=null;vid.onerror=null;vid.onseeked=()=>{vid.onseeked=null;res()};vid.currentTime=t};
  vid.onloadeddata=ok;vid.onerror=()=>rej(new Error('video'));vid.src=url;vid.load()})}
function pushFrame(){if(!gl||vid.readyState<2)return;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texVid);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,vid);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)}
async function selectClip(i){sel=i;stopPlay();renderClips();const c=clips[i];
  try{await loadInto(c.url,c.a)}catch(e){toast('Lecture impossible');return}
  const first=!src||src.kind!=='vid'||src.w!==vid.videoWidth||src.h!==vid.videoHeight;
  src={kind:'vid',w:vid.videoWidth,h:vid.videoHeight,linear:false};pushFrame();vidReady=true;$('hint').style.display='none';
  $('info').textContent=c.name+' · '+vid.videoWidth+'×'+vid.videoHeight;if(first){Z.z=1;Z.x=Z.y=0}geomChanged();onNewSource();if(first&&!vProfSet){E.prof=detectLog(srcStatsRaw)?'dlog':'std';syncProf();if(E.prof==='dlog')toast('Rushs en D-Log M détectés : conversion couleur appliquée (Lumière › Profil)',4500)}redraw()}
let vProfSet=false;
vid.addEventListener('seeked',()=>{if(!exporting&&sel>=0&&src&&src.kind==='vid'){pushFrame();vidReady=true;redraw()}});
let breath={e:0,x:0,y:0};
function stepBreath(){if(!$('cBreath').checked){jit={x:0,y:0,e:0};return}breath.e+=(Math.random()-.5)*.02-breath.e*.1;breath.x+=(Math.random()-.5)*.6-breath.x*.2;breath.y+=(Math.random()-.5)*.6-breath.y*.2;
  const k=G.cs[0]/1000;jit={x:breath.x*k,y:breath.y*k,e:breath.e}}
function loop(){if(!playing)return;const c=clips[sel];if(c){if(vid.currentTime>=c.b-0.03)vid.currentTime=c.a;vid.playbackRate=clamp(rateAt(c,vid.currentTime),.0625,4)}
  pushFrame();seed=(seed+1)%997;stepBreath();drawPreview();requestAnimationFrame(loop)}
function stopPlay(){if($('vsPlay')&&$('vsPlay').textContent.startsWith('■')){filmTok++;$('vsPlay').textContent='▶ Voir le film'}playing=false;vid.pause();jit={x:0,y:0,e:0};$('bPlay').textContent='Lecture'}
$('bPlay').onclick=async()=>{if(sel<0){toast('Ajoute d\'abord un clip');return}if(playing){stopPlay();redraw();return}
  try{await vid.play()}catch(e){toast('Lecture impossible');return}playing=true;$('bPlay').textContent='Pause';loop()};

/* calage sur le rythme : détection du tempo de la musique */
async function analyseBeat(){if(!music)return null;const ac=new (window.AudioContext||window.webkitAudioContext)();
  try{const buf=await ac.decodeAudioData(await music.file.arrayBuffer());const sr=buf.sampleRate,ch=buf.getChannelData(0),hop=512,n=Math.floor(ch.length/hop);
    const env=new Float32Array(n);let prev=0;for(let i=0;i<n;i++){let s=0;for(let j=0;j<hop;j++){const v=ch[i*hop+j];s+=v*v}s=Math.sqrt(s/hop);env[i]=Math.max(0,s-prev);prev=s}
    const fps=sr/hop,minL=Math.floor(fps*60/180),maxL=Math.ceil(fps*60/70),lim=Math.min(n,Math.floor(fps*60));let best=minL,bv=-1;
    for(let L=minL;L<=maxL;L++){let s=0;for(let i=0;i+L<lim;i++)s+=env[i]*env[i+L];if(s>bv){bv=s;best=L}}
    const P=best/fps;let ph=0,pv=-1;for(let o=0;o<best;o++){let s=0;for(let i=o;i<lim;i+=best)s+=env[i];if(s>pv){pv=s;ph=o}}
    return{bpm:60/P,period:P,phase:ph/fps}}finally{ac.close()}}
$('bBeat').onclick=async()=>{if(!music){toast('Choisis d\'abord une musique');return}if(!clips.length){toast('Ajoute d\'abord des clips');return}
  toast('Analyse du rythme…',1500);try{beat=await analyseBeat()}catch(e){toast('Musique illisible');return}if(!beat)return;
  const P=beat.period,bar=P*2;
  for(const c of clips){for(let it=0;it<3;it++){const D=clipDur(c),n=Math.max(1,Math.round(D/bar)),target=n*bar,len=(c.b-c.a)*target/D;c.b=Math.min(c.dur,c.a+len);if(c.b-c.a<len-.01){const n2=Math.max(1,Math.floor(clipDur(c)/bar));const len2=(c.b-c.a)*n2*bar/clipDur(c);c.b=c.a+len2}}}
  music.offset=beat.phase;$('bpmInfo').textContent='Tempo : '+Math.round(beat.bpm)+' BPM · coupes calées';renderClips();toast('Coupes calées sur '+Math.round(beat.bpm)+' BPM (toutes les 2 temps)',3500)};

/* montage automatique : analyse des rushs, choix des meilleurs passages, calage, transitions, étalonnage */
function fitOut(c,L){for(let it=0;it<4;it++){const d=clipDur(c);if(Math.abs(d-L)<.03)break;c.b=Math.min(c.dur,c.a+(c.b-c.a)*L/d)}}
async function scoreSource(sv,onp){const va=document.createElement('video');va.muted=true;va.preload='auto';va.playsInline=true;
  await new Promise((res,rej)=>{va.onloadeddata=res;va.onerror=()=>rej(new Error('video'));va.src=sv.url;va.load()});
  const W=64,H=36,cc=document.createElement('canvas');cc.width=W;cc.height=H;const x=cc.getContext('2d',{willReadFrequently:true});
  const step=Math.max(.5,sv.dur/40),out=[];let prev=null;
  for(let t=Math.min(.3,sv.dur/2);t<sv.dur-.2;t+=step){await new Promise(r=>{va.onseeked=r;va.currentTime=t});x.drawImage(va,0,0,W,H);const d=x.getImageData(0,0,W,H).data,L=new Float32Array(W*H);
    let m=0,C=0;for(let i=0,j=0;j<L.length;i+=4,j++){const r=d[i]/255,g=d[i+1]/255,b=d[i+2]/255;L[j]=.2126*r+.7152*g+.0722*b;m+=L[j];C+=Math.max(r,g,b)-Math.min(r,g,b)}m/=L.length;C/=L.length;
    let sh=0;for(let y=0;y<H-1;y++)for(let xx=0;xx<W-1;xx++){const k=y*W+xx;sh+=Math.abs(L[k]-L[k+1])+Math.abs(L[k]-L[k+W])}sh/=L.length;
    let mo=0;if(prev){for(let k=0;k<L.length;k++)mo+=Math.abs(L[k]-prev[k]);mo/=L.length}prev=L;
    out.push({t,m,sh,mo,C});onp&&onp(t/sv.dur)}
  va.removeAttribute('src');va.load();
  const shMax=Math.max(1e-4,...out.map(o=>o.sh));
  for(const o of out){const ex=1-Math.min(1,Math.abs(o.m-.42)*2.2),motion=o.mo<.004?.55:o.mo<.06?1:Math.max(0,1-(o.mo-.06)*10);o.s=.45*o.sh/shMax+.25*ex+.3*motion}
  return out}
function bestWindows(sc,dur,L,k){const res=[];const used=[];
  for(let n=0;n<k;n++){let best=null,bv=-1;
    for(let a=0;a+L<=dur-.05;a+=.25){if(used.some(([u,v])=>a<v+.5&&a+L>u-.5))continue;const ws=sc.filter(o=>o.t>=a&&o.t<=a+L);if(!ws.length)continue;
      const v=ws.reduce((s,o)=>s+o.s,0)/ws.length-(ws.some(o=>o.mo>.12)?.3:0);if(v>bv){bv=v;best=a}}
    if(best===null)break;used.push([best,best+L]);res.push(best)}
  return res.sort((a,b)=>a-b)}
$('bAutoMont').onclick=async()=>{
  if(!clips.length){toast('Choisis d\'abord tes rushs');libPickClips();return}
  stopPlay();const srcs=[];for(const c of clips)if(!srcs.some(s=>s.url===c.url))srcs.push({name:c.name,url:c.url,dur:c.dur,date:c.date||0});
  const style=$('amStyle').value,dyn=style==='dyn',T0=+$('amDur').value,totalSrc=srcs.reduce((s,x)=>s+x.dur,0),T=T0||Math.max(10,totalSrc/3);
  $('prog').classList.add('on');$('progT').textContent='Analyse des rushs…';$('progS').textContent='Netteté, exposition et mouvement de chaque plan';$('progB').style.width='0%';
  let L=dyn?2:4.5;
  if(music){$('progS').textContent='Analyse du rythme de la musique…';try{beat=beat||await analyseBeat()}catch(e){beat=null}
    if(beat){const P=beat.period;L=Math.max(1,Math.round(L/P))*P;music.offset=beat.phase;$('bpmInfo').textContent='Tempo : '+Math.round(beat.bpm)+' BPM · coupes calées'}}
  const XF=dyn?0:.8,N=Math.max(srcs.length>1?2:1,Math.round((T+XF)/(L-XF*.5)));
  const scores=[];
  try{for(let i=0;i<srcs.length;i++){$('progS').textContent='Rush '+(i+1)+'/'+srcs.length+' : '+srcs[i].name;
      scores.push(await scoreSource(srcs[i],p=>$('progB').style.width=((i+p)/srcs.length*100).toFixed(0)+'%'))}}
  catch(e){$('prog').classList.remove('on');toast('Analyse impossible sur un des rushs');return}
  // répartition des plans entre rushs, au prorata de leur durée et de leur qualité
  const w=srcs.map((s,i)=>s.dur*(.5+scores[i].reduce((a,o)=>a+o.s,0)/Math.max(1,scores[i].length)));const ws=w.reduce((a,b)=>a+b,0);
  const cnt=srcs.map((s,i)=>Math.min(Math.max(1,Math.floor(s.dur/(L+.5))),Math.max(1,Math.round(N*w[i]/ws))));
  const out=[];srcs.forEach((s,i)=>{const Ls=Math.min(L,s.dur-.1);for(const a of bestWindows(scores[i],s.dur,Ls,cnt[i]))out.push({name:s.name,url:s.url,dur:s.dur,date:s.date,a,b:Math.min(s.dur,a+Ls),speed:'1',_i:i})});
  out.sort((x,y)=>(x.date-y.date)||(x._i-y._i)||(x.a-y.a));
  if(dyn){const ramps=['hero','montage','flashin'];out.forEach((c,k)=>{if(k%3===1&&c.dur>c.a+L*1.8){c.speed=ramps[k%ramps.length];c.b=Math.min(c.dur,c.a+L*1.6);fitOut(c,L)}})}
  // ajuste au plus près de la durée visée
  while(out.length>1&&out.reduce((s,c)=>s+clipDur(c),0)-XF*(out.length-1)>T+L*.6){let wi=0,wv=1e9;out.forEach((c,k)=>{const v=scores[c._i].filter(o=>o.t>=c.a&&o.t<=c.b).reduce((s,o)=>s+o.s,0);if(v<wv){wv=v;wi=k}});out.splice(wi,1)}
  clips.length=0;for(const c of out){delete c._i;clips.push(c)}
  $('sTrans').value=dyn?'cut':'cross';$('cFade').checked=true;
  $('prog').classList.remove('on');renderClips();await selectClip(0);
  if($('amGrade').checked){auto();if(!E.look||E.look==='none'){setLook(dyn?'blockbuster':'vision3');E.mix=.5;$('s_mix').value=.5;$('o_mix').textContent='50';redraw();commit()}}
  const tot=Math.max(0,totalDur()-XF*(clips.length-1));
  $('amInfo').textContent=clips.length+' plans retenus · '+fmtT(tot)+(beat&&music?' · calés sur '+Math.round(beat.bpm)+' BPM':'')+'. Ajuste chaque plan ci-dessous, puis « Lecture » ou « Exporter ».';
  toast('Montage auto prêt : '+clips.length+' plans',3500)};

/* ================= Beauté : repérage du visage (MediaPipe Face Mesh, 468 points), lissage, affinage, yeux ================= */
let origDim=[1,1,false],faces=[],faceKey=null,fmP=null,bProg=null,BU={},texBMask=null,bMaskOk=false,bPending=0;
const BVS=`#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
const BFS=`#version 300 es
precision highp float;
uniform sampler2D S;uniform sampler2D M;uniform vec2 uSz;uniform float uLin,uSm,uGlow,uTeeth,uEyeB,uSmR;
uniform vec4 uOp[64];uniform float uOpR[64];uniform int uNOp;uniform vec4 uBul[6];uniform int uNBul;out vec4 o;
vec2 warp(vec2 px){vec2 d=vec2(0.);for(int i=0;i<64;i++){if(i>=uNOp)break;vec2 q=(px-uOp[i].xy)/uOpR[i];float r2=dot(q,q);if(r2<1.){float f=1.-r2;d+=uOp[i].zw*f*f;}}px-=d;
  for(int i=0;i<6;i++){if(i>=uNBul)break;vec2 q=px-uBul[i].xy;float dd=length(q)/uBul[i].z;if(dd<1.)px=uBul[i].xy+q*(1.-uBul[i].w*(1.-dd*dd));}return px;}
vec3 en(vec3 c){return uLin>.5?sqrt(max(c,0.)):c;}vec3 de(vec3 c){return uLin>.5?c*c:c;}
void main(){vec2 sp=warp(gl_FragCoord.xy);vec2 uv=sp/uSz;vec4 m=texture(M,uv);vec3 c=en(texture(S,uv).rgb);vec3 c0=c;
 if(uSm>0.&&m.r>.01){float R=uSmR,lod=max(0.,log2(R/6.));vec3 acc=c;float ws=1.;
  for(int ri=1;ri<=3;ri++){float rr=R*float(ri)/3.;for(int k=0;k<8;k++){float a=(float(k)+.5*float(ri))*.785398;vec3 s=en(textureLod(S,(sp+vec2(cos(a),sin(a))*rr)/uSz,lod).rgb);
   vec3 dc=s-c;float w=exp(-dot(dc,dc)*120.)*exp(-float(ri*ri)/5.);acc+=s*w;ws+=w;}}
  vec3 sm=acc/ws;float k=m.r*uSm;c=mix(c,sm,k*.92);c+=(c0-sm)*.18*k;}
 if(uGlow>0.&&m.r>.01){float k=m.r*uGlow;c=mix(c,1.-(1.-c)*(1.-c*.35),k*.6);c*=mix(vec3(1.),vec3(1.025,1.,.985),k);}
 if(uTeeth>0.&&m.g>.01){float y=dot(c,vec3(.3,.59,.11));vec3 t=mix(c,vec3(y),.65);t=t+(1.-t)*.18;c=mix(c,t,m.g*uTeeth);}
 if(uEyeB>0.&&m.b>.01){vec3 bl=en(textureLod(S,uv,1.5).rgb);c=mix(c,clamp(c+(c-bl)*.9+(1.-c)*.08,0.,1.),m.b*uEyeB);}
 o=vec4(de(clamp(c,0.,1.)),1.);}`;
function initBeautyGL(){if(bProg||!gl)return!!bProg;const sh=(t,x)=>{const o=gl.createShader(t);gl.shaderSource(o,x);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
  bProg=gl.createProgram();gl.attachShader(bProg,sh(gl.VERTEX_SHADER,BVS));gl.attachShader(bProg,sh(gl.FRAGMENT_SHADER,BFS));gl.linkProgram(bProg);
  for(const n of['S','M','uSz','uLin','uSm','uGlow','uTeeth','uEyeB','uSmR','uNOp','uNBul'])BU[n]=gl.getUniformLocation(bProg,n);
  BU.uOp=gl.getUniformLocation(bProg,'uOp[0]');BU.uOpR=gl.getUniformLocation(bProg,'uOpR[0]');BU.uBul=gl.getUniformLocation(bProg,'uBul[0]');
  gl.activeTexture(gl.TEXTURE8);texBMask=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texBMask);
  for(const[a,b] of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,a,b);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));gl.activeTexture(gl.TEXTURE0);return true}
const beautyOn=()=>E.b&&faces.length&&Object.entries(E.b).some(([k,v])=>Math.abs(v)>.005);
const FO=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109];
const EYL=[33,7,163,144,145,153,154,155,133,173,157,158,159,160,161,246],EYR=[263,249,390,373,374,380,381,382,362,398,384,385,386,387,388,466];
const BRL=[70,63,105,66,107,55,65,52,53,46],BRR=[300,293,334,296,336,285,295,282,283,276];
const LIPO=[61,146,91,181,84,17,314,405,321,375,291,409,270,269,267,0,37,39,40,185],LIPI=[78,95,88,178,87,14,317,402,318,324,308,415,310,311,312,13,82,81,80,191];
const JL=[93,132,58,172,136,150,149,176,148],JR=[323,361,288,397,365,379,378,400,377],JW=[.45,.65,.85,1,1,.9,.7,.5,.3];
function buildBeautyMask(){const W=origDim[0],H=origDim[1],k=Math.min(1,768/Math.max(W,H)),w=Math.max(8,Math.round(W*k)),h=Math.max(8,Math.round(H*k));
  const mk=()=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,w,h);return[c,x]};
  const [cs,xs]=mk(),[ct,xt]=mk(),[ce,xe]=mk();let fw=0;
  const poly=(x,lm,ids,fill,grow)=>{x.beginPath();ids.forEach((i,j)=>{const P=lm[i];j?x.lineTo(P.x*w,P.y*h):x.moveTo(P.x*w,P.y*h)});x.closePath();x.fillStyle=fill;x.fill();if(grow){x.strokeStyle=fill;x.lineWidth=grow;x.lineJoin='round';x.stroke()}};
  for(const lm of faces){const f=Math.hypot((lm[454].x-lm[234].x)*w,(lm[454].y-lm[234].y)*h);fw=Math.max(fw,f);
    poly(xs,lm,FO,'#fff');for(const ids of[EYL,EYR])poly(xs,lm,ids,'#000',f*.06);for(const ids of[BRL,BRR])poly(xs,lm,ids,'#000',f*.05);poly(xs,lm,LIPO,'#000',f*.03);
    poly(xt,lm,LIPI,'#fff');for(const ids of[EYL,EYR])poly(xe,lm,ids,'#fff')}
  const blur=(c,r)=>{const x=c.getContext('2d'),d=x.getImageData(0,0,w,h),a=new Float32Array(w*h);for(let i=0;i<a.length;i++)a[i]=d.data[i*4];r=Math.max(1,Math.round(r));
    const t=new Float32Array(w*h);for(let pass=0;pass<2;pass++){for(let y=0;y<h;y++){let s=0;for(let x2=-r;x2<=r;x2++)s+=a[y*w+Math.min(w-1,Math.max(0,x2))];for(let x2=0;x2<w;x2++){t[y*w+x2]=s/(2*r+1);s+=a[y*w+Math.min(w-1,x2+r+1)]-a[y*w+Math.max(0,x2-r)]}}
      for(let x2=0;x2<w;x2++){let s=0;for(let y=-r;y<=r;y++)s+=t[Math.min(h-1,Math.max(0,y))*w+x2];for(let y=0;y<h;y++){a[y*w+x2]=s/(2*r+1);s+=t[Math.min(h-1,y+r+1)*w+x2]-t[Math.max(0,y-r)*w+x2]}}}return a};
  const S=blur(cs,fw/45),T=blur(ct,fw/160),Ey=blur(ce,fw/160),out=new Uint8Array(w*h*4);
  for(let i=0;i<w*h;i++){out[i*4]=S[i];out[i*4+1]=T[i];out[i*4+2]=Ey[i];out[i*4+3]=255}
  gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,texBMask);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,out);gl.activeTexture(gl.TEXTURE0);bMaskOk=true}
function beautyOps(W,H){const ops=[],bul=[];let smR=4;const b=E.b;
  for(const lm of faces.slice(0,3)){const P=i=>[lm[i].x*W,lm[i].y*H];const top=P(10),bot=P(152),nose=P(1);
    let u=[top[0]-bot[0],top[1]-bot[1]];const ul=Math.hypot(...u)||1;u=[u[0]/ul,u[1]/ul];const r=[-u[1],u[0]];
    const fw=Math.hypot(P(454)[0]-P(234)[0],P(454)[1]-P(234)[1]);smR=Math.max(smR,fw/70);
    const inward=q=>{const s=(q[0]-nose[0])*r[0]+(q[1]-nose[1])*r[1];return[-Math.sign(s)*r[0],-Math.sign(s)*r[1]]};
    if(Math.abs(b.slim)>.005)[JL,JR].forEach(side=>side.forEach((i,j)=>{const q=P(i),d=inward(q),a=b.slim*fw*.05*JW[j];ops.push([q[0],q[1],d[0]*a,d[1]*a,fw*.17])}));
    if(Math.abs(b.chin)>.005)[[152,1],[148,.6],[377,.6]].forEach(([i,wt])=>{const q=P(i),a=b.chin*fw*.045*wt;ops.push([q[0],q[1],u[0]*a,u[1]*a,fw*.2])});
    if(b.nose>.005){const nw=Math.hypot(P(358)[0]-P(129)[0],P(358)[1]-P(129)[1]);[129,358,98,327].forEach(i=>{const q=P(i),d=inward(q),a=b.nose*nw*.16;ops.push([q[0],q[1],d[0]*a,d[1]*a,nw*.5])})}
    if(b.eyes>.005)[[33,133,159,145],[362,263,386,374]].forEach(ids=>{const c=ids.map(P).reduce((s,q)=>[s[0]+q[0]/4,s[1]+q[1]/4],[0,0]);const ew=Math.hypot(P(ids[1])[0]-P(ids[0])[0],P(ids[1])[1]-P(ids[0])[1]);bul.push([c[0],c[1],ew*1.05,b.eyes*.2])})}
  return{ops:ops.slice(0,64),bul:bul.slice(0,6),smR}}
function applyBeauty(){if(!gl)return;if(photo&&faceKey!==photo&&E.b&&Object.values(E.b).some(v=>Math.abs(v)>.005))setTimeout(detectFaces,0);if(!beautyOn()||!src||src.kind!=='img'){texImg=texOrig;return}
  try{initBeautyGL();if(!bMaskOk)buildBeautyMask();const[W,H,lin]=origDim;const f16=lin&&CBF;if(lin&&!CBF){texImg=texOrig;return}
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texBeauty);gl.texImage2D(gl.TEXTURE_2D,0,f16?gl.RGBA16F:gl.RGBA8,W,H,0,gl.RGBA,f16?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texBeauty,0);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('fbo beauté');
    gl.useProgram(bProg);const loc=gl.getAttribLocation(bProg,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texOrig);gl.uniform1i(BU.S,0);gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,texBMask);gl.uniform1i(BU.M,8);
    const{ops,bul,smR}=beautyOps(W,H);const op=new Float32Array(64*4),orr=new Float32Array(64).fill(1),bu=new Float32Array(6*4);
    ops.forEach((o,i)=>{op.set(o.slice(0,4),i*4);orr[i]=o[4]});bul.forEach((o,i)=>bu.set(o,i*4));
    gl.uniform4fv(BU.uOp,op);gl.uniform1fv(BU.uOpR,orr);gl.uniform1i(BU.uNOp,ops.length);gl.uniform4fv(BU.uBul,bu);gl.uniform1i(BU.uNBul,bul.length);
    gl.uniform2f(BU.uSz,W,H);gl.uniform1f(BU.uLin,lin?1:0);gl.uniform1f(BU.uSm,E.b.smooth);gl.uniform1f(BU.uGlow,E.b.glow);gl.uniform1f(BU.uTeeth,E.b.teeth);gl.uniform1f(BU.uEyeB,E.b.eyeB);gl.uniform1f(BU.uSmR,smR);
    gl.viewport(0,0,W,H);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(fb);
    gl.useProgram(prog);const l2=gl.getAttribLocation(prog,'p');gl.vertexAttribPointer(l2,2,gl.FLOAT,false,0,0);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texBeauty);mipmap(lin);texImg=texBeauty;gl.viewport(0,0,cv.width,cv.height)}
  catch(e){console.warn('beauté',e);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.useProgram(prog);texImg=texOrig}}
function loadFM(){if(fmP)return fmP;fmP=new Promise((res,rej)=>{const sc=document.createElement('script');sc.src='facemesh/face_mesh.js';sc.onerror=()=>rej(new Error('script'));
    sc.onload=async()=>{try{const fm=new FaceMesh({locateFile:f=>'facemesh/'+f});fm.setOptions({staticImageMode:true,maxNumFaces:3,refineLandmarks:false,minDetectionConfidence:.5});await fm.initialize();res(fm)}catch(e){rej(e)}};document.head.append(sc)});
  fmP.catch(()=>{fmP=null});return fmP}
let fmBusy=false;
async function detectFaces(){if(!photo||fmBusy)return;const key=photo;if(faceKey===key)return;fmBusy=true;$('faceInfo').textContent='Repérage du visage…';
  try{const fm=await loadFM();const s0=photo.linear?photo.preview:photo.canvas,k=Math.min(1,1280/Math.max(s0.width,s0.height)),c=document.createElement('canvas');c.width=Math.round(s0.width*k);c.height=Math.round(s0.height*k);c.getContext('2d').drawImage(s0,0,0,c.width,c.height);
    const res=await new Promise(r=>{fm.onResults(r);fm.send({image:c})});if(photo!==key)return;faces=res.multiFaceLandmarks||[];faceKey=key;bMaskOk=false;
    $('faceInfo').textContent=faces.length?(faces.length===1?'Visage repéré ✓':faces.length+' visages repérés ✓')+' — règle les curseurs ci-dessous.':'Aucun visage repéré sur cette photo : les réglages Visage sont sans effet (les filtres marchent).';
    applyBeauty();redraw()}
  catch(e){console.warn('facemesh',e);$('faceInfo').textContent='Repérage du visage indisponible sur cet appareil.'}finally{fmBusy=false}}
// curseurs
const BSL=[['Peau',[['smooth','Lissage de la peau',0,1],['glow','Éclat du teint',0,1]]],['Visage',[['slim','Affiner le visage',-1,1],['chin','Menton',-1,1],['nose','Affiner le nez',0,1],['eyes','Agrandir les yeux',0,1]]],['Détails',[['eyeB','Yeux lumineux',0,1],['teeth','Dents blanches',0,1]]]];
let bRaf=0;const bRedo=()=>{if(bRaf)return;bRaf=requestAnimationFrame(()=>{bRaf=0;applyBeauty();redraw()})};
{const box=$('slBeauty');for(const[t,list] of BSL){const h=document.createElement('h4');h.textContent=t;box.append(h);
  for(const[k,label,mn,mx] of list){const r=document.createElement('div');r.className='row';r.innerHTML=`<label for="b_${k}">${label}</label><input type="range" id="b_${k}" min="${mn}" max="${mx}" step="0.02"><output id="ob_${k}"></output>`;box.append(r);
    const inp=r.querySelector('input');inp.oninput=()=>{E.b[k]=+inp.value;$('ob_'+k).textContent=Math.round(E.b[k]*100);bRedo()};inp.onchange=commit;
    r.querySelector('label').onclick=()=>{E.b[k]=0;syncBeauty();bRedo();commit()}}}}
function syncBeauty(){if(!E.b)E.b={...BDEF};for(const[,list] of BSL)for(const[k] of list){$('b_'+k).value=E.b[k]||0;$('ob_'+k).textContent=Math.round((E.b[k]||0)*100)}syncFlt()}
$('bBeautyReset').onclick=()=>{E.b={...BDEF};syncBeauty();applyBeauty();redraw();commit()};
// filtres « réseaux sociaux » : réglages tout faits, dosables
const FLT=[['natur','Naturel',{exp:.1,con:.08,vib:.15,cla:.05}],['glow','Glow',{exp:.2,con:-.1,hi:-.2,sh:.2,vib:.2,bloom:.35,temp:.06}],['rose','Doux rosé',{exp:.15,con:-.15,tint:.12,temp:.05,sat:-.05,bl:.12,bloom:.2}],
  ['gold','Golden hour',{temp:.35,tint:.05,vib:.25,con:.1,sh:.15,hal:.15,vig:.2}],['clean','Clean',{exp:.15,con:.12,hi:-.25,wh:.15,vib:.12,cla:.1,temp:-.04}],['paris','Paris',{exp:.1,con:-.08,sat:-.15,temp:.08,bl:.18,tint:.06,grain:.15}],
  ['vint','Vintage 70',{temp:.25,tint:-.05,sat:-.2,con:-.1,bl:.25,wh:-.15,grain:.35,vig:.3}],['teal','Ciné',{con:.2,temp:-.08,sat:-.1,sh:-.1,vig:.25,ws:.0}],['bnw','N&B chic',{sat:-1,con:.3,cla:.15,grain:.2,vig:.2}],
  ['pastel','Pastel',{exp:.2,con:-.3,sat:-.2,vib:.1,bl:.3,wh:-.1,tint:.05}],['sun','Bronzé',{temp:.18,vib:.3,con:.15,sh:.1,skinH:.15}],['night','Soirée',{exp:-.1,con:.25,temp:-.12,vib:.2,bloom:.3,vig:.35}]];
for(const f of FLT)for(const k in f[2])if(k!=='sat'||f[2][k]>-1)f[2][k]=+(f[2][k]*1.4).toFixed(3);
let fltBase=null;
function setFlt(id,amt){const f=FLT.find(x=>x[0]===id);if(!fltBase||!E.flt)fltBase={...E.v};for(const k of Object.keys(DEFV))if(!GEO.has(k))E.v[k]=fltBase[k];
  if(f){for(const[k,v] of Object.entries(f[2]))E.v[k]=clamp((fltBase[k]||0)+v*amt,-3,3);E.flt={id,amt}}else{E.flt=null;fltBase=null}
  syncSliders();syncFlt();redraw();commit()}
function syncFlt(){document.querySelectorAll('.flt').forEach(b=>b.classList.toggle('on',(E.flt?E.flt.id:'none')===b.dataset.f));$('fltRow').style.display=E.flt?'':'none';if(E.flt){$('s_flt').value=E.flt.amt;$('o_flt').textContent=Math.round(E.flt.amt*100)}}
{const box=$('fltChips');for(const[id,n] of[['none','Aucun'],...FLT]){const b=document.createElement('button');b.className='flt';b.dataset.f=id;b.innerHTML='<i></i>';b.append(n);
  b.onclick=()=>{if(id==='none'){if(E.flt)setFlt(null,0);return}setFlt(id,E.flt&&E.flt.id===id?E.flt.amt:.85)};box.append(b)}
  $('s_flt').oninput=()=>{if(E.flt)setFlt(E.flt.id,+$('s_flt').value)}}
// vignettes des filtres : calculées sur une petite copie de la photo (sans passer par la carte graphique, fiable sur iPhone)
function sampleScene(S){const c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');
  let g=x.createLinearGradient(0,0,0,S*.62);g.addColorStop(0,'#5d86b8');g.addColorStop(.7,'#e9b48f');g.addColorStop(1,'#f3d3a6');x.fillStyle=g;x.fillRect(0,0,S,S);
  x.fillStyle='#fff1c9';x.beginPath();x.arc(S*.72,S*.42,S*.09,0,7);x.fill();
  x.fillStyle='#3f5e3a';x.beginPath();x.moveTo(0,S*.62);x.quadraticCurveTo(S*.35,S*.5,S,S*.64);x.lineTo(S,S);x.lineTo(0,S);x.fill();
  x.fillStyle='#2b2320';x.beginPath();x.ellipse(S*.36,S*.6,S*.17,S*.2,0,0,7);x.fill();
  x.fillStyle='#e7b596';x.beginPath();x.ellipse(S*.36,S*.66,S*.13,S*.16,0,0,7);x.fill();
  x.fillStyle='#c9d6e3';x.beginPath();x.ellipse(S*.36,S*1.02,S*.26,S*.2,0,0,7);x.fill();return c}
function cpuFilter(src,v,S){const c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');
  const sw=src.width,sh=src.height,m=Math.min(sw,sh);x.drawImage(src,(sw-m)/2,(sh-m)/2,m,m,0,0,S,S);
  const id=x.getImageData(0,0,S,S),d=id.data,ex=Math.pow(2,(v.exp||0)*.7),con=1+(v.con||0)*.9,sat=1+(v.sat||0)+(v.vib||0)*.6,t=v.temp||0,ti=v.tint||0,bl=v.bl||0,wh=v.wh||0,hi=v.hi||0,shd=v.sh||0,vg=v.vig||0,gr=v.grain||0,bloom=(v.bloom||0)+(v.hal||0)*.5;
  for(let y=0;y<S;y++)for(let xx=0;xx<S;xx++){const k=(y*S+xx)*4;let r=d[k]/255,g=d[k+1]/255,b=d[k+2]/255;
    r*=ex;g*=ex;b*=ex;r+=t*.07+ti*.03;b-=t*.07-ti*.03;g-=ti*.05;
    let yl=.3*r+.59*g+.11*b;const lift=shd*.18*(1-yl)*(1-yl)+hi*.15*yl*yl+bloom*.08*yl;r+=lift;g+=lift;b+=lift;
    r=(r-.5)*con+.5;g=(g-.5)*con+.5;b=(b-.5)*con+.5;yl=.3*r+.59*g+.11*b;r=yl+(r-yl)*sat;g=yl+(g-yl)*sat;b=yl+(b-yl)*sat;
    if(bl>0){r=r*(1-bl*.18)+bl*.18;g=g*(1-bl*.18)+bl*.18;b=b*(1-bl*.18)+bl*.18}if(wh<0){r*=1+wh*.15;g*=1+wh*.15;b*=1+wh*.15}
    const dx=xx/S-.5,dy=y/S-.5,vv=1-vg*.7*Math.max(0,Math.hypot(dx,dy)*1.6-.25);r*=vv;g*=vv;b*=vv;
    if(gr){const n=(Math.random()-.5)*gr*.12;r+=n;g+=n;b+=n}
    d[k]=clamp(r,0,1)*255;d[k+1]=clamp(g,0,1)*255;d[k+2]=clamp(b,0,1)*255}
  x.putImageData(id,0,0);return c.toDataURL('image/jpeg',.75)}
const sampleImg=new Image();sampleImg.onload=()=>{if(!photo)fltThumbs()};sampleImg.src=window.SC_LANG==='th'?'sample_th.svg':'sample.jpg';
let fltThumbT=0;function fltThumbs(){clearTimeout(fltThumbT);fltThumbT=setTimeout(()=>{
  const S=112,img=photo?(photo.linear?photo.preview:photo.canvas):(sampleImg.complete&&sampleImg.naturalWidth?sampleImg:sampleScene(S));if(!img)return;
  for(const b of document.querySelectorAll('.flt')){const f=FLT.find(x=>x[0]===b.dataset.f),v={};if(f)for(const[k,val] of Object.entries(f[2]))v[k]=val*1.15;
    try{b.querySelector('i').style.backgroundImage="url('"+cpuFilter(img,v,S)+"')"}catch(e){}}},120)}
fltThumbs();

/* ================= mode vidéo simple : rushs → style → film ================= */
let vSimple=load('sc_vsimple',true);
function applyVSimple(){document.body.classList.toggle('vsimple',vSimple);save('sc_vsimple',vSimple);if(!vSimple&&document.body.classList.contains('video'))clickTab('pClips')}
$('vsAdv').onclick=()=>{vSimple=false;applyVSimple()};$('vsBack').onclick=()=>{vSimple=true;applyVSimple();renderSimple()};
// vignettes des rushs (une file d'attente, un lecteur caché)
const thumbCache=new Map(),thumbQ=[];let thumbBusy=false;const tv=document.createElement('video');tv.muted=true;tv.preload='auto';tv.playsInline=true;
function frameAt(url,t){const k=url+'|'+t.toFixed(1);if(thumbCache.has(k))return Promise.resolve(thumbCache.get(k));
  return new Promise(res=>{thumbQ.push({url,t,k,res});pumpThumbs()})}
async function pumpThumbs(){if(thumbBusy)return;thumbBusy=true;
  while(thumbQ.length){const j=thumbQ.shift();if(thumbCache.has(j.k)){j.res(thumbCache.get(j.k));continue}
    try{if(tv.src!==j.url){await new Promise((r,x)=>{tv.onloadeddata=r;tv.onerror=x;tv.src=j.url;tv.load()})}
      await new Promise(r=>{const to=setTimeout(r,1500);tv.onseeked=()=>{clearTimeout(to);r()};tv.currentTime=Math.min(j.t,Math.max(0,(tv.duration||j.t)-.05))});
      const c=document.createElement('canvas'),w=160,h=Math.round(160*(tv.videoHeight||9)/(tv.videoWidth||16));c.width=w;c.height=h;c.getContext('2d').drawImage(tv,0,0,w,h);
      const u=c.toDataURL('image/jpeg',.7);thumbCache.set(j.k,u);j.res(u)}catch(e){j.res('')}}
  thumbBusy=false}
function renderSimple(){const tl=$('tl');if(!tl)return;tl.innerHTML='';
  clips.forEach((c,i)=>{const b=document.createElement('button');b.className='tc'+(i===sel?' on':'');const im=document.createElement('div');im.className='im';
    const du=document.createElement('em');du.textContent=fmtT(clipDur(c));const n=document.createElement('u');n.textContent=i+1;im.append(n,du);
    const sm=document.createElement('small');sm.textContent=(c.speed!=='1'?'⏱ ':'')+c.name;b.append(im,sm);
    frameAt(c.url,c.a+Math.min(.5,(c.b-c.a)/2)).then(u=>{if(u)im.style.backgroundImage="url('"+u+"')"});
    b.onclick=()=>{if(sel!==i)selectClip(i);else renderSimple()};tl.append(b)});
  const add=document.createElement('button');add.className='tc add';add.innerHTML='<div class="im">+</div><small>Ajouter des rushs</small>';add.onclick=libPickClips;tl.append(add);
  const on=sel>=0&&clips[sel];$('trim').classList.toggle('on',!!on);if(on)renderTrim();
  const tot=Math.max(0,totalDur()-($('sTrans').value==='cross'?.8:0)*Math.max(0,clips.length-1));
  $('vsInfo').textContent=clips.length?clips.length+' plan(s) · film de '+fmtT(tot)+' · touche un plan pour le couper':'Ajoute tes rushs avec le +, choisis un style, puis « Créer mon film ».'}
let trimUrl='';
function renderTrim(){const c=clips[sel];if(!c)return;const box=$('trimImgs');
  if(trimUrl!==c.url+'|'+c.dur){trimUrl=c.url+'|'+c.dur;box.innerHTML='';for(let k=0;k<8;k++){const d=document.createElement('div');box.append(d);frameAt(c.url,(k+.5)*c.dur/8).then(u=>{if(u)d.style.backgroundImage="url('"+u+"')"})}}
  const ts=$('trimSel');ts.style.left=(c.a/c.dur*100)+'%';ts.style.width=((c.b-c.a)/c.dur*100)+'%';
  $('trimInfo').innerHTML='';const b=document.createElement('b');b.textContent='Plan '+(sel+1)+' · '+fmtT(clipDur(c));$('trimInfo').append(b,document.createTextNode('  de '+fmtT(c.a)+' à '+fmtT(c.b)+' — glisse les poignées jaunes pour couper, ou le cadre pour décaler'));
  $('tmLeft').disabled=sel<=0;$('tmRight').disabled=sel>=clips.length-1}
{const st=$('trimStrip');let drag=null;
  const tAt=e=>{const r=st.getBoundingClientRect();return clamp((e.clientX-r.left)/r.width,0,1)*clips[sel].dur};
  st.addEventListener('pointerdown',e=>{const c=clips[sel];if(!c)return;st.setPointerCapture(e.pointerId);const h=e.target.dataset&&e.target.dataset.h;const t=tAt(e);
    drag={h:h||(t>c.a&&t<c.b?'m':null),t0:t,a:c.a,b:c.b};if(!drag.h){const L=c.b-c.a;c.a=clamp(t-L/2,0,c.dur-L);c.b=c.a+L;drag={h:'m',t0:t,a:c.a,b:c.b};renderTrim();seekPrev(c.a)}});
  st.addEventListener('pointermove',e=>{if(!drag)return;const c=clips[sel],t=tAt(e);
    if(drag.h==='a'){c.a=clamp(t,0,c.b-.5);seekPrev(c.a)}else if(drag.h==='b'){c.b=clamp(t,c.a+.5,c.dur);seekPrev(c.b)}else{const L=drag.b-drag.a;c.a=clamp(drag.a+t-drag.t0,0,c.dur-L);c.b=c.a+L;seekPrev(c.a)}
    renderTrim()});
  const up=()=>{if(!drag)return;drag=null;renderClips();seekPrev(clips[sel].a)};st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up)}
let seekT=0;function seekPrev(t){const c=clips[sel];if(!c)return;$('trimHead').style.left=(t/c.dur*100)+'%';clearTimeout(seekT);seekT=setTimeout(()=>{if(!playing&&vid.src)vid.currentTime=t},40)}
$('tmLeft').onclick=()=>{if(sel>0){[clips[sel-1],clips[sel]]=[clips[sel],clips[sel-1]];sel--;renderClips()}};
$('tmRight').onclick=()=>{if(sel<clips.length-1){[clips[sel+1],clips[sel]]=[clips[sel],clips[sel+1]];sel++;renderClips()}};
$('tmDel').onclick=()=>{if(sel<0)return;clips.splice(sel,1);if(sel>=clips.length)sel=clips.length-1;renderClips();if(sel>=0)selectClip(sel);else{src=null;clearCanvas()}};
// style, format, durée, musique
let vsStyle='calm';
$('vsStyle').querySelectorAll('button').forEach(b=>b.onclick=()=>{vsStyle=b.dataset.s;$('vsStyle').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
  if(vsStyle==='reel'){setFmt('9:16');setDur('15')}});
function setFmt(f){$('vsFmt').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.f===f));E.asp=f;E.port=f==='4:5';E.crop={x:0,y:0,w:1,h:1};
  if(f!=='orig')fitCropToRatio();syncAsp();geomChanged();redraw();commit()}
function setDur(d){$('vsDur').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.d===d))}
$('vsFmt').querySelectorAll('button').forEach(b=>b.onclick=()=>setFmt(b.dataset.f));
$('vsDur').querySelectorAll('button').forEach(b=>b.onclick=()=>setDur(b.dataset.d));
$('vsMusicBtn').onclick=()=>{if(music){music=null;beat=null;$('musicInfo').textContent='Aucune musique';syncMusic()}else $('fMusic').click()};
function syncMusic(){$('vsMusic').textContent=music?'♪ '+music.name:'Aucune : tu l\'ajouteras sur Instagram/TikTok';$('vsMusicBtn').textContent=music?'Retirer':'Choisir'}
$('fMusic').addEventListener('change',()=>setTimeout(syncMusic,50));
$('vsTitle').oninput=()=>{$('tTitle').value=$('vsTitle').value};
$('vsGo').onclick=async()=>{if(!clips.length){libPickClips();return}
  $('amStyle').value=vsStyle==='calm'?'calm':'dyn';$('amDur').value=$('vsDur').querySelector('.on').dataset.d;$('amGrade').checked=true;
  const f=$('vsFmt').querySelector('.on').dataset.f;await $('bAutoMont').onclick();if(f!=='orig')setFmt(f);renderSimple();$('vsInfo').scrollIntoView({behavior:'smooth',block:'center'})};
$('vsExport').onclick=()=>$('bSaveVideo').click();
// lecture du film entier, plan après plan
let filmTok=0;
async function playFilm(){if(!clips.length)return;stopPlay();const tok=++filmTok;$('vsPlay').textContent='■ Arrêter';
  for(let i=0;i<clips.length&&tok===filmTok;i++){const c=clips[i];sel=i;renderSimple();
    try{await loadInto(c.url,c.a)}catch(e){continue}vidReady=true;try{await vid.play()}catch(e){break}
    await new Promise(res=>{const st=()=>{if(tok!==filmTok||vid.currentTime>=c.b-.03||vid.ended){res();return}vid.playbackRate=clamp(rateAt(c,vid.currentTime),.0625,4);pushFrame();seed=(seed+1)%997;drawPreview();
      $('trimHead').style.left=(vid.currentTime/c.dur*100)+'%';requestAnimationFrame(st)};st()});vid.pause()}
  if(tok===filmTok){filmTok++;$('vsPlay').textContent='▶ Voir le film'}}
$('vsPlay').onclick=()=>{if($('vsPlay').textContent.startsWith('■')){filmTok++;vid.pause();$('vsPlay').textContent='▶ Voir le film';return}playFilm()};

/* export vidéo (temps réel) : fondus, fondu enchaîné entre deux lecteurs, titres */
const vid2=$('vid2');
function loadEl(el,url,t){return new Promise((res,rej)=>{const ok=()=>{el.onloadeddata=null;el.onerror=null;el.onseeked=()=>{el.onseeked=null;res()};el.currentTime=t};el.onloadeddata=ok;el.onerror=()=>rej(new Error('video'));el.src=url;el.load()})}
function pushTo(el,tex,mip){if(!gl||el.readyState<2)return;gl.activeTexture(tex===texVid?gl.TEXTURE0:gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,el);if(mip){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)}else gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.activeTexture(gl.TEXTURE0)}
function makeTitle(W,H,lines){const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.textAlign='center';x.textBaseline='middle';
  x.shadowColor='rgba(0,0,0,.55)';x.shadowBlur=H*.02;x.fillStyle='#fff';
  const[a,b]=lines;if(a){x.font=`300 ${Math.round(H*.075)}px "Helvetica Neue",Roboto,system-ui,sans-serif`;if('letterSpacing' in x)x.letterSpacing=Math.round(H*.012)+'px';x.fillText(a.toUpperCase(),W/2,H*(b?.47:.5))}
  if(b){x.font=`400 ${Math.round(H*.032)}px "Helvetica Neue",Roboto,system-ui,sans-serif`;if('letterSpacing' in x)x.letterSpacing=Math.round(H*.006)+'px';x.fillStyle='rgba(255,255,255,.85)';x.fillText(b,W/2,H*(a?.57:.5))}
  return c}
function setTitleTex(c){gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,texTitle);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.activeTexture(gl.TEXTURE0)}
$('bSaveVideo').onclick=async()=>{
  if(!clips.length){toast('Ajoute d\'abord un clip');return}
  if(!window.MediaRecorder||!cv.captureStream){toast('Export vidéo non pris en charge ici');return}
  stopPlay();noEdit=true;exporting=true;$('prog').classList.add('on');$('progT').textContent='Export en cours…';$('progS').textContent='Garde l\'écran allumé, l\'export se fait en temps réel.';$('progB').style.width='0%';
  await loadEl(vid,clips[0].url,clips[0].a);src={kind:'vid',w:vid.videoWidth,h:vid.videoHeight,linear:false};geomChanged();
  const H0=+$('sRes').value,asp=G.cs[0]/G.cs[1];let W,H;if(asp>=1){H=Math.min(H0,Math.round(G.cs[1]));W=Math.round(H*asp/2)*2}else{W=Math.min(H0,Math.round(G.cs[0]));H=Math.round(W/asp/2)*2}H=Math.round(H/2)*2;
  const pw=cv.width,ph=cv.height,pz={...Z};cv.width=W;cv.height=H;Z.z=1;Z.x=Z.y=0;
  const trans=$('sTrans').value,XF=trans==='cross'?0.8:0,n=clips.length;
  const total=Math.max(.5,totalDur()-XF*(n-1));
  const tA=($('tTitle').value||'').trim(),tB=($('tSub').value||'').trim(),tE=($('tEnd').value||'').trim();
  const titleOpen=tA||tB?makeTitle(W,H,[tA,tB]):null,titleEnd=tE?makeTitle(W,H,[tE,'']):null;let curTitle=null;
  const stream=cv.captureStream(30);let ac=null,aud=null,gain=null;
  if(music){try{aud=new Audio(music.url);aud.currentTime=music.offset||0;ac=new AudioContext();const s=ac.createMediaElementSource(aud);gain=ac.createGain();const dst=ac.createMediaStreamDestination();s.connect(gain).connect(dst);stream.addTrack(dst.stream.getAudioTracks()[0])}catch(e){aud=null}}
  const types=aud?['video/mp4;codecs=avc1,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm']:['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm'];
  const mime=types.find(t=>MediaRecorder.isTypeSupported(t))||'';
  const rec=new MediaRecorder(stream,mime?{mimeType:mime,videoBitsPerSecond:H>=2160?40e6:H>=1080?16e6:8e6}:{});
  const chunks=[];rec.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};const stopped=new Promise(r=>rec.onstop=r);
  rec.start(1000);
  if(aud){try{await ac.resume();gain.gain.setValueAtTime(1,ac.currentTime);if($('cFade').checked){gain.gain.setValueAtTime(1,ac.currentTime+Math.max(0,total-1.5));gain.gain.linearRampToValueAtTime(0,ac.currentTime+total)}await aud.play()}catch(e){}}
  const bounds=[];{let t=0;for(let i=0;i<n-1;i++){t+=clipDur(clips[i])-XF;bounds.push(t+XF/2)}}
  const T0=performance.now();let cur=vid,oth=vid2,nextReady=null,cameXF=false;
  try{for(let i=0;i<n;i++){const c=clips[i],nx=clips[i+1];
      if(i>0&&!(XF&&nextReady)){await loadEl(cur,c.url,c.a)}
      cur.muted=true;cur.playbackRate=clamp(rateAt(c,cur.currentTime),.0625,4);if(cur.paused)await cur.play();
      nextReady=null;if(nx&&XF){nextReady=loadEl(oth,nx.url,nx.a).then(()=>true).catch(()=>false)}
      const cd=clipDur(c),tStart=(performance.now()-T0)/1000-(cameXF?XF:0);cameXF=false;let othPlaying=false;
      await new Promise(res=>{const step=async()=>{cur.playbackRate=clamp(rateAt(c,cur.currentTime),.0625,4);
        const t=(performance.now()-T0)/1000,local=t-tStart,remain=cd-local;
        let xf=0;if(nx&&XF&&remain<XF){if(!othPlaying&&oth.readyState>=2){othPlaying=true;oth.muted=true;oth.playbackRate=clamp(rateAt(nx,nx.a),.0625,4);oth.play().catch(()=>{})}
          if(othPlaying){xf=clamp(1-remain/XF,0,1);oth.playbackRate=clamp(rateAt(nx,oth.currentTime),.0625,4);pushTo(oth,texVid2,false)}}
        let f=$('cFade').checked?clamp(Math.min(t/0.8,(total-t)/0.8),0,1):1,fl=0;
        if(trans==='black'||trans==='white')for(const b of bounds){const dd=Math.abs(t-b);if(dd<.25){const k=1-dd/.25;if(trans==='black')f*=1-k;else fl=Math.max(fl,k*.9)}}
        let ta=0;const want=titleOpen&&t<4?titleOpen:titleEnd&&t>total-4?titleEnd:null;
        if(want){if(curTitle!==want){setTitleTex(want);curTitle=want}ta=want===titleOpen?clamp(Math.min((t-.3)/.8,(3.8-t)/.8),0,1):clamp(Math.min((t-(total-3.8))/.8,(total-.2-t)/.8),0,1)}
        pushTo(cur,texVid,true);seed=(seed+1)%997;stepBreath();drawWith({x:0,y:0,tw:W,th:H,W,H,fade:f,flash:fl,xf,title:ta});
        $('progB').style.width=(clamp(t/total,0,1)*100).toFixed(1)+'%';
        if(cur.currentTime>=c.b-0.02||cur.ended||local>cd+1.5){cur.pause();res()}else requestAnimationFrame(step)};step()});
      if(nx&&XF){const ok=await nextReady;if(ok){if(!othPlaying){oth.muted=true;await oth.play().catch(()=>{})}const tmp=cur;cur=oth;oth=tmp;nextReady=true;cameXF=true}else nextReady=null}
    }}
  catch(e){console.warn(e);toast('Erreur pendant l\'export')}
  vid.pause();vid2.pause();rec.stop();await stopped;if(aud){aud.pause();ac.close()}
  exporting=false;noEdit=false;jit={x:0,y:0,e:0};cv.width=pw;cv.height=ph;Object.assign(Z,pz);
  const ext=(rec.mimeType||mime).includes('mp4')?'mp4':'webm';const blob=new Blob(chunks,{type:ext==='mp4'?'video/mp4':'video/webm'});
  $('progT').textContent='Enregistrement…';
  await saveBlob(blob,'montage_'+new Date().toISOString().slice(0,16).replace(/[:T]/g,'-')+'.'+ext,blob.type,p=>$('progB').style.width=(p*100).toFixed(0)+'%',' · '+W+'×'+H);
  $('prog').classList.remove('on');if(sel>=0)selectClip(sel)};

/* ================= masques : ciel (détection), sujet et arrière-plan (IA embarquée) ================= */
let masks={},maskSel='sky',skyArr=null,subArr=null,MW=0,MH=0;
const MASKS=[['sky','Ciel'],['sub','Sujet'],['bg','Arrière-plan'],['grad','Dégradé']];
const MSL=[['exp','Exposition',-2,2,.05],['con','Contraste',-1,1,.02],['temp','Température',-1,1,.02],['sat','Saturation',-1,1,.02],['cla','Clarté',-1,1,.02]];
{const ch=$('maskChips');MASKS.forEach(([k,l])=>{const b=document.createElement('button');b.textContent=l;b.dataset.k=k;b.onclick=()=>{maskSel=k;syncMask();redraw()};ch.append(b)});
  const box=$('slMask');for(const[k,lab,mn,mx,st] of MSL.concat([['blur','Flou (portrait)',0,1,.02]])){const r=document.createElement('div');r.className='row';r.dataset.k=k;
    r.innerHTML=`<label>${lab}</label><input type="range" min="${mn}" max="${mx}" step="${st}"><output></output>`;box.append(r);const inp=r.querySelector('input'),out=r.querySelector('output');
    inp.oninput=()=>{E.m[maskSel][k]=+inp.value;$('maskChips').querySelector('[data-k='+maskSel+']').classList.toggle('act',maskActive(maskSel));out.textContent=k==='exp'?(inp.value>0?'+':'')+(+inp.value).toFixed(1):Math.round(inp.value*100);redraw()};inp.onchange=commit;
    r.querySelector('label').onclick=()=>{E.m[maskSel][k]=0;syncMask();redraw();commit()}}}
const maskActive=k=>k==='grad'?!!(E.v.gexp||E.v.gtemp||E.v.gsat):Object.values(E.m[k]).some(v=>v)&&(k==='sky'?masks.sky:masks.sub);
function syncMask(){if(!E.m)E.m=defM();$('maskChips').querySelectorAll('button').forEach(b=>{b.classList.toggle('on',b.dataset.k===maskSel);b.classList.toggle('act',maskActive(b.dataset.k))});
  const grad=maskSel==='grad';$('slSky').style.display=grad?'':'none';$('slMask').style.display=grad?'none':'';
  $('slMask').querySelectorAll('.row').forEach(r=>{const k=r.dataset.k;r.style.display=(k==='blur'&&maskSel!=='bg')?'none':'';if(grad)return;const v=E.m[maskSel][k]||0;r.querySelector('input').value=v;r.querySelector('output').textContent=k==='exp'?(v>0?'+':'')+v.toFixed(1):Math.round(v*100)});
  const ok=maskSel==='sky'?masks.sky:maskSel==='grad'?true:masks.sub;
  $('bDetect').style.display=grad?'none':'';$('tapRow').style.display=$('brushRow').style.display=$('brushSize').style.display=grad||!src||src.kind!=='img'?'none':'';if(tapMode)setTap(tapMode);$('bDetect').textContent=maskSel==='sky'?(masks.sky?'Redétecter le ciel':'Détecter le ciel'):(masks.sub?'Redétecter le sujet':'Détecter le sujet (IA)');
  $('maskInfo').textContent=grad?'Filtre gradué : agit sur le haut de l\'image, avec un fondu progressif.':!src||src.kind!=='img'?'Les masques IA fonctionnent sur les photos.':ok?(maskSel==='sky'?'Ciel détecté. Règle-le indépendamment du reste.':maskSel==='sub'?'Sujet détecté par l\'IA.':'Arrière-plan = tout sauf le sujet. Le flou imite un grand objectif.'):maskSel==='sky'?'Aucun ciel détecté pour l\'instant.':'Lance la détection : 5 à 15 s la première fois.'}
$('bMaskReset').onclick=()=>{if(maskSel==='grad'){E.v.gexp=E.v.gtemp=E.v.gsat=0;syncSliders()}else E.m[maskSel]=defM()[maskSel];syncMask();redraw();commit();toast('Masque remis à zéro')};
$('bMaskClear').onclick=()=>{E.m=defM();E.v.gexp=E.v.gtemp=E.v.gsat=0;masks={};skyArr=subArr=null;uploadMask();syncSliders();syncMask();redraw();commit();toast('Tous les masques sont retirés : l\'image est réglée globalement')};
$('bDetect').onclick=async()=>{if(!src||src.kind!=='img'){toast('Ouvre d\'abord une photo');return}if(maskSel==='sky')detectSky(false);else await detectSubject()};
function maskDims(){const w=src.w,h=src.h,k=1024/Math.max(w,h);return[Math.max(1,Math.round(w*k)),Math.max(1,Math.round(h*k))]}
function uploadMask(){if(!gl)return;gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,texMask);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  if(!skyArr&&!subArr){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));gl.activeTexture(gl.TEXTURE0);return}
  const n=MW*MH,d=new Uint8Array(n*4);for(let i=0;i<n;i++){const sk=skyArr?skyArr[i]:0,su=subArr?subArr[i]:0;d[i*4]=sk*255;d[i*4+1]=su*255;d[i*4+2]=subArr?(1-su)*255:0;d[i*4+3]=255}
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,MW,MH,0,gl.RGBA,gl.UNSIGNED_BYTE,d);gl.activeTexture(gl.TEXTURE0)}
function boxBlur(a,w,h,r,passes){const t=new Float32Array(a.length);for(let p=0;p<passes;p++){
  for(let y=0;y<h;y++){let s=0;for(let x=-r;x<=r;x++)s+=a[y*w+clamp(x,0,w-1)];for(let x=0;x<w;x++){t[y*w+x]=s/(2*r+1);s+=a[y*w+clamp(x+r+1,0,w-1)]-a[y*w+clamp(x-r,0,w-1)]}}
  for(let x=0;x<w;x++){let s=0;for(let y=-r;y<=r;y++)s+=t[clamp(y,0,h-1)*w+x];for(let y=0;y<h;y++){a[y*w+x]=s/(2*r+1);s+=t[clamp(y+r+1,0,h-1)*w+x]-t[clamp(y-r,0,h-1)*w+x]}}}return a}
/* --- ciel : graines « couleur de ciel » sur le bord haut, croissance par similarité locale --- */
function maskPixels(){const s=srcCanvasForAnalysis();[MW,MH]=maskDims();ana.width=MW;ana.height=MH;actx.drawImage(s,0,0,MW,MH);return actx.getImageData(0,0,MW,MH).data}
function labArr(d,n){const A=new Float32Array(n*3);for(let i=0;i<n;i++){const l=rgb2lab(d[i*4]/255,d[i*4+1]/255,d[i*4+2]/255);A[i*3]=l[0];A[i*3+1]=l[1];A[i*3+2]=l[2]}
  const w=MW,h=MH;if(w*h===n){const ch=new Float32Array(n);for(let k=0;k<3;k++){for(let i=0;i<n;i++)ch[i]=A[i*3+k];boxBlur(ch,w,h,1,2);for(let i=0;i<n;i++)A[i*3+k]=ch[i]}}return A}
function gradArr(Lb,w,h){const L=new Float32Array(w*h);for(let i=0;i<w*h;i++)L[i]=Lb[i*3];boxBlur(L,w,h,1,1);const g=new Float32Array(w*h);for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){const i=y*w+x;g[i]=(Math.abs(L[i+2]-L[i-2])+Math.abs(L[i+2*w]-L[i-2*w]))/4}return g}
const skyLike=(L,a,b,g)=>g<3.5&&((L>45&&b<-4&&b>-65&&a<14)||(L>78&&Math.hypot(a,b)<9));
function grow(seeds,w,h,ok){const seen=new Uint8Array(w*h),q=[];for(const i of seeds)if(!seen[i]&&ok(i,i)){seen[i]=1;q.push(i)}
  while(q.length){const i=q.pop(),x=i%w;for(const j of[x>0?i-1:-1,x<w-1?i+1:-1,i-w,i+w]){if(j<0||j>=w*h||seen[j])continue;if(ok(j,i)){seen[j]=1;q.push(j)}}}return seen}
function detectSky(silent){if(!src||src.kind!=='img')return;const d=maskPixels(),w=MW,h=MH,n=w*h,Lb=labArr(d,n),g=gradArr(Lb,w,h);
  const Ls0=[];for(let i=0;i<n;i+=7)Ls0.push(Lb[i*3]);Ls0.sort((a,b)=>a-b);const P70=Ls0[Math.floor(Ls0.length*.7)];
  const r9=E.r90,seeds=[],edge=r9%2?h:w;for(let k=1;k<edge-1;k++){const oy=Math.max(2,Math.round(h*.015)),ox=Math.max(2,Math.round(w*.015)),i=r9===0?oy*w+k:r9===2?(h-1-oy)*w+k:r9===1?k*w+ox:k*w+w-1-ox;const L=Lb[i*3];const bb=Lb[i*3+2];if(skyLike(L,Lb[i*3+1],bb,g[i])&&(bb<-20&&L>45||L>=Math.min(P70,80)))seeds.push(i)}
  if(seeds.length<edge*.12)seeds.length=0;
  if(seeds.length<3){skyArr=null;masks.sky=false;uploadMask();syncMask();if(!silent)toast('Pas de ciel détecté : touche le ciel sur la photo');if(!silent)setTap('add');return}
  const Ls=seeds.map(i=>Lb[i*3]).sort((a,b)=>a-b),Lmin=Ls[Math.floor(Ls.length*.1)]-8;let ma=0,mb=0;for(const i of seeds){ma+=Lb[i*3+1];mb+=Lb[i*3+2]}ma/=seeds.length;mb/=seeds.length;
  const seen=grow(seeds,w,h,(j,i)=>{const L=Lb[j*3];if(L<Lmin||g[j]>6||Math.hypot(Lb[j*3+1]-ma,Lb[j*3+2]-mb)>14)return false;const dE=Math.hypot(L-Lb[i*3],Lb[j*3+1]-Lb[i*3+1],Lb[j*3+2]-Lb[i*3+2]);return dE<3.2&&(skyLike(L,Lb[j*3+1],Lb[j*3+2],g[j])||dE<1.6)});
  refineSky(seen,Lb,g,w,h);
  const a=new Float32Array(n);let cnt=0;for(let i=0;i<n;i++){a[i]=seen[i];cnt+=seen[i]}
  if(cnt<n*.03){skyArr=null;masks.sky=false;uploadMask();syncMask();if(!silent){toast('Pas de ciel détecté : touche le ciel sur la photo');setTap('add')}return}
  boxBlur(a,w,h,1,1);skyArr=a;masks.sky=true;uploadMask();syncMask();redraw();if(!silent)toast('Ciel détecté. Touche une zone pour en ajouter ou en retirer.')}
/* raffinement : un modèle de couleur du ciel rattrape le ciel entre les barreaux, les antennes et le long des toits */
function refineSky(seen,Lb,g,w,h){const n=w*h;let c=0,m=[0,0,0],q=[0,0,0];for(let i=0;i<n;i++)if(seen[i]){c++;for(let k=0;k<3;k++){const v=Lb[i*3+k];m[k]+=v;q[k]+=v*v}}
  if(c<50)return;const sd=[0,0,0];for(let k=0;k<3;k++){m[k]/=c;sd[k]=Math.max(k?2.5:4,Math.sqrt(Math.max(0,q[k]/c-m[k]*m[k])))}
  const z=new Float32Array(n);for(let i=0;i<n;i++)z[i]=seen[i];boxBlur(z,w,h,Math.round(Math.max(w,h)*.06),1);
  for(let i=0;i<n;i++){if(seen[i]||z[i]<.01)continue;let d=0;for(let k=0;k<3;k++){const t=(Lb[i*3+k]-m[k])/sd[k];d+=t*t}
    const L=Lb[i*3],C=Math.hypot(Lb[i*3+1],Lb[i*3+2]),cloud=L>82&&C<12&&g[i]<4&&z[i]>.15;if(d<9||cloud)seen[i]=1}}
/* --- pinceau et gomme --- */
const brush={mode:null,size:42};
function setBrush(m){brush.mode=m;if(m)setTap(null);$('bBrush').classList.toggle('main',m==='add');$('bErase').classList.toggle('main',m==='erase');
  const h=$('tapHint');h.classList.toggle('on',!!m);if(m){h.textContent=(m==='add'?'Peins ':'Gomme ')+({sky:'le ciel',sub:'le sujet',bg:'l\'arrière-plan'}[maskSel]||'')+' · 2 doigts pour zoomer';if(!showMask){showMask=true;$('cShowMask').checked=true;redraw()}}}
$('bBrush').onclick=()=>setBrush(brush.mode==='add'?null:'add');$('bErase').onclick=()=>setBrush(brush.mode==='erase'?null:'erase');
$('s_bsize').oninput=e=>{brush.size=+e.target.value;$('o_bsize').textContent=brush.size};
function paintAt(cx,cy,last){if(!src||src.kind!=='img'||maskSel==='grad')return;if(!MW)[MW,MH]=maskDims();const n=MW*MH;
  let arr,inv=false;if(maskSel==='sky'){if(!skyArr)skyArr=new Float32Array(n);arr=skyArr;masks.sky=true}else{if(!subArr)subArr=new Float32Array(n);arr=subArr;masks.sub=true;inv=maskSel==='bg'}
  const r=cv.getBoundingClientRect(),rad=Math.max(1.5,brush.size/r.width/Z.z*(G.cs[0]/G.img[0])*MW),add=(brush.mode==='add')!==inv;
  const pts=[[cx,cy]];if(last){const d=Math.hypot((cx-last[0])*r.width,(cy-last[1])*r.height),k=Math.ceil(d/(brush.size*.25));for(let i=1;i<k;i++)pts.push([last[0]+(cx-last[0])*i/k,last[1]+(cy-last[1])*i/k])}
  for(const[px,py] of pts){const uv=canvasToUV(px,py),mx=uv[0]*MW,my=uv[1]*MH;
    for(let y=Math.max(0,Math.floor(my-rad));y<=Math.min(MH-1,Math.ceil(my+rad));y++)for(let x=Math.max(0,Math.floor(mx-rad));x<=Math.min(MW-1,Math.ceil(mx+rad));x++){
      const d=Math.hypot(x-mx,y-my)/rad;if(d>1)continue;const f=d<.6?1:1-(d-.6)/.4,i=y*MW+x;arr[i]=add?Math.max(arr[i],f):Math.min(arr[i],1-f)}}}
let brushRaf=0;const brushUpload=()=>{if(brushRaf)return;brushRaf=requestAnimationFrame(()=>{brushRaf=0;if(subArr&&skyArr&&maskSel!=='sky')for(let i=0;i<skyArr.length;i++)skyArr[i]*=1-subArr[i];uploadMask();redraw()})};
{const st=$('stage'),cur=$('brushCur');let stroke=null,npt=0;
  const rl=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]};
  const showCur=e=>{if(!brush.mode){cur.style.display='none';return}const sr=st.getBoundingClientRect();cur.style.display='block';cur.style.width=cur.style.height=brush.size*2+'px';cur.style.left=(e.clientX-sr.left-brush.size)+'px';cur.style.top=(e.clientY-sr.top-brush.size)+'px'};
  st.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;npt++;if(!brush.mode)return;if(npt===1){const p=rl(e);stroke=p;paintAt(p[0],p[1],null);brushUpload();showCur(e)}else{stroke=null;cur.style.display='none'}},true);
  st.addEventListener('pointermove',e=>{if(!brush.mode||!stroke||npt!==1)return;const p=rl(e);paintAt(p[0],p[1],stroke);stroke=p;brushUpload();showCur(e)},true);
  const end=e=>{npt=Math.max(0,npt-1);if(stroke){stroke=null;syncMask();commit()}if(!npt)cur.style.display='none'};st.addEventListener('pointerup',end,true);st.addEventListener('pointercancel',end,true)}
/* --- désignation au toucher --- */
let tapMode=null;
function setTap(m){tapMode=m;if(m&&brush.mode)setBrush(null);$('bTapAdd').classList.toggle('main',m==='add');$('bTapDel').classList.toggle('main',m==='del');
  const h=$('tapHint');h.classList.toggle('on',!!m);if(m)h.textContent=(m==='add'?'Touche ':'Touche pour retirer ')+(maskSel==='sky'?'le ciel':'un sujet');
  if(m&&!showMask){showMask=true;$('cShowMask').checked=true;redraw()}}
$('bTapAdd').onclick=()=>setTap(tapMode==='add'?null:'add');$('bTapDel').onclick=()=>setTap(tapMode==='del'?null:'del');
function canvasToUV(cx,cy){const v=[Z.x+cx/Z.z,Z.y+cy/Z.z];let p=[(v[0]-.5)*G.cs[0]+G.off[0],(v[1]-.5)*G.cs[1]+G.off[1]];const a=E.v.ang*DEG,c=Math.cos(a),s=Math.sin(a);p=[c*p[0]-s*p[1],s*p[0]+c*p[1]];
  const q=E.r90===0?p:E.r90===1?[p[1],-p[0]]:E.r90===2?[-p[0],-p[1]]:[-p[1],p[0]];return[(q[0]+G.img[0]/2)/G.img[0],(q[1]+G.img[1]/2)/G.img[1]]}
async function onMaskTap(cx,cy){if(!src||src.kind!=='img'||maskSel==='grad')return;const uv=canvasToUV(cx,cy);if(uv[0]<0||uv[1]<0||uv[0]>1||uv[1]>1)return;
  if(!MW)[MW,MH]=maskDims();const px=Math.min(MW-1,Math.floor(uv[0]*MW)),py=Math.min(MH-1,Math.floor(uv[1]*MH)),i0=py*MW+px;
  if(maskSel==='sky'){
    if(tapMode==='add'){const d=maskPixels(),n=MW*MH,Lb=labArr(d,n),g=gradArr(Lb,MW,MH),L0=Lb[i0*3];
      const seen=grow([i0],MW,MH,(j,i)=>{if(j===i)return true;const dE=Math.hypot(Lb[j*3]-Lb[i*3],Lb[j*3+1]-Lb[i*3+1],Lb[j*3+2]-Lb[i*3+2]);return dE<3.5&&g[j]<7&&Math.abs(Lb[j*3]-L0)<18});
      const a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=seen[i];boxBlur(a,MW,MH,1,2);if(!skyArr)skyArr=new Float32Array(n);for(let i=0;i<n;i++)skyArr[i]=Math.max(skyArr[i],a[i]);masks.sky=true}
    else if(skyArr){removeAt(skyArr,i0)}
  }else{
    if(tapMode==='add')await subjectAt(uv);else if(subArr){removeAt(subArr,i0);if(!subArr.some(v=>v>.5))masks.sub=false}}
  if(subArr&&skyArr)for(let i=0;i<skyArr.length;i++)skyArr[i]*=1-subArr[i];
  uploadMask();syncMask();redraw();commit()}
function removeAt(arr,i0){if(arr[i0]<.3){toast('Rien à retirer à cet endroit');return}const seen=grow([i0],MW,MH,j=>arr[j]>.15);for(let i=0;i<arr.length;i++)if(seen[i])arr[i]=0}
/* sujet autour d'un point touché : l'IA travaille sur un zoom de la zone, ce qui trouve aussi les petits sujets */
async function subjectAt(uv){$('busy').classList.add('on');$('busy').textContent='L\'IA cherche le sujet touché…';await sleep(40);
  try{const sess=await loadOrt(),s=srcCanvasForAnalysis(),sw=s.width,sh=s.height,R=1024;if(!MW)[MW,MH]=maskDims();const n=MW*MH;
    const i0=Math.min(MH-1,Math.floor(uv[1]*MH))*MW+Math.min(MW-1,Math.floor(uv[0]*MW)),px=i0%MW,py=(i0/MW)|0;
    for(const frac of[.2,.34,.55]){$('busy').textContent='L\'IA cherche le sujet touché… ('+Math.round(frac*100)+' %)';
      const side=Math.max(64,Math.round(Math.max(sw,sh)*frac)),cw=Math.min(side,sw),ch=Math.min(side,sh);
      const x0=Math.round(clamp(uv[0]*sw-cw/2,0,sw-cw)),y0=Math.round(clamp(uv[1]*sh-ch/2,0,sh-ch));
      const o=await runIsnet(sess,s,x0,y0,cw,ch),a=new Float32Array(n);
      for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const ix=(x+.5)/MW*sw-x0,iy=(y+.5)/MH*sh-y0;if(ix<0||iy<0||ix>=cw||iy>=ch)continue;a[y*MW+x]=clamp((o[Math.floor(iy/ch*R)*R+Math.floor(ix/cw*R)]-.25)/.4,0,1)}
      let seed=i0,best=1e9;const rad=Math.max(3,Math.round(MW*.025));if(a[i0]<.5)for(let y=Math.max(0,py-rad);y<=Math.min(MH-1,py+rad);y++)for(let x=Math.max(0,px-rad);x<=Math.min(MW-1,px+rad);x++){const j=y*MW+x,dd=(x-px)**2+(y-py)**2;if(a[j]>.5&&dd<best){best=dd;seed=j}}
      if(a[seed]<.5)continue;
      const keep=grow([seed],MW,MH,j=>a[j]>.12);if(!subArr)subArr=new Float32Array(n);for(let i=0;i<n;i++)if(keep[i])subArr[i]=Math.max(subArr[i],a[i]);
      boxBlur(subArr,MW,MH,1,1);masks.sub=true;$('busy').classList.remove('on');toast('Sujet ajouté. Touche un autre sujet pour l\'ajouter aussi.');return}
    $('busy').classList.remove('on');toast('Aucun sujet trouvé à cet endroit, touche plus précisément')}
  catch(e){console.warn(e);$('busy').classList.remove('on');toast('Détection IA impossible : '+(e.message||e),4000)}}
async function runIsnet(sess,s,x0,y0,cw,ch){const R=1024,c=document.createElement('canvas');c.width=c.height=R;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(s,x0,y0,cw,ch,0,0,R,R);
  const d=x.getImageData(0,0,R,R).data,S=R*R,f=new Float32Array(3*S);for(let i=0,j=0;i<d.length;i+=4,j++){f[j]=(d[i]-128)/256;f[j+S]=(d[i+1]-128)/256;f[j+2*S]=(d[i+2]-128)/256}
  const out=await sess.run({input:new ort.Tensor('float32',f,[1,3,R,R])});return out[sess.outputNames[0]].data}
let ortSession=null;
async function loadOrt(){if(ortSession)return ortSession;
  if(!window.ort){await new Promise((res,rej)=>{const sc=document.createElement('script');sc.src='ort/ort.wasm.min.js';sc.onload=res;sc.onerror=()=>rej(new Error('ort'));document.head.append(sc)})}
  ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths=new URL('ort/',location.href).href;
  ortSession=await ort.InferenceSession.create('models/isnet.onnx',{executionProviders:['wasm'],graphOptimizationLevel:'all'});return ortSession}
async function detectSubject(silent){if(!src||src.kind!=='img')return false;$('busy').classList.add('on');$('busy').textContent='L\'IA cherche le sujet…';await sleep(40);
  try{const sess=await loadOrt(),s=srcCanvasForAnalysis(),o=await runIsnet(sess,s,0,0,s.width,s.height),R=1024;
    [MW,MH]=maskDims();const a=new Float32Array(MW*MH);let cov=0;for(let y=0;y<MH;y++)for(let xx=0;xx<MW;xx++){const v=clamp((o[Math.min(R-1,Math.floor((y+.5)/MH*R))*R+Math.min(R-1,Math.floor((xx+.5)/MW*R))]-.3)/.4,0,1);a[y*MW+xx]=v;cov+=v}
    cov/=MW*MH;$('busy').classList.remove('on');
    if(cov<.004||cov>.85){subArr=null;masks.sub=false;uploadMask();syncMask();redraw();if(!silent){toast('Pas de sujet net sur l\'ensemble : touche le sujet sur la photo',4500);setTap('add')}return false}
    boxBlur(a,MW,MH,1,1);subArr=a;masks.sub=true;
    if(skyArr)for(let i=0;i<skyArr.length;i++)skyArr[i]*=1-subArr[i];
    uploadMask();syncMask();redraw();if(!silent)toast('Sujet détecté. Touche pour ajouter un autre sujet ou en retirer un.',3500);return true}
  catch(e){console.warn(e);$('busy').classList.remove('on');toast('Détection IA impossible : '+(e.message||e),4000);return false}}

/* ================= assistant de style (phrases en français → réglages) ================= */
const KW=[
 [/froid|bleut|glac|hiver/, {temp:-.25}],[/chaud|dor|soleil|été|ete\b/, {temp:.25}],
 [/dramatique|intense|épique|epique|sombre et/, {con:.3,cla:.3,vig:.3,hi:-.2,gexp:-.35}],[/doux|douceur|tendre|pastel|rêveur|reveur/, {con:-.2,cla:-.2,hal:.12,bloom:.15}],
 [/lumineux|clair|éclair|eclair/, {exp:.4,sh:.2}],[/sombre|nocturne|obscur/, {exp:-.4}],[/contrast/, {con:.3}],[/plat|flat|log/, {con:-.3}],
 [/satur|vif|coloré|colore|pêchu|pechu/, {vib:.3,sat:.1}],[/désatur|desatur|terne|délavé|delave|fade/, {sat:-.3}],
 [/brume|brumeux|atmosph|vaporeux|rêve|reve/, {deh:-.3,bloom:.2}],[/net\b|nette|détail|detail|piqué|pique/, {sharp:.4,tex:.3}],[/grain|argentique|pellicule/, {grain:.35}],
 [/voile|dehaze|clarifi/, {deh:.4}],[/vignet/, {vig:.4}],[/ciel/, {gexp:-.4,gsat:.2}]];
const KLOOK=[[/noir et blanc|n&b|monochrome/,'hp5'],[/vintage|rétro|retro|nostalg|années 70|annees 70/,'gold'],[/cinéma|cinema|ciné\b|cine\b|cinématograph|cinematograph/,'vision3'],[/néon|neon|nuit urbaine/,'cyberpunk'],[/portrait|peau/,'portra']];
function assistant(txt){const t=txt.toLowerCase();if(!t.trim())return;const done=[];
  for(const lk of LOOKS)if(lk.id!=='none'&&t.includes(lk.name.toLowerCase().split(/[:+]/)[0].trim())){E.look=lk.id;done.push('look '+lk.name);break}
  if(!done.length)for(const[re,id] of KLOOK)if(re.test(t)){E.look=id;done.push('look '+LOOKS.find(l=>l.id===id).name);break}
  for(const[re,d] of KW){const m=t.match(re);if(!m)continue;const before=t.slice(Math.max(0,m.index-18),m.index);
    let k=1;if(/très|tres|beaucoup|vraiment|super|ultra/.test(before))k=1.7;if(/un peu|légèrement|legerement|léger|leger/.test(before))k=.5;if(/moins|pas trop|sans/.test(before))k=-k;
    for(const[key,v] of Object.entries(d))E.v[key]=+clamp((E.v[key]||0)+v*k,-1,1).toFixed(2);done.push(m[0])}
  onLookChanged(true);syncSliders();redraw();commit();$('aInfo').textContent=done.length?'Appliqué : '+done.join(', ')+'. Ajuste ensuite si besoin.':'Je n\'ai pas reconnu de mot-clé. Essaie : froid, dramatique, doux, cinéma, vintage, « style Dune »…'}
$('aGo').onclick=()=>assistant($('aText').value);$('aText').addEventListener('keydown',e=>{if(e.key==='Enter')assistant($('aText').value)});

/* ================= série de photos (traitement par lot) ================= */
$('fBatch').onchange=async e=>{const fs=[...e.target.files];e.target.value='';if(!fs.length)return;
  const autoEach=$('cBatchAuto').checked,needSub=['sub','bg'].some(k=>Object.values(E.m[k]).some(v=>v));let ok=0;
  $('prog').classList.add('on');
  for(let i=0;i<fs.length;i++){$('progT').textContent='Série : photo '+(i+1)+' sur '+fs.length;$('progS').textContent=fs[i].name;$('progB').style.width=(i/fs.length*100)+'%';
    try{await openPhoto(fs[i]);if(!photo)continue;if(autoEach)auto();if(needSub)await detectSubject(true);await exportPhoto('jpg',true);ok++}catch(err){console.warn(err)}}
  $('prog').classList.remove('on');toast(ok+' photo(s) exportée(s) dans la galerie',5000)};

/* ================= bibliothèque : galerie du téléphone, notes, favoris, retouches mémorisées ================= */
const NAT=window.StudioNative;
let libMeta=load('sc_lib',{}),curLib=null;
const LIB={pick:false,folder:{i:load('sc_alb_i',''),v:load('sc_alb_v','')},kind:'i',items:[],offset:0,done:false,loading:false,filt:'all',sel:new Set(),selecting:false,started:false};
let libSaveT=0;const saveLib=()=>{clearTimeout(libSaveT);libSaveT=setTimeout(()=>{let j=JSON.stringify(libMeta);
  if(j.length>3.5e6){const ks=Object.keys(libMeta).filter(k=>libMeta[k].e).sort((a,b)=>(libMeta[a].t||0)-(libMeta[b].t||0));for(const k of ks.slice(0,Math.ceil(ks.length/3)))delete libMeta[k].e;j=JSON.stringify(libMeta)}
  try{localStorage.setItem('sc_lib',j)}catch(e){}},400)};
const isSmallCam=it=>it.k==='i'&&it.w>0&&it.w*it.h<3.5e6&&(/snap\s*bridge/i.test(it.folder||'')||/^(dsc|_dsc|z6|_z6)/i.test(it.name||''));
const keyOf=it=>it.k+it.id,isRaw=n=>/\.(nef|nrw|dng|arw|cr2|cr3|raf|rw2|orf)$/i.test(n||'');
$('stage').append($('rate'));
function libStart(){if(LIB.started)return;LIB.started=true;
  if(!NAT||!NAT.listMedia){$('libGrid').innerHTML='';$('libMore').textContent='La bibliothèque fonctionne dans l\'application Android : elle lit directement la galerie du téléphone.';return}
  if(!NAT.hasMediaPermission()){askPerm();return}libReload()}
function askPerm(){$('libGrid').innerHTML='';const m=$('libMore');m.innerHTML='';const t=document.createElement('div');t.textContent='Pour afficher tes photos et vidéos ici, Studio Ciné a besoin d\'accéder à ta galerie. Rien ne quitte ton téléphone.';
  const b=document.createElement('button');b.className='btn main';b.style.marginTop='10px';b.textContent='Autoriser l\'accès à mes photos';b.onclick=()=>NAT.requestMediaPermission();m.append(t,b)}
window.__onMediaPerm=ok=>{if(ok)libReload();else askPerm()};
function libReload(){renderAlbums();LIB.items=[];LIB.offset=0;LIB.done=false;$('libGrid').innerHTML='';lastDay='';libMore()}
/* albums : dossiers de la galerie (SnapBridge, DJI, Appareil photo…) */
const albRank=n=>/snap\s*bridge/i.test(n)?0:/^(dji|dji album|lito)/i.test(n)?1:/^(camera|appareil photo)$/i.test(n)?2:/studiocine/i.test(n)?3:9;
function renderAlbums(){const box=$('libAlb');if(!box)return;box.innerHTML='';if(!NAT||!NAT.listFolders){box.style.display='none';return}
  let fs=[];try{fs=JSON.parse(NAT.listFolders(LIB.kind))}catch(e){}
  fs.sort((a,b)=>albRank(a.name)-albRank(b.name));const cur=LIB.folder[LIB.kind]||'';
  if(cur&&!fs.some(f=>f.name===cur)){LIB.folder[LIB.kind]='';save('sc_alb_'+LIB.kind,'');return renderAlbums()}
  const tot=fs.reduce((s,f)=>s+f.n,0);
  const mk=(name,label,n,cover,k)=>{const b=document.createElement('button');b.className='alb'+(name===cur?' on':'');
    const c=document.createElement('div');c.className='c';if(cover)c.style.backgroundImage="url('/media/thumb/"+k+"/"+cover+"')";else c.textContent='▦';
    const t=document.createElement('div');t.className='t';t.textContent=label;const nn=document.createElement('div');nn.className='n';nn.textContent=n;
    b.append(c,t,nn);b.onclick=()=>{if(LIB.folder[LIB.kind]===name)return;LIB.folder[LIB.kind]=name;save('sc_alb_'+LIB.kind,name);$('libSelX').onclick();libReload()};return b};
  box.append(mk('','Tout',tot,fs[0]&&fs[0].cover,fs[0]&&fs[0].k));
  for(const f of fs)box.append(mk(f.name,f.name==='Camera'?'Appareil photo':f.name,f.n,f.cover,f.k))}
let lastDay='';
function libMore(){if(LIB.loading||LIB.done||!NAT)return;LIB.loading=true;$('libMore').textContent='Chargement…';
  let arr=[];try{arr=JSON.parse(NAT.listMediaIn?NAT.listMediaIn(LIB.kind,LIB.folder[LIB.kind]||'',LIB.offset,150):NAT.listMedia(LIB.kind,LIB.offset,150))}catch(e){}
  LIB.offset+=arr.length;if(arr.length<150)LIB.done=true;LIB.items.push(...arr);renderLibItems(arr);LIB.loading=false;
  $('libMore').textContent=LIB.done?(LIB.items.length?LIB.items.length+' élément(s)':'Aucun élément trouvé dans la galerie.'):'';
  if(!LIB.done&&$('lib').scrollHeight<=$('lib').clientHeight+200)setTimeout(libMore,50)}
$('lib').addEventListener('scroll',()=>{const l=$('lib');if(l.scrollTop+l.clientHeight>l.scrollHeight-600)libMore()});
const fmtDay=t=>new Date(t).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
function passFilt(it){const m=libMeta[keyOf(it)]||{};switch(LIB.filt){case'fav':return!!m.f;case'r3':return(m.r||0)>=3;case'raw':return isRaw(it.name);case'ed':return!!m.e;case'rej':return!!m.x;default:return!m.x}}
function renderLibItems(arr){const g=$('libGrid');
  for(const it of arr){if(!passFilt(it))continue;const day=new Date(it.date).toDateString();
    if(day!==lastDay){lastDay=day;const h=document.createElement('h4');h.textContent=fmtDay(it.date);g.append(h)}
    g.append(libCell(it))}}
function libCell(it){const k=keyOf(it),m=libMeta[k]||{},b=document.createElement('button');b.className='li'+(LIB.sel.has(k)?' sel':'')+(m.x?' rej':'');b.dataset.k=k;
  const img=document.createElement('img');img.loading='lazy';img.decoding='async';img.alt='';img.src='/media/thumb/'+it.k+'/'+it.id;
  img.onerror=()=>{img.remove();const p=document.createElement('span');p.className='ph';p.textContent=(it.name||'').split('.').pop().toUpperCase();b.prepend(p)};b.append(img);
  const bd=document.createElement('span');bd.className='bd';const add=(t,c)=>{const x=document.createElement('span');x.textContent=t;if(c)x.className=c;bd.append(x)};
  if(isRaw(it.name))add('RAW','raw');if(isSmallCam(it))add('2 Mpx','raw');if(m.r)add('★'+m.r);if(m.f)add('♥');if(m.e)add('✎');if(it.k==='v')add('▶');b.append(bd);
  let lp=0;b.addEventListener('pointerdown',()=>{lp=setTimeout(()=>{lp=-1;LIB.selecting=true;toggleSel(k,b)},480)});
  b.addEventListener('pointerup',()=>{if(lp>0)clearTimeout(lp)});b.addEventListener('pointerleave',()=>{if(lp>0)clearTimeout(lp)});
  b.onclick=()=>{if(lp===-1){lp=0;return}if(LIB.selecting||LIB.pick)toggleSel(k,b);else openFromLib(it)};return b}
function toggleSel(k,b){if(LIB.sel.has(k))LIB.sel.delete(k);else LIB.sel.add(k);b.classList.toggle('sel',LIB.sel.has(k));if(!LIB.sel.size)LIB.selecting=false;updSelBar()}
function updSelBar(){const bar=$('libSelBar');bar.classList.toggle('on',LIB.selecting||LIB.pick);bar.classList.toggle('pick',LIB.pick);
  $('libSelN').textContent=LIB.pick?(LIB.sel.size?LIB.sel.size+' clip(s) choisi(s)':'Touche les vidéos à ajouter au montage'):LIB.sel.size+' sélectionnée(s) · appui long pour sélectionner';$('libAddClips').disabled=!LIB.sel.size}
$('libSelX').onclick=()=>{const wasPick=LIB.pick;LIB.sel.clear();LIB.selecting=false;LIB.pick=false;updSelBar();if(wasPick)setMode('video');document.querySelectorAll('.li.sel').forEach(e=>e.classList.remove('sel'))};
$('libKind').querySelectorAll('button').forEach(b=>b.onclick=()=>{if(LIB.kind===b.dataset.k)return;LIB.kind=b.dataset.k;$('libKind').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));if(LIB.pick&&LIB.kind!=='v')LIB.pick=false;LIB.sel.clear();LIB.selecting=false;updSelBar();libReload()});
function libPickClips(){if(!NAT||!NAT.listMedia){$('fVideo').click();return}LIB.sel.clear();LIB.selecting=false;LIB.pick=true;setMode('lib');
  if(LIB.kind!=='v')$('libKind').querySelector('[data-k=v]').click();else document.querySelectorAll('.li.sel').forEach(e=>e.classList.remove('sel'));LIB.pick=true;updSelBar()}
$('bAddClips').onclick=libPickClips;
$('libAddClips').onclick=async()=>{const keys=[...LIB.sel],its=keys.map(k=>LIB.items.find(i=>keyOf(i)===k)).filter(Boolean).sort((a,b)=>a.date-b.date);if(!its.length)return;
  $('busy').classList.add('on');const first=clips.length;let n=0;
  for(const it of its){$('busy').textContent='Import des clips… '+(++n)+'/'+its.length;try{const f=await fetchFile(it);const url=URL.createObjectURL(f);const d=await meta(url);clips.push({name:f.name,url,dur:d,a:0,b:d,speed:'1',date:it.date})}catch(e){toast('Vidéo illisible : '+it.name)}}
  $('busy').classList.remove('on');LIB.pick=false;LIB.sel.clear();LIB.selecting=false;updSelBar();document.querySelectorAll('.li.sel').forEach(e=>e.classList.remove('sel'));
  setMode('video');clickTab('pClips');renderClips();if(clips.length>first)selectClip(first);toast((clips.length-first)+' clip(s) ajouté(s) au montage')};
$('libFilt').querySelectorAll('button').forEach(b=>b.onclick=()=>{LIB.filt=b.dataset.f;$('libFilt').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));$('libGrid').innerHTML='';lastDay='';renderLibItems(LIB.items)});
async function fetchFile(it){const r=await fetch('/media/file/'+it.k+'/'+it.id);if(!r.ok)throw new Error('fichier');const b=await r.blob();return new File([b],it.name||'media',{type:it.mime||b.type})}
async function openFromLib(it,edits){
  if(it.k==='v'){try{const f=await fetchFile(it);const url=URL.createObjectURL(f);const d=await meta(url);clips.push({name:f.name,url,dur:d,a:0,b:d,speed:'1'});setMode('video');renderClips();selectClip(clips.length-1);toast('Clip ajouté au montage')}catch(e){toast('Vidéo illisible')}return}
  $('busy').classList.add('on');$('busy').textContent='Ouverture…';setMode('photo');
  let f;try{f=await fetchFile(it)}catch(e){$('busy').classList.remove('on');toast('Impossible d\'ouvrir ce fichier');return}
  curLib=null;await openPhoto(f);$('busy').classList.remove('on');if(!photo)return;if(isSmallCam(it))toast('Photo réduite à 2 Mpx par SnapBridge : pour retoucher en pleine définition, transfère-la en « taille d\'origine ».',6000);curLib={key:keyOf(it),it};
  const saved=edits!==undefined?edits:(libMeta[curLib.key]||{}).e;const port=E.port;
  E=Object.assign(defE(),saved?clone(saved):{});if(!saved){E.port=port;E.prof=photo&&photo.linear?'std':'none'}if(!E.crop)E.crop={x:0,y:0,w:1,h:1};
  applyEToUI();onLookChanged(false);bakeCurve();geomChanged();resetHist();syncRate();$('info').textContent=it.name+(saved?' · retouches retrouvées':'')}
function syncRate(){const on=!!curLib&&document.body.classList.contains('video')===false;$('rate').classList.toggle('on',on);if(!on)return;const m=libMeta[curLib.key]||{};
  $('rate').querySelectorAll('button').forEach(b=>{const r=b.dataset.r;b.classList.toggle('on',r==='fav'?!!m.f:r==='rej'?!!m.x:(m.r||0)>=+r);if(r==='fav')b.textContent=m.f?'♥':'♡'})}
$('rate').addEventListener('pointerdown',e=>e.stopPropagation(),true);
$('rate').querySelectorAll('button').forEach(b=>b.onclick=e=>{e.stopPropagation();if(!curLib)return;const m=libMeta[curLib.key]=libMeta[curLib.key]||{},r=b.dataset.r;
  if(r==='fav')m.f=!m.f;else if(r==='rej')m.x=!m.x;else m.r=m.r===+r?0:+r;saveLib();syncRate();const c=document.querySelector('.li[data-k="'+curLib.key+'"]');if(c)c.replaceWith(libCell(curLib.it))});
function rememberEdits(){if(!curLib||!photo)return;const m=libMeta[curLib.key]=libMeta[curLib.key]||{};m.e=clone(E);m.t=Date.now();saveLib()}
async function libExport(mode){const its=LIB.items.filter(it=>LIB.sel.has(keyOf(it))&&it.k!=='v');if(!its.length){toast('Sélectionne des photos');return}
  const cur=clone(E);let ok=0;$('prog').classList.add('on');
  for(let i=0;i<its.length;i++){$('progT').textContent='Export : photo '+(i+1)+' sur '+its.length;$('progS').textContent=its[i].name;$('progB').style.width=(i/its.length*100)+'%';
    try{await openFromLib(its[i],mode==='cur'?cur:undefined);if(mode==='cur'){const m=libMeta[curLib.key]=libMeta[curLib.key]||{};m.e=clone(E);m.t=Date.now()}await exportPhoto('jpg',true);ok++}catch(e){console.warn(e)}}
  saveLib();$('prog').classList.remove('on');toast(ok+' photo(s) exportée(s) dans la galerie',5000)}
$('libExpOwn').onclick=()=>libExport('own');$('libExpCur').onclick=()=>libExport('cur');
/* ================= onglets et modes ================= */
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{document.querySelectorAll('#tabs button').forEach(x=>x.classList.toggle('on',x===b));
  document.querySelectorAll('.pane').forEach(p=>p.classList.toggle('on',p.id===b.dataset.p));$('panel').scrollTop=0;
  if(b.dataset.p==='pBeauty'){detectFaces();fltThumbs()}if(b.dataset.p==='pCurve')drawCurve();if(b.dataset.p==='pGrade')for(const[k] of WHN)drawWheel(k);setCropEdit();if(b.dataset.p!=='pSky'){setTap(null);setBrush(null)}});
const clickTab=p=>document.querySelector('#tabs button[data-p='+p+']').click();
const geoStore={};let curMode='photo';
function swapGeo(m){clearTimeout(histT);geoStore[curMode]={E:clone(E),hist,hpos};const g=geoStore[m];
  if(g){E=g.E;hist=g.hist;hpos=g.hpos}else{E=defE();hist=[JSON.stringify(E)];hpos=0}
  curMode=m;Z.z=1;Z.x=Z.y=0;applyEToUI();onLookChanged(false);bakeCurve();updUndo()}
function setMode(m){document.body.classList.toggle('lib',m==='lib');$('tLib').classList.toggle('on',m==='lib');if(m==='lib'){$('tPhoto').classList.remove('on');$('tVideo').classList.remove('on');stopPlay();libStart();if(curLib){const c=document.querySelector('.li[data-k="'+curLib.key+'"]');if(c)c.replaceWith(libCell(curLib.it))}return}
  if(LIB.pick){LIB.pick=false;LIB.sel.clear();LIB.selecting=false;updSelBar();document.querySelectorAll('.li.sel').forEach(e=>e.classList.remove('sel'))}
  if(m!==curMode)swapGeo(m);document.body.classList.toggle('video',m==='video');$('tPhoto').classList.toggle('on',m==='photo');$('tVideo').classList.toggle('on',m==='video');stopPlay();syncRate();
  if(m==='photo'){if(document.querySelector('#tabs button.on').dataset.p==='pClips')clickTab('pLooks');
    if(photo){showPhoto();$('info').textContent=photo.name}else{src=null;$('hint').style.display='';$('hint').innerHTML='<strong>Ouvre une photo</strong><span>JPEG ou NEF du Z6III</span>';$('info').textContent='';clearCanvas()}}
  else{applyVSimple();renderSimple();if(sel>=0)selectClip(sel);else{src=null;$('hint').style.display='';$('hint').innerHTML='<strong>Ajoute tes clips</strong><span>Vidéos du drone ou du Z6III</span>';$('info').textContent='';clearCanvas();clickTab('pClips')}}
  redraw()}
function clearCanvas(){if(gl){gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT)}}
$('tLib').onclick=()=>setMode('lib');$('tPhoto').onclick=()=>setMode('photo');$('tVideo').onclick=()=>setMode('video');
let rz=0;window.addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(src){fitCanvas();redraw();placeCrop()}},120)});

bakeCurve();applyEToUI();renderLooks();updUndo();if(NAT&&NAT.listMedia)setMode('lib');
$('bLang').textContent=window.SC_LANG==='th'?'FR':'ไทย';
$('bLang').onclick=()=>{try{localStorage.setItem('sc_lang',window.SC_LANG==='th'?'fr':'th')}catch(e){}location.reload()};
/* version web (iPhone, navigateur) : pas de bibliothèque native, appli installable */
if(!NAT){$('tLib').style.display='none';{const sp=$('hint').querySelector('span');if(sp)sp.textContent='Touche « Ouvrir » pour choisir une photo';}$('fPhoto').setAttribute('accept','image/*');clickTab('pBeauty');
  if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
  // mise à jour automatique : à chaque retour dans l'appli, on vérifie si une nouvelle version est en ligne
  let ver=null;const chk=async()=>{try{const r=await fetch('version.json?'+Date.now(),{cache:'no-store'});if(!r.ok)return;const v=(await r.json()).v;
      if(ver===null){ver=v;return}if(v!==ver){toast(window.SC_LANG==='th'?'กำลังอัปเดต…':'Mise à jour…');setTimeout(()=>location.reload(),600)}}catch(e){}};
  chk();document.addEventListener('visibilitychange',()=>{if(!document.hidden)chk()});setInterval(chk,10*60*1000);
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent),standalone=navigator.standalone||matchMedia('(display-mode: standalone)').matches;
  let seen=false;try{seen=localStorage.getItem('sc_inst')==='1'}catch(e){}
  if(ios&&!standalone&&!seen){const d=document.createElement('div');d.id='instHint';d.innerHTML='<b>Installer Studio Ciné</b><span>Touche <u>Partager</u> ⬆︎ en bas de Safari, puis <u>Sur l\'écran d\'accueil</u>.</span><button>OK</button>';
    document.body.append(d);d.querySelector('button').onclick=()=>{d.remove();try{localStorage.setItem('sc_inst','1')}catch(e){}}}}
window.__studio={probe:(W=96)=>{const H=Math.max(2,Math.round(W*G.cs[1]/G.cs[0])),out=[];renderTiles(W,H,false,(x,y,tw,th,b)=>{for(let i=0;i<tw*th*4;i+=4)out.push(b[i],b[i+1],b[i+2])});drawPreview();return out},get E(){return E},setLook,openPhoto,auto,zoomToggle,Z,detectHorizon,clips,selectClip};
}
