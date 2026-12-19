import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {USDZExporter} from 'three/addons/exporters/USDZExporter.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {fenceSVG} from './drawing.js';

const $=id=>document.getElementById(id);
const IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),TOUCH=matchMedia('(pointer:coarse)').matches;
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const HC=0.065,BL=0.25,BW=0.125;let J=0.0008,JD=0.006,LOFT=false,REL=false,CHIPA=.004;
const hsh=(x,y,z)=>{let h=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return h-Math.floor(h)};            // brick course, length, width, joint
const CAP=0.06,COP=0.04;                              // pillar cap and wall coping thickness

const TYPES={solid:'Суцільна цегла',vlam:'Вертикальні ламелі',hlam:'Горизонтальні ламелі',panel:'Горизонтальні панелі',gate2:'Ворота розпашні',gate1:'Ворота відкатні',wicket:'Хвіртка'};
const METALS=[['RAL 7016 Антрацит','#383e42'],['RAL 7024 Графіт','#474a51'],['RAL 8017 Шоколад','#45322e'],['RAL 9005 Чорний','#111113'],['RAL 9006 Срібло','#a5a5a5']];
const CAPS=[['Графіт','#3d3f42'],['Коричневий','#4b3429'],['Чорний','#18181a'],['Айворі (слонова кістка)','#e6dcc6'],['Червоний','#8a2a22'],['Білий','#eeeee9'],['Антрацит лайт','#5c5f62'],['Каштан','#6b4a3c','kashtan'],['Марс','#7a4a3a','mars'],['Агат','#8a6a55','agat']];
// Brickland concrete caps and parapets (shapes from the brick-land.com.ua catalogue)
const CAPM={klasyka:'Класика',pryamyi:'Прямий',piramida:'Піраміда',shatro:'Шатро',fihurnyi:'Фігурний',modern:'Модерн',kytai:'Китай',montana:'Монтана',meduza:'Медуза',olimpiia:'Олімпія з кулею'};
const CAPSIZES=[300,320,400,450,470,510,550,600];
const PARM={pryamyi:'Прямий',klasychnyi:'Класичний (двоскатний)',piv:'Півпарапет (односкатний)'};
const PARW=[120,150,170,250,300,350,400,450,550],PARL=.99;
const PSIZES=[[250,250],[375,250],[375,375],[500,250],[500,375],[500,500],[625,250],[625,375],[750,250],[875,250],[875,375],[1000,250],[1000,375]];
const PS=v=>{if(typeof v==='number'&&v>0)return{w:v,d:v};const m=String(v||'').match(/^([\d.]+)x([\d.]+)$/);return m?{w:+m[1],d:+m[2]}:null};
const PKEY=s=>`${s.w}x${s.d}`,PLAB=s=>`${Math.round(s.w*1000)} × ${Math.round(s.d*1000)} мм`;
const OLDCAP={flat:'pryamyi',hip:'klasyka',gable:'klasyka'},OLDPAR={flat:'pryamyi',gable:'klasychnyi'};

const PRESETS=[
 {name:'Ламаний по межі ділянки',cfg:{H:1.8,P:.375,T:.125,drop:2,plinth:0,F:.1,gateFill:'vlam',main:'bedrok-lait',acc:'chornyi',accTop:'',accBot:'2, 3',accWall:true,metal:0,cap:0,capStyle:'piramida',copStyle:'klasychnyi',
   segs:[{t:'solid',len:2.5,turn:-20},{t:'solid',len:2.5,turn:0},{t:'gate1',len:4.5,turn:0},{t:'wicket',len:1,turn:35},{t:'solid',len:2.2,turn:90},{t:'solid',len:2.5,turn:0}]}},
 {name:'Сходинками на схилі',cfg:{H:1.8,P:.375,T:.125,drop:2,plinth:0,F:.1,gateFill:'vlam',main:'kashtan',acc:'chornyi',accTop:'',accBot:'2, 3',accWall:true,metal:0,cap:0,capStyle:'klasyka',copStyle:'klasychnyi',
   segs:[{t:'wicket',len:1,turn:0,rise:0},{t:'solid',len:2.5,turn:0,rise:.26},{t:'solid',len:2.5,turn:0,rise:.26},{t:'solid',len:2.5,turn:0,rise:.26},{t:'solid',len:2.5,turn:0,rise:.26}]}},
 {name:'Суцільний з воротами і хвірткою',cfg:{H:1.6,P:.375,T:.125,drop:2,plinth:0,F:.1,gateFill:'vlam',main:'kashtan',acc:'chornyi',accTop:'',accBot:'2, 3',accWall:true,metal:0,cap:0,
   segs:[{t:'solid',len:3,turn:0},{t:'wicket',len:1,turn:0},{t:'solid',len:1.2,turn:0},{t:'gate2',len:4,turn:0},{t:'solid',len:2.5,turn:0}]}},
 {name:'Вертикальні ламелі на цоколі',cfg:{capStyle:'piramida',copStyle:'pryamyi',H:1.9,P:.5,T:.125,drop:2,plinth:.45,F:.1,gateFill:'vlam',main:'bedrok',acc:'chornyi',accTop:'',accBot:'8, 9, 22, 23',accWall:false,metal:0,cap:0,
   segs:[{t:'vlam',len:3,turn:0},{t:'vlam',len:3,turn:0},{t:'vlam',len:3,turn:0},{t:'vlam',len:3,turn:0}]}},
 {name:'Горизонтальні панелі з кутом',cfg:{capStyle:'modern',copStyle:'pryamyi',H:2.2,P:.375,T:.125,drop:0,plinth:.5,F:.1,gateFill:'panel',main:'bedrok-lait',acc:'bedrok-lait',accTop:'',accBot:'',accWall:false,metal:0,cap:0,
   segs:[{t:'panel',len:2.6,turn:0},{t:'panel',len:2.6,turn:0},{t:'gate1',len:5,turn:0},{t:'wicket',len:1,turn:0},{t:'panel',len:2.6,turn:90},{t:'panel',len:2.6,turn:0},{t:'panel',len:2.6,turn:0}]}},
 {name:'Суцільний з орнаментом',cfg:{capStyle:'olimpiia',copStyle:'klasychnyi',H:2.3,P:.375,T:.125,drop:0,plinth:0,F:.1,gateFill:'hlam',main:'oniks',acc:'symvol',accTop:'3',accBot:'2',accWall:false,metal:2,cap:1,
   segs:[{t:'wicket',len:1,turn:0},{t:'gate2',len:3.5,turn:0},{t:'solid',len:1.8,turn:0},{t:'solid',len:1.8,turn:0},{t:'solid',len:1.8,turn:0}]}},
 {name:'Горизонтальні ламелі, Каштан',cfg:{capStyle:'shatro',copStyle:'pryamyi',H:1.8,P:.375,T:.125,drop:0,plinth:.4,F:.1,gateFill:'hlam',main:'kashtan',acc:'kashtan',accTop:'',accBot:'',accWall:false,metal:2,cap:1,
   segs:[{t:'hlam',len:2.5,turn:0},{t:'gate2',len:4,turn:0},{t:'wicket',len:1,turn:0},{t:'hlam',len:2.5,turn:0},{t:'hlam',len:2.5,turn:0}]}},
];
const DEF={spare:5,lw:60,lg:45,ld:20,hh:116,hp:100,ha:35,ph:200,pg:6,capStyle:'klasyka',copStyle:'klasychnyi',capOver:20,tex:'smooth',fixedLen:0,maxSpan:3};
const withDef=c=>{const o={...DEF,...structuredClone(c)};o.P=PKEY(PS(o.P)||{w:.375,d:.375});o.pw=(o.pw||[]).map(v=>{const p=PS(v);return p?PKEY(p):0});o.capStyle=OLDCAP[o.capStyle]||o.capStyle;o.copStyle=OLDPAR[o.copStyle]||o.copStyle;if(!CAPM[o.capStyle])o.capStyle='klasyka';if(!PARM[o.copStyle])o.copStyle='klasychnyi';return o};
let cfg=withDef(PRESETS[0].cfg);let PAL=[];

/* ---------- textures: bricks dealt from the palette photos into an 8 × 32 grid ---------- */
const imgs=new Map;
const loadImg=u=>{if(!imgs.has(u))imgs.set(u,new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=()=>no(Error('Немає файлу '+u));i.src=u}));return imgs.get(u)};
function rnd(s){return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// texture quality (Windows program only): 8K = full detail of the brick photos, 16K = same detail with 4x more different bricks
const TQ={'2k':{as:2048,cols:8,rows:32,hd:false},'4k':{as:4096,cols:8,rows:32,hd:true},'8k':{as:8192,cols:8,rows:32,hd:true},'16k':{as:16384,cols:16,rows:64,hd:true}};
let texQ='2k';try{if(window.native){const v=localStorage.getItem('texq');if(TQ[v])texQ=v}}catch{}
let COLS=8,ROWS=32,MAINROWS=24,AS=2048,SW=AS/COLS,SH=AS/ROWS;
const atlasCanvas=document.createElement('canvas');atlasCanvas.width=atlasCanvas.height=AS;
const brickTex=new THREE.CanvasTexture(atlasCanvas);brickTex.colorSpace=THREE.SRGBColorSpace;brickTex.anisotropy=8;brickTex.userData.mimeType='image/jpeg';
let atlasKey='';
// relief from the 3D scans (Лофт, ручна робота): a normal map with the same brick grid as the colour atlas
const relCanvas=document.createElement('canvas');relCanvas.width=relCanvas.height=8;
const relTex=new THREE.CanvasTexture(relCanvas);relTex.anisotropy=8;relTex.userData.mimeType='image/jpeg';
const RELN={loft:'Лофт',ruchna:'ручна робота'};let relKey='',relMeta=null;
async function makeRelief(tex){
  const rs=TOUCH?2048:4096,k=tex+'|'+rs+'|'+COLS+'|'+ROWS;if(k===relKey)return;
  if(!RELN[tex]){relKey=k;return}
  relMeta??=await fetch('pal/rel/list.json').then(r=>r.json());
  const m=relMeta[tex],big=rs/COLS>400,im=await loadImg(`pal/rel/${tex}${big?'':'_s'}.jpg`),tw=im.width/m.cols,th=tw/4;
  if(relCanvas.width!==rs){relCanvas.width=relCanvas.height=rs;relTex.dispose()}
  const g=relCanvas.getContext('2d'),sw=rs/COLS,sh=rs/ROWS,r=rnd(tex.length*131);g.fillStyle='rgb(128,128,255)';g.fillRect(0,0,rs,rs);
  let deck=[];const deal=()=>{if(!deck.length){deck=[...Array(m.n).keys()];for(let a=m.n-1;a>0;a--){const b=r()*(a+1)|0;[deck[a],deck[b]]=[deck[b],deck[a]]}}return deck.pop()};
  for(let row=0;row<ROWS;row++)for(let c=0;c<COLS;c++){const j=deal(),sx=(j%m.cols)*tw,sy=(j/m.cols|0)*th;g.drawImage(im,sx,sy,tw,th,c*sw,row*sh,sw,sh)}
  relKey=k;relTex.needsUpdate=true;
}
async function makeAtlas(main,acc){
  const k=main+'|'+acc+'|'+texQ;if(k===atlasKey)return;
  const Q=TQ[texQ];if(Q.as!==AS){AS=Q.as;COLS=Q.cols;ROWS=Q.rows;MAINROWS=ROWS*3/4;SW=AS/COLS;SH=AS/ROWS;atlasCanvas.width=atlasCanvas.height=AS;brickTex.dispose()}
  const g=atlasCanvas.getContext('2d');g.fillStyle='#2b2724';g.fillRect(0,0,AS,AS);
  for(const[pid,r0,r1]of[[main,0,MAINROWS],[acc,MAINROWS,ROWS]]){
    const im=await(TQ[texQ].hd?loadImg(`pal/hd/${pid}.jpg`).catch(()=>loadImg(`pal/${pid}.jpg`)):loadImg(`pal/${pid}.jpg`)),n=Math.max(1,Math.round(im.height/(im.width/3.846))),h=im.height/n,r=rnd(pid.length*97+r0);
    let deck=[];const deal=()=>{if(!deck.length){deck=[...Array(n).keys()];for(let a=n-1;a>0;a--){const b=r()*(a+1)|0;[deck[a],deck[b]]=[deck[b],deck[a]]}}return deck.pop()};
    for(let row=r0;row<r1;row++)for(let c=0;c<COLS;c++){
      const x=c*SW,y=row*SH,j=deal(),part=.92,sx=r()*(1-part)*im.width;
      g.save();g.beginPath();g.rect(x,y,SW,SH);g.clip();g.translate(x+SW/2,y+SH/2);g.scale(r()<.5?-1:1,r()<.5?-1:1);
      g.drawImage(im,sx,j*h+h*.03,part*im.width,h*.94,-SW/2,-SH/2,SW,SH);
      const d=r()*.12-.06;g.fillStyle=d<0?`rgba(0,0,0,${-d})`:`rgba(255,255,255,${d*.6})`;g.fillRect(-SW/2,-SH/2,SW,SH);g.restore()}
  }
  atlasKey=k;brickTex.needsUpdate=true;
}
function slot(r,accent,f){   // uv rectangle of a random brick, f = visible part of a full brick
  const row=accent?MAINROWS+(r()*(ROWS-MAINROWS)|0):r()*MAINROWS|0,c=r()*COLS|0,e=3/AS;
  const u0=c/COLS+e,u1=(c+1)/COLS-e,o=r()*(1-f),a=u0+(u1-u0)*o,b=a+(u1-u0)*f;
  return[a,1-(row+1)/ROWS+e,b,1-row/ROWS-e];
}

/* ---------- geometry ---------- */
class Geo{
  constructor(){this.m={}}
  quad(k,M,a,b,c,d,uv){
    const A=this.m[k]??={p:[],n:[],u:[]},P=[a,b,c,d].map(v=>v.clone().applyMatrix4(M));
    const n=new THREE.Vector3().subVectors(P[1],P[0]).cross(new THREE.Vector3().subVectors(P[3],P[0])).normalize();
    const T=[[uv[0],uv[1]],[uv[2],uv[1]],[uv[2],uv[3]],[uv[0],uv[3]]];
    for(const i of[0,1,2,0,2,3]){A.p.push(P[i].x,P[i].y,P[i].z);A.n.push(n.x,n.y,n.z);A.u.push(...T[i])}
  }
  // a brick standing out of the mortar: front face, small bevel, sides down to the joint plane
  brick(k,M,x0,y0,x1,y1,uv,r){
    const D=JD,b=.0025,bz=-.0025,z0=(r()-.5)*.003,t=(r()-.5)*.0016,
      X0=x0+(r()-.5)*.0015,X1=x1+(r()-.5)*.0015,Y0=y0+(r()-.5)*.001,Y1=y1+(r()-.5)*.001,
      z=(x,y)=>z0+t*(x-(X0+X1)/2)/Math.max(.05,X1-X0)*8,
      [u0,v0,u1,v1]=uv,du=(u1-u0)*b/(X1-X0),dv=(v1-v0)*b/(Y1-Y0);
    const f=[[X0+b,Y0+b],[X1-b,Y0+b],[X1-b,Y1-b],[X0+b,Y1-b]],o=[[X0,Y0],[X1,Y0],[X1,Y1],[X0,Y1]];
    const fu=[[u0+du,v0+dv],[u1-du,v0+dv],[u1-du,v1-dv],[u0+du,v1-dv]],ou=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]];
    const A=this.m[k]??={p:[],n:[],u:[]};
    const put=(P,U)=>{const W=P.map(v=>v.clone().applyMatrix4(M)),n=new THREE.Vector3().subVectors(W[1],W[0]).cross(new THREE.Vector3().subVectors(W[2],W[0])).normalize();
      if(!isFinite(n.x))return;for(const i of[0,1,2,0,2,3]){A.p.push(W[i].x,W[i].y,W[i].z);A.n.push(n.x,n.y,n.z);A.u.push(...U[i])}};
    put(f.map(([x,y])=>V(x,y,z(x,y))),fu);
    for(let i=0;i<4;i++){const j=(i+1)%4;
      put([V(o[i][0],o[i][1],z(...o[i])+bz),V(o[j][0],o[j][1],z(...o[j])+bz),V(f[j][0],f[j][1],z(...f[j])),V(f[i][0],f[i][1],z(...f[i]))],[ou[i],ou[j],fu[j],fu[i]]);
      put([V(o[i][0],o[i][1],-D),V(o[j][0],o[j][1],-D),V(o[j][0],o[j][1],z(...o[j])+bz),V(o[i][0],o[i][1],z(...o[i])+bz)],[ou[i],ou[j],ou[j],ou[i]]);
    }
  }
  qo(k,M,P,U,C){   // quad turned to face away from point C
    if(this._nz)P=P.map(this._nz);
    const A=this.m[k]??={p:[],n:[],u:[]},W=P.map(v=>v.clone().applyMatrix4(M)),cw=C.clone().applyMatrix4(M);
    let n=new THREE.Vector3().subVectors(W[1],W[0]).cross(new THREE.Vector3().subVectors(W[2],W[0]));
    if(n.lengthSq()<1e-14)n=new THREE.Vector3().subVectors(W[2],W[0]).cross(new THREE.Vector3().subVectors(W[3],W[0]));
    n.normalize();const mid=W.reduce((a,v)=>a.add(v),new THREE.Vector3()).multiplyScalar(1/W.length);
    let I=[0,1,2,0,2,3];if(n.dot(mid.sub(cw))<0){n.negate();I=[0,2,1,0,3,2]}
    for(const i of I){A.p.push(W[i].x,W[i].y,W[i].z);A.n.push(n.x,n.y,n.z);A.u.push(...U[i])}
  }
  // brick as a block x0..x1, y0..y1, z0..z1 with a small chamfer on all edges; U = uv rects for faces f(+z) b(-z) r(+x) l(-x)
  // brick with real chipped edges (Лофт, ручна робота): every edge is a broken line bitten in by random chips, corners knocked off
  chip(k,M,x0,x1,y0,y1,z0,z1,U,amp){
    const O=[[x0,x1],[y0,y1],[z0,z1]],L=O.map(([a,b])=>b-a),ins=amp*1.7+.002;
    if(Math.min(...L)<ins*2.6)return false;
    const A=this.m[k]??={p:[],n:[],u:[]},e=M.elements,H=U.hide||'',C=O.map(([a,b])=>(a+b)/2),r=rnd(hsh(C[0]*3.1,C[1]*7.7,C[2]*5.3)*2e9|0);
    const W=p=>[e[0]*p[0]+e[4]*p[1]+e[8]*p[2]+e[12],e[1]*p[0]+e[5]*p[1]+e[9]*p[2]+e[13],e[2]*p[0]+e[6]*p[1]+e[10]*p[2]+e[14]];
    const sg=s=>s?1:-1,STEP=TOUCH?.016:.012,WC=new Map,Wc=p=>{let w=WC.get(p);if(!w){w=W(p);WC.set(p,w)}return w};
    // corners
    const cor={};for(const sx of[0,1])for(const sy of[0,1])for(const sz of[0,1]){const d=amp*(.35+r()*.8)*(r()<.25?1.7:1)/1.732;cor[''+sx+sy+sz]=[O[0][sx]-sg(sx)*d,O[1][sy]-sg(sy)*d,O[2][sz]-sg(sz)*d]}
    // edges: along axis a, the other two axes on sides (s1,s2)
    const E={};
    for(let a=0;a<3;a++){const[o1,o2]=[0,1,2].filter(i=>i!==a);
      for(const s1 of[0,1])for(const s2 of[0,1]){
        const n=Math.max(2,Math.ceil(L[a]/STEP)),bites=[],nb=1+(r()*(1+L[a]/.06)|0);
        for(let i=0;i<nb;i++)bites.push([O[a][0]+r()*L[a],amp*(.2+r()*(r()<(amp>.005?.35:.2)?1.6:.7)),(.01+r()*.022)*(L[a]>.1?1:.6),.35+r()*.7]);
        const T=[],P=[],D=[],Qs=[];
        for(let j=0;j<=n;j++){const t=O[a][0]+L[a]*j/n;let d=amp*(.25+.08*r()),q=.7;
          for(const[c,dd,w,qq]of bites){const x=(t-c)/w;if(Math.abs(x)<1){const v=dd*Math.pow(1-x*x,2);if(v>d){d=v;q=qq}}}
          D.push(d+amp*.08*(r()-.5));Qs.push(q);T.push(t)}
        for(let it=0;it<2;it++)for(let j=1;j<n;j++){D[j]=(D[j-1]+2*D[j]+D[j+1])/4;Qs[j]=(Qs[j-1]+2*Qs[j]+Qs[j+1])/4}
        for(let j=0;j<=n;j++){const d=Math.min(D[j],amp*1.55),q=Qs[j],p=[0,0,0];p[a]=T[j];p[o1]=O[o1][s1]-sg(s1)*d*q;p[o2]=O[o2][s2]-sg(s2)*d*(1.4-q);
          if(j===0||j===n){const s=[0,0,0];s[a]=j?1:0;s[o1]=s1;s[o2]=s2;P.push(cor[s.join('')])}else P.push(p)}
        E[a+':'+s1+s2]={T,P,o1,o2}}}
    const edge=(a,sd)=>{const[o1,o2]=[0,1,2].filter(i=>i!==a);return E[a+':'+sd[o1]+sd[o2]]};
    const top=[U.f[0],U.f[3]-.002,U.f[2],U.f[3]];
    const tri=(p0,p1,p2,uv,ha,va,out)=>{const w=[Wc(p0),Wc(p1),Wc(p2)],ux=(w[1][0]-w[0][0]),uy=(w[1][1]-w[0][1]),uz=(w[1][2]-w[0][2]),vx=(w[2][0]-w[0][0]),vy=(w[2][1]-w[0][1]),vz=(w[2][2]-w[0][2]);
      let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz);if(l<1e-12)return;nx/=l;ny/=l;nz/=l;
      let I=[0,1,2];if(nx*out[0]+ny*out[1]+nz*out[2]<0){I=[0,2,1];nx=-nx;ny=-ny;nz=-nz}
      const P=[p0,p1,p2];for(const i of I){A.p.push(w[i][0],w[i][1],w[i][2]);A.n.push(nx,ny,nz);const fu=Math.min(1,Math.max(0,(P[i][ha]-O[ha][0])/L[ha])),fv=Math.min(1,Math.max(0,(P[i][va]-O[va][0])/L[va]));A.u.push(uv[0]+fu*(uv[2]-uv[0]),uv[1]+fv*(uv[3]-uv[1]))}};
    const faces=[[2,1,'f',U.f,0,1],[2,0,'b',U.b,0,1],[0,1,'r',U.r,2,1],[0,0,'l',U.l,2,1],[1,1,'y',top,0,2],[1,0,'y',top,0,2]];
    for(const[c,s,h,uv,ha,va]of faces){
      const[a,b]=[0,1,2].filter(i=>i!==c),o=[0,0,0];o[c]=sg(s);const out=[e[0]*o[0]+e[4]*o[1]+e[8]*o[2],e[1]*o[0]+e[5]*o[1]+e[9]*o[2],e[2]*o[0]+e[6]*o[1]+e[10]*o[2]];
      if(H.includes(h)){   // side against a neighbour: one plain face, enough to close the gap (there is no mortar)
        const m=0,q=(x,y)=>{const p=[0,0,0];p[c]=O[c][s];p[a]=x;p[b]=y;return p},a0=O[a][0]+m,a1=O[a][1]-m,b0=O[b][0]+m,b1=O[b][1]-m;
        tri(q(a0,b0),q(a1,b0),q(a1,b1),uv,ha,va,out);tri(q(a0,b0),q(a1,b1),q(a0,b1),uv,ha,va,out);continue}
      const lo=[O[0][0]+ins,O[1][0]+ins,O[2][0]+ins],hi=[O[0][1]-ins,O[1][1]-ins,O[2][1]-ins];
      for(const[ax,ox,os]of[[a,b,0],[a,b,1],[b,a,0],[b,a,1]]){const sd=[0,0,0];sd[c]=s;sd[ox]=os;const ed=edge(ax,sd);
        const Q=ed.T.map(t=>{const q=[0,0,0];q[c]=O[c][s];q[ax]=Math.min(hi[ax],Math.max(lo[ax],t));q[ox]=os?hi[ox]:lo[ox];return q});
        for(let j=0;j<ed.P.length-1;j++){tri(ed.P[j],ed.P[j+1],Q[j+1],uv,ha,va,out);if(Q[j][ax]!==Q[j+1][ax])tri(ed.P[j],Q[j+1],Q[j],uv,ha,va,out)}}
      const q=(x,y)=>{const p=[0,0,0];p[c]=O[c][s];p[a]=x;p[b]=y;return p};
      tri(q(lo[a],lo[b]),q(hi[a],lo[b]),q(hi[a],hi[b]),uv,ha,va,out);tri(q(lo[a],lo[b]),q(hi[a],hi[b]),q(lo[a],hi[b]),uv,ha,va,out)}
    return true;
  }
  block(k,M,x0,x1,y0,y1,z0,z1,U){
    if(REL&&this.chip(k,M,x0,x1,y0,y1,z0,z1,U,CHIPA))return;
    const C=V((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),c=REL?.0015:LOFT?.0035+hsh(C.x,C.y,C.z)*.0045:.005,O=[[x0,x1],[y0,y1],[z0,z1]],I=O.map(([a,b])=>[a+c,b-c]);
    const p=(ax,ay,az)=>V(ax,ay,az),R4=u=>[[u[0],u[1]],[u[2],u[1]],[u[2],u[3]],[u[0],u[3]]],top=R4([U.f[0],U.f[3]-.002,U.f[2],U.f[3]]);
    // flat faces
    const fx=(i,u)=>{const x=O[0][i];this.qo(k,M,[p(x,I[1][0],I[2][1-i]),p(x,I[1][0],I[2][i]),p(x,I[1][1],I[2][i]),p(x,I[1][1],I[2][1-i])].map(v=>v),R4(u),C)};
    const fz=(i,u)=>{const z=O[2][i];this.qo(k,M,[p(I[0][i],I[1][0],z),p(I[0][1-i],I[1][0],z),p(I[0][1-i],I[1][1],z),p(I[0][i],I[1][1],z)],R4(u),C)};
    // Loft: knock every edge point a little toward the middle, so edges look chipped and faces uneven
    if(LOFT){const s0=hsh(C.z,C.x,C.y)*7;this._nz=v=>{const h=hsh(v.x*1e3+s0,v.y*1e3,v.z*1e3),d=C.clone().sub(v);
      const a=new THREE.Vector3(Math.sign(d.x)*(Math.abs(d.x)>.004?1:0),Math.sign(d.y)*(Math.abs(d.y)>.004?1:0),Math.sign(d.z)*(Math.abs(d.z)>.004?1:0));
      return v.clone().addScaledVector(a,h*h*.003)}}
    const H=U.hide||'';if(!H.includes('f'))fz(1,U.f);if(!H.includes('b'))fz(0,U.b);if(!H.includes('r'))fx(1,U.r);if(!H.includes('l'))fx(0,U.l);
    if(!H.includes('y'))for(const j of[0,1]){const y=O[1][j];this.qo(k,M,[p(I[0][0],y,I[2][0]),p(I[0][1],y,I[2][0]),p(I[0][1],y,I[2][1]),p(I[0][0],y,I[2][1])],top,C)}
    // edge chamfers
    const pt=(a,b,ia,ib,c3,ic)=>{const v=[0,0,0];v[a]=ia;v[b]=ib;v[c3]=ic;return V(...v)};
    for(const[a,b,c3]of[[0,1,2],[0,2,1],[1,2,0]])for(const sa of[0,1])for(const sb of[0,1]){
      const uv=a===2||b===2?(O[2][1]===O[2][sa===undefined?1:1]?U.f:U.f):U.r;
      const fu=(a===2&&sa===1)||(b===2&&sb===1)?U.f:(a===2||b===2)?U.b:(a===0&&sa===1)||(b===0&&sb===1)?U.r:U.l;
      this.qo(k,M,[pt(a,b,O[a][sa],I[b][sb],c3,I[c3][0]),pt(a,b,O[a][sa],I[b][sb],c3,I[c3][1]),pt(a,b,I[a][sa],O[b][sb],c3,I[c3][1]),pt(a,b,I[a][sa],O[b][sb],c3,I[c3][0])],R4(fu),C)}
    for(const sx of[0,1])for(const sy of[0,1])for(const sz of[0,1]){const u=sz?U.f:U.b;
      this.qo(k,M,[p(O[0][sx],I[1][sy],I[2][sz]),p(I[0][sx],O[1][sy],I[2][sz]),p(I[0][sx],I[1][sy],O[2][sz]),p(I[0][sx],I[1][sy],O[2][sz])],[[u[0],u[1]],[u[2],u[1]],[u[2],u[3]],[u[2],u[3]]],C)}
    this._nz=null;
  }
  face(k,M,x0,y0,x1,y1,uv){this.quad(k,M,V(x0,y0,0),V(x1,y0,0),V(x1,y1,0),V(x0,y1,0),uv)}   // in the plane z=0, facing +z
  tri(k,M,a,b,c,uv){this.quad(k,M,a,b,c,c,uv)}
  // sloped top over x0..x1, z0..z1 starting at height y: 'hip' = four slopes to a point, 'gable' = ridge along x
  roof(k,M,x0,x1,z0,z1,y,h,type){
    const zc=(z0+z1)/2,xc=(x0+x1)/2,u=[0,0,2,1];
    if(type==='hip'){const A=V(xc,y+h,zc);
      this.tri(k,M,V(x0,y,z1),V(x1,y,z1),A,u);this.tri(k,M,V(x1,y,z1),V(x1,y,z0),A,u);this.tri(k,M,V(x1,y,z0),V(x0,y,z0),A,u);this.tri(k,M,V(x0,y,z0),V(x0,y,z1),A,u)}
    else{this.quad(k,M,V(x0,y,z1),V(x1,y,z1),V(x1,y+h,zc),V(x0,y+h,zc),u);this.quad(k,M,V(x1,y,z0),V(x0,y,z0),V(x0,y+h,zc),V(x1,y+h,zc),u);
      this.tri(k,M,V(x1,y,z1),V(x1,y,z0),V(x1,y+h,zc),u);this.tri(k,M,V(x0,y,z0),V(x0,y,z1),V(x0,y+h,zc),u)}
  }
  // square frustum centred on the axis: half-size a at y0 to half-size b at y1 (b=0 gives a point)
  frus(k,M,a,b,y0,y1,top=true){
    const u=[0,0,a*4,(y1-y0)*4+.2],P=[[1,1],[1,-1],[-1,-1],[-1,1]];
    for(let i=0;i<4;i++){const[p,q]=[P[i],P[(i+1)%4]];this.quad(k,M,V(p[0]*a,y0,p[1]*a),V(q[0]*a,y0,q[1]*a),V(q[0]*b,y1,q[1]*b),V(p[0]*b,y1,p[1]*b),u)}
    if(top&&b>0)this.quad(k,M,V(-b,y1,b),V(b,y1,b),V(b,y1,-b),V(-b,y1,-b),[0,0,b*4,b*4]);
  }
  slab(k,M,a,y0,y1){this.box(k,M,-a,y0,-a,a,y1,a,'d')}
  sphere(k,M,r,cy,n=16){
    for(let i=0;i<n;i++)for(let j=0;j<2*n;j++){const t0=Math.PI*i/n,t1=Math.PI*(i+1)/n,p0=2*Math.PI*j/(2*n),p1=2*Math.PI*(j+1)/(2*n);
      const v=(t,p)=>V(r*Math.sin(t)*Math.cos(p),cy+r*Math.cos(t),r*Math.sin(t)*Math.sin(p));
      this.quad(k,M,v(t1,p0),v(t1,p1),v(t0,p1),v(t0,p0),[j/n,i/n,(j+1)/n,(i+1)/n])}
  }
  // extrude a convex profile [[z,y],...] (counter-clockwise seen from +x) along x0..x1
  extrude(k,M,x0,x1,pr){
    const n=pr.length,cz=pr.reduce((s,p)=>s+p[0],0)/n,cy=pr.reduce((s,p)=>s+p[1],0)/n;
    for(let i=0;i<n;i++){const a=pr[i],b=pr[(i+1)%n];if(a[1]===0&&b[1]===0)continue;
      const sl=Math.hypot(b[0]-a[0],b[1]-a[1])*2,o=(i*.37)%1;
      this.quad(k,M,V(x0,a[1],a[0]),V(x1,a[1],a[0]),V(x1,b[1],b[0]),V(x0,b[1],b[0]),[x0*2,o,x1*2,o+sl]);
      this.tri(k,M,V(x1,b[1],b[0]),V(x1,a[1],a[0]),V(x1,cy,cz),[0,0,.25,.25]);this.tri(k,M,V(x0,a[1],a[0]),V(x0,b[1],b[0]),V(x0,cy,cz),[0,0,.25,.25])}
  }
  box(k,M,x0,y0,z0,x1,y1,z1,skip=''){
    const s=2,q=(f,a,b,c,d,w,h)=>{if(!skip.includes(f))this.quad(k,M,a,b,c,d,[0,0,w*s,h*s])},X=x1-x0,Y=y1-y0,Z=z1-z0;
    q('f',V(x0,y0,z1),V(x1,y0,z1),V(x1,y1,z1),V(x0,y1,z1),X,Y);q('b',V(x1,y0,z0),V(x0,y0,z0),V(x0,y1,z0),V(x1,y1,z0),X,Y);
    q('r',V(x1,y0,z1),V(x1,y0,z0),V(x1,y1,z0),V(x1,y1,z1),Z,Y);q('l',V(x0,y0,z0),V(x0,y0,z1),V(x0,y1,z1),V(x0,y1,z0),Z,Y);
    q('t',V(x0,y1,z1),V(x1,y1,z1),V(x1,y1,z0),V(x0,y1,z0),X,Z);q('d',V(x0,y0,z0),V(x1,y0,z0),V(x1,y0,z1),V(x0,y0,z1),X,Z);
  }
}
const mat4=()=>new THREE.Matrix4();
const tr=(M,x,y,z)=>M.clone().multiply(mat4().makeTranslation(x,y,z));
const ry=(M,a)=>M.clone().multiply(mat4().makeRotationY(a));
const rx=(M,a)=>M.clone().multiply(mat4().makeRotationX(a));
const rows=s=>new Set(String(s||'').split(/[^0-9]+/).filter(Boolean).map(Number).filter(n=>n>0));

function build(){
  REL=!!RELN[cfg.tex];CHIPA=cfg.tex==='loft'?.0055:.0042;LOFT=false;J=.0008;JD=.006;
  const c=cfg,G=new Geo,r=rnd(11),bom={main:0,acc:0,caps:0,coping:0,vlam:[],hlam:[],panel:[],gates:[],found:0,len:0,capSizes:{},pw:[],par:{}};
  const P=PS(c.P)||{w:.375,d:.375},T=+c.T,F=+c.F;
  const np=Math.max(4,Math.floor((c.H-F-CAP)/HC)),ptop=F+np*HC;
  const top=rows(c.accTop),bot=rows(c.accBot),acc=new Set([...[...top].map(t=>np-t),...[...bot].map(b=>b-1)]);
  // bricks of one face: pieces along x, course k
  const lay=(M,x0,len,k,yb,pieces,count)=>{let x=x0;for(const p of pieces){const a=acc.has(k)&&(count!=='wall'||c.accWall);
      G.face('brick',M,x+J/2,yb+J/2,x+p-J/2,yb+HC-J/2,slot(r,a,p/BL));if(count)bom[a?'acc':'main']+=count==='wall'?0:0;x+=p}};
  // wall of running bond, local x 0..L, z centred
  function wall(M,L,y0,n){
    if(n<=0||L<.05)return 0;
    for(let k=0;k<n;k++){
      const yb=y0+k*HC,off=(k%2)*BW,a=acc.has(k)&&c.accWall;
      for(let x=-off;x<L-.001;x+=BL){const x0=Math.max(0,x),x1=Math.min(L,x+BL);if(x1-x0<.02)continue;const f=(x1-x0)/BL,dz=(r()-.5)*.003;
        G.block('brick',M,x0+J/2,x1-J/2,yb+J/2,yb+HC-J/2,-T/2+dz,T/2+dz,{f:slot(r,a,f),b:slot(r,a,f),r:slot(r,a,T/BL),l:slot(r,a,T/BL),hide:'y'+(x0>0?'l':'')+(x1<L?'r':'')});
        bom[a?'acc':'main']+=T>.2?2:1}
    }
    const h=n*HC;if(!REL)G.box('joint',M,0,y0,-T/2+JD,L,y0+h,T/2-JD,'td');
    const pw=(PARW.find(v=>v>=T*1000+2*c.capOver)||PARW.at(-1))/1000,w=pw/2,Y=y0+h;
    const pr={pryamyi:[[w,0],[w,.06],[-w,.06],[-w,0]],klasychnyi:[[w,0],[w,.04],[0,.04+Math.min(.04,pw*.25)],[-w,.04],[-w,0]],piv:[[w,0],[w,.035],[-w,.035+Math.min(.04,pw*.25)],[-w,0]]}[c.copStyle];
    const pn=Math.max(1,Math.ceil(L/PARL)),pl=L/pn;
    for(let i=0;i<pn;i++)G.extrude('cap',tr(M,0,Y,0),i*pl+.002,(i+1)*pl-.002,pr.map(([z,y])=>[z,y]));
    bom.coping+=L;bom.par[pw*1000]=(bom.par[pw*1000]||0)+pn;return Y+COP;
  }
  function capModel(M,m,s,y,Mr=M){   // Mr: unscaled, so a ball stays round on a long pillar
    const k=Math.min(1.25,Math.max(.8,s/.225)),h=v=>v*k;let t=y;const up=v=>(t+=h(v),t);
    const slab=(a,d)=>{const y0=t;G.slab('cap',M,a,y0,up(d))},fr=(a,b,d,top=true)=>{const y0=t;G.frus('cap',M,a,b,y0,up(d),top)};
    switch(m){
      case 'pryamyi':slab(s,.07);break;
      case 'klasyka':slab(s,.035);fr(s,.012,.07);break;
      case 'piramida':slab(s,.03);for(let i=1;i<=3;i++){fr(s-(i-1)*.035,s-(i-1)*.035-.012,.008,false);slab(s-(i-1)*.035-.012,.022)}fr(s-.117,s-.15,.015);break;
      case 'shatro':slab(s,.03);slab(s-.03,.03);slab(s-.06,.03);fr(s-.06,.01,.08);break;
      case 'fihurnyi':slab(s,.03);fr(s,s-.02,.012,false);slab(s-.035,.02);fr(s-.035,.01,.075);break;
      case 'modern':slab(s,.035);fr(s,s*.42,.035,false);slab(s*.42,.025);fr(s*.42,s*.34,.012);break;
      case 'kytai':{slab(s,.03);const N=7;let r0=s;for(let i=1;i<=N;i++){const f=i/N,r=s*(.16+.84*(1-f)*(1-f));fr(r0,r,.015*(.6+1.4*f),i===N);r0=r}slab(r0,.015);break}
      case 'montana':{slab(s,.025);let r=s;for(let i=0;i<4;i++){const nr=r-s*.2;fr(r,nr+.01,.03,false);G.frus('cap',M,nr+.01,nr,t,t,false);slab(nr,.006);r=nr}fr(r,.01,.03);break}
      case 'meduza':slab(s,.03);fr(s,s*.62,.03,false);fr(s*.62,s*.3,.035,false);fr(s*.3,s*.12,.02);break;
      case 'olimpiia':slab(s,.035);fr(s,s-.03,.015,false);slab(s*.58,.05);fr(s*.58,s*.48,.015);G.sphere('cap',Mr,s*.42,t+s*.42-.004);break;
    }
  }
  function pillar(M,S,n=np){
    const pt=F+n*HC,aN=k=>[...top].some(t=>k===n-t)||bot.has(k+1),W=S.w,Dd=S.d,sq=Math.abs(W-Dd)<1e-6;
    let cnt={main:0,acc:0};
    const bl=(Mx,x0,x1,z0,z1,yb,a,hd='yb')=>{const j=(r()-.5)*.002;G.block('brick',Mx,x0+J/2,x1-J/2,yb+J/2,yb+HC-J/2,z0+J/2+j,z1-J/2+j,
      {f:slot(r,a,(x1-x0)/BL),b:slot(r,a,(x1-x0)/BL),r:slot(r,a,(z1-z0)/BL),l:slot(r,a,(z1-z0)/BL),hide:hd});cnt[a?'acc':'main']+=(x1-x0)*(z1-z0)/(BL*BW)};
    // a row of bricks along x; shift starts with a half brick so the joints do not line up course over course
    const row=(x0,x1,z0,z1,yb,a,shift)=>{let x=x0;if(shift&&x1-x0>BL+.01){bl(M,x,x+BW,z0,z1,yb,a,'y');x+=BW}while(x1-x>.02){const p=Math.min(BL,x1-x);bl(M,x,x+p,z0,z1,yb,a,'y');x+=p}};
    for(let k=0;k<n;k++){
      const yb=F+k*HC,a=aN(k),odd=k%2;
      if(sq&&W<.3){const Mk=ry(M,odd*Math.PI/2);bl(Mk,-W/2,W/2,0,W/2,yb,a,'yb');bl(Mk,-W/2,W/2,-W/2,0,yb,a,'yf');continue}
      if(sq&&W<.6){   // pinwheel bond: the corners interlock and turn every other course
        const run=W-BW,pcs=W<.45?[run]:(odd?[BW,BL]:[BL,BW]);
        for(let s4=0;s4<4;s4++){const Ms=ry(M,s4*Math.PI/2);let x=odd?-W/2+BW:-W/2;for(const p of pcs){bl(Ms,x,x+p,W/2-BW,W/2,yb,a);x+=p}}continue}
      if(Dd<.3){      // 250 deep: two rows of bricks, half-brick headers across the whole depth at the ends
        const half=Math.round(W*1000)%250!==0;let x0=-W/2,x1=W/2;
        if(half){if(odd){bl(M,x1-BW,x1,-Dd/2,Dd/2,yb,a,'y');x1-=BW}else{bl(M,x0,x0+BW,-Dd/2,Dd/2,yb,a,'y');x0+=BW}}
        else if(odd){bl(M,x0,x0+BW,-Dd/2,Dd/2,yb,a,'y');bl(M,x1-BW,x1,-Dd/2,Dd/2,yb,a,'y');x0+=BW;x1-=BW}
        row(x0,x1,0,Dd/2,yb,a,false);row(x0,x1,-Dd/2,0,yb,a,false);continue}
      // 375 deep: a ring of bricks 125 thick round a hollow core, long rows swap front/back every course
      const zf=[Dd/2-BW,Dd/2],zb=[-Dd/2,-Dd/2+BW];
      if(!odd){row(-W/2,W/2,...zf,yb,a,false);row(-W/2+BW,W/2-BW,...zb,yb,a,true);bl(M,-W/2,-W/2+BW,-Dd/2,Dd/2-BW,yb,a,'y');bl(M,W/2-BW,W/2,-Dd/2,Dd/2-BW,yb,a,'y')}
      else{row(-W/2,W/2,...zb,yb,a,true);row(-W/2+BW,W/2-BW,...zf,yb,a,false);bl(M,-W/2,-W/2+BW,-Dd/2+BW,Dd/2,yb,a,'y');bl(M,W/2-BW,W/2,-Dd/2+BW,Dd/2,yb,a,'y')}
    }
    if(!REL)G.box('joint',M,-W/2+JD,F,-Dd/2+JD,W/2-JD,pt,Dd/2-JD,'td');
    bom.main+=Math.round(cnt.main*2)/2;bom.acc+=Math.round(cnt.acc*2)/2;
    // cap: a catalogue size for square pillars, a cap made to size for the long ones
    let capX,capZ;if(sq){capX=capZ=CAPSIZES.find(v=>v>=W*1000+2*c.capOver)||CAPSIZES.at(-1)}else{capX=Math.ceil((W*1000+2*c.capOver)/10)*10;capZ=Math.ceil((Dd*1000+2*c.capOver)/10)*10}
    capModel(capX===capZ?M:M.clone().multiply(mat4().makeScale(capX/capZ,1,1)),c.capStyle,capZ/2000,pt,M);
    G.box('concrete',M,-W/2-.05,0,-Dd/2-.05,W/2+.05,F,Dd/2+.05,'d');bom.caps++;const ck=`${capX}×${capZ}`+(sq?'':' (під розмір)');bom.capSizes[ck]=(bom.capSizes[ck]||0)+1;bom.pw.push(S);bom.found+=W;
  }
  // ---- metal fillings, local x0..x1, y0..y1, centred on z=0
  const posts=(M,x0,x1,y0,y1)=>{G.box('metal',M,x0,y0,-.02,x0+.04,y1,.02);G.box('metal',M,x1-.04,y0,-.02,x1,y1,.02)};
  function vlam(M,x0,x1,y0,y1,frame){
    if(frame){G.box('metal',M,x0,y0,-.02,x1,y0+.04,.02);G.box('metal',M,x0,y1-.04,-.02,x1,y1,.02);posts(M,x0,x1,y0,y1);x0+=.04;x1-=.04;y0+=.04;y1-=.04}
    const w=c.lw/1000,g=c.lg/1000,dd=c.ld/1000,n=Math.max(1,Math.floor((x1-x0+g)/(w+g))),gap=(x1-x0-n*w)/(n+1);
    for(let i=0;i<n;i++){const x=x0+gap+i*(w+gap);G.box('metal',M,x,y0,-dd/2,x+w,y1,dd/2)}
    return[n,y1-y0];
  }
  function hlam(M,x0,x1,y0,y1,frame){
    if(frame){posts(M,x0,x1,y0,y1);G.box('metal',M,x0,y1-.03,-.02,x1,y1,.02);x0+=.04;x1-=.04;y1-=.03}
    const pitch=c.hp/1000,hs=c.hh/1000/2,n=Math.max(1,Math.floor((y1-y0)/pitch));
    for(let i=0;i<n;i++){const S=rx(tr(M,0,y0+pitch*(i+.5),0),-c.ha*Math.PI/180);G.box('metal',S,x0,-hs,-.006,x1,hs,.006)}
    return[n,x1-x0];
  }
  function panel(M,x0,x1,y0,y1,frame){
    if(frame){posts(M,x0,x1,y0,y1);x0+=.04;x1-=.04}
    const h=c.ph/1000,n=Math.max(1,Math.ceil((y1-y0)/h));
    for(let i=0;i<n;i++){const a=y0+i*h,b=Math.min(y1,a+h)-c.pg/1000;if(b-a>.02)G.box('metal',M,x0,a,-.0125,x1,b,.0125)}
    return[n,x1-x0];
  }
  const FILL={vlam,hlam,panel};
  function leaf(M,x0,x1,y0,y1,handle){
    const t=.05;G.box('metal',M,x0,y0,-.025,x1,y0+t,.025);G.box('metal',M,x0,y1-t,-.025,x1,y1,.025);G.box('metal',M,x0,y0+t,-.025,x0+t,y1-t,.025);G.box('metal',M,x1-t,y0+t,-.025,x1,y1-t,.025);
    FILL[c.gateFill](M,x0+t,x1-t,y0+t,y1-t,false);
    if(handle!=null){G.box('steel',M,handle-.01,(y0+y1)/2-.12,.025,handle+.01,(y0+y1)/2+.12,.05);G.box('steel',M,handle-.01,(y0+y1)/2-.12,-.05,handle+.01,(y0+y1)/2+.12,-.025)}
  }
  // ---- walk along the fence
  let pos=new THREE.Vector2(0,0),ang=0;const M0=a=>tr(ry(mat4(),a),0,0,0);
  const at=(p,a)=>{const M=mat4().makeTranslation(p.x,0,p.y);return M.multiply(mat4().makeRotationY(a))};
  const pwOf=i=>PS((c.pw||[])[i])||P;let pi=0,cur=pwOf(0);
  // ground level at every pillar (rounded to whole brick courses so the bond lines up); spans step
  const ev=[0];for(const s of c.segs)ev.push(ev.at(-1)+Math.round((+s.rise||0)/HC)*HC);const emin=Math.min(...ev);for(let i=0;i<ev.length;i++)ev[i]-=emin;
  const lv=c.segs.map((s,i)=>Math.min(ev[i],ev[i+1]));
  const D={p:[],s:[]};let along=0;   // data for the 2D drawing (fence unfolded along its line)
  const pil=(Mp,i,w)=>{const adj=[lv[i-1],lv[i]].filter(v=>v!==undefined),mx=Math.max(...adj),n=Math.max(4,np+Math.round((mx-ev[i])/HC));pillar(tr(Mp,0,ev[i],0),w,n);D.p.push({x:along,w:w.w,d:w.d,base:ev[i],top:ev[i]+F+n*HC,turn:i>0?+(c.segs[i-1].turn||0):0});along+=w.w};
  const centers=[];const up=M=>M;
  centers.push([pos.clone(),ev[0],ang,cur.w,ang,cur.d]);pil(at(pos,ang),0,cur);let span=0,psum=cur.w;
  const ftop=ptop-.05,nw=Math.max(0,np-Math.max(0,+c.drop)),nc=c.plinth>0?Math.max(1,Math.round(c.plinth/HC)):0;
  for(const s of c.segs){
    const L=Math.max(.3,+s.len),d=new THREE.Vector2(Math.cos(ang),-Math.sin(ang)),st=pos.clone().addScaledVector(d,cur.w/2),M=tr(at(st,ang),0,lv[pi],0);
    {const b=lv[pi],e={x:along,L,t:s.t,base:b,g0:ev[pi],g1:ev[pi+1]};if(s.t==='solid')e.top=b+F+nw*HC+COP;else if(FILL[s.t]){e.plinth=nc?b+F+nc*HC+COP:b+F;e.top=b+ftop}else{e.top=b+ftop-.02;e.bot=b+.05}D.s.push(e);along+=L}
    if(s.t==='solid'){wall(M,L,F,nw);G.box('concrete',M,0,0,-T/2-.05,L,F,T/2+.05,'dlr');bom.found+=L}
    else if(FILL[s.t]){const y=nc?wall(M,L,F,nc):F;if(!nc)G.box('concrete',M,0,0,-T/2-.05,L,F,T/2+.05,'dlr');else G.box('concrete',M,0,0,-T/2-.05,L,F,T/2+.05,'dlr');bom.found+=L;
      const[n,l]=FILL[s.t](M,.005,L-.005,y+.03,ftop,true);bom[s.t].push([n,l])}
    else{const y0=.05,y1=ftop-.02,w=L-.03;
      if(s.t==='gate2'){leaf(M,.015,L/2-.008,y0,y1,L/2-.06);leaf(M,L/2+.008,L-.015,y0,y1)}
      else if(s.t==='gate1')leaf(M,.015,L-.015,y0,y1);
      else leaf(M,.015,L-.015,y0,y1,L-.09);
      bom.gates.push([s.t,L,y1-y0])}
    const nx=pwOf(++pi);span+=L;psum+=nx.w;pos=st.addScaledVector(d,L+nx.w/2);const turn=(+s.turn||0)*Math.PI/180;
    // a right-angle corner keeps the pillar square to both walls; any other angle turns it to the bisector
    const tdeg=+s.turn||0,pr=Math.abs(tdeg)%90===0?0:turn/2;
    pil(at(pos,ang+pr),pi,nx);centers.push([pos.clone(),ev[pi],ang+turn/2,nx.w,ang+pr,nx.d]);ang+=turn;cur=nx;
  }
  bom.len=span+psum;
  // sloped ground along the fence, only when the plot is not level
  let ground=null;
  if(ev.some(v=>v>0)){ground=new Geo;const W=5,EX=3,u=[0,0,4,4];
    const pts=centers.map(([p,e,a],i)=>{const d=new THREE.Vector2(Math.cos(a),-Math.sin(a));return{p,e,n:new THREE.Vector2(d.y,-d.x),d}});
    const first=pts[0],last=pts.at(-1);
    pts.unshift({p:first.p.clone().addScaledVector(first.d,-EX),e:first.e,n:first.n,d:first.d});pts.push({p:last.p.clone().addScaledVector(last.d,EX),e:last.e,n:last.n,d:last.d});
    const v=(q,s,y)=>V(q.p.x+q.n.x*s,y,q.p.y+q.n.y*s),I=mat4();
    for(let i=0;i+1<pts.length;i++){const a=pts[i],b=pts[i+1];
      ground.qo('ground',I,[v(a,-W,a.e),v(b,-W,b.e),v(b,W,b.e),v(a,W,a.e)],[[0,0],[4,0],[4,4],[0,4]],V((a.p.x+b.p.x)/2,-50,(a.p.y+b.p.y)/2));
      for(const sg of[-1,1])ground.qo('ground',I,[v(a,sg*W,a.e),v(b,sg*W,b.e),v(b,sg*(W+Math.max(1,b.e*3)),0),v(a,sg*(W+Math.max(1,a.e*3)),0)],[[0,0],[4,0],[4,4],[0,4]],V((a.p.x+b.p.x)/2,-50,(a.p.y+b.p.y)/2))}
  }
  return{G,bom,np,ptop,ground,rise:Math.max(...ev),centers,D,F,cap:CAP};
}

function mortarTex(){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),r=rnd(5);g.fillStyle='#3d3833';g.fillRect(0,0,256,256);
  for(let i=0;i<9000;i++){const v=42+r()*40|0;g.fillStyle=`rgba(${v},${v-4},${v-9},.5)`;g.fillRect(r()*256,r()*256,1+r()*2,1+r()*2)}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.userData.mimeType='image/jpeg';return t}
/* ---------- three.js view ---------- */
const canvas=$('view'),renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;
const scene=new THREE.Scene();scene.background=new THREE.Color('#c9d6e3');scene.fog=new THREE.Fog('#c9d6e3',30,120);
const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.55;
const sun=new THREE.DirectionalLight('#fff6ea',2.2);sun.castShadow=true;sun.shadow.mapSize.set(TOUCH?2048:4096,TOUCH?2048:4096);sun.shadow.bias=-.0004;scene.add(sun,sun.target);
scene.add(new THREE.HemisphereLight('#dfe9f5','#7d7468',.6));
const ground=new THREE.Mesh(new THREE.CircleGeometry(200,64),new THREE.MeshStandardMaterial({color:'#9fa48e',roughness:1}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;ground.position.y=-.002;scene.add(ground);
const camera=new THREE.PerspectiveCamera(35,1,.05,500);const controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.maxPolarAngle=Math.PI*.495;
const M={brick:new THREE.MeshStandardMaterial({name:'Brick',map:brickTex,roughness:.88}),joint:new THREE.MeshStandardMaterial({name:'Joint',map:mortarTex(),roughness:1}),
  cap:new THREE.MeshStandardMaterial({name:'Coping',roughness:.8}),concrete:new THREE.MeshStandardMaterial({name:'Concrete',color:'#a8a59f',roughness:.95}),
  metal:new THREE.MeshStandardMaterial({name:'Metal',roughness:.6,metalness:.25}),steel:new THREE.MeshStandardMaterial({name:'Steel',color:'#c8c8c8',roughness:.3,metalness:1})};
let fence=new THREE.Group(),slope=null;scene.add(fence);let box=new THREE.Box3();

function toMeshes(G){
  const g=new THREE.Group();
  for(const[k,a]of Object.entries(G.m)){
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(a.p,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(a.n,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(a.u,2));
    const m=new THREE.Mesh(geo,M[k]);m.name='Fence_'+k;m.castShadow=m.receiveShadow=true;g.add(m)}
  return g;
}
let last=null;
// fixed total length: gates and wickets keep their size, the other spans are added, removed and made equal so that the fence comes out exactly this long
const isFixSeg=s=>s.t.startsWith('gate')||s.t==='wicket';
function fitLen(){
  const T=+cfg.fixedLen;if(!(T>0))return false;
  const max=Math.max(.8,+cfg.maxSpan||3),pw=i=>(PS((cfg.pw||[])[i])||PS(cfg.P)).w;
  const fills=cfg.segs.filter(s=>!isFixSeg(s)),fixed=cfg.segs.filter(isFixSeg),fixSum=fixed.reduce((a,s)=>a+(+s.len),0),type=(fills[0]||{t:'solid'}).t;
  let k,sp;for(k=1;k<300;k++){let ps=0;for(let i=0;i<=fixed.length+k;i++)ps+=pw(i);sp=(T-fixSum-ps)/k;if(sp<=max)break}
  if(!(sp>=.3)){$('fixMsg').textContent='Задана довжина замала для воріт і стовпів';return false}
  $('fixMsg').textContent=`Прольотів з цеглою чи заповненням: ${k}, кожен ${f2(sp)} м`;
  let changed=false;
  while(fills.length<k){const n={t:type,len:sp,turn:0,rise:0};cfg.segs.push(n);fills.push(n);changed=true}
  while(fills.length>k){const l=fills.pop();cfg.segs.splice(cfg.segs.lastIndexOf(l),1);changed=true}
  const r=Math.floor(sp*200)/200;fills.forEach((f,i)=>{const v=+(i<k-1?r:sp*k-r*(k-1)).toFixed(3);if(Math.abs(f.len-v)>1e-6){f.len=v;changed=true}});
  return changed;
}
async function rebuild(keepCam){
  if(fitLen())segs();
  M.metal.color.set(METALS[cfg.metal][1]);const cc=CAPS[cfg.cap]||CAPS[0];
  if(cc[2]){const im=await loadImg(`pal/${cc[2]}.jpg`);if(M.cap.map?.userData.src!==cc[2]){const t=new THREE.Texture(im);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.userData={src:cc[2],mimeType:'image/jpeg'};t.needsUpdate=true;M.cap.map=t}M.cap.color.set('#ffffff')}
  else{M.cap.map=null;M.cap.color.set(cc[1])}M.cap.needsUpdate=true;
  await makeAtlas(cfg.main,cfg.acc);await makeRelief(cfg.tex);const nm=RELN[cfg.tex]?relTex:null;
if(M.brick.normalMap!==nm){M.brick.normalMap=nm;M.brick.needsUpdate=true}M.brick.normalScale.setScalar(cfg.tex==='loft'?1.8:1.5);
  const b=build();last=b;scene.remove(fence);fence.traverse(o=>o.geometry&&o.geometry.dispose());fence=toMeshes(b.G);
  if(slope){scene.remove(slope);slope.traverse(o=>o.geometry&&o.geometry.dispose());slope=null}
  if(b.ground){M.ground=M.ground||new THREE.MeshStandardMaterial({color:'#8f9c72',roughness:1});slope=toMeshes(b.ground);slope.traverse(o=>{if(o.isMesh)o.castShadow=false})}
  box=new THREE.Box3().setFromObject(fence);const ctr=box.getCenter(new THREE.Vector3());fence.position.set(-ctr.x,0,-ctr.z);scene.add(fence);if(slope){slope.position.copy(fence.position);scene.add(slope)}box.setFromObject(fence);
  const sz=box.getSize(new THREE.Vector3()),R=Math.max(sz.x,sz.z)/2+2;sun.position.set(-R*.6,R*1.1,R*.9);sun.target.position.set(0,0,0);Object.assign(sun.shadow.camera,{left:-R,right:R,top:R,bottom:-R,far:R*4});sun.shadow.camera.updateProjectionMatrix();
  if(!keepCam)view('left');
  bomTable(b);hud(b,sz);plan(b);
}
function view(v){
  const sz=box.getSize(new THREE.Vector3()),ctr=box.getCenter(new THREE.Vector3());ctr.y=sz.y*.42;
  const d={front:[0,.12,1],left:[-.62,.3,.78],right:[.62,.3,.78],top:[0,1.6,.35]}[v],dir=new THREE.Vector3(...d).normalize();
  const r=Math.max(1.5,sz.length()/2),vf=camera.fov*Math.PI/360,hf=Math.atan(Math.tan(vf)*camera.aspect),D=r/Math.sin(Math.min(vf,hf))*(v==='front'?.82:.92);
  let dist=D;const cs=[];for(const x of[box.min.x,box.max.x])for(const y of[box.min.y,box.max.y])for(const z of[box.min.z,box.max.z])cs.push(new THREE.Vector3(x,y,z));
  for(let it=0;it<4;it++){camera.position.copy(ctr).addScaledVector(dir,dist);camera.lookAt(ctr);camera.updateMatrixWorld();
    let m=0;for(const c of cs){const p=c.clone().project(camera);m=Math.max(m,Math.abs(p.x),Math.abs(p.y)*1.1)}dist*=m/.86}
  controls.target.copy(ctr);camera.position.copy(ctr).addScaledVector(dir,dist);controls.update();
  scene.fog.near=dist*1.5;scene.fog.far=dist*5;
}
$('cams').onclick=e=>{if(e.target.dataset.v)view(e.target.dataset.v)};
function resize(){const r=canvas.parentElement.getBoundingClientRect();renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix()}
new ResizeObserver(resize).observe(canvas.parentElement);
renderer.setAnimationLoop(()=>{controls.update();renderer.render(scene,camera)});

/* ---------- materials list ---------- */
const name=id=>(PAL.find(p=>p.id===id)||{}).name||id;
const f1=v=>v.toLocaleString('uk-UA',{maximumFractionDigits:1}),f2=v=>v.toLocaleString('uk-UA',{maximumFractionDigits:2});
function bomRows(b){
  const B=b.bom,sp=1+(+cfg.spare||0)/100,R=[];
  R.push([`Цегла «${name(cfg.main)}»${RELN[cfg.tex]?' '+RELN[cfg.tex]:''}`,Math.ceil(B.main*sp),'шт']);
  if(B.acc)R.push([`Цегла вставок «${name(cfg.acc)}»`,Math.ceil(B.acc*sp),'шт']);
  const col=(CAPS[cfg.cap]||CAPS[0])[0];
  for(const[cw,n]of Object.entries(B.capSizes).sort((a,b)=>parseInt(a[0])-parseInt(b[0])))R.push([`Дашок ${CAPM[cfg.capStyle]} ${cw}, ${col}`,n,'шт']);
  for(const[w,n]of Object.entries(B.par))R.push([`Парапет ${PARM[cfg.copStyle].split(' (')[0]} ${w}×990, ${col} (${f1(B.coping)} м)`,n,'шт']);
  const lam=(k,t)=>{if(B[k].length){const n=B[k].reduce((s,x)=>s+x[0],0),m=B[k].reduce((s,x)=>s+x[0]*x[1],0);R.push([t,`${n} шт · ${f1(m)}`,'м'])}};
  lam('vlam',`Ламелі вертикальні ${cfg.lw}×${cfg.ld} мм (прольоти)`);lam('hlam',`Ламелі горизонтальні ${cfg.hh} мм (прольоти)`);lam('panel',`Панелі ${cfg.ph} мм (прольоти)`);
  const gt={};for(const[t,w,h]of B.gates){const k=`${TYPES[t]} ${f2(w)} × ${f2(h)} м`;gt[k]=(gt[k]||0)+1}
  for(const[k,n]of Object.entries(gt))R.push([k,n,'шт']);
  R.push(['Стрічка фундаменту (без проїздів)',f1(B.found),'м']);
  R.push(['Довжина паркану',f1(B.len),'м']);const ps={};for(const w of B.pw){const k=`${Math.round(w.w*1000)}×${Math.round(w.d*1000)}`;ps[k]=(ps[k]||0)+1}
  R.push(['Стовпів',Object.entries(ps).map(([k,n])=>`${n} шт ${k} мм`).join(', '),'']);R.push(['Висота стовпа',f2(b.ptop+CAP),'м']);
  return R;
}
// top view of the fence: spans, lengths and corner angles; tap a pillar to edit the angle there
function plan(b){
  const C=b.centers,sv=$('plan');if(!sv||!C)return;
  const xs=C.map(c=>c[0].x),zs=C.map(c=>c[0].y),pad=2.4,x0=Math.min(...xs)-pad,x1=Math.max(...xs)+pad,z0=Math.min(...zs)-pad,z1=Math.max(...zs)+pad;
  const W=Math.max(x1-x0,1),H=Math.max(z1-z0,1);sv.setAttribute('viewBox',`${x0} ${z0} ${W} ${H}`);
  const u=Math.max(W,H)/160,ns='http://www.w3.org/2000/svg',el=(t,a,txt)=>{const e=document.createElementNS(ns,t);for(const k in a)e.setAttribute(k,a[k]);if(txt!=null)e.textContent=txt;return e};
  const out=[];
  for(let i=0;i+1<C.length;i++){const a=C[i][0],q=C[i+1][0],s=cfg.segs[i],gate=s.t.startsWith('gate')||s.t==='wicket';
    out.push(el('line',{x1:a.x,y1:a.y,x2:q.x,y2:q.y,stroke:gate?'#6f655d':'#b5532f','stroke-width':u*2.2,'stroke-dasharray':gate?`${u*3} ${u*2}`:'none'}));
    const mx=(a.x+q.x)/2,mz=(a.y+q.y)/2,dx=q.x-a.x,dz=q.y-a.y,l=Math.hypot(dx,dz)||1;
    const sd=i%2?-1:1;if(+s.len>=1.3)out.push(el('text',{x:mx+sd*dz/l*u*9,y:mz-sd*dx/l*u*9+u*2.5,'font-size':u*7,'text-anchor':'middle',fill:'#2a2420'},`${(+s.len).toLocaleString('uk-UA')} м`))}
  C.forEach((c,i)=>{const w=c[3],g=el('g',{transform:`translate(${c[0].x} ${c[0].y}) rotate(${-c[4]*180/Math.PI})`,style:i>0&&i<C.length-1?'cursor:pointer':''});
    const dd=c[5]||w;g.append(el('rect',{x:-w/2,y:-dd/2,width:w,height:dd,fill:'#3d3f42',stroke:'#fff','stroke-width':u*.6}));out.push(g);
    const t=i>0?+cfg.segs[i-1].turn||0:0;
    if(t){const pa=C[i-1][0],pn=C[i+1]?C[i+1][0]:c[0],bx=(pa.x+pn.x)/2-c[0].x,bz=(pa.y+pn.y)/2-c[0].y,bl=Math.hypot(bx,bz)||1,k=-(w/2+u*12)/bl;
      out.push(el('text',{x:c[0].x+bx*k,y:c[0].y+bz*k+u*2.5,'font-size':u*7,'text-anchor':'middle',fill:'#b5532f','font-weight':'700'},`${t>0?'+':''}${t}°`))}
    if(i>0&&i<C.length-1)g.onclick=()=>{const inp=document.querySelectorAll('.seg input[aria-label^="Кут"]')[i-1];if(inp){inp.focus();inp.select()}}});
  sv.replaceChildren(...out);
}
function bomTable(b){$('bom').replaceChildren(...bomRows(b).map(r=>{const t=document.createElement('tr');t.innerHTML=`<td></td><td></td>`;t.cells[0].textContent=r[0];t.cells[1].textContent=r[1]+' '+r[2];return t}))}
let drw=null;
function drawing(b){
  const cc=(CAPS[cfg.cap]||CAPS[0])[0],today=new Date().toLocaleDateString('uk-UA');
  const info=[`Цегла: ${name(cfg.main)}${RELN[cfg.tex]?' '+RELN[cfg.tex]:''}${cfg.acc!==cfg.main?', вставки '+name(cfg.acc):''}`,`Дашки: ${CAPM[cfg.capStyle]}, парапет ${PARM[cfg.copStyle].split(' (')[0].toLowerCase()}, ${cc}`,
    `Метал: ${METALS[cfg.metal][0]} · стовпів ${b.bom.caps} · довжина ${f2(b.bom.len)} м`,`Дата: ${today}`];
  drw=fenceSVG(b,cfg,info);const box=$('drw');box.innerHTML=drw.svg;const sv=box.firstElementChild;sv.removeAttribute('width');sv.removeAttribute('height');sv.style.width='100%';sv.style.height='auto';
}
function hud(b,sz){try{drawing(b)}catch(e){console.error(e)}$('totalLen').textContent=f2(b.bom.len)+' м';$('hud').textContent=`Довжина ${f1(b.bom.len)} м · висота ${f2(b.ptop+CAP)} м · стовпів ${b.bom.caps}`+(sz.z>1.5?` · глибина ${f1(sz.z)} м`:'')}

/* ---------- saving files (Windows program asks where; in a browser it downloads) ---------- */
const MIME={glb:'model/gltf-binary',usdz:'model/vnd.usdz+zip',jpg:'image/jpeg',csv:'text/csv',json:'application/json'};
// on iPhone/iPad files go out through the share sheet (Save to Files / Photos / Messages)
async function shareFiles(files){
  const fl=files.map(f=>new File([f.data],f.name,{type:MIME[f.name.split('.').pop()]||'application/octet-stream'}));
  if(!(navigator.canShare&&navigator.canShare({files:fl})))return null;
  try{await navigator.share({files:fl});return true}
  catch(e){if(e.name==='AbortError')return false;
    // the tap that started a long export has expired: ask for one more tap
    return await new Promise(res=>{const b=document.createElement('button');b.className='pri';b.textContent='Готово — натисніть, щоб зберегти';
      $('busy').hidden=true;$('msg').replaceChildren(b);b.onclick=async()=>{try{await navigator.share({files:fl});res(true)}catch{res(false)}finally{b.remove()}}})}
}
async function save(fname,data,type){
  if(window.native)return window.native.save(fname,data);
  if(TOUCH){const r=await shareFiles([{name:fname,data}]);if(r!==null)return r}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=fname;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);return true;
}
async function saveMany(files){
  if(window.native)return window.native.saveMany(files);
  if(TOUCH){const r=await shareFiles(files);if(r!==null)return r}
  for(const f of files)await save(f.name,f.data);return true;
}
const stem=()=>{const s=cfg.segs.map(x=>x.t);const kind=s.includes('vlam')?'Lameli_vert':s.includes('hlam')?'Lameli_hor':s.includes('panel')?'Paneli':'Sutsilnyi';return`Parkan_${kind}_${Math.round(last.bom.len)}m_${cfg.main}`};
function exportScene(){const s=new THREE.Scene(),g=fence.clone();g.position.set(fence.position.x,0,fence.position.z);s.add(g);return s}
async function busy(t,fn){$('busy').textContent=t;$('busy').hidden=false;$('msg').textContent='';await new Promise(r=>setTimeout(r,30));
  try{const ok=await fn();if(ok!==false&&typeof ok==='string')$('msg').textContent=ok}catch(e){console.error(e);$('msg').textContent='Не вдалося: '+e.message}finally{$('busy').hidden=true}}
$('exGlb').onclick=()=>busy('Готую GLB…',async()=>{const b=await new GLTFExporter().parseAsync(exportScene(),{binary:true});return await save(stem()+'.glb',new Uint8Array(b),'model/gltf-binary')?'Файл для Android і Quest збережено.':''});
const usdz=()=>new USDZExporter().parseAsync(exportScene(),{quickLookCompatible:true,ar:{anchoring:{type:'plane'},planeAnchoring:{alignment:'horizontal'}}});
$('exUsdz').onclick=()=>busy('Готую USDZ…',async()=>{const b=await usdz();return await save(stem()+'.usdz',b,'model/vnd.usdz+zip')?'Файл для iPhone збережено.':''});
// iPhone / iPad: open the fence straight in AR Quick Look
if(IOS){$('arNow').hidden=false;$('arNow').onclick=()=>busy('Готую AR… (до 30 с)',async()=>{
  const b=await usdz(),u=URL.createObjectURL(new Blob([b],{type:'model/vnd.usdz+zip'})),a=document.createElement('a');
  a.rel='ar';a.href=u+'#allowsContentScaling=0';a.download=stem()+'.usdz';a.appendChild(document.createElement('img'));document.body.appendChild(a);a.click();
  setTimeout(()=>{a.remove();URL.revokeObjectURL(u)},60000);return 'Відкриваю AR. Наведіть камеру на землю.'})}
$('drwFull').onclick=()=>{if(!drw)return;$('drwBig').innerHTML=drw.svg;$('drwOv').hidden=false};$('drw').onclick=()=>$('drwFull').click();$('drwClose').onclick=()=>{$('drwOv').hidden=true};
$('drwSvg').onclick=()=>busy('Готую креслення…',async()=>await save(stem()+'_kreslennia.svg',new TextEncoder().encode(drw.svg),'image/svg+xml')?'Креслення збережено.':'');
$('drwPng').onclick=()=>busy('Готую креслення…',async()=>{const im=new Image(),u=URL.createObjectURL(new Blob([drw.svg],{type:'image/svg+xml'}));
  await new Promise((ok,no)=>{im.onload=ok;im.onerror=no;im.src=u});const k=Math.min(2,12000/drw.W),c=document.createElement('canvas');c.width=drw.W*k;c.height=drw.H*k;
  const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);
  const bl=await new Promise(r=>c.toBlob(r,'image/png'));return await save(stem()+'_kreslennia.png',new Uint8Array(await bl.arrayBuffer()),'image/png')?'Креслення збережено.':''});
$('exCsv').onclick=()=>busy('Готую таблицю…',async()=>{
  const q=v=>`"${String(v).replace(/"/g,'""')}"`,rows=[['Матеріал','Кількість','Од.'],...bomRows(last)],segs=cfg.segs.map((s,i)=>[`Проліт ${i+1}`,`${TYPES[s.t]}, ${f2(+s.len)} м`+(+s.turn?`, поворот ${s.turn}°`:''),'']);
  const txt='\ufeff'+[...rows,[],...segs].map(r=>r.map(q).join(';')).join('\r\n');return await save(stem()+'_materialy.csv',new TextEncoder().encode(txt),'text/csv')?'Таблицю матеріалів збережено.':''});
$('exPics').onclick=()=>busy('Готую картинки…',async()=>{
  const W=2400,H=1350,keep=[renderer.getPixelRatio(),camera.aspect,camera.position.clone(),controls.target.clone()],files=[];
  renderer.setPixelRatio(1);renderer.setSize(W,H,false);camera.aspect=W/H;camera.updateProjectionMatrix();
  for(const[v,n]of[['left','1_zliva'],['front','2_speredu'],['right','3_sprava']]){view(v);controls.update();renderer.render(scene,camera);
    const b=await new Promise(r=>canvas.toBlob(r,'image/jpeg',.92));files.push({name:`${stem()}_${n}.jpg`,data:new Uint8Array(await b.arrayBuffer())})}
  renderer.setPixelRatio(keep[0]);resize();camera.position.copy(keep[2]);controls.target.copy(keep[3]);controls.update();
  return await saveMany(files)?'Три картинки збережено.':''});
$('saveCfg').onclick=()=>save('Parkan_konfihuratsiia.json',new TextEncoder().encode(JSON.stringify(cfg,null,1)),'application/json');
$('openCfg').onclick=()=>$('cfgFile').click();
$('cfgFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const c=JSON.parse(await f.text());if(!Array.isArray(c.segs))throw Error();cfg=withDef({...PRESETS[0].cfg,...c});fill();rebuild()}catch{$('msg').textContent='Це не файл конфігурації паркану.'}};

/* ---------- form ---------- */
const NUM=['H','drop','plinth','F','spare','lw','lg','ld','hh','hp','ha','ph','pg','capOver'],SEL=['P','T','gateFill','capStyle','copStyle','tex'];
let timer;const later=()=>{clearTimeout(timer);timer=setTimeout(()=>rebuild(true),220)};
for(const k of NUM)$(k).oninput=()=>{const v=parseFloat($(k).value);if(Number.isFinite(v)){cfg[k]=v;later()}};
for(const k of SEL)$(k).onchange=()=>{cfg[k]=['gateFill','capStyle','copStyle','tex','P'].includes(k)?$(k).value:+$(k).value;later()};
for(const k of['accTop','accBot'])$(k).oninput=()=>{cfg[k]=$(k).value;later()};
$('accWall').onchange=()=>{cfg.accWall=$('accWall').checked;later()};
$('P').innerHTML=PSIZES.map(([w,d])=>{const p={w:w/1000,d:d/1000};return`<option value="${PKEY(p)}">${PLAB(p)}</option>`}).join('');
$('metal').innerHTML=METALS.map((m,i)=>`<option value="${i}">${m[0]}</option>`).join('');$('capStyle').innerHTML=Object.entries(CAPM).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');$('copStyle').innerHTML=Object.entries(PARM).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');$('cap').innerHTML=CAPS.map((m,i)=>`<option value="${i}">${m[0]}</option>`).join('');
$('metal').onchange=()=>{cfg.metal=+$('metal').value;later()};$('cap').onchange=()=>{cfg.cap=+$('cap').value;later()};
$('preset').innerHTML='<option value="">— вибрати —</option>'+PRESETS.map((p,i)=>`<option value="${i}">${p.name}</option>`).join('');
$('preset').onchange=()=>{const i=$('preset').value;if(i==='')return;cfg=withDef(PRESETS[i].cfg);fill();rebuild()};
$('newFence').onclick=()=>{if(!confirm('Почати новий паркан з нуля? Поточні прольоти буде очищено (кольори й дашки лишаться).'))return;
  cfg.segs=[{t:'solid',len:2.5,turn:0,rise:0}];cfg.pw=[];cfg.fixedLen=0;$('fixOn').checked=false;$('fixBox').hidden=true;segs();rebuild()};
$('fixOn').onchange=()=>{$('fixBox').hidden=!$('fixOn').checked;if($('fixOn').checked){if(!(+$('fixLen').value>0))$('fixLen').value=f2(last.bom.len).replace(',','.');cfg.fixedLen=+$('fixLen').value;cfg.maxSpan=+$('fixMax').value||3}else{cfg.fixedLen=0;$('fixMsg').textContent=''}segs();later()};
for(const id of['fixLen','fixMax'])$(id).oninput=()=>{const v=parseFloat($(id).value);if(v>0){if(id==='fixLen')cfg.fixedLen=v;else cfg.maxSpan=v;later()}};
$('spread').onclick=()=>{const t=parseFloat($('slopeTotal').value);if(!Number.isFinite(t))return;const L=cfg.segs.reduce((a,s)=>a+(+s.len),0);
  let acc=0,done=0;for(const s of cfg.segs){acc+=+s.len;const target=Math.round(t*acc/L/HC)*HC;s.rise=+(target-done).toFixed(3);done=target}segs();later()};
$('addSeg').onclick=()=>{const l=cfg.segs[cfg.segs.length-1];syncPw();cfg.pw.push(0);cfg.segs.push({t:l&&!l.t.startsWith('gate')&&l.t!=='wicket'?l.t:'solid',len:2.5,turn:0});segs();later()};
function syncPw(){cfg.pw=Array.from({length:cfg.segs.length+1},(_,i)=>{const p=PS((cfg.pw||[])[i]);return p?PKEY(p):0})}
const PWS=[[0,'Як усі'],...PSIZES.map(([w,d])=>{const p={w:w/1000,d:d/1000};return[PKEY(p),PLAB(p)]})];
function pillars(){
  syncPw();const nm=i=>{const L=cfg.segs[i-1],N=cfg.segs[i],g=t=>t&&(t.t.startsWith('gate')||t.t==='wicket')?TYPES[t.t].toLowerCase():'';return g(L)||g(N)?`біля: ${[g(L),g(N)].filter(Boolean).join(' / ')}`:i===0?'перший':i===cfg.segs.length?'останній':''};
  $('pills').replaceChildren(...cfg.pw.map((w,i)=>{const d=document.createElement('label');d.innerHTML=`<span>Стовп ${i+1} <small style="color:var(--mute)"></small></span><select aria-label="Ширина стовпа ${i+1}">${PWS.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select>`;
    d.querySelector('small').textContent=nm(i);const sel=d.querySelector('select');sel.value=String(w);sel.onchange=()=>{cfg.pw[i]=sel.value==='0'?0:sel.value;later()};return d}));
}
function segs(){
  pillars();$('segs').replaceChildren(...cfg.segs.map((s,i)=>{
    const d=document.createElement('div');d.className='seg';
    d.innerHTML=`<b>${i+1}</b><select aria-label="Що стоїть у прольоті ${i+1}">${Object.entries(TYPES).map(([k,v])=>`<option value="${k}"${k===s.t?' selected':''}>${v}</option>`).join('')}</select><input type="number" min="0.3" max="12" step="0.05" aria-label="Довжина прольоту ${i+1}, м"><input type="number" min="-3" max="3" step="0.065" aria-label="Перепад землі на прольоті ${i+1}, м"><input type="number" min="-180" max="180" step="5" aria-label="Кут після прольоту ${i+1}, градусів"><button title="Прибрати" aria-label="Прибрати проліт ${i+1}">✕</button>`;
    const[sel,len,rise,turn]=d.querySelectorAll('select,input');len.value=s.len;turn.value=s.turn||0;rise.value=s.rise||0;
    rise.oninput=()=>{const v=parseFloat(rise.value);if(Number.isFinite(v)){s.rise=v;later()}};
    sel.onchange=()=>{s.t=sel.value;if(s.t==='wicket'&&s.len>1.5)s.len=len.value=1;pillars();later()};
    if(+cfg.fixedLen>0&&!isFixSeg(s)){len.readOnly=true;len.title='Рахується само з заданої довжини';len.style.background='#f1ece4'}
    len.oninput=()=>{const v=parseFloat(len.value);if(v>=.3){s.len=v;later()}};turn.oninput=()=>{const v=parseFloat(turn.value);if(Number.isFinite(v)){s.turn=v;later()}};
    d.querySelector('button').onclick=()=>{if(cfg.segs.length>1){syncPw();cfg.segs.splice(i,1);cfg.pw.splice(i+1,1);segs();later()}};return d}));
}
function swatches(el,key,filter){
  el.replaceChildren(...PAL.filter(filter).map(p=>{const b=document.createElement('button');b.setAttribute('aria-pressed',cfg[key]===p.id);
    const im=new Image;im.src=`pal/mini/${p.id}.jpg`;im.alt='';b.append(im,p.name);b.onclick=()=>{cfg[key]=p.id;swatches(el,key,filter);later()};return b}));
}
function fill(){
  for(const k of NUM)$(k).value=cfg[k];$('P').value=String(cfg.P);$('T').value=String(cfg.T);$('gateFill').value=cfg.gateFill;$('capStyle').value=cfg.capStyle;$('tex').value=cfg.tex;$('copStyle').value=cfg.copStyle;
  $('fixOn').checked=+cfg.fixedLen>0;$('fixBox').hidden=!(+cfg.fixedLen>0);$('fixLen').value=+cfg.fixedLen>0?cfg.fixedLen:'';$('fixMax').value=cfg.maxSpan||3;$('accTop').value=cfg.accTop||'';$('accBot').value=cfg.accBot||'';$('accWall').checked=!!cfg.accWall;$('metal').value=cfg.metal;$('cap').value=cfg.cap;
  segs();swatches($('swMain'),'main',p=>p.only!=='accent');swatches($('swAcc'),'acc',()=>true);
}
splash.step('Завантаження палітр цегли');
PAL=await (await fetch('pal/list.json')).json();
fill();splash.step('Завантаження текстур і побудова паркану');await rebuild();
splash.step('Компіляція шейдерів');try{await renderer.compileAsync(scene,camera)}catch{}renderer.render(scene,camera);
if(window.native){$('exGlb').closest('.row').remove();$('arNow').remove();
  const fl=await native.flags().catch(()=>({}));
  // stand: the on-screen keyboard opens straight away on any field, fields are bigger for fingers
  if(fl.stand){document.body.classList.add('stand');OSK.enable()}else if(!matchMedia('(any-pointer:fine)').matches)OSK.enable();
  if(fl.stand){if(texQ!=='2k'){texQ='2k';await rebuild(true)}for(const id of['openCfg','saveCfg','exPics','exCsv','drwPng','drwSvg'])$(id).hidden=true}else{
  const sel=$('texq'),max=renderer.capabilities.maxTextureSize;$('texqRow').hidden=false;
  for(const o of sel.options)if(TQ[o.value].as>max){o.disabled=true;o.textContent+=' — не підтримує відеокарта'}
  sel.value=texQ;sel.onchange=async()=>{texQ=sel.value;try{localStorage.setItem('texq',texQ)}catch{}
    $('busy').textContent='Готую текстури '+texQ.toUpperCase()+'…';$('busy').hidden=false;await new Promise(r=>setTimeout(r,50));
    try{await rebuild(true)}catch(e){$('msg').textContent='Не вдалося: '+e.message}$('busy').hidden=true}}}
splash.step('Готово');splash.done();if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});window.__three={camera,controls,THREE,scene,rebuild,get fence(){return fence}};window.__ready=true;
