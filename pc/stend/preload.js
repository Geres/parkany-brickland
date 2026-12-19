const {contextBridge,ipcRenderer}=require('electron');
const I=(c,...a)=>ipcRenderer.invoke(c,...a);
contextBridge.exposeInMainWorld('stend',{
  cfg:()=>I('cfg'),launch:id=>I('launch',id),home:()=>I('home'),icon:p=>I('icon',p),
  pwSet:p=>I('pw:set',p),pwCheck:p=>I('pw:check',p),leave:()=>I('admin:leave'),
  save:patch=>I('admin:save',patch),pick:k=>I('admin:pick',k),action:a=>I('admin:action',a),
  onHome:f=>ipcRenderer.on('home',f),
  updCheck:()=>I('upd:check'),updApply:()=>I('upd:apply'),onUpd:f=>ipcRenderer.on('upd:progress',(e,d,n)=>f(d,n))
});
