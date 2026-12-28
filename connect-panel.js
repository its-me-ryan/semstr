'use strict';
const Connect=(()=>{
 window.addEventListener('message',event=>{
  if(event.source===window&&event.origin===DailySams.site&&event.data?.channel==='semstr-show-connect'&&!guideState&&!modal.open&&mode==='personal'&&s===db.personal&&s)open()
 });
 const ask=(kind,extra)=>samsPanel.ask(kind,extra);
 const rules='Only use a private browser with the same student signed in on each site. Check every suggestion. Unreviewed imports expire after 24 hours.';
 const at=t=>t?DailySams.local(t).replace('T',' ')+' IST':'Never';
 const action=(id,label)=>'<button class="outline" type="button" id="'+id+'">'+esc(label)+'</button>';
 const deadlineMinutes=24*60;
 function reminders(){
  const when=(date,minutes)=>Date.parse(date+':00+05:30')-minutes*60000;
  return [...sessions().filter(r=>s.marks[r.id]!=='Cancelled').map(r=>({type:'class',at:when(r.date+'T'+r.start,10)})),
    ...s.tasks.filter(t=>!t.done).map(t=>({type:'deadline',at:when(t.due,deadlineMinutes)}))].filter(x=>x.at>Date.now()).sort((a,b)=>a.at-b.at).slice(0,1000)
 }
 let sent='',opened=false;
 window.addEventListener('focus',()=>{if(!modal.open){sent='';sync().catch(()=>{})}});
 async function sync(){
  if(typeof guideState==='undefined'||guideState||mode!=='personal'||!s||s!==db.personal||conflict||writing||JSON.stringify(s)!==cloudSaved)return;
  if(!opened&&location.hash==='#connect'&&!modal.open){opened=true;open();return}
  const key=hosted.attendanceId()+JSON.stringify(reminders());
  if(sent===key)return;
  const status=await ask('bridgePlan',{probe:true});
  if(status?.enabled&&!status.remind)sent=key;
  if(status?.enabled&&status.remind&&status.deadlineMinutes===deadlineMinutes&&s===db.personal&&mode==='personal'&&key===hosted.attendanceId()+JSON.stringify(reminders())){
   const done=await ask('bridgePlan',{plan:reminders(),deadlineMinutes});if(done?.remind)sent=key
  }
 }
 function eligible(i){
  if(!Array.isArray(i.batches)||!i.batches.every(b=>sessions().some(r=>r.code===i.code&&DailySams.component(r.section)===b)))return false;
  return i.code==='General'||Object.hasOwn(s.courses,i.code)
 }
 function suggestion(i){
  if(!eligible(i)||typeof i.title!=='string')return;
  if(i.type==='cancel'){
   const rows=sessions().filter(r=>r.date===i.date&&r.code===i.code&&r.start===i.time&&i.batches.length===1&&DailySams.component(r.section)===i.batches[0]&&!s.marks[r.id]);
   if(rows.length===1&&i.date+'T'+i.time>=clock())return {text:'Cancel '+i.code+' '+i.batches[0]+' · '+i.date+' '+i.time,key:'cancel:'+rows[0].id,apply:()=>s.marks[rows[0].id]='Cancelled'};
   return
  }
  const norm=x=>x.toLowerCase().replace(/\s+/g,' ').trim();
  const same=s.tasks.filter(t=>t.course===i.code&&norm(t.title)===norm(i.title));
  if(i.type==='submitted'){
   if(same.length===1&&!same[0].done&&i.code!=='General')return {text:'Mark submitted · '+i.code+' · '+i.title,key:'task:'+s.tasks.indexOf(same[0]),apply:()=>same[0].done=true};
   return
  }
  if(i.type!=='due'||!goodDate(i.date)||i.time&&!goodTime(i.time)||!i.title.trim()||same.length>1)return;
  const due=i.date+'T'+(i.time||'23:59');
  if(due<clock()||same.length&&(i.code==='General'||!i.time)||same[0]?.done||same[0]?.due===due)return;
  const task={course:i.code,title:i.title.slice(0,90),due,kind:i.kind==='Assignment'?'Assignment':'Task',done:false};
  const text=(same[0]?'Move from '+same[0].due.replace('T',' ')+' → ':'Add · ')+i.code+' '+i.batches.join(' ')+' · '+task.title+' · '+due.replace('T',' ')+(i.time?'':' · assumed time')+(i.inferred?' · check date':'');
  return {text,key:same.length?'task:'+s.tasks.indexOf(same[0]):'new:'+i.code+norm(task.title),apply:()=>{if(same.length)same[0].due=due;else s.tasks.push(task)}}
 }
 function review(queue){
  const desk=s,before=JSON.stringify(s);
  const seen=new Set(),choices=[];
  for(const q of queue){
   const a=suggestion(q.item);if(!a||seen.has(a.text))continue;
   seen.add(a.text);choices.push({...a,q})
  }
  if(!choices.length){showDialog('No new changes','<p>Check your course, batch and dates. Duplicates, unmatched sections and ambiguous submissions are skipped.</p>'+btn('connect','Back','outline'));return}
  showDialog('Review changes','<p>Check the account, course and time in IST. A new date for the same title can move an existing deadline.</p>'+
    choices.map(({text,q},i)=>check('pick'+i,'<span>'+esc(text)+'<small>'+esc(q.source)+' · '+at(q.at)+'</small></span>',false)).join('')+
    '<small id="changeNote" role="alert"></small>'+btn('connect','Back','link'),{label:'Save selected',run:data=>{
     const selected=choices.filter((_,i)=>data['pick'+i]);
     if(!selected.length||new Set(selected.map(c=>c.key)).size!==selected.length){$('changeNote').textContent='Select one change per item.';return}
     if(s!==desk||JSON.stringify(s)!==before||conflict||selected.some(c=>suggestion(c.q.item)?.text!==c.text)){$('changeNote').textContent='Desk changed. Reopen the review.';return}
     selected.forEach(c=>c.apply());assignmentIndex=0;finish()
    }})
 }
 function open(){
  showDialog('Semstr Connect','<div class="stack"><div id="connectBox" class="stack" role="status">Checking extension…</div>'+
   '<details class="advanced"><summary>Setup and manual imports</summary><div class="stack">'+install()+btn('upload:sams','SAMS attendance','outline')+btn('erp','ERP timetable PDF','outline')+btn('gpaScan','Read GPA screenshot','outline')+btn('upload:deadline','Paste a deadline or import a file','outline')+btn('calendar','Export calendar','outline')+'</div></details></div>');
  const box=$('connectBox');
  function install(){return '<a class="blue" href="/Semstr-Connect.zip" download>Download Semstr Connect ZIP</a><img src="/connect-guide.svg" alt="Extract ZIP, load unpacked, then pair your desk" style="display:block;width:100%;height:auto"><small>1. Extract the ZIP into a folder you can keep. Use a private desktop Chrome profile (120+).</small><small>2. Open chrome://extensions, turn on Developer mode and choose Load unpacked. Select the folder with manifest.json.</small><small>3. Refresh your desk. Choose Data &amp; connections → Semstr Connect → Pair this browser. Check for Connected.</small><small>Updating? Replace files in the original folder, click Reload in Chrome, then refresh Semstr.</small>'}
  async function refresh(kind='bridgeInfo',extra={}){
   box.textContent='Checking extension…';
   const state=await ask(kind,extra).catch(()=>null);
   if(!box.isConnected||!modal.open)return;
   if(!state||state.error&&!state.enabled){box.nextElementSibling.open=true;box.innerHTML=mode==='personal'?'<strong>Connect not detected</strong><small>After installing, refresh this page. Manual imports are always available below.</small>'+action('retryConnect','Check again'):'<strong>Demo · Open a personal desk to pair Connect.</strong>';if($('retryConnect'))$('retryConnect').onclick=()=>refresh();return}
   if(state.other){box.innerHTML='<strong>Paired with another desk</strong><small>In the extension, open Automations and disconnect before switching. Check SAMS separately.</small>'+action('retryConnect','Check again');$('retryConnect').onclick=()=>refresh();return}
   if(!state.enabled){box.innerHTML='<strong>Installed · Ready to pair</strong><p>'+rules+'</p><small>Pairing allows this extension to hold your desk ID, check times and academic suggestions locally. Use the toolbar popup to enable Blackboard watch and reminders separately. SAMS has its own switch.</small>'+action('pairDesk','Pair this browser');$('pairDesk').onclick=()=>refresh('bridgeOn',{device:hosted.device===true});return}
   sent='';sync().catch(()=>{});
   const list=state.queue;
   box.innerHTML='<strong>Connected · '+(hosted.device?'Device desk':'SNU cloud desk')+'</strong><p>'+rules+'</p><small>Open a report and choose Read this page in the extension. For Gmail, select the notice first. Optional Blackboard watch checks visible pages. Reminders run 10 minutes before class and 24 hours before unfinished deadlines, including assignments, exams and quizzes.</small>'+
   (state.deadlineMinutes!==deadlineMinutes?'<p class="warning">Your old extension uses one-hour alerts. Replace the files in the same folder, click Reload in Manage extensions and refresh Semstr for 24-hour alerts.</p>'+install():'')+
   '<strong>'+list.length+' queued · Blackboard watch '+(state.watch?'on':'off')+' · Reminders '+(state.remind?'on':'off')+'</strong>'+
   ['Blackboard','SNU','Selected email'].map(x=>'<small>'+x+' · Last checked '+at(state.last[x]?.at)+(state.last[x]?' · '+state.last[x].count+' found':'')+'</small>').join('')+
   '<small>SAMS · '+(state.sams?'Last checked '+at(state.sams.at)+' · '+esc(state.sams.error||state.sams.count+' reports'):'Off')+'</small>'+
   btn('upload:sams','Review or schedule SAMS','outline')+
   (list.some(q=>['due','submitted','cancel'].includes(q.item.type))?action('deadlines','Review tasks and class changes'):'')+
   list.map(({item:i,source,at:t},j)=>'<div class="stack"><small>'+esc(source)+' · '+at(t)+'</small>'+
    (i.type==='week'?action('view'+j,'Review week · '+i.grid.first):i.type==='gpa'?action('view'+j,'Review GPA · '+i.name):i.type==='attendance'?action('view'+j,'Review attendance · '+i.report.date):
     '<span>'+esc(i.code+' · '+i.title)+'<small>'+esc(i.type==='notice'?'Check Blackboard for the update':suggestion(i)?.text||'Already recorded, past or unmatched')+'</small></span>')+action('dismiss'+j,'Dismiss')+'</div>').join('')+
    action('refreshDesk','Refresh queue')+action('unlinkDesk','Disconnect imports and reminders')+'<small>Disconnect clears this local queue. Manage SAMS separately. Dismiss items after checking your save status.</small>';
   if($('deadlines'))$('deadlines').onclick=()=>review(list);
   list.forEach(({item:i,id},j)=>{
    $('dismiss'+j).onclick=()=>refresh('bridgeDismiss',{ids:[id]});
    if($('view'+j))$('view'+j).onclick=async()=>{
     if(i.type==='attendance')return samsPanel.review(i.report,false);
     if(i.type==='gpa')return Semester.edit(i);
     const erp=await import('./erp.mjs');
     if(box.isConnected&&modal.open)erp.reviewWeek(i.grid)
    }
   });
   $('refreshDesk').onclick=()=>refresh();$('unlinkDesk').onclick=()=>refresh('bridgeOff')
  }
  refresh()
 }
 return {sync,open,suggestion,reminders,reset:()=>Promise.all([ask('bridgeReset'),ask('bridgeSamsReset')]),disconnect:()=>ask('bridgeOff')}
})();
