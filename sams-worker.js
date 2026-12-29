'use strict';
importScripts('sams.js','connect-worker.js');
const S=DailySams, get=async()=> (await chrome.storage.local.get('config')).config;
const date=()=>S.local(Date.now()).slice(0,10);
const badge=async text=>{
 const {bridge,config}=await chrome.storage.local.get(['bridge','config']);
 const n=(config?.queue.length||0)+(bridge?.queue.length||0);
 await chrome.action.setBadgeText({text:n?String(n):config?.error?'!':text})
};
const save=async cfg=>{
 cfg.queue=cfg.queue.filter(r=>Date.parse(date())-Date.parse(r.date)<7*86400000).slice(-7);
 await chrome.storage.local.set({config:cfg});
 await badge(cfg.queue.length?String(cfg.queue.length):cfg.error?'!':'')
};
const saveConfig=save;
async function schedule(cfg){
 await chrome.alarms.clear('daily');if(cfg.paused)return;
 const next=cfg.days.find(d=>d.date>=date()&&d.date>cfg.done);
 if(next)await chrome.alarms.create('daily',{when:Math.max(Date.now()+5000,next.when)});
}
async function check(cfg,requested=false){
 if(cfg.active&&Date.now()-cfg.active.at<90000)return;
 const t=await chrome.tabs.create({url:S.page,active:false});
 cfg.active={tab:t.id,at:Date.now(),date:date(),requested};
 await save(cfg);await chrome.alarms.create('timeout',{when:Date.now()+90000})
}
async function receive(cfg,msg,sender){
 const active=cfg.active;
 if(!active||sender.tab?.id!==active.tab||sender.url!==S.page||sender.frameId!==0)return;
 const report=S.read(msg.text);
 if(report.date!==active.date||report.date!==date())return;
 if(report.rows.length){
  cfg.queue=cfg.queue.filter(r=>r.date!==report.date);
  cfg.queue.push(report)
 }
 cfg.at=Date.now();cfg.error=report.rows.length?'':report.empty?'No classes reported by SAMS.':'No usable entries. Check the daily table.';
 delete cfg.active;
 await chrome.alarms.clear('timeout');
 await save(cfg);
 // Close only the inactive tab created by this request, while still on this page.
 if(!sender.tab.active){
  const tab=chrome.tabs.get?await chrome.tabs.get(active.tab).catch(()=>null):sender.tab;
  if(tab&&!tab.active&&!tab.pendingUrl){
   const same=!chrome.tabs.get||await chrome.tabs.sendMessage(active.tab,{kind:'sameReport'},{frameId:0}).catch(()=>false);
   if(same)await chrome.tabs.remove(active.tab).catch(()=>{})
  }
 }
}
async function onMessage(msg,sender){
 if(['approveFeature','linkReport','linkInbox','bridgeControl','bridgeCheck','stream','watching','resetBridge','portal','watch','remind','summary','bridgeOn','bridgeOff','bridgeInfo','bridgePlan','bridgeDismiss','bridgeReset'].includes(msg?.kind))return ConnectWorker.handle(msg,sender);
 if(!sender.tab||sender.frameId!==0)return;
 let cfg=await get();
 if(msg.kind==='bridgeSamsReset'&&sender.origin===S.site&&cfg&&cfg.owner===msg.owner){
  cfg.queue=[];cfg.done='';cfg.error='';cfg.days=[];delete cfg.at;delete cfg.active;
  for(const k of ['daily','retry','timeout'])await chrome.alarms.clear(k);
  await save(cfg);return true
 }
 if(msg.kind==='probe')return !!cfg?.active&&cfg.active.tab===sender.tab.id&&sender.url===S.page&&cfg.active.date===date();
 if(msg.kind==='result')return cfg&&receive(cfg,msg,sender);
 if(sender.origin!==S.site||!['paired','status','enable','disable','plan','check','dismiss'].includes(msg.kind)||!/^[a-f0-9-]{36}$/i.test(msg.owner))return;
 if(msg.kind==='disable'&&cfg?.owner===msg.owner){
  for(const k of ['daily','retry','timeout'])await chrome.alarms.clear(k);await chrome.storage.local.remove('config');await badge('');return {enabled:false}
 }
 if(msg.kind==='enable'){
  if(cfg&&cfg.owner!==msg.owner)return {other:true};
  cfg??={owner:msg.owner,days:[],queue:[],done:'',error:''}
  const paired=(await chrome.storage.local.get('bridge')).bridge
  if(paired?.owner===msg.owner&&msg.manual!==true){paired.auto=true;await ConnectWorker.timers(paired);await chrome.storage.local.set({bridge:paired})}
  cfg.paused=msg.manual===true
 }
 if(!cfg)return {enabled:false};
 if(cfg.owner!==msg.owner)return {other:true};
 if(msg.kind==='paired')return {enabled:true};
 if(msg.kind==='enable'||msg.kind==='plan'){
  if(!Array.isArray(msg.days)||msg.days.length>200)return;
  cfg.days=msg.days.filter(d=>S.dateOK(d.date)&&Number.isFinite(d.when)&&S.local(d.when-7200000).startsWith(d.date))
    .map(({date,when})=>({date,when})).sort((a,b)=>a.when-b.when);
  await save(cfg);await schedule(cfg);return {enabled:true,queue:msg.kind==='enable'?cfg.queue:[],error:cfg.error}
 }
 if(msg.kind==='dismiss'){cfg.queue=cfg.queue.filter(r=>r.date!==msg.date);await save(cfg)}
 if(msg.kind==='check')await check(cfg,true);
 if(msg.kind==='status')await save(cfg);
 return {enabled:true,queue:cfg.queue,at:cfg.at,error:cfg.error,paused:!!cfg.paused,busy:!!cfg.active}
}
let chain=Promise.resolve();
const serial=f=>chain=chain.then(f,f);
chrome.runtime.onMessage.addListener((m,s,respond)=>{
 serial(()=>onMessage(m,s)).then(respond,()=>respond({error:'Check failed. Reopen SAMS and try again.'}));return true
});
async function run({name}){
 if(name.startsWith('semstr-'))return ConnectWorker.run({name});
 const cfg=await get();if(!cfg)return;
 if(name==='timeout'&&cfg.active){
  delete cfg.active;cfg.error='SAMS unavailable. Sign in via SNUlinks and check again.';await save(cfg)
 }
 if(cfg.paused)return;
 if(name==='daily'){
  const due=cfg.days.find(d=>d.date>=date()&&d.date>cfg.done&&d.when<=Date.now());
  if(due){
   cfg.done=due.date;await save(cfg);
   if(due.date===date()){
    try{await check(cfg)}catch{cfg.error='Unable to open SAMS.';await save(cfg)}
    const later=Date.now()+3600000;
    if(S.local(later).startsWith(date()))await chrome.alarms.create('retry',{when:later})
   }
  }
  await schedule(cfg)
 }
 if(name==='retry'&&cfg.done===date()&&!cfg.active&&!cfg.error.startsWith('SAMS unavailable'))await check(cfg)
}
chrome.alarms.onAlarm.addListener(a=>serial(()=>run(a)));
async function restart(){
 if(typeof ConnectWorker!=='undefined')await ConnectWorker.restart();
 const cfg=await get();if(!cfg)return;
 delete cfg.active;await save(cfg);await schedule(cfg)
}
chrome.runtime.onStartup.addListener(()=>serial(restart));
chrome.runtime.onInstalled.addListener(()=>serial(restart));


