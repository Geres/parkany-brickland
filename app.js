const $=id=>document.getElementById(id);
const BW=800,BH=208,KEY='brickland-palettes-v1';
const framed=window.top!==window.self;
const quick=(()=>{const a=document.createElement('a');return!!(a.relList&&a.relList.supports&&a.relList.supports('ar'))})();
let C,cur=null,mv=null,tab='main',coll='',sel={main:'scan',accent:'scan'},job=0,atlasBlob=null,arUrl=null;
let mine=[];try{mine=JSON.parse(localStorage.getItem(KEY))||[]}catch{}
const base=()=>cur&&cur.atlas||C.atlas;
const pals=()=>[{id:'scan',name:cur&&cur.atlas?'Як у проєкті':'Зі скану'},...C.palettes,...mine];
const find=id=>pals().find(p=>p.id===id);
const src=p=>p.data||p.file;
const loadImg=u=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=()=>no(Error('Не вдалося завантажити '+u.slice(0,60)));i.src=u});
const cache=new Map,img=u=>{if(!cache.has(u))cache.set(u,loadImg(u).catch(e=>{cache.delete(u);throw e}));return cache.get(u)};

/* ---------- brick texture: every brick on the fence has its own place in one 2048 px picture ---------- */
function rnd(s){return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
async function atlas(main,accent){
  const c=document.createElement('canvas');c.width=c.height=2048;const g=c.getContext('2d');
  g.drawImage(await img(base()),0,0,2048,2048);
  for(const[kinds,p]of[[['s','h'],find(main)],[['l'],find(accent)]]){
    if(!p||p.id==='scan')continue;
    const im=await img(src(p)),n=Math.max(1,Math.round(im.height/im.width*BW/BH)),h=im.height/n,r=rnd(7);
    // deal the bricks like a shuffled deck: none comes back before all the others have been used
    let deck=[],last=-1;const deal=()=>{if(!deck.length){deck=[...Array(n).keys()];for(let a=n-1;a>0;a--){const b=r()*(a+1)|0;[deck[a],deck[b]]=[deck[b],deck[a]]}if(n>1&&deck[n-1]===last)deck.unshift(deck.pop())}return last=deck.pop()};
    for(const k of kinds)C.slots[k].forEach((u,i)=>{
      const x=u[0]*2048,y=(1-u[3])*2048,w=(u[2]-u[0])*2048,H=(u[3]-u[1])*2048,P=4;
      const part=k==='h'?.48:.94,sx=r()*(1-part)*im.width,row=deal();
      g.save();g.beginPath();g.rect(x-P,y-P,w+2*P,H+2*P);g.clip();
      g.translate(x+w/2,y+H/2);g.scale(r()<.5?-1:1,r()<.5?-1:1);
      g.drawImage(im,sx,row*h+h*.02,part*im.width,h*.96,-w/2-P,-H/2-P,w+2*P,H+2*P);
      const d=r()*.14-.07;g.fillStyle=d<0?`rgba(0,0,0,${-d})`:`rgba(255,255,255,${d*.6})`;g.fillRect(-w/2-P,-H/2-P,w+2*P,H+2*P);
      g.strokeStyle='rgba(0,0,0,.22)';g.lineWidth=2*P+3;g.strokeRect(-w/2-P,-H/2-P,w+2*P,H+2*P);
      g.restore()})
  }
  return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('Браузер не зміг створити текстуру')),'image/jpeg',.9))
}

/* ---------- iPhone: put the chosen bricks into the USDZ (a plain zip whose files start on 64-byte marks) ---------- */
const T=new Uint32Array(256).map((_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^n>>>1:n>>>1;return n});
const crc=b=>{let c=~0;for(let i=0;i<b.length;i++)c=T[(c^b[i])&255]^c>>>8;return~c>>>0};
function swap(buf,name,data){
  const v=new DataView(buf),u=new Uint8Array(buf);let e=buf.byteLength-22;while(e>0&&v.getUint32(e,true)!==0x06054b50)e--;
  let p=v.getUint32(e+16,true);const n=v.getUint16(e+10,true),out=[],cen=[];let pos=0,hit=false;
  for(let i=0;i<n;i++){
    const nl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),sz=v.getUint32(p+24,true),lo=v.getUint32(p+42,true);
    const nm=u.slice(p+46,p+46+nl),s=new TextDecoder().decode(nm),at=lo+30+v.getUint16(lo+26,true)+v.getUint16(lo+28,true);
    const own=s.endsWith(name);hit||=own;const d=own?data:u.subarray(at,at+sz),sum=own?crc(d):v.getUint32(p+16,true);
    let pad=(64-(pos+30+nl)%64)%64;if(pad&&pad<4)pad+=64;
    const L=new Uint8Array(30+nl+pad),l=new DataView(L.buffer);l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(12,33,true);l.setUint32(14,sum,true);l.setUint32(18,d.length,true);l.setUint32(22,d.length,true);l.setUint16(26,nl,true);l.setUint16(28,pad,true);L.set(nm,30);
    if(pad){l.setUint16(30+nl,0x1986,true);l.setUint16(32+nl,pad-4,true)}
    const K=new Uint8Array(46+nl),k=new DataView(K.buffer);k.setUint32(0,0x02014b50,true);k.setUint16(4,20,true);k.setUint16(6,20,true);k.setUint16(14,33,true);k.setUint32(16,sum,true);k.setUint32(20,d.length,true);k.setUint32(24,d.length,true);k.setUint16(28,nl,true);k.setUint32(42,pos,true);K.set(nm,46);
    out.push(L,d);cen.push(K);pos+=L.length+d.length;p+=46+nl+xl+cl
  }
  if(!hit)throw Error('У USDZ немає '+name);
  const cs=cen.reduce((a,b)=>a+b.length,0),E=new Uint8Array(22),q=new DataView(E.buffer);q.setUint32(0,0x06054b50,true);q.setUint16(8,n,true);q.setUint16(10,n,true);q.setUint32(12,cs,true);q.setUint32(16,pos,true);
  return new Blob([...out,...cen,E],{type:'model/vnd.usdz+zip'})
}
const raw=new Map,usdz=u=>{if(!raw.has(u))raw.set(u,fetch(u).then(r=>{if(!r.ok)throw Error('Не знайдено '+u);return r.arrayBuffer()}).catch(e=>{raw.delete(u);throw e}));return raw.get(u)};

/* ---------- apply palette ---------- */
const plain=()=>sel.main==='scan'&&sel.accent==='scan';
async function apply(){
  const id=++job,f=cur;atlasBlob=null;if(arUrl){URL.revokeObjectURL(arUrl);arUrl=null}
  arState();if(!f.palette)return;
  try{
    const b=plain()?null:await atlas(sel.main,sel.accent);if(id!==job)return;atlasBlob=b;
    if(mv&&mv.loaded){
      const m=mv.model.materials.find(m=>m.name==='Brick'),u=b?URL.createObjectURL(b):new URL(base(),location.href).href;
      const t=await mv.createTexture(u,'image/jpeg');if(b)URL.revokeObjectURL(u);if(id!==job)return;
      m.pbrMetallicRoughness.baseColorTexture.setTexture(t);document.documentElement.dataset.applied=sel.main+'/'+sel.accent
    }
    if(quick&&b){const z=swap(await usdz(f.usdz),'bricks.jpg',new Uint8Array(await b.arrayBuffer()));if(id!==job)return;arUrl=URL.createObjectURL(z)}
    arState()
  }catch(e){if(id===job)$('armsg').textContent=e.message}
}
function arState(){
  const a=$('ar'),m=$('armsg');let t='',off=false;
  // Scene Viewer downloads the original file, so it is offered only for the original bricks
  if(mv)mv.setAttribute('ar-modes',plain()||!cur.palette?'webxr scene-viewer':'webxr');
  if(framed){off=true;t='Це попередній перегляд. AR запрацює, коли сайт буде розміщено за власною адресою.'}
  else if(quick){off=cur.palette&&!plain()&&!arUrl;t=off?'Готую AR із вибраною палітрою…':'Щоб змінити палітру, закрийте AR, виберіть іншу й відкрийте знову.'}
  else if(!mv||!mv.loaded)off=true;
  else if(!mv.canActivateAR){off=true;t=/Android/.test(navigator.userAgent)&&!plain()?`На цьому телефоні AR працює лише з палітрою «${find('scan').name}».`:'Відкрийте цю сторінку на телефоні або в браузері Quest 3.'}
  a.disabled=off;m.textContent=t
}
$('ar').onclick=()=>{
  if(!quick)return mv.activateAR();
  const a=document.createElement('a');a.rel='ar';a.append(new Image);a.href=(arUrl||new URL(cur.usdz,location.href).href)+'#allowsContentScaling=0';if(arUrl)a.download='parkan.usdz';a.style.display='none';document.body.append(a);a.click();a.remove()
};

/* ---------- swatches ---------- */
function swatch(p){
  const b=document.createElement('button'),i=document.createElement('i');b.className='sw';b.dataset.id=p.id;
  if(p.id==='scan'){const u=C.slots[tab==='accent'?'l':'s'][0],w=u[2]-u[0];i.style.backgroundImage=`url(${base()})`;i.style.backgroundSize=100/w+'% auto';i.style.backgroundPosition=`${u[0]/(1-w)*100}% ${(1-u[3])/(1-(u[3]-u[1]))*100}%`}
  else i.style.backgroundImage=`url("${p.mini||src(p)}")`;
  b.append(i,p.name);b.setAttribute('aria-pressed',sel[tab]===p.id);b.onclick=()=>{sel[tab]=p.id;draw();link();apply()};return b
}
const pick=()=>{const p=find(sel[tab]);if(p&&p.id!=='scan')coll=p.group||'Мої палітри'};
function draw(){
  const all=pals().map(p=>({p,g:p.group||(mine.includes(p)?'Мої палітри':'')})),gs=[...new Set(all.map(x=>x.g).filter(Boolean))];
  if(!gs.includes(coll))coll=gs[0]||'';
  const show=all.filter(x=>(!x.g||x.g===coll)&&(!x.p.only||x.p.only===tab)).map(x=>x.p);
  $('colls').hidden=gs.length<2;$('colls').replaceChildren(...gs.map(g=>{const b=document.createElement('button');b.textContent=`${g} (${all.filter(x=>x.g===g).length})`;b.setAttribute('aria-pressed',g===coll);b.onclick=()=>{coll=g;draw()};return b}));
  $('wall').replaceChildren(...show.map(swatch));const q=$('arbar');if(q)q.replaceChildren(...show.map(swatch));
  for(const b of $('tabs').children)b.setAttribute('aria-pressed',b.dataset.t===tab);
  const own=mine.some(p=>p.id===sel[tab]);$('del').hidden=!own;$('save').hidden=!own||framed
}
$('tabs').onclick=e=>{const t=e.target.dataset.t;if(t){tab=t;pick();draw()}};
$('del').onclick=()=>{const id=sel[tab];mine=mine.filter(p=>p.id!==id);for(const k in sel)if(sel[k]===id)sel[k]='scan';store();draw();link();apply()};
$('save').onclick=()=>{const p=find(sel[tab]),a=document.createElement('a');a.href=p.data;a.download=p.id+'.jpg';a.click()};
function store(){try{localStorage.setItem(KEY,JSON.stringify(mine));return true}catch{return false}}

/* ---------- pages ---------- */
function link(){const h='#'+[cur.id,sel.main,sel.accent].filter((v,i)=>!i||!plain()).join('--');if(location.hash!==h)history.replaceState(null,'',h)}
function route(){
  const[id,m,a]=location.hash.slice(1).split('--'),f=C.fences.find(f=>f.id===id);
  if(mv){mv.remove();mv=null}job++;$('list').hidden=!!f;$('item').hidden=!f;cur=f||null;if(!f){document.title='Каталог парканів Brickland';return}
  sel={main:find(m)?m:'scan',accent:find(a)?a:'scan'};pick();scrollTo(0,0);
  document.title=f.name;$('name').textContent=f.name;$('size').textContent=f.size;$('note').textContent=f.note;$('pal').hidden=!f.palette;$('tabs').hidden=!!f.noins;if(f.noins)tab='main';
  mv=document.createElement('model-viewer');const k=Math.max(1,Math.min(1.75,1.5/($('stage').clientWidth/$('stage').clientHeight)));
  const at={src:f.glb,alt:f.name,ar:'','ar-scale':'fixed','ar-placement':'floor','camera-controls':'','touch-action':'pan-y','shadow-intensity':'1','shadow-softness':'.6','environment-image':'neutral',exposure:'.95','camera-target':f.target,'camera-orbit':`${f.orbit[0]}deg ${f.orbit[1]}deg ${(f.orbit[2]*k).toFixed(1)}m`,'min-camera-orbit':'auto 20deg 1.5m','max-camera-orbit':'auto 89deg 60m','field-of-view':'34deg','interaction-prompt':'none'};
  for(const n in at)mv.setAttribute(n,at[n]);
  const hide=document.createElement('span');hide.slot='ar-button';mv.append(hide);
  if(f.palette){const b=document.createElement('div');b.id='arbar';mv.append(b)}
  const v=mv;mv.addEventListener('load',()=>{if(v===mv)apply()});
  mv.addEventListener('error',()=>{if(v===mv)$('armsg').textContent='Не вдалося завантажити 3D-модель. Оновіть сторінку.'});
  $('stage').append(mv);draw();arState();if(quick&&!framed)usdz(f.usdz).catch(()=>{})
}

/* ---------- palette from a photo ---------- */
let ph=null,q=[],drag=-1,bricks=[];const cv=$('cv'),cx=cv.getContext('2d');
async function open(file){
  if(!file)return;$('derr').textContent='';
  try{
    const u=URL.createObjectURL(file),i=await loadImg(u),k=Math.min(1,1800/Math.max(i.naturalWidth,i.naturalHeight));
    ph=document.createElement('canvas');ph.width=i.naturalWidth*k;ph.height=i.naturalHeight*k;ph.getContext('2d').drawImage(i,0,0,ph.width,ph.height);URL.revokeObjectURL(u);
    cv.width=ph.width;cv.height=ph.height;const w=ph.width*.6,h=Math.min(w*.26,ph.height*.5),x=ph.width*.2,y=(ph.height-h)/2;q=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
    $('pick').hidden=true;$('ed').hidden=false;$('help').textContent='Поставте чотири точки точно на кути однієї цеглини, без швів. Додайте 3–4 різні цеглини, щоб малюнок не повторювався.';paint()
  }catch{$('derr').textContent='Це фото не відкрилося. Спробуйте JPG або PNG.'}
}
$('file').onchange=$('file2').onchange=e=>{open(e.target.files[0]);e.target.value=''};
function paint(){
  const s=cv.width/(cv.clientWidth||cv.width);cx.drawImage(ph,0,0);
  cx.beginPath();cx.rect(0,0,cv.width,cv.height);q.forEach((p,i)=>i?cx.lineTo(...p):cx.moveTo(...p));cx.closePath();cx.fillStyle='rgba(0,0,0,.45)';cx.fill('evenodd');
  cx.beginPath();q.forEach((p,i)=>i?cx.lineTo(...p):cx.moveTo(...p));cx.closePath();cx.strokeStyle='#fff';cx.lineWidth=2*s;cx.stroke();
  for(const p of q){cx.beginPath();cx.arc(...p,11*s,0,7);cx.fillStyle='#b8391a';cx.fill();cx.lineWidth=3*s;cx.stroke()}
  if(drag>=0){const p=q[drag],R=52*s,X=p[0]<cv.width/2?cv.width-R-8*s:R+8*s,Y=R+8*s;cx.save();cx.beginPath();cx.arc(X,Y,R,0,7);cx.clip();cx.fillStyle='#000';cx.fillRect(X-R,Y-R,2*R,2*R);cx.drawImage(ph,p[0]-R/2.5,p[1]-R/2.5,R/1.25,R/1.25,X-R,Y-R,2*R,2*R);cx.strokeStyle='#fff';cx.lineWidth=1.5*s;cx.beginPath();cx.moveTo(X-R,Y);cx.lineTo(X+R,Y);cx.moveTo(X,Y-R);cx.lineTo(X,Y+R);cx.stroke();cx.restore()}
}
const pt=e=>{const r=cv.getBoundingClientRect(),s=cv.width/r.width;return[(e.clientX-r.left)*s,(e.clientY-r.top)*s,s]};
cv.onpointerdown=e=>{const[x,y,s]=pt(e);let b=48*s;q.forEach((p,i)=>{const d=Math.hypot(p[0]-x,p[1]-y);if(d<b){b=d;drag=i}});if(drag>=0){cv.setPointerCapture(e.pointerId);paint()}};
cv.onpointermove=e=>{if(drag<0)return;const[x,y]=pt(e);q[drag]=[Math.max(0,Math.min(cv.width,x)),Math.max(0,Math.min(cv.height,y))];paint()};
cv.onpointerup=cv.onpointercancel=()=>{drag=-1;if(ph)paint()};
function flat(){ // straighten the marked four-sided shape into an 800 x 208 brick
  const[[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=q,a=x1-x2,b=x3-x2,c=x0-x1+x2-x3,d=y1-y2,e=y3-y2,f=y0-y1+y2-y3,D=a*e-b*d;if(Math.abs(D)<50)return null;
  const g=(c*e-b*f)/D,h=(a*f-c*d)/D,A=x1-x0+g*x1,B=x3-x0+h*x3,E=y1-y0+g*y1,F=y3-y0+h*y3;
  const I=ph.getContext('2d').getImageData(0,0,ph.width,ph.height),S=I.data,W=I.width,H=I.height,o=document.createElement('canvas');o.width=BW;o.height=BH;const G=o.getContext('2d'),O=G.createImageData(BW,BH);
  for(let j=0,k=0;j<BH;j++)for(let i=0;i<BW;i++){const u=(i+.5)/BW,v=(j+.5)/BH,w=g*u+h*v+1,X=Math.max(0,Math.min(W-1.01,(A*u+B*v+x0)/w)),Y=Math.max(0,Math.min(H-1.01,(E*u+F*v+y0)/w)),xi=X|0,yi=Y|0,fx=X-xi,fy=Y-yi,n=(yi*W+xi)*4,m=n+W*4;
    for(let t=0;t<3;t++)O.data[k++]=(S[n+t]*(1-fx)+S[n+4+t]*fx)*(1-fy)+(S[m+t]*(1-fx)+S[m+4+t]*fx)*fy;O.data[k++]=255}
  G.putImageData(O,0,0);return o
}
function shown(){$('got').replaceChildren(...bricks.map((b,i)=>{const t=document.createElement('button');t.setAttribute('aria-label','Прибрати цеглину '+(i+1));t.append(b);t.onclick=()=>{bricks.splice(i,1);shown()};return t}));$('done').hidden=$('make').hidden=!bricks.length;$('make').textContent=tab==='accent'?'Застосувати до вставок':'Застосувати до паркану'}
$('take').onclick=()=>{if(bricks.length>=8){$('derr').textContent='Восьми цеглин достатньо.';return}const b=flat();if(!b){$('derr').textContent='Точки стоять занадто близько. Розсуньте їх по кутах цеглини.';return}$('derr').textContent='';bricks.push(b);shown()};
$('add').onclick=()=>{bricks=[];ph=null;q=[];$('pick').hidden=false;$('ed').hidden=true;$('derr').textContent='';$('help').textContent='Сфотографуйте цеглу рівно спереду, у тіні. Потім обведіть кожну цеглину чотирма точками.';shown();$('dlg').showModal()};
$('cancel').onclick=()=>$('dlg').close();
$('make').onclick=()=>{
  const c=document.createElement('canvas');c.width=BW;c.height=BH*bricks.length;bricks.forEach((b,i)=>c.getContext('2d').drawImage(b,0,i*BH));
  const p={id:'own-'+Date.now().toString(36),name:$('pname').value.trim()||'Моя палітра',data:c.toDataURL('image/jpeg',.86)};mine.push(p);sel[tab]=p.id;pick();
  const ok=store();$('dlg').close();draw();link();apply();if(!ok)setTimeout(()=>$('armsg').textContent='Палітру застосовано, але в пам’яті браузера немає місця: після оновлення сторінки вона зникне.',1500)
};

/* ---------- start ---------- */
try{
  const r=await fetch('data/catalog.json');if(!r.ok)throw 0;C=await r.json();
  if(C.own===false){mine=[];$('add').hidden=true}
  const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x)e.textContent=x;return e};
  // a fence with a "feature" list gets its own section, with those palettes as quick links
  const own=C.fences.filter(f=>f.feature),rest=C.fences.filter(f=>!f.feature);
  $('feat').replaceChildren(...own.map(f=>{
    const s=el('section','feat'),a=el('a'),i=new Image,d=el('div'),z=el('p','',f.size),n=el('p','mute',f.note),w=el('div','wall'),g=el('a','btn go','Відкрити в 3D');
    a.href=g.href='#'+f.id;i.src=f.img;i.alt=f.name;a.append(i);z.style.cssText='font-weight:600;margin:10px 0 4px';g.style.cssText='margin-top:20px;width:100%';
    const t=el('p','','Відразу з палітрою');t.style.cssText='font-weight:600;margin-top:18px';
    w.append(...f.feature.filter(find).map(id=>{const b=swatch(find(id)),l=el('a','sw');l.href='#'+f.id+(id==='scan'?'':'--'+id+'--scan');l.append(...b.childNodes);return l}));
    d.append(el('h2','',f.name),z,n,t,w,g);s.append(a,d);return s}));
  $('more').hidden=!own.length||!rest.length;
  $('cards').replaceChildren(...rest.map(f=>{const a=document.createElement('a'),i=new Image,h=document.createElement('h2'),p=document.createElement('p'),n=document.createElement('p');a.href='#'+f.id;i.src=f.img;i.alt='';h.textContent=f.name;p.textContent=f.size;p.style.fontWeight=600;n.textContent=f.note;n.className='mute';a.append(i,h,p,n);return a}));
  addEventListener('hashchange',route);route()
}catch(e){console.error(e);$('cards').textContent='Каталог не завантажився. Сайт треба відкривати через вебсервер, а не подвійним кліком по файлу.'}
