const {app,BrowserWindow}=require('electron');
const fs=require('fs');
const path=require('path');
function appUrl(){
  const candidates=[path.join(process.resourcesPath||'', 'desktop-config.json'),path.join(__dirname,'..','desktop-config.json')];
  for(const f of candidates){try{const c=JSON.parse(fs.readFileSync(f,'utf8'));if(c.url)return c.url;}catch{}}
  return process.env.MATHAN_AI_URL||'http://127.0.0.1:5173';
}
function create(){const win=new BrowserWindow({width:1440,height:920,minWidth:900,minHeight:650,backgroundColor:'#080d1b',webPreferences:{contextIsolation:true,nodeIntegration:false}});win.loadURL(appUrl());}
app.whenReady().then(()=>{create();app.on('activate',()=>{if(BrowserWindow.getAllWindows().length===0)create();});});
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
