// Keep all confirmed deadlines in the existing desk so reminders, planning,
// backups and exports include scheduled work before it appears in Tasks.
function taskType(t){
 if(['Task','Assignment','Exam','Quiz'].includes(t.eventType))return t.eventType
 if(kindOf(t)==='Assignment')return 'Assignment'
 const m=/^(?:[a-z]{2,6}[0-9]{3,5}[ :·-]+)?(quiz|exam(ination)?|mid[ -]?(term|sem(ester)?)|end[ -]?sem(ester)?|final exam|retest|class test|makeup test)\b/i.exec(t.title)
 return !m?'Task':m[1].toLowerCase()==='quiz'?'Quiz':'Exam'
}
function isScheduled(t,now=today()){
 return !t.done&&['Quiz','Exam'].includes(taskType(t))&&t.due.slice(0,10)>shift(now,7)
}
function taskActions(){
 const scheduled=s.tasks.filter(t=>isScheduled(t)).length,done=s.tasks.filter(t=>t.done).length
 return '<div class="actions">'+(scheduled?btn('scheduled','Scheduled · '+scheduled,'outline'):'')+
  (s.tasks.length?btn('pickTasks','Delete tasks','link'):'')+
  (done?btn('clearDone','Delete completed tasks ('+done+')','link'):'')+'</div>'+
  (scheduled?'<small>Exams and quizzes appear here seven days before their date in IST.</small>':'')
}
function taskLabel(t){return esc(t.course+' · '+t.title)+'<small>'+esc(t.due.replace('T',' '))+' IST'+(t.done?' · Completed':isScheduled(t)?' · Scheduled':'')+'</small>'}
function scheduledDates(){
 showDialog('Scheduled exams and quizzes','<div class="stack"><p>These dates are included in calendar sync and exports now. Each appears in Tasks seven days before its date.</p>'+
 s.tasks.filter(t=>isScheduled(t)).sort((a,b)=>a.due.localeCompare(b.due)).map(t=>
 '<div class="between"><div>'+taskLabel(t)+'<small>In Tasks from '+shift(t.due.slice(0,10),-7)+'</small></div>'+btn('task:'+s.tasks.indexOf(t),'Edit','outline')+'</div>').join('')+'</div>')
}
function taskRemoval(which){
 const desk=s,original=JSON.stringify(s.tasks),tasks=s.tasks.slice()
 const current=()=>desk===s&&original===JSON.stringify(s.tasks)&&!(mode==='personal'&&conflict)
 const stale=()=>{modal.close();notify('Desk changed. Review tasks again.')}
 function confirmRows(rows){
  if(!current())return stale()
  if(!rows.length)return notify('Select at least one task.')
  showDialog('Delete '+rows.length+(rows.length===1?' task?':' tasks?'),
   '<p>These entries will also leave the subscribed calendar on its next refresh. Grades stay unchanged. This cannot be undone.</p><div class="stack">'+
   rows.map(t=>'<div>'+taskLabel(t)+'</div>').join('')+'</div>'+btn('close','Cancel','outline'),
   {label:'Confirm deletion',run:()=>{
    if(!current())return stale()
    const removed=new Set(rows)
    s.tasks=tasks.filter(t=>!removed.has(t));assignmentIndex=0;finish()
   }})
 }
 if(which==='done')return confirmRows(tasks.filter(t=>t.done))
 if(Number.isInteger(which)&&tasks[which])return confirmRows([tasks[which]])
 showDialog('Delete tasks','<p>Select the tasks to remove. You can review your selection before deleting.</p>'+
  tasks.map((t,i)=>check('drop'+i,'<span>'+taskLabel(t)+'</span>',false)).join('')+'<small role="alert" id="selectError"></small>',
  {label:'Review selection',run:d=>{
   const selected=tasks.filter((t,i)=>d['drop'+i])
   if(!selected.length){$('selectError').textContent='Select at least one task.';return}
   confirmRows(selected)
  }})
}
async function calendarSettings(op='status'){
 if(mode!=='personal'||!s||s!==db.personal||!hosted.authenticated())return
 const desk=s
 if(op==='create'&&(writing||conflict||JSON.stringify(s)!==cloudSaved))return notify('Wait for your desk to sync first.')
 if(['rotate','revoke'].includes(op)&&!confirm(op==='rotate'?'Disable the old link and create a replacement? Subscribe again with the new link.':'Stop all future refreshes for this link? Remove the calendar in Google to clear saved entries.'))return
 showDialog('Google Calendar','<p id="linkProgress">Checking subscription…</p>')
 const wait=$('linkProgress')
 const active=()=>s===desk&&s===db.personal&&modal.open&&wait.isConnected
 try{
  const info=await callSnu('calendarLink',op)
  if(!active())return
  const link=info.secret&&/^[a-f0-9]{64}$/.test(info.secret)?location.origin+'/api/calendar?feed='+info.secret:''
  const upcoming=s.tasks.filter(t=>!t.done&&taskType(t)!=='Task')
  const preview='<details><summary>Included now · '+upcoming.length+'</summary><div class="stack">'+upcoming.map(t=>'<div>'+taskLabel(t)+'</div>').join('')+'</div></details>'
  const intro=preview+'<p>Subscribe once for automatic updates to open exams, quizzes and assignments. Only the title, course and date with time are included. Your other tasks and grades stay out.</p>'+
   '<p>Anyone with the link can read these dates. Keep it private. The link stays active across semesters until revoked. Google controls the refresh time, so changes can take hours.</p>'
  const setup='<ol><li>Copy the link below. It is shown once.</li><li>In Google Calendar on desktop choose <b>Other calendars → + → From URL</b>.</li><li>Paste it, leave public sharing off and select <b>Add calendar</b>. Subscribe only once. Do not import the same dates separately.</li></ol>'+
   '<label>Private link<input id="feedURL" readonly autocomplete="off" value="'+esc(link)+'"></label><div class="actions"><button type="button" id="copyURL" class="primary">Copy link</button><a class="calendarLink" target="_blank" rel="noopener noreferrer" href="https://calendar.google.com/calendar/u/0/r/settings/addbyurl">Open Google Calendar ↗</a></div><small id="copyResult" role="status"></small>'
  showDialog('Google Calendar','<div class="stack">'+intro+
    (info.active?(link?setup:'<b>Private link enabled</b><p>If you lost the link, replace it and subscribe again. Remove the old calendar from Google first.</p>'+btn('feed:rotate','Replace link','outline'))+
     btn('feed:revoke','Revoke link','link'):'<b>'+(op==='revoke'?'Link revoked. Remove the old calendar in Google.':'Calendar sync is off')+'</b>'+btn('feed:create','Create private link','primary'))+
     '<small>Completing or deleting an entry removes it on refresh. Edits in Google do not change Semstr. Revoking a link cannot erase copies already downloaded.</small></div>')
  if(link){
   const field=$('feedURL'),status=$('copyResult')
   $('copyURL').onclick=async()=>{
    try{await navigator.clipboard.writeText(link);status.textContent='Copied. Paste into Google Calendar.'}
    catch{field.focus();field.select();status.textContent='Link selected. Copy it manually.'}
   }
   modal.addEventListener('close',()=>{field.value='';field.removeAttribute('value');if($('copyURL'))$('copyURL').onclick=null},{once:true})
  }
 }catch{if(active())showDialog('Check calendar status','<p>Could not confirm your subscription. Check its status again before replacing a link. Calendar export is available under Data & connections.</p>'+btn('feed:status','Check status','outline'))}
}
