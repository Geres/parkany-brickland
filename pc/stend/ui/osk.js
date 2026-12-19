// On-screen keyboard for touch screens without a physical keyboard.
// Numbers for numeric fields, letters (Ukrainian / English) and digits for text and passwords.
(function(){
  const NUMK=[['7','8','9'],['4','5','6'],['1','2','3'],['−','0',','],['⌫','.','OK']];
  const L={uk:['йцукенгшщзхї','фівапролджє','ячсмитьбю'],en:['qwertyuiop','asdfghjkl','zxcvbnm']};
  let box,target=null,mode='',lang='uk',shift=false,on=false,digits=false;
  const css=`.osk{position:fixed;left:0;right:0;bottom:0;z-index:1000;background:#2a2420;padding:10px 10px calc(10px + env(safe-area-inset-bottom));display:grid;gap:8px;box-shadow:0 -6px 24px rgba(0,0,0,.35);user-select:none;touch-action:manipulation}
  .osk .r{display:flex;gap:8px;justify-content:center}.osk button{flex:1 1 0;max-width:86px;min-height:58px;border:0;border-radius:10px;background:#fff;color:#2a2420;font:600 22px "Segoe UI",system-ui,sans-serif;cursor:pointer}
  .osk.num{left:auto;right:16px;bottom:16px;border-radius:16px;width:330px}.osk.num button{max-width:none}
  .osk button.f{background:#d9cfc4;font-size:17px}.osk button.ok{background:#b5381b;color:#fff}.osk button.sp{max-width:420px;flex:4 1 0}.osk button:active{filter:brightness(.85)}`;
  const isText=el=>el&&el.tagName==='INPUT'&&['text','password','search','url','email','number',''].includes(el.type)&&!el.readOnly&&!el.disabled;
  function insert(t){
    const el=target;if(!el)return;
    if(el.type==='number'){   // a number field drops "3." while typing, so keep what was typed separately
      let v=el._osk!=null?el._osk:el.value;if(el._fresh&&t!=='⌫'&&t!=='−')v='';el._fresh=false;if(t==='⌫')v=v.slice(0,-1);else if(t==='−')v=v.startsWith('-')?v.slice(1):'-'+v;else{const c=t===','?'.':t;if(c==='.'&&v.includes('.'))return;v+=c}
      el._osk=v;const n=v.replace(/\.$/,'');el.value=n==='-'?'':n;if(n===''||n==='-'||isNaN(+n))return}
    else{const a=el.selectionStart??el.value.length,b=el.selectionEnd??a;
      if(t==='⌫'){if(a===b&&a>0)el.value=el.value.slice(0,a-1)+el.value.slice(b),el.setSelectionRange(a-1,a-1);else el.value=el.value.slice(0,a)+el.value.slice(b),el.setSelectionRange(a,a)}
      else{const ch=t==='−'?'-':t;el.value=el.value.slice(0,a)+ch+el.value.slice(b);el.setSelectionRange(a+ch.length,a+ch.length)}}
    el.dispatchEvent(new Event('input',{bubbles:true}));
  }
  function ok(){const el=target;if(!el)return;el.dispatchEvent(new Event('change',{bubbles:true}));const f=el.form;hide();el.blur();if(f&&f.requestSubmit)f.requestSubmit()}
  function key(t,cls){const b=document.createElement('button');b.type='button';b.textContent=t;if(cls)b.className=cls;
    b.addEventListener('pointerdown',e=>e.preventDefault());b.addEventListener('mousedown',e=>e.preventDefault());
    b.addEventListener('click',e=>{e.preventDefault();press(t)});return b}
  function press(t){
    if(t==='OK'||t==='Готово')return ok();
    if(t==='⇧'){shift=!shift;return draw()}
    if(t==='УКР'||t==='ENG'){lang=lang==='uk'?'en':'uk';return draw()}
    if(t==='123'||t==='АБВ'){digits=!digits;return draw()}
    if(t==='Пробіл')return insert(' ');
    insert(shift&&t.length===1?t.toUpperCase():t);if(shift){shift=false;draw()}
  }
  function draw(){
    box.replaceChildren();box.className='osk'+(mode==='num'?' num':'');
    const row=ks=>{const r=document.createElement('div');r.className='r';ks.forEach(k=>r.append(typeof k==='string'?key(k):k));box.append(r)};
    if(mode==='num'){NUMK.forEach(r=>row(r.map(k=>k==='OK'?key('OK','ok'):k==='⌫'?key('⌫','f'):key(k))));return}
    if(digits){row(['1','2','3','4','5','6','7','8','9','0']);row(['-','_','.',',','@','/',':','(',')','!']);row([key('АБВ','f'),'+','=','?','#','&','*',key('⌫','f')])}
    else{const ls=L[lang];row([...'1234567890']);row([...ls[0]].map(c=>shift?c.toUpperCase():c));row([...ls[1]].map(c=>shift?c.toUpperCase():c));
      row([key('⇧','f'+(shift?' ok':'')),...[...ls[2]].map(c=>shift?c.toUpperCase():c),key('⌫','f')])}
    row([key(digits?'АБВ':'123','f'),key(lang==='uk'?'ENG':'УКР','f'),key('Пробіл','sp'),key('.'),key('Готово','ok')]);
  }
  function show(el){if(target===el&&!box.hidden)return;target=el;el._osk=null;el._fresh=true;   // the first key replaces the old value, like a calculator
    if(el.type!=='number')try{el.setSelectionRange(0,el.value.length)}catch{}
    mode=el.type==='number'||el.inputMode==='decimal'||el.dataset.osk==='num'?'num':'text';shift=false;digits=false;draw();box.hidden=false;
    setTimeout(()=>{const r=el.getBoundingClientRect(),kb=box.getBoundingClientRect();if(r.bottom>kb.top-8)el.scrollIntoView({block:'center'})},30)}
  function hide(){if(box)box.hidden=true;target=null}
  window.OSK={enable(){if(on)return;on=true;const st=document.createElement('style');st.textContent=css;document.head.append(st);
      box=document.createElement('div');box.hidden=true;document.body.append(box);
      document.addEventListener('focusin',e=>{if(isText(e.target))show(e.target)});
      document.addEventListener('pointerup',e=>{if(isText(e.target)&&(box.hidden||target!==e.target))show(e.target)});
      document.addEventListener('focusout',e=>{setTimeout(()=>{if(!isText(document.activeElement))hide()},80)});
      // keep the system keyboard from popping up on top of ours
      document.addEventListener('focusin',e=>{if(isText(e.target))e.target.setAttribute('inputmode','none')},true)},
    hide};
})();
