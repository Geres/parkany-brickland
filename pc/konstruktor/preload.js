const {contextBridge,ipcRenderer}=require('electron');
const I=(c,...a)=>ipcRenderer.invoke(c,...a);
contextBridge.exposeInMainWorld('native',{
  flags:()=>I('flags'),upd:{check:()=>I('upd:check'),apply:()=>I('upd:apply'),onProgress:f=>ipcRenderer.on('upd:progress',(e,d,n)=>f(d,n))},save:(name,data)=>I('save',name,data),saveMany:files=>I('saveMany',files),
  auth:{state:()=>I('auth:state'),setup:(l,p)=>I('auth:setup',l,p),login:(l,p,r)=>I('auth:login',l,p,r),logout:()=>I('auth:logout')},
  users:{list:()=>I('users:list'),add:(l,p,r)=>I('users:add',l,p,r),remove:l=>I('users:remove',l),password:(l,p)=>I('users:password',l,p)},
  arc:{available:()=>I('arc:available'),list:(id,pw)=>I('arc:list',id,pw),extract:(id,pw,inner)=>I('arc:extract',id,pw,inner)}
});
