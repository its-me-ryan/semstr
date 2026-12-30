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
 async function unwatch(revoke=true){
  await chrome.scripting.unregisterContentScripts({ids:[watch]}).catch(()=>{});
  if(revoke)await chrome.permissions.remove({origins:[bb+'/*']}).catch(()=>{})
 }
 async function clear(){
  await unlink();await chrome.alarms.clear(autoAlarm);await chrome.alarms.clear(onceAlarm);await local.remove('bridge');await chrome.alarms.clear(alarm);await chrome.alarms.clear(expire);
  await unwatch();await chrome.permissions.remove({permissions:['notifications']}).catch(()=>{});await badge('')
 }
 async function add(c,data,auto){
  if(!data||!['Blackboard','SNU','Selected email','Inbox'].includes(data.source)||!Array.isArray(data.items)||data.items.length>80)return;
  if(data.source==='Blackboard'&&c.courses?.length){
   const norm=v=>String(v||'').toLowerCase().trim().replace(/\s+/g,' ')
   data.items=data.items.filter(i=>{
    if(!i)return false
    const names=i.context?c.courses.filter(r=>r.bb&&r.courseName&&norm(r.courseName)===norm(i.context)):[]
    if(i.code==='General'&&names.length===1)i.code=names[0].code
    if(names.length&&!names.some(r=>r.code===i.code))return false
    return c.courses.some(r=>r.bb&&i.code===r.code)
   })
  }
  const at=Date.now();fresh(c);
  let added=0;
  for(const item of data.items){
   if(!['week','attendance','due','notice','submitted','cancel','gpa'].includes(item?.type)||auto&&data.source==='Blackboard'&&!['due','notice','submitted','cancel'].includes(item.type))continue;
   if(data.source==='Blackboard')delete item.context;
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
 // A link is a tab-specific activeTab grant, never a cookie or saved portal URL.
 const autoAlarm='semstr-auto',onceAlarm='semstr-once'
 const sources=['Blackboard','SNU','Selected email','Inbox']
 const settings=c=>({Inbox:false,Blackboard:true,SNU:true,'Selected email':true,...c.sources})
 const links=async c=>((await chrome.storage.session?.get('links'))?.links||[]).filter(x=>x.owner===c.owner)
 async function unlink(){await chrome.storage.session?.remove('links');await chrome.storage.session?.remove('approval')}
 async function linkInbox(c){
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
  const origin='https://mail.google.com'
  if(!tab?.url||tab.pendingUrl||new URL(tab.url).origin!==origin)return {error:'Open your SNU Gmail Inbox first.'}
  const [out]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:inboxReader,args:[null]})
  const pin=out?.result?.pin
  if(!pin)return {error:out?.result?.error||'Could not verify this SNU inbox.'}
  const list=(await links(c)).filter(x=>x.tab!==tab.id&&x.source!=='Inbox')
  if(list.length>=10)return {error:'Clear linked tabs first.'}
  list.push({tab:tab.id,origin,owner:c.owner,source:'Inbox',pin})
  await chrome.storage.session.set({links:list})
  c.sources={...settings(c),Inbox:true}
  await timers(c);await save(c)
  if(c.auto)await bulk(c,'inbox')
  return {linked:true,auto:c.auto,note:c.auto?c.report.results[0]:''}
 }
 async function link(c){
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
  if(!tab?.url)return {error:'Open the report and click Connect again.'}
  const u=new URL(tab.url)
  const source=u.origin===bb?'Blackboard':u.origin==='https://mail.google.com'?'Selected email':
    u.protocol==='https:'&&/(^|\.)snu\.edu\.in$/i.test(u.hostname)&&u.origin!==new URL(DailySams.page).origin?'SNU':null
  if(!source)return {error:'Link a Blackboard list, ERP report or Gmail selection. Use the SAMS switch for attendance.'}
  const list=(await links(c)).filter(x=>x.tab!==tab.id)
  if(list.length>=10)return {error:'Ten tabs linked. Clear links in Semstr to start again.'}
  list.push({tab:tab.id,origin:u.origin,owner:c.owner,source})
  await chrome.storage.session.set({links:list})
  return {linked:source,off:!settings(c)[source]}
 }
 async function timers(c){
  await chrome.alarms.clear(autoAlarm);await chrome.alarms.clear(onceAlarm)
  if(c.auto&&(settings(c).SNU||settings(c).Blackboard||settings(c).Inbox))
   await chrome.alarms.create(autoAlarm,{delayInMinutes:30,periodInMinutes:30})
  if(c.once>Date.now())await chrome.alarms.create(onceAlarm,{when:c.once})
  else delete c.once
 }
 async function bulk(c,reason){
  const enabled=settings(c),all=await links(c),results=[]
  for(const source of sources){
   if(!enabled[source]||reason==='inbox'&&source!=='Inbox')continue
   const name=source==='SNU'?'ERP':source
   if(source==='Selected email'&&reason==='auto')continue
   const list=all.filter(x=>x.source===source)
   if(!list.length){results.push(name+' · link a tab in the popup');continue}
   let ok=0,added=0,note=''
   for(const x of list){
    try{
     const tab=await chrome.tabs.get(x.tab)
     if(!tab.url||tab.pendingUrl||new URL(tab.url).origin!==x.origin||tab.discarded)continue
     const [out]=await chrome.scripting.executeScript({target:{tabId:x.tab},...(source==='Inbox'?{func:inboxReader,args:[x.pin||'',c.courses||[],c.allowedSenders??null]}:{files:['linked.js']})})
     if(source==='Inbox'){
      if(out?.result?.error){note=out.result.error;continue}
      if(!x.pin||out?.result?.source!=='Inbox')continue
      note=out.result.read+' previews'
     }
     if(out?.result?.source!==source)continue
     const data=out.result
     if(source==='SNU')data.items=data.items.filter(i=>['week','due','gpa'].includes(i.type))
     const res=await add(c,data,true)
     if(res){ok++;added+=res.added}
    }catch{}
   }
   if(source==='Inbox'&&note){results.push('Inbox · '+note+(ok?' · '+added+' new':''));continue}
   results.push(name+' · '+ok+'/'+list.length+' tabs read · '+added+' new'+(ok<list.length?' · reopen and relink unavailable tabs':''))
  }
  const cfg=await get()
  if(cfg&&cfg.owner===c.owner&&reason!=='auto'&&reason!=='inbox'){
   try{await check(cfg,true);results.push('SAMS · requested, refresh for results')}
   catch{results.push('SAMS · could not start')}
  }
  c.report={at:Date.now(),results:results.length?results:['No import sources enabled.']}
  await save(c)
 }
 async function controls(c,m){
  const k=m.setting,on=m.on===true
  if(sources.includes(k)){
   if(k==='Inbox'&&on&&!(await links(c)).some(x=>x.source==='Inbox'&&x.pin))return 'Open your SNU Gmail Inbox and choose Link SNU inbox in the extension.'
   if(k==='Inbox'&&!on){
    c.queue=c.queue.filter(q=>q.source!=='Inbox')
    delete c.last.Inbox;delete c.report
   }
   c.sources={...settings(c),[k]:on}
   if(k==='Blackboard'&&!on&&c.watch){c.watch=false;await unwatch(false)}
  }else if(k==='auto'){
   c.auto=on
   const cfg=await get()
   if(cfg&&cfg.owner===c.owner){
    cfg.paused=!on;await chrome.alarms.clear('retry');await saveConfig(cfg);await schedule(cfg)
   }
   if(!on){delete c.once;if(c.watch){c.watch=false;await unwatch(false)}}
  }else if(k==='once'){
   if(m.when===0)delete c.once
   else if(Number.isSafeInteger(m.when)&&m.when>Date.now()&&m.when<=Date.now()+31*86400000)c.once=m.when
   else return 'Choose a future time within 31 days.'
  }else if(k==='clearLinks'){await unlink();delete c.once;delete c.report}
  else if(k==='watch'||k==='remind'){
   const permission=k==='watch'?{origins:[bb+'/*']}:{permissions:['notifications']}
   if(k==='watch'&&on&&(!c.auto||!settings(c).Blackboard))return 'Enable Automatic and Blackboard first.'
   if(on&&!await chrome.permissions.contains(permission)){
    if(m.approved)return 'Permission unavailable. Check Chrome permissions.'
    const id=crypto.randomUUID()
    await chrome.storage.session.set({approval:{owner:c.owner,id,k,until:Date.now()+120000}})
    await chrome.tabs.create({url:popup+'#'+k+'-'+id})
    return 'Chrome approval opens in a new tab. Return here after approval and refresh the queue.'
   }
   if(k==='watch'){
    if(on){
     await chrome.scripting.unregisterContentScripts({ids:[watch]}).catch(()=>{})
     await chrome.scripting.registerContentScripts([{id:watch,matches:[bb+'/*'],js:['watch.js'],runAt:'document_idle'}])
    }else await unwatch(false)
    c.watch=on
   }else{
    c.remind=on
    if(!on)c.plan=[]
    await plan(c)
   }
  }else return 'Unknown control.'
  await timers(c);await save(c)
 }


 async function handle(m,sender){
  if(sender.id!==chrome.runtime.id)return;
  const fromPopup=sender.url===popup&&!sender.tab,desk=sender.origin===DailySams.site&&sender.frameId===0&&sender.tab;
  if(m.kind==='linkInbox'&&!fromPopup)return;
  let c=await read();
  if(m.kind==='watching')return !!(c?.watch&&sender.origin===bb&&sender.tab&&sender.frameId===0&&await chrome.permissions.contains({origins:[bb+'/*']}));
  if(m.kind==='stream'){
   if(!c?.watch||!settings(c).Blackboard||!await chrome.permissions.contains({origins:[bb+'/*']})||sender.origin!==bb||!sender.tab||sender.frameId!==0||m.data?.source!=='Blackboard')return;
   return add(c,m.data,true)
  }
  if(m.kind==='approveFeature'&&sender.tab&&sender.frameId===0&&sender.url?.split('#')[0]===popup){
   const grant=(await chrome.storage.session.get('approval')).approval
   if(!c||!grant||grant.id!==m.id||grant.k!==m.setting||grant.owner!==c.owner||grant.until<Date.now())return {error:'Expired request. Start again in your desk.'}
   await chrome.storage.session.remove('approval')
   const error=await controls(c,{setting:grant.k,on:true,approved:true})
   return error?{error}:{enabled:true}
  }
  if(fromPopup){
   if(m.kind==='resetBridge'){await clear();return {enabled:false}}
   if(!c)return {enabled:false};
   if(m.kind==='linkInbox')return linkInbox(c);
   if(m.kind==='linkReport')return link(c);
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
     c.watch=true;c.auto=true
     const cfg=await get()
     if(cfg?.owner===c.owner&&cfg.paused){cfg.paused=false;await saveConfig(cfg);await schedule(cfg)}
     c.sources={...settings(c),Blackboard:true};await timers(c)
    }
    await save(c)
   }
   if(m.kind==='remind'){
    c.remind=!!m.on&&await chrome.permissions.contains({permissions:['notifications']});
    if(!c.remind){c.plan=[];await chrome.permissions.remove({permissions:['notifications']}).catch(()=>{})}
    await plan(c);await save(c)
   }
   return {enabled:true,auto:!!c.auto,device:!!c.device,watch:c.watch,remind:c.remind,count:fresh(c).queue.length}
  }
  if(!desk||!/^[a-f0-9-]{36}$/i.test(m.owner))return;
  if(c&&c.owner!==m.owner)return {other:true};
  if(m.kind==='bridgeOn'&&!c){c={owner:m.owner,device:m.device===true,queue:[],seen:[],last:{},watch:false,remind:false,deadlineMinutes,plan:[]};await save(c)}
  if(!c)return {enabled:false};
  if(c.auto==null){const existing=await get();c.auto=!!(c.watch||existing?.owner===c.owner&&!existing.paused);await save(c)}
  if(m.kind==='bridgeOff'){await clear();return {enabled:false}}
  let message=''
  if(m.kind==='bridgeControl')message=await controls(c,m)||''
  if(m.kind==='bridgeCheck')await bulk(c,'now')
  if(m.kind==='bridgePlan'){
   if(m.probe&&Array.isArray(m.rulesByCourse)){
    const courses=m.rulesByCourse.slice(0,100).filter(r=>r&&typeof r.code==='string'&&/^[A-Z0-9][A-Z0-9 ]{0,14}$/.test(r.code))
     .map(r=>({code:r.code,courseName:r.bb===true?String(r.courseName||'').slice(0,160):'',bb:r.bb===true,mail:r.mail===true,emails:String(r.emails||'').slice(0,500),faculty:String(r.faculty||'').slice(0,500)}))
    if(Object.hasOwn(m,'allowedSenders')){
     const list=m.allowedSenders===null?null:Array.isArray(m.allowedSenders)?[...new Set(m.allowedSenders.slice(0,100).filter(x=>typeof x==='string'&&x.length<=254).map(x=>x.trim().toLowerCase()).filter(Boolean))]:[]
     if(JSON.stringify(list)!==JSON.stringify(c.allowedSenders??null)){
      c.allowedSenders=list
      c.queue=c.queue.filter(q=>q.source!=='Inbox')
      delete c.last.Inbox;delete c.report
      await save(c)
     }
    }
    if(JSON.stringify(c.courses||[])!==JSON.stringify(courses)){
     c.courses=courses
     c.queue=c.queue.filter(q=>!['Inbox','Blackboard'].includes(q.source))
     delete c.last.Inbox;delete c.last.Blackboard;delete c.report
     await save(c)
    }
   }
   if(!m.probe&&c.remind&&Array.isArray(m.plan)){
    if(m.deadlineMinutes!=null&&m.deadlineMinutes!==deadlineMinutes)return;
    c.plan=normalize(m.plan,m.deadlineMinutes);
    await plan(c);await save(c)
   }
   return {enabled:true,senderSupport:true,senderCount:c.allowedSenders?.length??null,deadlineMinutes,remind:c.remind,count:fresh(c).queue.length}
  }
  if(m.kind==='bridgeDismiss'){
   const ids=new Set(m.ids||[]);
   c.queue=c.queue.filter(q=>{if(!ids.has(q.id))return true;c.seen.push({at:Date.now(),digest:q.digest});return false});
   await save(c)
  }
  if(m.kind==='bridgeReset'){await unlink();delete c.once;delete c.report;await timers(c);c.courses=[];c.allowedSenders=null;c.plan=[];c.queue=[];c.last={};c.seen=[];await plan(c);await save(c)}
  const attendance=await get();
  if(c.watch&&!await chrome.permissions.contains({origins:[bb+'/*']})){c.watch=false;await save(c)}
  if(c.remind&&!await chrome.permissions.contains({permissions:['notifications']})){c.remind=false;c.plan=[];await plan(c);await save(c)}
  const linked=await links(c)
  const controlsState={version:"0.19.2",senderSupport:true,senderCount:c.allowedSenders?.length??null,auto:c.auto??!!(c.watch||attendance?.owner===c.owner&&!attendance.paused),sources:{...settings(c),Inbox:settings(c).Inbox&&linked.some(x=>x.source==='Inbox')},once:c.once,report:c.report,message,
   links:Object.fromEntries(sources.map(k=>[k,linked.filter(x=>x.source===k).length]))}
  return {enabled:true,controls:controlsState,deadlineMinutes,queue:fresh(c).queue.map(({digest,...q})=>q),last:c.last,remind:c.remind,watch:c.watch,sams:attendance?.owner===m.owner?{at:attendance.at,error:attendance.error,count:attendance.queue.length,busy:!!attendance.active}:null}
 }
 async function run(a){
  const c=await read();if(!c)return;
  if(a.name===autoAlarm){if(c.auto)await bulk(c,'auto');return}
  if(a.name===onceAlarm){
   if(!c.once||c.once>Date.now()+1000)return
   const delay=Date.now()-c.once
   delete c.once;await save(c)
   if(delay<=300000)await bulk(c,'once')
   else{c.report={at:Date.now(),results:['Scheduled check missed. Use Check all now.']};await save(c)}
   return
  }
  if(a.name===expire){await save(c);return}
  if(a.name!==alarm||!c.remind)return;
  const now=Date.now(),events=c.plan.filter(x=>x.at<=now&&now-x.at<300000);
  c.plan=c.plan.filter(x=>x.at>now);await save(c);await plan(c);
  if(events.length&&await chrome.permissions.contains({permissions:['notifications']})){
   const kinds=new Set(events.map(e=>e.type));
   await chrome.notifications.create({type:'basic',iconUrl:'icon.png',title:'Semstr',message:[kinds.has('class')?'Class in about 10 minutes.':'',kinds.has('deadline')?'Work due in about 24 hours.':''].filter(Boolean).join(' ')})
  }
 }
 async function restart(){const c=await read();if(c){if(c.once&&c.once<=Date.now())c.report={at:Date.now(),results:["Missed check. Relink your tabs and check again."]};await timers(c);await save(c);await plan(c)}}
 return {handle,run,restart,timers}
})();

