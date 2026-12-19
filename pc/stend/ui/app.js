const $=id=>document.getElementById(id),S=window.stend;
const GLOBE='<svg viewBox="0 0 24 24" fill="none" stroke="#b5381b" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.8 3 2.8 15 0 18M12 3c-2.8 3-2.8 15 0 18"/></svg>';
const APP='<svg viewBox="0 0 24 24" fill="none" stroke="#b5381b" stroke-width="1.6"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18"/></svg>';
let cfg,edit=[];
const toast=t=>{$('toast').textContent=t;$('toast').hidden=false;clearTimeout(toast.h);toast.h=setTimeout(()=>$('toast').hidden=true,4000)};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
async function iconOf(t){if(t.icon)return t.icon;if(t.type==='app'&&t.target)return await S.icon(t.target);return null}

async function draw(){
  cfg=await S.cfg();$('title').textContent=cfg.title;$('sub').textContent=cfg.subtitle;
  const els=await Promise.all(cfg.tiles.map(async t=>{const b=document.createElement('button');b.className='tile';const ic=await iconOf(t);
    b.innerHTML=(ic?`<img src="${esc(ic)}" alt="">`:`<div class="ph">${t.type==='url'?GLOBE:APP}</div>`)+`<b>${esc(t.name)}</b>`;
    b.onclick=async()=>{$('busy').hidden=false;const r=await S.launch(t.id);setTimeout(()=>$('busy').hidden=true,r.error?0:1500);if(r.error)toast(r.error)};return b}));
  $('tiles').replaceChildren(...els);
}
const tick=()=>{const d=new Date();$('clock').textContent=d.toLocaleTimeString('uk-UA',{hour:'2-digit',minute:'2-digit'})};setInterval(tick,5000);tick();

/* staff entry: tap the logo 5 times within 3 seconds, or Ctrl+Alt+Shift+A */
let taps=[];$('logo').addEventListener('click',()=>{const n=Date.now();taps=taps.filter(x=>n-x<3000);taps.push(n);if(taps.length>=5){taps=[];askPw()}});
addEventListener('keydown',e=>{if(e.ctrlKey&&e.altKey&&e.shiftKey&&e.key.toLowerCase()==='a')askPw()});
addEventListener('contextmenu',e=>e.preventDefault());
function askPw(){const first=!cfg.hasPw;$('ov').hidden=false;$('pwT').textContent=first?'Задайте пароль персоналу':'Вхід для персоналу';$('pw2').hidden=!first;$('pwE').textContent='';$('pw1').value='';$('pw2').value='';$('pw1').focus();
  $('pwF').onsubmit=async e=>{e.preventDefault();if(first&&$('pw1').value!==$('pw2').value){$('pwE').textContent='Паролі не збігаються';return}
    const r=first?await S.pwSet($('pw1').value):await S.pwCheck($('pw1').value);if(r.error){$('pwE').textContent=r.error;$('pw1').select();return}$('ov').hidden=true;openPanel()}}
$('pwX').onclick=()=>{$('ov').hidden=true};

async function openPanel(){cfg=await S.cfg();edit=structuredClone(cfg.tiles);$('sTitle').value=cfg.title;$('sSub').value=cfg.subtitle;$('sIdle').value=cfg.idleMin;$('panel').hidden=false;drawEdit()}
async function drawEdit(){
  const rows=await Promise.all(edit.map(async(t,i)=>{const d=document.createElement('div');d.className='t';const ic=await iconOf(t);
    d.innerHTML=`${ic?`<img src="${esc(ic)}" title="Змінити картинку">`:`<div class="ph" title="Вибрати картинку">${t.type==='url'?GLOBE:APP}</div>`}
      <input class="nm" placeholder="Назва" value="${esc(t.name)}">
      <select class="ty"><option value="app"${t.type==='app'?' selected':''}>Програма</option><option value="url"${t.type==='url'?' selected':''}>Сайт</option></select>
      <div class="tg">${t.type==='url'?`<input class="tgt" placeholder="https://…" value="${esc(t.target)}"><select class="br"><option value="auto">Браузер: автоматично</option><option value="chrome">Google Chrome</option><option value="edge">Microsoft Edge</option></select>`
        :`<div class="row"><input class="tgt" style="flex:1" placeholder="C:\\Program Files\\…\\program.exe" value="${esc(t.target)}"><button class="b pick" type="button">Огляд…</button></div><input class="args" placeholder="Параметри запуску (необов'язково)" value="${esc(t.args||'')}">`}</div>
      <div class="ops"><button class="b up" title="Вище">↑</button><button class="b dn" title="Нижче">↓</button><button class="b rm" title="Видалити">✕</button></div>`;
    const q=s=>d.querySelector(s);if(q('.br'))q('.br').value=t.browser||'auto';
    q('.nm').oninput=e=>t.name=e.target.value;q('.tgt').oninput=e=>t.target=e.target.value;if(q('.args'))q('.args').oninput=e=>t.args=e.target.value;if(q('.br'))q('.br').onchange=e=>t.browser=e.target.value;
    q('.ty').onchange=e=>{t.type=e.target.value;t.target='';drawEdit()};
    if(q('.pick'))q('.pick').onclick=async()=>{const r=await S.pick('app');if(r&&r.path){t.target=r.path;if(!t.name)t.name=r.path.split('\\').pop().replace(/\.(exe|lnk|bat|cmd)$/i,'');drawEdit()}};
    d.firstElementChild.onclick=async()=>{const r=await S.pick('img');if(r&&r.img){t.icon=r.img;drawEdit()}else if(r&&r.error)$('pE').textContent=r.error};
    q('.up').onclick=()=>{if(i>0){[edit[i-1],edit[i]]=[edit[i],edit[i-1]];drawEdit()}};q('.dn').onclick=()=>{if(i<edit.length-1){[edit[i+1],edit[i]]=[edit[i],edit[i+1]];drawEdit()}};
    q('.rm').onclick=()=>{if(confirm(`Прибрати «${t.name||'без назви'}»?`)){edit.splice(i,1);drawEdit()}};return d}));
  $('pTiles').replaceChildren(...rows);
}
$('addApp').onclick=()=>{edit.push({type:'app',name:'',target:'',args:''});drawEdit()};
$('addUrl').onclick=()=>{edit.push({type:'url',name:'',target:'https://',browser:'auto'});drawEdit()};
$('pSave').onclick=async()=>{const bad=edit.find(t=>!t.name.trim()||!t.target.trim()||(t.type==='url'&&!/^https?:\/\/./.test(t.target)));
  if(bad){$('pE').textContent='У кожної плитки має бути назва й шлях до програми або адреса сайту (https://…)';return}
  const r=await S.save({tiles:edit,title:$('sTitle').value,subtitle:$('sSub').value,idleMin:$('sIdle').value});$('pE').textContent=r.error||'';if(!r.error){toast('Збережено');draw()}};
$('pClose').onclick=async()=>{$('panel').hidden=true;await S.leave();draw()};
$('aPw').onclick=()=>{$('ov').hidden=false;$('ov').style.zIndex=20;$('pwT').textContent='Новий пароль персоналу';$('pw2').hidden=false;$('pwE').textContent='';$('pw1').value='';$('pw2').value='';$('pw1').focus();
  $('pwF').onsubmit=async e=>{e.preventDefault();if($('pw1').value!==$('pw2').value){$('pwE').textContent='Паролі не збігаються';return}const r=await S.pwSet($('pw1').value);if(r.error){$('pwE').textContent=r.error;return}$('ov').hidden=true;toast('Пароль змінено')}};
$('aExp').onclick=async()=>{if(confirm('Відкрити робочий стіл Windows для обслуговування? Лаунчер згорнеться. Повернутися — значок лаунчера або перезавантаження.'))await S.action('explorer')};
$('aOut').onclick=async()=>{if(confirm('Вийти з облікового запису стенду?'))await S.action('signout')};
$('aRe').onclick=async()=>{if(confirm('Перезавантажити ПК?'))await S.action('restart')};
$('aOff').onclick=async()=>{if(confirm('Вимкнути ПК?'))await S.action('shutdown')};
$('aQuit').onclick=async()=>{if(confirm('Закрити лаунчер? Без нього на стенді буде порожній екран, поки не запустите його знову або не перезавантажите ПК.'))await S.action('quit')};
S.onHome(()=>{$('busy').hidden=true});
draw();

// on-screen keyboard when the screen has no mouse/keyboard
if(!matchMedia('(any-pointer:fine)').matches)OSK.enable();
$('aUpd').onclick=async()=>{const b=$('aUpd');b.disabled=true;b.textContent='Перевіряю…';const r=await S.updCheck();
  if(r.error){toast(r.error);b.disabled=false;b.textContent='Оновити програми';return}
  if(!r.count){toast('Усе вже оновлено ('+r.version+')');b.disabled=false;b.textContent='Оновити програми';return}
  if(!confirm(`Є оновлення: файлів — ${r.count}, ${(r.bytes/1048576).toFixed(1)} МБ. Завантажити й перезапустити лаунчер?`)){b.disabled=false;b.textContent='Оновити програми';return}
  S.onUpd((d,n)=>{b.textContent=`Завантажую ${d}/${n}…`});const a=await S.updApply();if(a.error){toast(a.error);b.disabled=false;b.textContent='Оновити програми'}else b.textContent='Перезапускаю…'};
