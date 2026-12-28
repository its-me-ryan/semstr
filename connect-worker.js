'use strict';
const ConnectWorker=(()=>{
 const bb='https://blackboard.snu.edu.in',popup=chrome.runtime.getURL('popup.html');
 const local=chrome.storage.local;
 chrome.storage.local.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'}).catch(()=>{});
 const deadlineMinutes=24*60;
 // v0.10 cached the alert instant, one hour before each deadline.
 // Only shift legacy deadline alarms. Never rewrite desk data or opt-in flags.
 function normalize(entries,lead){
  return entries.filter(x=>x&&Number.isFinite(x.at)&&['class','deadline'].includes(x.type))
   .map(({at,type})=>({type,at:type==='deadline'&&lead==null?at-(deadlineMinutes-60)*60000:at}))
   .filter(x=>x.at>Date.now()).sort((a,b)=>a.at-b.at).slice(0,1000)
 }
 async function read(){
  const c=(await local.get('bridge')).bridge;
  if(c&&c.deadlineMinutes==null){
   c.plan=normalize(c.plan,undefined);c.deadlineMinutes=deadlineMinutes;
   await local.set({bridge:c});await plan(c)
  }
  return c
 }
 const alarm='semstr-reminder',expire='semstr-expire',watch='semstr-stream';
 const fresh=c=>{c.queue=c.queue.filter(i=>i.at>Date.now()-86400000).slice(-100);c.seen=c.seen.filter(i=>i.at>Date.now()-86400000).slice(-250);return c};
 const save=async c=>{
  fresh(c);await local.set({bridge:c});
  if(c.queue.length||c.seen.length)await chrome.alarms.create(expire,{when:Math.min(...c.queue.concat(c.seen).map(q=>q.at))+86401000});
  await badge('')
 };
 async function plan(c){
  await chrome.alarms.clear(alarm);
  if(c.remind&&c.plan.length)await chrome.alarms.create(alarm,{when:Math.max(Date.now()+1000,c.plan[0].at)})
 }
 async function unwatch(){
  await chrome.scripting.unregisterContentScripts({ids:[watch]}).catch(()=>{});
  await chrome.permissions.remove({origins:[bb+'/*']}).catch(()=>{})
 }
 async function clear(){
  await local.remove('bridge');await chrome.alarms.clear(alarm);await chrome.alarms.clear(expire);
  await unwatch();await chrome.permissions.remove({permissions:['notifications']}).catch(()=>{});await badge('')
 }
 async function add(c,data,auto){
  if(!data||!['Blackboard','SNU','Selected email'].includes(data.source)||!Array.isArray(data.items)||data.items.length>80)return;
  const at=Date.now();fresh(c);
  let added=0;
  for(const item of data.items){
   if(!['week','attendance','due','notice','submitted','cancel','gpa'].includes(item?.type)||auto&&!['due','notice','submitted','cancel'].includes(item.type))continue;
   const raw=JSON.stringify(item);if(raw.length>32000)continue;
   if(c.queue.some(q=>JSON.stringify(q.item)===raw))continue;
   const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw)))).join('.');
   if(auto&&c.seen.some(x=>x.digest===digest))continue;
   if(c.queue.length>=100)break;
   c.queue.push({id:crypto.randomUUID(),item,source:data.source,at,digest});added++
  }
  c.last[data.source]={at,count:data.items.length,added};
  await save(c);return {added,count:data.items.length,total:c.queue.length}
 }
 async function handle(m,sender){
  if(sender.id!==chrome.runtime.id)return;
  const fromPopup=sender.url===popup&&!sender.tab,desk=sender.origin===DailySams.site&&sender.frameId===0&&sender.tab;
  let c=await read();
  if(m.kind==='watching')return !!(c?.watch&&sender.origin===bb&&sender.tab&&sender.frameId===0&&await chrome.permissions.contains({origins:[bb+'/*']}));
  if(m.kind==='stream'){
   if(!c?.watch||!await chrome.permissions.contains({origins:[bb+'/*']})||sender.origin!==bb||!sender.tab||sender.frameId!==0||m.data?.source!=='Blackboard')return;
   return add(c,m.data,true)
  }
  if(fromPopup){
   if(m.kind==='resetBridge'){await clear();return {enabled:false}}
   if(!c)return {enabled:false};
   if(m.kind==='portal'){
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
    const url=new URL(tab.url);
    if(url.protocol!=='https:'||!/(^|\.)snu\.edu\.in$/.test(url.hostname)&&url.origin!=='https://mail.google.com')return {error:'Open Blackboard, an SNU page or select a deadline in Gmail.'};
    const [out]=await chrome.scripting.executeScript({target:{tabId:tab.id},files:['read.js']});
    if(!out?.result)return {error:'Sign in and open the report. Use a manual import if the format differs.'};
    return add(c,out.result,false)
   }
   if(m.kind==='watch'){
    if(!m.on){c.watch=false;await unwatch()}
    else if(await chrome.permissions.contains({origins:[bb+'/*']})){
     await chrome.scripting.unregisterContentScripts({ids:[watch]}).catch(()=>{});
     await chrome.scripting.registerContentScripts([{id:watch,matches:[bb+'/*'],js:['watch.js'],runAt:'document_idle'}]);
     c.watch=true
    }
    await save(c)
   }
   if(m.kind==='remind'){
    c.remind=!!m.on&&await chrome.permissions.contains({permissions:['notifications']});
    if(!c.remind){c.plan=[];await chrome.permissions.remove({permissions:['notifications']}).catch(()=>{})}
    await plan(c);await save(c)
   }
   return {enabled:true,device:!!c.device,watch:c.watch,remind:c.remind,count:fresh(c).queue.length}
  }
  if(!desk||!/^[a-f0-9-]{36}$/i.test(m.owner))return;
  if(c&&c.owner!==m.owner)return {other:true};
  if(m.kind==='bridgeOn'&&!c){c={owner:m.owner,device:m.device===true,queue:[],seen:[],last:{},watch:false,remind:false,deadlineMinutes,plan:[]};await save(c)}
  if(!c)return {enabled:false};
  if(m.kind==='bridgeOff'){await clear();return {enabled:false}}
  if(m.kind==='bridgePlan'){
   if(!m.probe&&c.remind&&Array.isArray(m.plan)){
    if(m.deadlineMinutes!=null&&m.deadlineMinutes!==deadlineMinutes)return;
    c.plan=normalize(m.plan,m.deadlineMinutes);
    await plan(c);await save(c)
   }
   return {enabled:true,deadlineMinutes,remind:c.remind,count:fresh(c).queue.length}
  }
  if(m.kind==='bridgeDismiss'){
   const ids=new Set(m.ids||[]);
   c.queue=c.queue.filter(q=>{if(!ids.has(q.id))return true;c.seen.push({at:Date.now(),digest:q.digest});return false});
   await save(c)
  }
  if(m.kind==='bridgeReset'){c.plan=[];c.queue=[];c.last={};c.seen=[];await plan(c);await save(c)}
  const attendance=await get();
  if(c.watch&&!await chrome.permissions.contains({origins:[bb+'/*']})){c.watch=false;await save(c)}
  if(c.remind&&!await chrome.permissions.contains({permissions:['notifications']})){c.remind=false;c.plan=[];await plan(c);await save(c)}
  return {enabled:true,deadlineMinutes,queue:fresh(c).queue.map(({digest,...q})=>q),last:c.last,remind:c.remind,watch:c.watch,sams:attendance?.owner===m.owner?{at:attendance.at,error:attendance.error,count:attendance.queue.length}:null}
 }
 async function run(a){
  const c=await read();if(!c)return;
  if(a.name===expire){await save(c);return}
  if(a.name!==alarm||!c.remind)return;
  const now=Date.now(),events=c.plan.filter(x=>x.at<=now&&now-x.at<300000);
  c.plan=c.plan.filter(x=>x.at>now);await save(c);await plan(c);
  if(events.length&&await chrome.permissions.contains({permissions:['notifications']})){
   const kinds=new Set(events.map(e=>e.type));
   await chrome.notifications.create({type:'basic',iconUrl:'icon.png',title:'Semstr',message:[kinds.has('class')?'Class in about 10 minutes.':'',kinds.has('deadline')?'Work due in about 24 hours.':''].filter(Boolean).join(' ')})
  }
 }
 async function restart(){const c=await read();if(c){await save(c);await plan(c)}}
 return {handle,run,restart}
})();

