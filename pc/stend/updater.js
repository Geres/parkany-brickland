// Updates only the files that changed: compares sha256 of local files with manifest.json on the site
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const BASE=process.env.AR_UPD||'https://geres.github.io/parkany-brickland/pc/';
const KEEP=new Set(['users.seed.json','autologin.json']);   // files that belong to this copy, never replaced
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
async function getJSON(u){const r=await fetch(u+'?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw new Error('Сайт оновлень недоступний ('+r.status+')');return r.json()}
async function check(channel,dir,skip=[]){
  const man=await getJSON(BASE+channel+'/manifest.json'),todo=[];let bytes=0;
  for(const[rel,f]of Object.entries(man.files)){
    if(KEEP.has(rel)||skip.some(s=>rel.startsWith(s)))continue;
    const p=path.join(dir,...rel.split('/'));let same=false;
    try{same=fs.statSync(p).size===f.size&&sha(p)===f.sha256}catch{}
    if(!same){todo.push(rel);bytes+=f.size}
  }
  return{version:man.version,todo,bytes,channel,dir};
}
async function apply(plan,progress=()=>{}){
  const man=await getJSON(BASE+plan.channel+'/manifest.json');let done=0;
  for(const rel of plan.todo){
    const f=man.files[rel];if(!f)continue;
    const r=await fetch(BASE+plan.channel+'/'+rel.split('/').map(encodeURIComponent).join('/')+'?v='+f.sha256.slice(0,12),{cache:'no-store'});
    if(!r.ok)throw new Error('Не завантажився '+rel);
    const buf=Buffer.from(await r.arrayBuffer());
    if(crypto.createHash('sha256').update(buf).digest('hex')!==f.sha256)throw new Error('Пошкоджений файл '+rel);
    const p=path.join(plan.dir,...rel.split('/'));fs.mkdirSync(path.dirname(p),{recursive:true});
    fs.writeFileSync(p+'.new',buf);fs.renameSync(p+'.new',p);progress(++done,plan.todo.length);
  }
  try{fs.writeFileSync(path.join(plan.dir,'version.txt'),man.version)}catch{}
  return{ok:true,count:done};
}
const localVersion=dir=>{try{return fs.readFileSync(path.join(dir,'version.txt'),'utf8').trim()}catch{return''}};
module.exports={check,apply,localVersion};
