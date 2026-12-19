// AR LAB Stend — full-screen launcher for the showroom PC
const {app,BrowserWindow,ipcMain,dialog,powerMonitor,screen,globalShortcut}=require('electron');
const path=require('path'),fs=require('fs'),crypto=require('crypto'),{spawn,execFile}=require('child_process');

if(!app.requestSingleInstanceLock()){app.quit();process.exit(0)}
const DATA=()=>path.join(app.getPath('userData'),'stend.json');
const DEF={tiles:[
  {id:'t1',type:'url',name:'Каталог парканів',target:'https://geres.github.io/parkany-brickland/',browser:'auto'},
  {id:'t2',type:'app',name:'Конструктор парканів',target:'.\\Konstruktor\\Konstruktor parkaniv.exe',args:''}],
  idleMin:720,title:'AR LAB',subtitle:'Оберіть, що хочете подивитися'};
const load=()=>{try{return{...DEF,...JSON.parse(fs.readFileSync(DATA(),'utf8'))}}catch{return structuredClone(DEF)}};
const save=d=>{fs.mkdirSync(path.dirname(DATA()),{recursive:true});fs.writeFileSync(DATA(),JSON.stringify(d,null,1))};
const hash=(pw,salt)=>crypto.scryptSync(pw,Buffer.from(salt,'hex'),64,{N:16384,r:8,p:1}).toString('hex');
let win,home,child=null,admin=false,allowQuit=false,fails=0,lockUntil=0;

const BROWSERS={
  chrome:[process.env['ProgramFiles']+'\\Google\\Chrome\\Application\\chrome.exe',process.env['ProgramFiles(x86)']+'\\Google\\Chrome\\Application\\chrome.exe',process.env.LOCALAPPDATA+'\\Google\\Chrome\\Application\\chrome.exe'],
  edge:[process.env['ProgramFiles(x86)']+'\\Microsoft\\Edge\\Application\\msedge.exe',process.env['ProgramFiles']+'\\Microsoft\\Edge\\Application\\msedge.exe']};
// a path starting with .\ means: inside the launcher's own folder
const abs=p=>/^\.[\\/]/.test(p||'')?path.join(path.dirname(process.execPath),p.slice(2)):p;
const findBrowser=pref=>{for(const k of pref==='edge'?['edge','chrome']:pref==='chrome'?['chrome','edge']:['chrome','edge'])for(const p of BROWSERS[k])if(p&&fs.existsSync(p))return{kind:k,exe:p};return null};

function createWindows(){
  const {bounds}=screen.getPrimaryDisplay();
  win=new BrowserWindow({...bounds,fullscreen:true,kiosk:true,frame:false,backgroundColor:'#b5381b',show:false,icon:path.join(__dirname,'icon.png'),
    webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,sandbox:true,devTools:false}});
  win.removeMenu();win.setAlwaysOnTop(true,'screen-saver');win.loadFile(path.join(__dirname,'ui','index.html'));
  win.once('ready-to-show',()=>win.show());
  win.on('close',e=>{if(!allowQuit)e.preventDefault()});
  win.webContents.on('before-input-event',(e,i)=>{const k=(i.key||'').toLowerCase();
    if((i.alt&&k==='f4')||(i.control&&['w','r','p','o','s','n','t'].includes(k))||k==='f5'||k==='f11'||k==='f12'||(i.control&&i.shift&&k==='i'))e.preventDefault()});
  win.webContents.on('will-navigate',e=>e.preventDefault());win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('render-process-gone',()=>{win.reload()});
  // the small round "home" button that floats over any app started from the launcher
  const W=88;home=new BrowserWindow({width:W,height:W,x:bounds.x+bounds.width-W-18,y:bounds.y+bounds.height-W-18,frame:false,transparent:true,resizable:false,skipTaskbar:true,focusable:true,show:false,alwaysOnTop:true,hasShadow:false,
    webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,sandbox:true,devTools:false}});
  home.setAlwaysOnTop(true,'screen-saver');home.loadFile(path.join(__dirname,'ui','home.html'));home.on('close',e=>{if(!allowQuit)e.preventDefault()});
}
function showLauncher(){if(!win)return;if(win.isMinimized())win.restore();win.setAlwaysOnTop(true,'screen-saver');win.show();win.setFullScreen(true);win.focus();home.hide();win.webContents.send('home')}
function killChild(){if(!child)return;const pid=child.pid;child=null;try{execFile('taskkill',['/PID',String(pid),'/T','/F'],{windowsHide:true},()=>{})}catch{}}
function launch(t){
  killChild();let exe,args=[];
  if(t.type==='url'){const b=findBrowser(t.browser);if(!b)return{error:'Не знайдено Chrome чи Edge'};exe=b.exe;
    args=b.kind==='edge'?['--kiosk',t.target,'--edge-kiosk-type=fullscreen','--no-first-run','--inprivate']:['--kiosk',t.target,'--no-first-run','--incognito','--disable-pinch','--overscroll-history-navigation=0','--disable-features=TranslateUI'];}
  else{exe=abs(t.target);args=(t.args||'').match(/"[^"]*"|\S+/g)?.map(a=>a.replace(/^"|"$/g,''))||[];if(!fs.existsSync(exe))return{error:'Програму не знайдено: '+exe}
    if(!/\.exe$/i.test(exe)){args=['/c','start','""','/wait',exe,...args];exe=process.env.ComSpec||'cmd.exe'}}
  try{child=spawn(exe,args,{cwd:path.dirname(exe),detached:false,windowsHide:false,stdio:'ignore'})}catch(e){return{error:e.message}}
  const me=child;child.on('exit',()=>{if(child===me){child=null;showLauncher()}});child.on('error',()=>{if(child===me){child=null;showLauncher()}});
  win.setAlwaysOnTop(false);win.blur();setTimeout(()=>{if(child===me){win.minimize();home.showInactive();home.setAlwaysOnTop(true,'screen-saver')}},1200);
  return{ok:true};
}
app.whenReady().then(()=>{
  createWindows();
  for(const k of['Alt+F4','CommandOrControl+W','CommandOrControl+Q','F11'])try{globalShortcut.register(k,()=>{})}catch{}
  // nobody touched anything for a while: close the open app and come back to the tiles
  setInterval(()=>{const d=load();if(child&&d.idleMin>0&&powerMonitor.getSystemIdleTime()>d.idleMin*60){killChild();showLauncher()}},15000);

  ipcMain.handle('cfg',()=>{const d=load();return{tiles:d.tiles,title:d.title,subtitle:d.subtitle,idleMin:d.idleMin,hasPw:!!d.pw,admin}});
  ipcMain.handle('launch',(e,id)=>{const t=load().tiles.find(x=>x.id===id);return t?launch(t):{error:'Немає плитки'}});
  ipcMain.handle('home',()=>{killChild();showLauncher();return true});
  ipcMain.handle('icon',async(e,p)=>{try{return(await app.getFileIcon(abs(p),{size:'large'})).toDataURL()}catch{return null}});
  ipcMain.handle('pw:set',(e,pw)=>{const d=load();if(d.pw&&!admin)return{error:'Спершу увійдіть'};if(typeof pw!=='string'||pw.length<4)return{error:'Пароль щонайменше 4 символи'};
    const salt=crypto.randomBytes(16).toString('hex');d.pw={salt,hash:hash(pw,salt)};save(d);admin=true;return{ok:true}});
  ipcMain.handle('pw:check',async(e,pw)=>{
    if(Date.now()<lockUntil)return{error:`Забагато спроб. Зачекайте ${Math.ceil((lockUntil-Date.now())/1000)} с`};
    const d=load();if(!d.pw)return{error:'Пароль ще не задано'};
    const ok=crypto.timingSafeEqual(Buffer.from(hash(String(pw||''),d.pw.salt),'hex'),Buffer.from(d.pw.hash,'hex'));
    if(!ok){if(++fails>=5){fails=0;lockUntil=Date.now()+60000}await new Promise(r=>setTimeout(r,700));return{error:'Неправильний пароль'}}
    fails=0;admin=true;return{ok:true}});
  ipcMain.handle('admin:leave',()=>{admin=false;return true});
  ipcMain.handle('admin:save',(e,patch)=>{if(!admin)return{error:'Немає доступу'};const d=load();
    if(Array.isArray(patch.tiles))d.tiles=patch.tiles.map(t=>({id:t.id||('t'+crypto.randomBytes(4).toString('hex')),type:t.type==='url'?'url':'app',name:String(t.name||'').slice(0,60),target:String(t.target||''),args:String(t.args||''),browser:t.browser||'auto',icon:t.icon||null}));
    for(const k of['title','subtitle'])if(typeof patch[k]==='string')d[k]=patch[k].slice(0,80);if(Number.isFinite(+patch.idleMin))d.idleMin=Math.max(0,Math.min(1440,+patch.idleMin));
    save(d);return{ok:true}});
  ipcMain.handle('admin:pick',async(e,kind)=>{if(!admin)return null;win.setAlwaysOnTop(false);
    const r=await dialog.showOpenDialog(win,kind==='img'?{filters:[{name:'Картинка',extensions:['png','jpg','jpeg','webp']}]}:{filters:[{name:'Програма',extensions:['exe','lnk','bat','cmd']}],defaultPath:'C:\\Program Files'});
    win.setAlwaysOnTop(true,'screen-saver');if(r.canceled||!r.filePaths[0])return null;const f=r.filePaths[0];
    if(kind==='img'){const b=fs.readFileSync(f);if(b.length>3e6)return{error:'Картинка завелика (до 3 МБ)'};return{img:`data:image/${path.extname(f).slice(1).replace('jpg','jpeg')};base64,`+b.toString('base64')}}
    return{path:f}});
  // ---- updates for the launcher and the constructor inside it (only changed files are downloaded)
  const upd=require('./updater'),KDIR=()=>path.join(path.dirname(process.execPath),'Konstruktor','resources','app');
  const plans=async()=>{const r=[await upd.check('stend',__dirname)];if(fs.existsSync(KDIR()))r.push(await upd.check('konstruktor',KDIR(),['web/pal/hd/']));return r};
  ipcMain.handle('upd:check',async()=>{if(!admin)return{error:'Немає доступу'};try{const p=await plans();return{count:p.reduce((a,x)=>a+x.todo.length,0),bytes:p.reduce((a,x)=>a+x.bytes,0),version:p.map(x=>x.version).join(' / ')}}catch(e){return{error:e.message}}});
  ipcMain.handle('upd:apply',async()=>{if(!admin)return{error:'Немає доступу'};
    try{killChild();const p=await plans();let n=0;const all=p.reduce((a,x)=>a+x.todo.length,0);
      for(const x of p)await upd.apply(x,()=>{n++;try{win.webContents.send('upd:progress',n,all)}catch{}});
      setTimeout(()=>{allowQuit=true;app.relaunch();app.exit(0)},800);return{ok:true,count:all}}catch(e){return{error:e.message}}});
  ipcMain.handle('admin:action',(e,a)=>{if(!admin)return{error:'Немає доступу'};
    if(a==='explorer'){win.setAlwaysOnTop(false);win.minimize();spawn('explorer.exe',[],{detached:true,stdio:'ignore'}).unref();return{ok:true}}
    if(a==='quit'){allowQuit=true;killChild();app.quit();return{ok:true}}
    if(a==='restart'){spawn('shutdown',['/r','/t','0'],{detached:true,stdio:'ignore'}).unref();return{ok:true}}
    if(a==='shutdown'){spawn('shutdown',['/s','/t','0'],{detached:true,stdio:'ignore'}).unref();return{ok:true}}
    if(a==='signout'){spawn('shutdown',['/l'],{detached:true,stdio:'ignore'}).unref();return{ok:true}}
    return{error:'?'}});
});
app.on('window-all-closed',e=>{if(!allowQuit)e.preventDefault?.()});
