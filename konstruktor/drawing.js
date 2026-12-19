// 2D drawing of the fence: front view unfolded along the fence line, every size in millimetres, plus the plan
export function fenceSVG(b,cfg,info){
  const D=b.D,mm=v=>Math.round(v*1000).toLocaleString('uk-UA'),S=110;   // pixels per metre
  const L=D.p.length?D.p.at(-1).x+D.p.at(-1).w:0,top=Math.max(...D.p.map(p=>p.top+b.cap),...D.s.map(s=>s.top));
  const PADL=150,PADR=90,PADT=110,W=Math.max(1400,PADL+L*S+PADR),X=x=>PADL+x*S,Y=y=>PADT+(top-y)*S;
  const C=b.centers,xs=C.map(c=>c[0].x),zs=C.map(c=>c[0].y),pw=Math.max(...xs)-Math.min(...xs)+2,ph=Math.max(...zs)-Math.min(...zs)+2;
  const PS=Math.min((W-PADL-PADR-460)/pw,320/ph,S),groundY=Y(0),dimY=groundY+60,planY=dimY+150,H=planY+ph*PS+200;
  const o=[],t=(x,y,s,a={})=>o.push(`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${a.fs||15}" text-anchor="${a.an||'middle'}" fill="${a.fill||'#222'}"${a.w?` font-weight="${a.w}"`:''}${a.rot?` transform="rotate(${a.rot} ${x.toFixed(1)} ${y.toFixed(1)})"`:''}>${s}</text>`);
  const r=(x0,y0,x1,y1,f,st='#222',sw=1.2)=>o.push(`<rect x="${Math.min(X(x0),X(x1)).toFixed(1)}" y="${Math.min(Y(y0),Y(y1)).toFixed(1)}" width="${Math.abs(X(x1)-X(x0)).toFixed(1)}" height="${Math.abs(Y(y1)-Y(y0)).toFixed(1)}" fill="${f}" stroke="${st}" stroke-width="${sw}"/>`);
  const l=(x0,y0,x1,y1,st='#222',sw=1,da='')=>o.push(`<line x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="${st}" stroke-width="${sw}"${da?` stroke-dasharray="${da}"`:''}/>`);
  const courses=(x0,x1,y0,y1)=>{for(let y=y0+.065;y<y1-.01;y+=.065)l(X(x0),Y(y),X(x1),Y(y),'#c49a85',.6)};
  const dimH=(x0,x1,y,txt,fs=13)=>{l(X(x0),y,X(x1),y,'#333',1);for(const x of[x0,x1]){l(X(x)-5,y+5,X(x)+5,y-5,'#333',1.4);l(X(x),y-9,X(x),y+9,'#999',.7)}t((X(x0)+X(x1))/2,y-6,txt,{fs})};
  const dimV=(x,y0,y1,txt)=>{l(x,Y(y0),x,Y(y1),'#333',1);for(const y of[y0,y1]){l(x-5,Y(y)+5,x+5,Y(y)-5,'#333',1.4);l(x-9,Y(y),x+9,Y(y),'#999',.7)}t(x-8,(Y(y0)+Y(y1))/2,txt,{fs:13,rot:-90})};
  // ground
  let gp=[];D.p.forEach((p,i)=>{gp.push([p.x,p.base],[p.x+p.w,p.base]);const s=D.s[i];if(s)gp.push([s.x,s.g0],[s.x+s.L,s.g1])});
  const groundSVG=(`<polygon points="${[[gp[0][0]-.4,gp[0][1]],...gp,[gp.at(-1)[0]+.4,gp.at(-1)[1]],[gp.at(-1)[0]+.4,-.3],[gp[0][0]-.4,-.3]].map(([x,y])=>X(x).toFixed(1)+','+Y(y).toFixed(1)).join(' ')}" fill="#ece7df" stroke="#8a7f74" stroke-width="1.4"/>`);
  const late=[];const NAME={solid:'Цегла',vlam:'Верт. ламелі',hlam:'Гор. ламелі',panel:'Панелі',gate2:'Ворота розпашні',gate1:'Ворота відкатні',wicket:'Хвіртка'};
  for(const s of D.s){const x0=s.x,x1=s.x+s.L;
    r(x0,s.base,x1,s.base+b.F,'#d8d4cc','#777',.8);
    if(s.t==='solid'){r(x0,s.base+b.F,x1,s.top-.04,'#f3e2d6');courses(x0,x1,s.base+b.F,s.top-.04);r(x0-.02,s.top-.04,x1+.02,s.top,'#9a9a9a')}
    else if(s.plinth!==undefined){if(s.plinth>s.base+b.F+.01){r(x0,s.base+b.F,x1,s.plinth-.04,'#f3e2d6');courses(x0,x1,s.base+b.F,s.plinth-.04);r(x0-.02,s.plinth-.04,x1+.02,s.plinth,'#9a9a9a')}
      const y0=s.plinth+.03,y1=s.top;r(x0,y0,x1,y1,'#fff','#555',1);
      if(s.t==='vlam'){const st=(cfg.lw+cfg.lg)/1000;for(let x=x0+cfg.lg/1000;x<x1-.01;x+=st)r(x,y0,Math.min(x+cfg.lw/1000,x1),y1,'#cfd3d6','#888',.5)}
      else{const st=(s.t==='hlam'?cfg.hp:cfg.ph)/1000;for(let y=y0+st;y<y1-.005;y+=st)l(X(x0),Y(y),X(x1),Y(y),'#888',.8)}}
    else{r(x0+.015,s.bot,x1-.015,s.top,'#eef0f2','#333',2);
      if(s.t==='gate2')l(X((x0+x1)/2),Y(s.bot),X((x0+x1)/2),Y(s.top),'#333',2);
      if(s.t==='gate1'){l(X(x0+.2),Y((s.bot+s.top)/2),X(x1-.2),Y((s.bot+s.top)/2),'#333',1.2,'8 6');t(X(x1-.25),Y((s.bot+s.top)/2)-6,'⟷',{fs:20})}
      l(X(x0+.015),Y(s.bot),X(x1-.015),Y(s.top),'#aaa',.7,'6 6');if(s.t!=='gate1')l(X(x0+.015),Y(s.top),X(x1-.015),Y(s.bot),'#aaa',.7,'6 6');
      t(X(x0+.1),Y(s.bot)-6,'↓'+mm(s.bot-s.g0)+' від землі',{fs:11,an:'start',fill:'#666'})}
    // labels: what it is, its length, height above ground
    const cx=X((x0+x1)/2);t(cx,Y(s.top)-26,NAME[s.t],{fs:14,w:600});t(cx,Y(s.top)-9,'H '+mm(s.top-Math.min(s.g0,s.g1)),{fs:12,fill:'#555'});
    if(s.plinth!==undefined&&s.plinth>s.base+b.F+.01)t(cx,Y((s.base+b.F+s.plinth)/2)+5,'цоколь '+mm(s.plinth-s.base),{fs:12,fill:'#7a4a3a'});
    if(Math.abs(s.g1-s.g0)>.001)late.push([cx,Y(Math.max(s.g0,s.g1))+30,'перепад '+(s.g1>s.g0?'+':'−')+mm(Math.abs(s.g1-s.g0)),{fs:12,fill:'#2f6f3e'}])}
  o.push(groundSVG);late.forEach(a=>t(...a));   // ground drawn over the walls so the part of a wall that goes into the slope is hidden
  for(const p of D.p){r(p.x,p.base,p.x+p.w,p.top,'#f0d9ca');courses(p.x,p.x+p.w,p.base+b.F,p.top);r(p.x-.04,p.top,p.x+p.w+.04,p.top+b.cap,'#8f8f8f');
    t(X(p.x+p.w/2),Y(p.top+b.cap)-6,mm(p.top+b.cap-p.base),{fs:12,fill:'#555'});
    if(p.turn)t(X(p.x+p.w/2),dimY+64,'кут '+(p.turn>0?'+':'')+p.turn+'°',{fs:12,fill:'#b5381b',w:600})}
  // dimension chains under the fence
  const items=[];D.p.forEach((p,i)=>{items.push([p.x,p.x+p.w,p.d&&Math.abs(p.d-p.w)>1e-6?mm(p.w)+'×'+mm(p.d):mm(p.w)]);if(D.s[i])items.push([D.s[i].x,D.s[i].x+D.s[i].L,mm(D.s[i].L)])});
  for(const[a,c,txt]of items)dimH(a,c,dimY,txt,c-a<.5?11:13);
  dimH(0,L,dimY+40,'Загальна довжина '+mm(L)+' мм',15);
  // heights on the left: first pillar, ground to cap
  const p0=D.p[0];if(p0){dimV(X(0)-40,p0.base,p0.top+b.cap,'стовп '+mm(p0.top+b.cap-p0.base));const s0=D.s.find(s=>s.t==='solid');if(s0)dimV(X(0)-80,s0.base,s0.top,'стіна '+mm(s0.top-s0.base))}
  // plan
  t(PADL,planY-30,'План згори',{fs:16,an:'start',w:600});
  const minx=Math.min(...xs)-1,minz=Math.min(...zs)-1,PX=x=>PADL+(x-minx)*PS,PZ=z=>planY+(z-minz)*PS;
  for(let i=0;i+1<C.length;i++){const a=C[i][0],q=C[i+1][0],s=cfg.segs[i],g=s.t.startsWith('gate')||s.t==='wicket';
    l(PX(a.x),PZ(a.y),PX(q.x),PZ(q.y),g?'#777':'#b5381b',3,g?'8 5':'');t((PX(a.x)+PX(q.x))/2,(PZ(a.y)+PZ(q.y))/2-8,mm(+s.len),{fs:11})}
  C.forEach(c=>o.push(`<rect x="${(PX(c[0].x)-c[3]*PS/2).toFixed(1)}" y="${(PZ(c[0].y)-(c[5]||c[3])*PS/2).toFixed(1)}" width="${(c[3]*PS).toFixed(1)}" height="${((c[5]||c[3])*PS).toFixed(1)}" fill="#333" transform="rotate(${(-c[4]*180/Math.PI).toFixed(2)} ${PX(c[0].x).toFixed(1)} ${PZ(c[0].y).toFixed(1)})"/>`));
  // title block
  const bx=W-450,by=H-190;o.push(`<rect x="${bx}" y="${by}" width="430" height="170" fill="#fff" stroke="#222" stroke-width="1.5"/>`);
  t(bx+16,by+30,'AR LAB · Brickland',{fs:18,an:'start',w:700,fill:'#b5381b'});t(bx+16,by+54,'Креслення паркану (розгортка по лінії)',{fs:14,an:'start'});
  info.forEach((s,i)=>t(bx+16,by+80+i*19,s,{fs:12.5,an:'start',fill:'#333'}));
  t(PADL,40,'Розміри в міліметрах. Висоти — від землі біля стовпа.',{fs:13,an:'start',fill:'#666'});
  return{svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.round(W)} ${Math.round(H)}" width="${Math.round(W)}" height="${Math.round(H)}" font-family="Segoe UI, Arial, sans-serif"><rect width="100%" height="100%" fill="#fff"/>${o.join('')}</svg>`,W,H};
}
