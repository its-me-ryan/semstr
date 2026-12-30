'use strict';
const fs=require('node:fs');
const {zipSync,strToU8}=require('fflate');
const S=require('../extension/sams.js');
const manifest={
 manifest_version:3,name:'Semstr Connect',version:'0.19.2',minimum_chrome_version:'120',
 description:'Review SNU timetables, results, attendance and deadlines. Optional Blackboard watch and local reminders.',
 host_permissions:[S.site+'/*'],permissions:['storage','alarms','activeTab','scripting'],optional_permissions:['notifications'],optional_host_permissions:['https://blackboard.snu.edu.in/*'],
 action:{default_title:'Semstr Connect',default_popup:'popup.html',default_icon:'icon.png'},
 background:{service_worker:'sams-worker.js'},
 content_scripts:[{matches:[S.site+'/*',S.page],js:['sams.js','sams-content.js'],run_at:'document_idle'}]
};
const entries={'manifest.json':strToU8(JSON.stringify(manifest,null,2))};
for(const file of ['sams.js','sams-content.js','sams-worker.js','connect-worker.js','popup.js','popup.html'])entries[file]=fs.readFileSync('extension/'+file);

// Package only the local parser code. No remote scripts or fetched page data.
function section(path,start,end){
 const text=fs.readFileSync(path,'utf8'),a=text.indexOf(start),b=text.indexOf(end,a+1);
 if(a<0||b<=a)throw Error('Parser boundary changed in '+path);
 return text.slice(a,b)
}
const parser=fs.readFileSync('src/notices.js','utf8')+'\n'+section('dist/parser.js','const goodDate','function parseIcs').replace(',plus=shift','');
const inboxParser="const shift=(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10),plus=shift;"+parser
const inbox=fs.readFileSync('extension/inbox.js','utf8').replace('/* INBOX_DATE_PARSER */',()=>inboxParser)
entries['connect-worker.js']=strToU8(Buffer.from(entries['connect-worker.js']).toString('utf8')+'\n'+inbox)
const grid=section('src/erp.mjs','const weekdays','export async function readERP').replace('export function parseGrid','function parseGrid');
const bundle=['const shift=(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10);',parser,grid,
 fs.readFileSync('extension/sams.js','utf8'),fs.readFileSync('src/term-gpa.js','utf8'),fs.readFileSync('extension/connect-read.js','utf8')].join('\n');
for(const [name,tail] of [['linked.js',"if(location.origin==='https://mail.google.com'&&!String(document.getSelection()||'').trim())return null;return scanPortal(false)"],['read.js','return scanPortal(false)'],['watch.js',"if(!globalThis.semstrWatching){\n globalThis.semstrWatching=true;\n let last='',timer;\n const scan=async()=>{\n  if(document.visibilityState!=='visible'||!chrome.runtime?.id)return;\n  if(!await chrome.runtime.sendMessage({kind:'watching'}).catch(()=>false))return;\n  const data=scanPortal(true);\n  if(!data)return;\n  const current=JSON.stringify(data);\n  if(last===current&&Date.now()-globalThis.lastRead<60000)return;globalThis.lastRead=Date.now();\n  last=current;chrome.runtime.sendMessage({kind:'stream',data}).catch(()=>{})\n };\n const changed=()=>{if(!timer)timer=setTimeout(()=>{timer=null;scan()},1700)};\n new MutationObserver(changed).observe(document.body,{childList:true,subtree:true,characterData:true});\n document.addEventListener('visibilitychange',changed);\n changed()\n}"]]){
 const script='(()=>{\n'+bundle+'\n'+tail+'\n})()';
 new (require('node:vm').Script)(script);
 entries[name]=strToU8(script)
}
entries['icon.png']=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAIAAABt+uBvAAAA0UlEQVR4nO3XsQ1CMRQEQYqhHvqnGuiADRDyfTSry/00mW/3x9M+7Hb8gvEBAgQIEKDhAQIECBCg4QECBAgQoOEBAnQc6DUcoAhQBCgCFAGKAEWAIkARoAhQBCi6BtD3TxwcIECAAAEaHiBAgAABGp6/GCBAHwIUAYoARYAiQBGgCFAEKAIUTQAdHCBAgAABGh4gQIAAARreNYDyyoMBigBFgCJAEaAIUAQoAhQBigBFgKIJoP8eIECAAAEaHiBAgAABGh4gQIAAARoeIECAfro3aNGPaW3riKkAAAAASUVORK5CYII=','base64');
fs.writeFileSync('public/Semstr-Connect.zip',zipSync(entries,{level:6}));

for(const file of ['sams.js','sams-panel.js','connect-panel.js'])fs.copyFileSync('extension/'+file,'public/'+file);

