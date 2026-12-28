'use strict';
(async()=>{
 const S=DailySams;
 if(location.origin===S.site){
  chrome.runtime.onMessage.addListener((msg,sender)=>{
   if(sender.id===chrome.runtime.id&&msg.kind==='showDesk')window.postMessage({channel:'semstr-show-connect'},S.site)
  });
  window.addEventListener('message',async e=>{
   if(e.origin!==S.site||e.source!==window||e.data?.channel!=='semstr-sams-request'||typeof e.data.id!=='string')return;
   const {id,request}=e.data;
   try{
    const result=await chrome.runtime.sendMessage(request);
    window.postMessage({channel:'semstr-sams-response',id,result},S.site)
   }catch{}
  });
  return
 }
 if(location.href!==S.page||!await chrome.runtime.sendMessage({kind:'probe'}).catch(()=>false))return;
 if(chrome.runtime.onMessage)chrome.runtime.onMessage.addListener((m,sender,reply)=>{
  if(sender.id===chrome.runtime.id&&m.kind==='sameReport')reply(location.href===S.page&&document.visibilityState==='hidden')
 });
 const clean=x=>x.innerText.trim().replace(/\s+/g,' ');
 const expected=['course code','course component','course description','class start time','class end time','attendance status'];
 let left=25;
 const timer=setInterval(()=>{
  if(--left<=0||location.href!==S.page){clearInterval(timer);return}
  const tables=[...document.querySelectorAll('table')].filter(t=>t.getClientRects().length&&t.rows.length&&
   Array.from(t.rows[0].cells,c=>clean(c).toLowerCase()).join('|')===expected.join('|'));
  if(tables.length!==1)return;
  const table=tables[0],heading=document.body.innerText.split(/Course\s+Code/i)[0].split(/Daily\s+Attendance\s+View/i).pop();
  const days=[...new Set(heading.match(/\b\d{4}-\d\d-\d\d\b/g)||[])];
  if(days.length!==1||days[0]!==S.local(Date.now()).slice(0,10))return;
  const lines=[];
  for(const tr of Array.from(table.rows).slice(1,80)){
   if(!tr.getClientRects().length)continue;
   if(tr.cells.length===6)lines.push([0,1,3,4,5].map(i=>clean(tr.cells[i]).slice(0,40)).join('\t'));
   else if(/no class found/i.test(clean(tr)))lines.push('No class found')
  }
  if(!lines.length)return;
  clearInterval(timer);
  chrome.runtime.sendMessage({kind:'result',text:[days[0],...lines].join('\n')}).catch(()=>{})
 },600)
})();

