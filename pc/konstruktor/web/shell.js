// Start-up screen, sign-in, users and the encrypted project archive (the last two only in the Windows program)
(function(){
  const $=id=>document.getElementById(id),N=window.native;
  const T0=performance.now(),MIN=2600;
  let doneSteps=0;const STEPS=4;
  setTimeout(()=>{if(document.getElementById('splash'))window.splash.done()},25000);
  window.splash={step(text){doneSteps++;$('spStep').textContent=text;$('spBar').style.width=Math.min(100,doneSteps/STEPS*100)+'%'},
    async done(){$('spBar').style.width='100%';const w=MIN-(performance.now()-T0);if(w>0)await new Promise(r=>setTimeout(r,w));
      $('splash').classList.add('out');setTimeout(()=>$('splash').remove(),450);if(N&&N.auth)gate()}};

  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const modal=(title,html)=>{const m=$('modal');m.querySelector('h3').textContent=title;m.querySelector('.mb').innerHTML=html;m.hidden=false;return m.querySelector('.mb')};
  $('modalX').onclick=()=>{$('modal').hidden=true};

  async function gate(){
    const st=await N.auth.state();if(st.user)return signedIn(st.user);
    const a=$('auth');a.hidden=false;const first=!st.hasUsers;
    $('auTitle').textContent=first?'Перший запуск: створіть адміністратора':'Вхід';$('auPw2').parentElement.hidden=!first;
    $('auGo').textContent=first?'Створити й увійти':'Увійти';$('auLogin').focus();
    $('auForm').onsubmit=async e=>{e.preventDefault();$('auErr').textContent='';
      const l=$('auLogin').value,p=$('auPw').value;
      if(first&&p!==$('auPw2').value){$('auErr').textContent='Паролі не збігаються';return}
      $('auGo').disabled=true;const r=first?await N.auth.setup(l,p):await N.auth.login(l,p,$('auRem').checked);$('auGo').disabled=false;
      if(r.error){$('auErr').textContent=r.error;$('auPw').select();return}
      $('auPw').value='';$('auPw2').value='';a.hidden=true;signedIn(r.user)};
  }
  function signedIn(u){
    const b=$('userbar');b.hidden=false;$('ubName').textContent=u.login+(u.role==='admin'?' · адміністратор':'');
    $('ubUsers').hidden=u.role!=='admin';
    if(u.weak)setTimeout(()=>changePw(u.login,'Ваш пароль занадто простий. Задайте новий — щонайменше 6 символів.'),300);
    $('ubOut').onclick=async()=>{await N.auth.logout();b.hidden=true;gate()};
    $('ubPw').onclick=()=>changePw(u.login);
    $('ubUsers').onclick=users;$('ubArc').onclick=archive;
    $('ubUpd').hidden=u.role!=='admin';if(u.role==='admin'){$('ubUpd').onclick=update;N.upd.check().then(r=>{if(r&&r.count)$('ubUpd').textContent=`Оновлення (${r.count})`}).catch(()=>{})}
  }
  function changePw(login,note){
    const mb=modal('Змінити пароль',`${note?`<p class="note">${esc(note)}</p>`:''}<form id="cpF"><label>Новий пароль<input type="password" id="cp1" autocomplete="new-password"></label><label>Ще раз<input type="password" id="cp2" autocomplete="new-password"></label><div class="row"><button class="pri">Зберегти</button></div><p class="err" id="cpE"></p></form>`);
    mb.querySelector('#cpF').onsubmit=async e=>{e.preventDefault();const a=mb.querySelector('#cp1').value;if(a!==mb.querySelector('#cp2').value){mb.querySelector('#cpE').textContent='Паролі не збігаються';return}
      const r=await N.users.password(login,a);if(r.error){mb.querySelector('#cpE').textContent=r.error;return}$('modal').hidden=true;$('msg').textContent='Пароль змінено.'};
  }
  async function users(){
    const mb=modal('Користувачі',`<table id="usT"></table><h4>Новий користувач</h4><form id="usF"><label>Логін<input id="usL" autocomplete="off"></label><label>Пароль<input id="usP" type="password" autocomplete="new-password"></label>
      <label>Роль<select id="usR"><option value="user">Працівник</option><option value="admin">Адміністратор</option></select></label><div class="row"><button class="pri">Додати</button></div><p class="err" id="usE"></p></form>
      <p class="note">Реєструвати нових людей може лише адміністратор. Працівник користується конструктором і архівом, але не керує користувачами.</p>`);
    const draw=async()=>{const l=await N.users.list(),t=mb.querySelector('#usT');if(l.error){t.innerHTML=`<tr><td>${esc(l.error)}</td></tr>`;return}
      t.replaceChildren(...l.map(u=>{const tr=document.createElement('tr');tr.innerHTML=`<td>${esc(u.login)}</td><td>${u.role==='admin'?'адміністратор':'працівник'}</td><td><button data-a="pw">Пароль</button> <button data-a="rm">Видалити</button></td>`;
        tr.querySelector('[data-a=pw]').onclick=()=>{changePw(u.login,`Новий пароль для «${u.login}»`)};
        tr.querySelector('[data-a=rm]').onclick=async()=>{if(!confirm(`Видалити користувача «${u.login}»?`))return;const r=await N.users.remove(u.login);if(r.error)mb.querySelector('#usE').textContent=r.error;draw()};return tr}))};
    mb.querySelector('#usF').onsubmit=async e=>{e.preventDefault();const r=await N.users.add(mb.querySelector('#usL').value,mb.querySelector('#usP').value,mb.querySelector('#usR').value);
      mb.querySelector('#usE').textContent=r.error||'';if(!r.error){mb.querySelector('#usL').value='';mb.querySelector('#usP').value='';draw()}};
    draw();
  }
  async function update(){
    const mb=modal('Оновлення програми','<p id="upT">Перевіряю…</p><div class="row"><button class="pri" id="upGo" hidden>Оновити</button></div><p class="err" id="upE"></p>');
    const r=await N.upd.check();if(r.error){mb.querySelector('#upT').textContent='';mb.querySelector('#upE').textContent=r.error;return}
    const mbs=(r.bytes/1048576).toLocaleString('uk-UA',{maximumFractionDigits:1});
    if(!r.count){mb.querySelector('#upT').textContent='У вас найновіша версия'.replace('версия','версія')+(r.version?` (${r.version})`:'')+'.';return}
    mb.querySelector('#upT').textContent=`Є нова версія ${r.version}: змінилося файлів — ${r.count}, завантажити ${mbs} МБ. Після оновлення програма перезапуститься.`;
    const go=mb.querySelector('#upGo');go.hidden=false;
    N.upd.onProgress((d,n)=>{mb.querySelector('#upT').textContent=`Завантажую ${d} з ${n}…`});
    go.onclick=async()=>{go.disabled=true;const a=await N.upd.apply();if(a.error){mb.querySelector('#upE').textContent=a.error;go.disabled=false}else mb.querySelector('#upT').textContent='Готово, перезапускаю…'};
  }
  async function archive(){
    const av=await N.arc.available();
    if(!av.length){modal('Архів проєктів','<p>Архівів поки немає. Запустіть у папці програми файл <b>Zashyfruvaty_papky.bat</b> — він зашифрує папки «Проекти» і «Фотопроект» у папку <b>Arkhiv</b>.</p>');return}
    const gb=b=>(b/1073741824).toLocaleString('uk-UA',{maximumFractionDigits:1})+' ГБ';
    const mb=modal('Архів проєктів',`<form id="arF"><label>Архів<select id="arS">${av.map(a=>`<option value="${a.id}">${esc(a.title)} (${gb(a.size)})</option>`).join('')}</select></label>
      <label>Пароль архіву<input type="password" id="arP" autocomplete="off"></label><div class="row"><button class="pri">Відкрити</button></div><p class="err" id="arE"></p></form>
      <div id="arV" hidden><label>Пошук<input id="arQ" placeholder="прізвище, село, колір"></label><div id="arL" class="arl"></div></div>`);
    let items=[],pw='',id='';
    mb.querySelector('#arF').onsubmit=async e=>{e.preventDefault();pw=mb.querySelector('#arP').value;id=mb.querySelector('#arS').value;mb.querySelector('#arE').textContent='Відкриваю…';
      const r=await N.arc.list(id,pw);if(r.error){mb.querySelector('#arE').textContent=r.error;return}mb.querySelector('#arE').textContent='';items=r.items;mb.querySelector('#arV').hidden=false;draw()};
    const draw=()=>{const q=mb.querySelector('#arQ').value.trim().toLowerCase(),L=mb.querySelector('#arL');
      const dirs=items.filter(x=>x.dir&&x.path.split(/[\\/]/).length>=2&&x.path.split(/[\\/]/).length<=3);
      const size=p=>items.reduce((s,x)=>!x.dir&&(x.path.startsWith(p+'\\')||x.path.startsWith(p+'/'))?s+x.size:s,0);
      const show=dirs.filter(d=>!q||d.path.toLowerCase().includes(q)).slice(0,300);
      L.replaceChildren(...show.map(d=>{const parts=d.path.split(/[\\/]/),row=document.createElement('div');row.className='arr'+(parts.length===2?' top':'');
        row.innerHTML=`<span>${esc(parts.slice(1).join(' › '))}</span><small>${gb(size(d.path))}</small><button>Розпакувати…</button>`;
        row.querySelector('button').onclick=async()=>{row.querySelector('button').disabled=true;row.querySelector('small').textContent='розпаковую…';
          const r=await N.arc.extract(id,pw,d.path);row.querySelector('button').disabled=false;row.querySelector('small').textContent=r.error?r.error:r.cancel?gb(size(d.path)):'готово';};return row}));
      if(!show.length)L.textContent='Нічого не знайдено';};
    mb.querySelector('#arQ').oninput=draw;
  }
})();
