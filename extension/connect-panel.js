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
  const rulesByCourse=Object.entries(s.grades||{}).filter(([code,g])=>g.notice&&sessions().some(r=>r.code===code))
   .map(([code,g])=>({code,courseName:g.notice.bb?String(s.courses?.[code]||'').slice(0,160):'',mail:g.notice.mail===true,bb:g.notice.bb===true,emails:String(g.notice.emails||'').slice(0,500),faculty:String(g.notice.faculty||'').slice(0,500)}))
  const allowedSenders=s.inboxFilter?.only?(Array.isArray(s.inboxFilter.addresses)?s.inboxFilter.addresses:[]):null
  const key=hosted.attendanceId()+JSON.stringify(reminders())+JSON.stringify(rulesByCourse)+JSON.stringify(allowedSenders);
  if(typeof document!=='undefined'&&!modal.open)readBB().catch(()=>{})
  if(sent===key)return;
  const status=await ask('bridgePlan',{probe:true,rulesByCourse,allowedSenders});
  if(allowedSenders&&status?.enabled&&!status.senderSupport&&(await ask("bridgeInfo"))?.controls?.sources?.Inbox){
   await ask('bridgeControl',{setting:'Inbox',on:false})
   notify('Inbox paused. Update Semstr Connect to apply your sender list.')
  }
  if(status?.enabled&&!status.remind)sent=key;
  if(status?.enabled&&status.remind&&status.deadlineMinutes===deadlineMinutes&&s===db.personal&&mode==='personal'&&key===hosted.attendanceId()+JSON.stringify(reminders())+JSON.stringify(rulesByCourse)+JSON.stringify(allowedSenders)){
   const done=await ask('bridgePlan',{plan:reminders(),deadlineMinutes});if(done?.remind)sent=key
  }
 }
 function eligible(i){
  if(!Array.isArray(i.batches))return false;
  const course=sessions().filter(r=>r.code===i.code);
  const matches=b=>course.some(r=>DailySams.component(r.section)===b);
  // An explicit audience of parallel sections is a list of alternatives.
  // Do not loosen mixed-component, cancellation or submission checks.
  if(i.type==='due'&&i.batches.length>1){
   const list=/\(\s*only for\s+([LTP]\d{1,3}(?:\s*,\s*[LTP]\d{1,3})+)\s*\)$/i.exec(i.title||'');
   const audience=list?.[1].toUpperCase().split(/\s*,\s*/);
   if(audience&&audience.length===i.batches.length&&
      audience.every((b,n)=>b===i.batches[n]&&b[0]===audience[0][0]))return audience.some(matches)
  }
  return (i.code==='General'||course.length>0)&&i.batches.every(matches)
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
  const task={calendarId:crypto.randomUUID(),eventType:['Quiz','Exam','Assignment'].includes(i.kind)?i.kind:taskType({title:i.title,kind:'Task'}),course:i.code,title:i.title.slice(0,90),due,kind:i.kind==='Assignment'?'Assignment':'Task',done:false};
  const text=(same[0]?'Move from '+same[0].due.replace('T',' ')+' → ':'Add · ')+i.code+' '+i.batches.join(' ')+' · '+task.title+' · '+due.replace('T',' ')+(i.time?'':' · assumed time')+(i.inferred?' · check date':'');
  return {text,task,existing:same[0],key:same.length?'task:'+s.tasks.indexOf(same[0]):'new:'+i.code+norm(task.title),apply:()=>{if(same.length)same[0].due=due;else s.tasks.push(task)}}
 }
 // Pending Blackboard dates stay in Connect. Only approved or opted-in matches enter the desk.
 function blackboardDates(queue){
  const matches=[]
  for(const q of queue){
   const i=q.item
   if((Array.isArray(s.bbAccepted)&&s.bbAccepted.includes(q.id))||q.source!=='Blackboard'||i?.type!=='due'||!['Assignment','Quiz','Exam'].includes(i.kind))continue
   const a=suggestion(i)
   if(!a||matches.some(x=>x.text===a.text))continue
   matches.push({...a,q})
  }
  for(const a of matches){
   const i=a.q.item
   const related=queue.filter(q=>q.source==='Blackboard'&&q.item?.code===i.code&&
    String(q.item.title).trim().toLowerCase()===i.title.trim().toLowerCase())
   a.safe=!!(!a.existing&&i.code!=='General'&&s.grades?.[i.code]?.notice?.bb===true&&
    i.inferred===false&&i.time&&a.task.due>clock()&&i.title.trim().length>=4&&
    !/\b(cancelled|canceled|extended|rescheduled|postponed|tentative|changed|moved|draft|practice|sample)\b/i.test(i.title)&&
    !i.weight&&related.length===1&&matches.filter(x=>x.key===a.key).length===1&&
    !s.tasks.some(t=>t.course===i.code&&t.due===a.task.due)&&
    !s.tasks.some(t=>t.course===i.code&&t.bbOriginal===i.title)&&
    !matches.some(x=>x!==a&&x.task.course===i.code&&x.task.due===a.task.due))
  }
  return matches
 }
 function saveBB(a,publish){
  const t=a.existing||a.task
  t.due=a.task.due
  t.bbType=a.task.eventType
  t.bbOriginal=a.q.item.title
  t.eventType=publish?t.bbType:'Task'
  if(!t.calendarId)t.calendarId=a.task.calendarId
  if(!a.existing)s.tasks.push(t)
  if(a.q.id)s.bbAccepted=[...(Array.isArray(s.bbAccepted)?s.bbAccepted:[]),a.q.id].slice(-150)
 }
 function autoBB(queue){
  if(s.bbAuto!==true||hosted.device)return 0
  const safe=blackboardDates(queue).filter(a=>a.safe&&a.q.id)
  if(!safe.length||new Blob([JSON.stringify(s),JSON.stringify(safe)]).size>850000)return 0
  for(const a of safe)saveBB(a,true)
  return safe.length
 }
 function calendarButton(t){
  if(t.done||!['Assignment','Quiz','Exam'].includes(t.bbType))return ''
  return btn('bbCalendar:'+s.tasks.indexOf(t),hosted.device?'Export calendar':t.eventType==='Task'?'Add to calendar':'On calendar feed','link')
 }
 function calendarChoice(index){
  const desk=s,t=s.tasks[index],before=JSON.stringify(s)
  if(!t||!calendarButton(t))return
  const add=t.eventType==='Task'
  if(hosted.device){showDialog('Calendar export','<p>For a one-time copy, export classes and unfinished work. Automatic links require a cloud desk.</p>'+btn('calendar','Export calendar','outline'));return}
  showDialog('Blackboard · Google Calendar','<p>'+taskLabel(t)+'</p><p>Anyone with your subscription link can read included events. Google controls refresh timing. If you have no link, set one up after saving.</p>'+btn('feed:status','Google Calendar sync','outline'),{label:add?'Include in calendar feed':'Keep in Tasks only',run:()=>{
   if(desk!==s||before!==JSON.stringify(s)||writing||conflict)return notify('Reopen after syncing.')
   t.eventType=add?t.bbType:'Task';finish()
  }})
 }
 let reading=false
 async function readBB(){
  const desk=s,box=$('bbQueue')
  const ready=()=>mode==='personal'&&desk&&desk===s&&desk===db.personal&&!guideState&&!modal.open&&!writing&&!conflict&&JSON.stringify(s)===cloudSaved
  if(reading||!ready()||(!box&&!desk.bbAuto))return
  reading=true
  try{
   const info=await ask('bridgeInfo')
   if(!ready()||!info?.enabled||!Array.isArray(info.queue)||info.controls?.sources?.Blackboard===false)return
   if(info.controls?.auto&&autoBB(info.queue)){
    assignmentIndex=0;save();render();notify('Blackboard dates added to Tasks and the calendar feed.');return
   }
   const panel=$('bbQueue')
   if(!panel)return
   const options=blackboardDates(info.queue)
   if(!options.length){panel.replaceChildren();return}
   const signature=JSON.stringify(s)
   panel.innerHTML='<h3>Blackboard · '+options.length+' to review</h3><small>Pending dates expire after 24 hours. Check times in IST before saving.</small>'+
    options.map((a,k)=>'<div class="stack"><strong>'+esc(a.text)+'</strong><div class="actions">'+action('bbKeep'+k,a.existing?'Review change':'Keep in Tasks')+
    (!hosted.device&&!a.existing?action('bbSend'+k,'Add to calendar'):'')+'</div></div>').join('')+btn('connect','Review sources and weights','link')
   options.forEach((a,k)=>{
    const choose=publish=>{
     const valid=()=>desk===s&&desk===db.personal&&!writing&&!conflict&&signature===JSON.stringify(s)&&suggestion(a.q.item)?.text===a.text
     if(!valid())return notify('Refresh Tasks and review again.')
     showDialog('Review Blackboard date','<p>'+esc(a.text)+'</p>'+input('due','Date and time in IST',a.task.due,'datetime-local','required')+
      (hosted.device?'':check('publish','Include in calendar feed',publish)+'<small>Anyone with your link can see this date. Leaving this off keeps the task out of the feed. Set up your subscription in Google Calendar sync.</small>')+
      '<small id="bbError" role="alert"></small>',{label:'Save task',run:d=>{
       if(!valid()){$('bbError').textContent='Desk changed. Reopen Tasks.';return}
       if(!goodDate(d.due.slice(0,10))||!goodTime(d.due.slice(11))||d.due<clock()){$('bbError').textContent='Choose a valid future date and time.';return}
       saveBB(a,!!d.publish);(a.existing||a.task).due=d.due
       assignmentIndex=0;finish()
      }})
    }
    $('bbKeep'+k).onclick=()=>choose(!!a.existing&&taskType(a.existing)!=='Task')
    if($('bbSend'+k))$('bbSend'+k).onclick=()=>choose(true)
   })
  }finally{reading=false}
 }
 function review(queue){
  const desk=s,before=JSON.stringify(s);
  const seen=new Set(),choices=[];
  for(const q of queue){
   if(Array.isArray(s.bbAccepted)&&s.bbAccepted.includes(q.id))continue
   const a=suggestion(q.item);if(!a||seen.has(a.text))continue;
   seen.add(a.text);choices.push({...a,q})
  }
  if(!choices.length){showDialog('No new changes','<p>Check your course, batch and dates. Duplicates, unmatched sections and ambiguous submissions are skipped.</p>'+btn('connect','Back','outline'));return}
  showDialog('Review changes','<p>Check the account, course and time in IST. A new date can move a saved deadline. New Blackboard dates saved here stay in Tasks only. Use Tasks to include them on your calendar.</p>'+
    choices.map(({text,q},i)=>check('pick'+i,'<span>'+esc(text)+'<small>'+esc(q.source)+' · '+at(q.at)+'</small></span>',false)+(typeof proposedWeight==='function'&&proposedWeight(q.item)?check('weight'+i,gradeChoice(proposedWeight(q.item)),false):'')).join('')+
    '<small id="changeNote" role="alert"></small>'+btn('connect','Back','link'),{label:'Save selected',run:data=>{
     const selected=choices.filter((_,i)=>data['pick'+i]);
     if(!selected.length||new Set(selected.map(c=>c.key)).size!==selected.length){$('changeNote').textContent='Select one change per item.';return}
     if(s!==desk||JSON.stringify(s)!==before||conflict||selected.some(c=>suggestion(c.q.item)?.text!==c.text)){$('changeNote').textContent='Desk changed. Reopen the review.';return}
     const weighted=choices.filter((_,i)=>data['weight'+i])
     if(weighted.some(c=>!selected.includes(c))){$('changeNote').textContent='Select the corresponding deadline too.';return}
     if(weighted.length){const error=addPendingWeights(weighted.map(c=>proposedWeight(c.q.item)));if(error){$('changeNote').textContent=error;return}}
     selected.forEach(c=>{if(c.q.source==='Blackboard'&&c.task&&['Assignment','Quiz','Exam'].includes(c.task.eventType))saveBB(c,!!c.existing&&taskType(c.existing)!=='Task');else c.apply()});assignmentIndex=0;finish()
    }})
 }
 function controlsMarkup(state){
  const c=state.controls
  if(!c)return '<small>Update Connect to 0.19.2 to manage scans here. Replace the extracted files, reload the extension and refresh this page.</small>'
  const toggle=(id,label,on,detail='')=>'<label class="between" style="cursor:pointer"><span>'+label+(detail?'<small style="display:block">'+esc(detail)+'</small>':'')+'</span><input type="checkbox" role="switch" id="ctl'+id+'" '+(on?'checked':'')+'></label>'
  const linkCount=k=>c.links[k]?c.links[k]+' linked':'Link a report tab first'
  return '<div class="stack"><div class="actions">'+
    ['Manual','Automatic'].map((label,i)=>'<button type="button" aria-pressed="'+(!!i===c.auto)+'" class="'+(!!i===c.auto?'primary':'outline')+'" id="mode'+i+'">'+label+'</button>').join('')+'</div>'+
    (c.auto?'<small>Checks enabled, linked SNU inbox, ERP and Blackboard tabs every 30 minutes. Enabled SAMS checks run two hours after your last class. Keep Chrome running.</small>':
     '<small>Recurring checks paused. Upload a file or run a check when you choose.</small><div class="actions">'+manualButtons()+'</div>')+
    (c.senderSupport?'<small>'+ (c.senderCount===null?'Inbox uses course settings':c.senderCount?'Inbox restricted to '+c.senderCount+' saved addresses':'No approved senders · Inbox suggestions paused')+'</small>':'<p class="warning">Update Connect to 0.18 before linking Gmail. Older versions cannot enforce the sender list.</p>')+
    '<details class="advanced"><summary>Sources and reminders</summary><div class="stack card">'+toggle('bb','Blackboard',c.sources.Blackboard,linkCount('Blackboard'))+
    toggle('erp','ERP timetable, exams and grades',c.sources.SNU,linkCount('SNU'))+
    ('Inbox' in c.sources?toggle('inbox','SNU Gmail inbox',c.sources.Inbox,c.links.Inbox?'Subject and preview dates · turn off to clear pending inbox suggestions':'Open SNU Gmail → extension → Link SNU inbox'):'<small>Update Connect to 0.19.2 for SNU inbox scans.</small>')+
    toggle('mail','Gmail selection',c.sources['Selected email'],linkCount('Selected email')+' · explicit checks only')+
    toggle('sams','SAMS attendance',!!state.sams,state.sams?.busy?'Checking…':'Opens the daily report for review')+
    toggle('watch','Live Blackboard watch',state.watch,'Visible lists in Automatic mode')+
    toggle('remind','Desktop reminders',state.remind,'10 min before class · 24 h before deadlines')+'</div></details>'+
    '<small>Leave report tabs open. Choose Link SNU inbox for Gmail and Link this tab for checks on Blackboard Activity or ERP.</small>'+
    '<div class="actions"><button type="button" id="forceCheck" class="primary">Check all now</button>'+action('showTime',c.once?'Change time':'Schedule once')+'</div>'+
    (c.once?'<small>One-time check · '+at(c.once)+'</small>'+action('clearTime','Cancel scheduled check'):'')+
    '<div id="whenBox" hidden><label>Check all once (IST)<input type="datetime-local" id="whenAll" value="'+DailySams.local(c.once||Date.now()+3600000).slice(0,16)+'"></label>'+action('saveTime','Schedule check')+'</div>'+
    '<span id="controlNote" role="status">'+esc(c.message||'')+'</span>'+
    (c.report?'<strong>Last group check · '+at(c.report.at)+'</strong>'+c.report.results.map(x=>'<small>'+esc(x)+'</small>').join(''):'')+
    (Object.values(c.links).some(Boolean)?action('forgetLinks','Clear linked tabs and scheduled check'):'')+'</div>'
 }
 function manualButtons(){
  return btn('erp','ERP PDF','outline')+btn('upload:classes','Timetable CSV','outline')+btn('gpaScan','GPA screenshot','outline')+btn('upload:sams','SAMS report','outline')+btn('upload:deadline','Paste or upload deadlines','outline')
 }
 function bindControls(state,refresh){
  const c=state.controls
  if(!c)return
  const set=(setting,on)=>refresh('bridgeControl',{setting,on})
  $('mode0').onclick=()=>{if(c.auto)set('auto',false)}
  $('mode1').onclick=()=>{if(!c.auto)set('auto',true)}
  for(const [id,key] of Object.entries({bb:'Blackboard',erp:'SNU',mail:'Selected email',watch:'watch',remind:'remind'})){
   $('ctl'+id).onchange=e=>set(key,e.target.checked)
  }
  if($('ctlinbox'))$('ctlinbox').onchange=e=>set('Inbox',e.target.checked)
  $('ctlsams').onchange=async e=>{
   const enable=e.target.checked
   if(!enable&&!confirm('Disable SAMS and clear queued daily reports? Your saved marks stay.')){e.target.checked=true;return}
   e.target.disabled=true
   const status=await ask(enable?'enable':'disable',enable?{days:DailySams.plan(sessions(),s.marks,clock()),manual:!c.auto}:{})
   if(!e.target.isConnected)return
   if(status?.other||status?.enabled!==enable){e.target.disabled=false;e.target.checked=!enable;$('controlNote').textContent=status?.other?'Another desk controls SAMS. Disable it there first.':'Check SAMS connection and try again.';return}
   refresh()
  }
  $('forceCheck').onclick=()=>refresh('bridgeCheck')
  $('showTime').onclick=()=>{$('whenBox').hidden=!$('whenBox').hidden}
  $('saveTime').onclick=()=>{
   const when=Date.parse($('whenAll').value+':00+05:30')
   if(!Number.isFinite(when)||when<=Date.now()||when>Date.now()+31*86400000){$('controlNote').textContent='Choose a future time within 31 days (IST).';return}
   refresh('bridgeControl',{setting:'once',when})
  }
  if(c.once)$('clearTime').onclick=()=>refresh('bridgeControl',{setting:'once',when:0})
  if($('forgetLinks'))$('forgetLinks').onclick=()=>set('clearLinks',true)
 }


 function open(){
  showDialog('Semstr Connect','<div class="stack"><div class="actions">'+btn('transfer','Back','link')+btn('senders:connect','Gmail senders','outline')+'</div><div id="connectBox" class="stack" role="status">Checking extension…</div>'+
   '<details class="advanced"><summary>Manual uploads and installation</summary><div class="stack">'+manualButtons()+install()+btn('calendar','Export calendar','outline')+'</div></details></div>');
  const box=$('connectBox');
  function install(){return '<a class="blue" href="/Semstr-Connect.zip" download>Download Semstr Connect ZIP</a><img src="/connect-guide.svg" alt="Extract ZIP, load unpacked, then pair your desk" style="display:block;width:100%;height:auto"><small>1. Extract the ZIP into a folder you can keep. Use a private desktop Chrome profile (120+).</small><small>2. Open chrome://extensions, turn on Developer mode and choose Load unpacked. Select the folder with manifest.json.</small><small>3. Refresh your desk. Choose Data &amp; connections → Semstr Connect → Pair this browser. Check for Connected.</small><small>Updating? Replace files in the original folder, click Reload in Chrome, then refresh Semstr.</small>'}
  async function refresh(kind='bridgeInfo',extra={}){
   box.textContent=kind==='bridgeCheck'?'Checking linked tabs and enabled sources…':'Checking extension…';
   const state=await ask(kind,extra).catch(()=>null);
   if(!box.isConnected||!modal.open)return;
   if(!state||state.error&&!state.enabled){box.nextElementSibling.open=true;box.innerHTML=mode==='personal'?'<strong>Connect not detected</strong><small>After installing, refresh this page. Manual imports are always available below.</small>'+action('retryConnect','Check again'):'<strong>Demo · Open a personal desk to pair Connect.</strong>';if($('retryConnect'))$('retryConnect').onclick=()=>refresh();return}
   if(state.other){box.innerHTML='<strong>Paired with another desk</strong><small>In the extension, open Automations and disconnect before switching. Check SAMS separately.</small>'+action('retryConnect','Check again');$('retryConnect').onclick=()=>refresh();return}
   if(!state.enabled){box.innerHTML='<strong>Installed · Ready to pair</strong><p>'+rules+'</p><small>Pairing allows this extension to hold your desk ID, check times and academic suggestions locally. Choose your sources here after pairing. Chrome may require approval in the extension popup.</small>'+action('pairDesk','Pair this browser');$('pairDesk').onclick=()=>refresh('bridgeOn',{device:hosted.device===true});return}
   sent='';sync().catch(()=>{});
   const list=state.queue;box.nextElementSibling&&(box.nextElementSibling.open=false);
   box.innerHTML='<strong>Connected · '+(hosted.device?'Device desk':'SNU cloud desk')+'</strong>'+controlsMarkup(state)+'<small>'+rules+'</small>'+
   (state.deadlineMinutes!==deadlineMinutes?'<p class="warning">Your old extension uses one-hour alerts. Replace the files in the same folder, click Reload in Manage extensions and refresh Semstr for 24-hour alerts.</p>'+install():'')+
   '<strong>'+list.length+' queued · Blackboard watch '+(state.watch?'on':'off')+' · Reminders '+(state.remind?'on':'off')+'</strong>'+
   '<details><summary>Last checks</summary>'+['Blackboard','SNU','Selected email','Inbox'].map(x=>'<small>'+x+' · Last checked '+at(state.last[x]?.at)+(state.last[x]?' · '+state.last[x].count+' found':'')+'</small>').join('')+
   '<small>SAMS · '+(state.sams?'Last checked '+at(state.sams.at)+' · '+esc(state.sams.error||state.sams.count+' reports'):'Off')+'</small>'+
   '</details>'+btn('upload:sams','Review or schedule SAMS','outline')+
   (list.some(q=>['due','submitted','cancel'].includes(q.item.type))?action('deadlines','Review tasks and class changes'):'')+
   list.map(({item:i,source,at:t},j)=>'<div class="stack"><small>'+esc(source)+' · '+at(t)+'</small>'+
    (i.type==='week'?action('view'+j,'Review week · '+i.grid.first):i.type==='gpa'?action('view'+j,'Review GPA · '+i.name):i.type==='attendance'?action('view'+j,'Review attendance · '+i.report.date):
     '<span>'+esc(i.code+' · '+i.title)+'<small>'+esc(i.type==='notice'?'Check Blackboard for the update':suggestion(i)?.text||'Already recorded, past or unmatched')+'</small></span>')+action('dismiss'+j,'Dismiss')+'</div>').join('')+
    action('refreshDesk','Refresh queue')+action('unlinkDesk','Disconnect imports and reminders')+'<small>Disconnect clears this local queue. Manage SAMS separately. Dismiss items after checking your save status.</small>';
   bindControls(state,refresh);
   if(state.controls?.message){
    if($('controlNote').scrollIntoView)$('controlNote').scrollIntoView({block:'center'})
    if(state.controls.message.startsWith('Chrome approval'))window.addEventListener('focus',()=>{if(box.isConnected&&modal.open)refresh()},{once:true})
   }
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
 return {sync,open,calendarButton,calendarChoice,autoBB,blackboardDates,saveBB,suggestion,reminders,reset:()=>Promise.all([ask('bridgeReset'),ask('bridgeSamsReset')]),disconnect:()=>ask('bridgeOff')}
})();
