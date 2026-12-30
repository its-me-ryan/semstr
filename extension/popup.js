'use strict';
const el=id=>document.getElementById(id),send=(kind,on)=>chrome.runtime.sendMessage({kind,on});
let current;
async function refresh(note){
 current=await send('summary');
 el('pairState').textContent=current?.enabled?'Connected · '+(current.device?'Device desk':'SNU cloud desk'):'Installed · Ready to pair'
 el('paired').hidden=!current?.enabled;
 el('status').textContent=note||(current?.enabled?current.count+' waiting for review. Open Data & connections → Semstr Connect.':'Refresh your desk, then choose Data & connections → Semstr Connect → Pair this browser.');
 el('watch').textContent=(current?.watch?'Stop':'Start')+' Blackboard watch';
 el('remind').textContent=(current?.remind?'Disable':'Enable')+' class and deadline reminders'
}
chrome.tabs.query({active:true,currentWindow:true}).then(([tab])=>{
 el('mailBox').hidden=!tab?.url?.startsWith('https://mail.google.com/mail/')
}).catch(()=>{})
el('inbox').onclick=async()=>{
 el('inbox').disabled=true
 try{
  const r=await send('linkInbox')
  el('status').textContent=r?.linked?(r.auto?r.note+' · every 30 min. Review in Connect.':'Linked. Choose Automatic in Connect for recurring checks, or Check all now.'):r?.error||'Pair a desk first.'
 }catch{el('status').textContent='Open your SNU Gmail Inbox and try again.'}
 finally{el('inbox').disabled=false}
}
el('link').onclick=async()=>{
 try{
  const r=await send('linkReport')
  el('status').textContent=r?.linked?(r.linked==='SNU'?'ERP':r.linked)+' linked. '+(r.off?'Enable it in the desk.':'Use Check all in Semstr.'):r?.error||'Pair your desk first.'
 }catch{el('status').textContent='Could not link this tab. Use Read this page.'}
};
el('scan').onclick=async()=>{
 el('scan').disabled=true;el('status').textContent='Reading visible academic entries…';
 try{
  const result=await send('portal');
  el('status').textContent=result?.error||(result?.count?result.added+' new · '+result.total+' queued. Review in Semstr.':'No matches. Check the page or use manual import.')
 }catch{el('status').textContent='Could not read this tab. Try manual import in Semstr.'}
 finally{el('scan').disabled=false}
};
for(const key of ['watch','remind'])el(key).onclick=async()=>{
 try{
  const on=!current[key];
  if(on&&!await chrome.permissions.request(key==='watch'?{origins:['https://blackboard.snu.edu.in/*']}:{permissions:['notifications']}))return refresh('Permission declined. Manual imports still work.');
  await send(key,on);await refresh(on?(key==='watch'?'Reload Blackboard while signed in.':'Open your Semstr desk to schedule reminders.'):'Turned off.')
 }catch{await refresh('Unable to change this setting. Check extension permissions.')}
};
el('open').onclick=async()=>{
 const state=await send('summary')
 const route=state?.device?'/device.html':'/'
 const tabs=await chrome.tabs.query({url:'https://semstr.vercel.app/*',currentWindow:true})
 const tab=tabs.find(t=>t.url&&new URL(t.url).pathname===route)
 if(!tab)return chrome.tabs.create({url:'https://semstr.vercel.app'+route+'#connect'});
 await chrome.tabs.sendMessage(tab.id,{kind:'showDesk'}).catch(()=>{});
 await chrome.tabs.update(tab.id,{active:true})
};
el('clear').onclick=async()=>{await send('resetBridge');await refresh()};
const request=location.hash.match(/^#(watch|remind)-([a-f0-9-]{36})$/)
if(!request)refresh()
else{
 const [,setting,id]=request
 el('pairState').textContent=setting==='watch'?'Allow Blackboard watch?':'Allow desktop reminders?'
 el('status').textContent=setting==='watch'?'Connect will read visible Blackboard lists and queue academic suggestions for review.':'Connect can notify you before class and unfinished deadlines.'
 el('open').textContent='Continue to Chrome approval'
 el('open').onclick=async()=>{
  try{
   const ok=await chrome.permissions.request(setting==='watch'?{origins:['https://blackboard.snu.edu.in/*']}:{permissions:['notifications']})
   if(!ok){el('status').textContent='Permission declined. Close this tab to return.';return}
   const result=await chrome.runtime.sendMessage({kind:'approveFeature',id,setting})
   el('status').textContent=result?.enabled?'Enabled. Close this tab and return to Semstr.':result?.error||'Check the setting in your desk.'
   el('open').hidden=true;el('open').style.display='none'
  }catch{el('status').textContent='Permission unavailable. Return to your desk and try again.'}
 }
}
