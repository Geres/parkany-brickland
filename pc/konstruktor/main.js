const {app,BrowserWindow,protocol,net,ipcMain,dialog,shell}=require('electron');
const path=require('path'),fs=require('fs'),crypto=require('crypto'),{execFile}=require('child_process'),{pathToFileURL}=require('url');
protocol.registerSchemesAsPrivileged([{scheme:'app',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true}}]);
const WEB=path.join(__dirname,'web');
// the program folder (next to the .exe): bin\7za.exe and Arkhiv\*.7z live there
const ROOT=app.isPackaged||process.execPath.toLowerCase().endsWith('.exe')?path.dirname(process.execPath):path.join(__dirname,'..');
const SEVENZ=process.env.AR_7Z||path.join(ROOT,'bin','7za.exe'),ARCH=process.env.AR_ARCH||path.join(ROOT,'Arkhiv');
const ARCHIVES={proekty:{file:'Proekty.7z',title:'Проєкти'},foto:{file:'Fotoproekt.7z',title:'Фотопроєкт'}};
let win,lastDir=app.getPath('desktop'),session=null;

/* ---------- users: kept on this computer, passwords stored only as scrypt hashes ---------- */
const USERS=()=>path.join(app.getPath('userData'),'users.json');
const readUsers=()=>{try{return JSON.parse(fs.readFileSync(USERS(),'utf8'))}catch{}
  // first start on this computer: the administrator account that ships with the program
  try{const seed=JSON.parse(fs.readFileSync(path.join(__dirname,'users.seed.json'),'utf8'));writeUsers(seed);return seed}catch{return[]}};
const writeUsers=u=>{fs.mkdirSync(path.dirname(USERS()),{recursive:true});fs.writeFileSync(USERS(),JSON.stringify(u,null,1))};
const hash=(pw,salt)=>crypto.scryptSync(pw,Buffer.from(salt,'hex'),64,{N:16384,r:8,p:1}).toString('hex');
const mkUser=(login,pw,role)=>{const salt=crypto.randomBytes(16).toString('hex');return{login,role,salt,hash:hash(pw,salt),created:new Date().toISOString()}};
const okLogin=l=>typeof l==='string'&&/^[\p{L}\p{N}._@-]{2,40}$/u.test(l.trim());
const okPw=p=>typeof p==='string'&&p.length>=6&&p.length<=200;
const isAdmin=()=>session&&session.role==='admin';
const pub=u=>({login:u.login,role:u.role,created:u.created,weak:!!u.weak});
let fails=0,lockUntil=0,loggedOut=false;
// "remember me": a random token on this Windows account; only its hash is kept with the user
const REM=()=>path.join(app.getPath('userData'),'remember.json');
const sha=t=>crypto.createHash('sha256').update(t).digest('hex');
function remembered(){try{const r=JSON.parse(fs.readFileSync(REM(),'utf8')),u=readUsers().find(x=>x.login===r.login);return u&&u.rem&&u.rem===sha(r.token)?u:null}catch{return null}}
function forget(){try{const r=JSON.parse(fs.readFileSync(REM(),'utf8'));const us=readUsers(),u=us.find(x=>x.login===r.login);if(u){delete u.rem;writeUsers(us)}}catch{}try{fs.unlinkSync(REM())}catch{}}

function create(){
  win=new BrowserWindow({width:1500,height:920,minWidth:1000,minHeight:640,title:'AR LAB · Конструктор парканів',backgroundColor:'#b5381b',autoHideMenuBar:true,icon:path.join(__dirname,'icon.png'),
    webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,sandbox:true,devTools:!app.isPackaged&&!process.execPath.toLowerCase().endsWith('.exe')}});
  win.removeMenu();win.loadURL('app://fence/index.html');
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('will-navigate',e=>e.preventDefault());
}
function run7z(args,max=512*1024*1024){
  return new Promise((ok,no)=>{
    if(!fs.existsSync(SEVENZ))return no(new Error('Немає bin\\7za.exe у папці програми'));
    execFile(SEVENZ,[...args,'-sccUTF-8','-bd','-y'],{maxBuffer:max,windowsHide:true,encoding:'utf8'},(err,out,errout)=>{
      if(err){const t=(errout||out||'')+'';return no(new Error(/Wrong password|Неправильний|Can not open encrypted|Data Error in encrypted/i.test(t)?'Неправильний пароль архіву':t.split('\n').filter(Boolean).slice(-2).join(' ')||err.message))}
      ok(out)})});
}
app.whenReady().then(()=>{
  protocol.handle('app',req=>{const p=path.normalize(path.join(WEB,decodeURIComponent(new URL(req.url).pathname)));
    if(!p.startsWith(WEB))return new Response('',{status:403});return net.fetch(pathToFileURL(p).toString())});

  ipcMain.handle('save',async(e,name,data)=>{
    if(!session)return false;
    const ext=path.extname(name).slice(1);
    const r=await dialog.showSaveDialog(win,{defaultPath:path.join(lastDir,name),filters:[{name:ext.toUpperCase(),extensions:[ext]}]});
    if(r.canceled||!r.filePath)return false;fs.writeFileSync(r.filePath,Buffer.from(data));lastDir=path.dirname(r.filePath);shell.showItemInFolder(r.filePath);return true});
  ipcMain.handle('saveMany',async(e,files)=>{
    if(!session)return false;
    const r=await dialog.showOpenDialog(win,{title:'Куди зберегти картинки',defaultPath:lastDir,properties:['openDirectory','createDirectory']});
    if(r.canceled||!r.filePaths[0])return false;const d=r.filePaths[0];
    for(const f of files)fs.writeFileSync(path.join(d,path.basename(f.name)),Buffer.from(f.data));lastDir=d;shell.openPath(d);return true});

  // ---- updates: download only the files that changed
  const upd=require('./updater');const stand=()=>fs.existsSync(path.join(__dirname,'autologin.json'));
  ipcMain.handle('upd:check',async()=>{try{const p=await upd.check('konstruktor',__dirname,stand()?['web/pal/hd/']:[]);return{version:p.version,count:p.todo.length,bytes:p.bytes,local:upd.localVersion(__dirname)}}catch(e){return{error:e.message}}});
  ipcMain.handle('upd:apply',async()=>{if(!isAdmin())return{error:'Лише для адміністратора'};
    try{const p=await upd.check('konstruktor',__dirname,stand()?['web/pal/hd/']:[]);if(!p.todo.length)return{ok:true,count:0};
      await upd.apply(p,(d,n)=>{try{win.webContents.send('upd:progress',d,n)}catch{}});setTimeout(()=>{app.relaunch();app.exit(0)},800);return{ok:true,count:p.todo.length}}
    catch(e){return{error:e.message}}});
  ipcMain.handle('flags',()=>({stand:fs.existsSync(path.join(__dirname,'autologin.json'))}));
  // ---- sign-in
  // stand copy only: autologin.json names a worker account that signs in by itself (never an administrator)
function autologin(){try{const a=JSON.parse(fs.readFileSync(path.join(__dirname,'autologin.json'),'utf8')),u=readUsers().find(x=>x.login===a.login);return u&&u.role!=='admin'?u:null}catch{return null}}
ipcMain.handle('auth:state',()=>{if(!session){const u=remembered()||(!loggedOut&&autologin());if(u)session=pub(u)}return{hasUsers:readUsers().length>0,user:session}});
  ipcMain.handle('auth:setup',(e,login,pw)=>{
    if(readUsers().length)return{error:'Адміністратор уже створений'};
    if(!okLogin(login))return{error:'Логін: 2–40 літер, цифр або . _ - @'};if(!okPw(pw))return{error:'Пароль щонайменше 6 символів'};
    const u=mkUser(login.trim(),pw,'admin');writeUsers([u]);session=pub(u);return{user:session}});
  ipcMain.handle('auth:login',async(e,login,pw,remember)=>{
    if(Date.now()<lockUntil)return{error:`Забагато спроб. Зачекайте ${Math.ceil((lockUntil-Date.now())/1000)} с`};
    const u=readUsers().find(x=>x.login.toLowerCase()===String(login||'').trim().toLowerCase());
    const good=u&&crypto.timingSafeEqual(Buffer.from(hash(String(pw||''),u.salt),'hex'),Buffer.from(u.hash,'hex'));
    if(!good){fails++;if(fails>=5){lockUntil=Date.now()+30000;fails=0}await new Promise(r=>setTimeout(r,600));return{error:'Неправильний логін або пароль'}}
    fails=0;session=pub(u);
    if(remember){const token=crypto.randomBytes(32).toString('hex'),us=readUsers(),x=us.find(y=>y.login===u.login);x.rem=sha(token);writeUsers(us);fs.writeFileSync(REM(),JSON.stringify({login:u.login,token}))}
    return{user:session}});
  ipcMain.handle('auth:logout',()=>{forget();session=null;loggedOut=true;return true});

  // ---- users (administrator only; nobody can register themselves)
  ipcMain.handle('users:list',()=>isAdmin()?readUsers().map(pub):{error:'Лише для адміністратора'});
  ipcMain.handle('users:add',(e,login,pw,role)=>{
    if(!isAdmin())return{error:'Лише для адміністратора'};
    const us=readUsers();if(!okLogin(login))return{error:'Логін: 2–40 літер, цифр або . _ - @'};if(!okPw(pw))return{error:'Пароль щонайменше 6 символів'};
    if(us.some(x=>x.login.toLowerCase()===login.trim().toLowerCase()))return{error:'Такий логін уже є'};
    us.push(mkUser(login.trim(),pw,role==='admin'?'admin':'user'));writeUsers(us);return{ok:true}});
  ipcMain.handle('users:remove',(e,login)=>{
    if(!isAdmin())return{error:'Лише для адміністратора'};if(login===session.login)return{error:'Себе видалити не можна'};
    const us=readUsers(),rest=us.filter(x=>x.login!==login);if(!rest.some(x=>x.role==='admin'))return{error:'Має лишитися хоча б один адміністратор'};
    writeUsers(rest);return{ok:true}});
  ipcMain.handle('users:password',(e,login,pw)=>{
    if(!session)return{error:'Увійдіть'};if(login!==session.login&&!isAdmin())return{error:'Лише для адміністратора'};if(!okPw(pw))return{error:'Пароль щонайменше 6 символів'};
    const us=readUsers(),u=us.find(x=>x.login===login);if(!u)return{error:'Немає такого користувача'};
    const n=mkUser(u.login,pw,u.role);u.salt=n.salt;u.hash=n.hash;delete u.weak;writeUsers(us);if(session&&session.login===u.login)session.weak=false;return{ok:true}});

  // ---- encrypted archives of the project folders
  ipcMain.handle('arc:available',()=>{if(!session)return[];return Object.entries(ARCHIVES).filter(([k,a])=>fs.existsSync(path.join(ARCH,a.file))).map(([k,a])=>({id:k,title:a.title,size:fs.statSync(path.join(ARCH,a.file)).size}))});
  ipcMain.handle('arc:list',async(e,id,pw)=>{
    if(!session)return{error:'Увійдіть'};const a=ARCHIVES[id];if(!a)return{error:'Немає архіву'};
    try{const out=await run7z(['l','-slt','-p'+pw,path.join(ARCH,a.file)]);
      const items=[];let cur={};
      for(const line of out.split(/\r?\n/)){if(line.startsWith('Path = '))cur={path:line.slice(7)};else if(line.startsWith('Size = '))cur.size=+line.slice(7)||0;
        else if(line.startsWith('Attributes = ')){cur.dir=/D/.test(line.slice(13));if(cur.path)items.push(cur)}}
      return{items:items.filter((x,i)=>i>0||!x.path.endsWith('.7z'))}}
    catch(err){return{error:err.message}}});
  ipcMain.handle('arc:extract',async(e,id,pw,inner)=>{
    if(!session)return{error:'Увійдіть'};const a=ARCHIVES[id];if(!a)return{error:'Немає архіву'};
    const r=await dialog.showOpenDialog(win,{title:'Куди розпакувати',defaultPath:lastDir,properties:['openDirectory','createDirectory']});
    if(r.canceled||!r.filePaths[0])return{cancel:true};
    try{await run7z(['x','-p'+pw,'-o'+r.filePaths[0],path.join(ARCH,a.file),inner],8*1024*1024);lastDir=r.filePaths[0];shell.openPath(path.join(r.filePaths[0],inner));return{ok:true}}
    catch(err){return{error:err.message}}});
  create();
});
app.on('window-all-closed',()=>app.quit());
