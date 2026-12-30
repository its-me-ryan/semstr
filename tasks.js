// Keep all confirmed deadlines in the existing desk so reminders, planning,
// backups and exports include scheduled work before it appears in Tasks.
function taskType(t){
 if(['Task','Assignment','Exam','Quiz','Academic date'].includes(t.eventType))return t.eventType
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
function calendarPreview(desk){
 const dates=desk.tasks.filter(t=>!t.done&&taskType(t)!=='Task')
 const deadlines=dates.filter(t=>taskType(t)!=='Academic date')
 const other=dates.filter(t=>taskType(t)==='Academic date')
 const rows=desk.manual.filter(r=>desk.marks[r.id]!=='Cancelled').sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start))
 const list=(title,items,render)=>'<details><summary>'+title+' · '+items.length+'</summary><div class="stack">'+items.map(x=>'<div>'+render(x)+'</div>').join('')+'</div></details>'
 return list('Both links · open assignments, quizzes and exams',deadlines,taskLabel)+
  list('Timetable link only · classes',rows,r=>esc([r.code,desk.courses[r.code],r.section,r.room].filter(Boolean).join(' · '))+
   '<small>'+esc(r.date+' '+r.start+'–'+r.end)+' IST</small>')+
  list('Timetable link only · other academic dates',other,taskLabel)+
  (desk.base?'<small>Old sample classes are excluded. Add or import your own classes to include them.</small>':'')
}
async function calendarSettings(op='status'){
 if(mode!=='personal'||!s||s!==db.personal||!hosted.authenticated())return
 const desk=s
 const schedule=op.endsWith('_schedule'),replace=op.startsWith('rotate')
 if(!['status','revoke'].includes(op)&&(writing||conflict||JSON.stringify(s)!==cloudSaved))return notify('Wait for your desk to sync first.')
 if(op==='revoke'&&!confirm('Stop all future refreshes for this link? Remove the calendar in Google to clear saved entries.'))return
 if((schedule||replace)&&!confirm((replace?'Disable the old link and subscribe again with the new one? ':'Create a new link? ')+
  'Anyone with this link can read '+(schedule?'your classes, sections, rooms, times, academic dates and deadlines':'your open assignment, quiz and exam dates')+' across semesters until revoked.'))return
 showDialog('Google Calendar','<p id="linkProgress">Checking subscription…</p>')
 const wait=$('linkProgress')
 const active=()=>s===desk&&s===db.personal&&modal.open&&wait.isConnected
 try{
  const info=await callSnu('calendarLink',op)
  if(!active())return
  const link=info.secret&&/^[a-f0-9]{64}$/.test(info.secret)?location.origin+'/api/calendar?feed='+info.secret:''
  const intro='<p><b>Semstr → Google Calendar</b> · One way. Google updates this separate calendar on its own schedule. Changes may take hours. Semstr never reads your Google Calendar.</p>'+
   (info.active?'<b>Active link · '+(info.schedule?'Timetable and deadlines':'Deadlines only')+'</b>':'<b>'+(op==='revoke'?'Link revoked. Remove the old calendar in Google.':'Calendar sync is off')+'</b>')+
   calendarPreview(desk)+'<small>Anyone with the link can see the included events across semesters until you revoke it. Task reminders, grades and attendance marks stay private. To include another date, choose Academic date in Tasks.</small>'
  const action=info.active?'rotate':'create'
  const choices=(info.active?'<small>Replacing your link disables the old one. Remove the old subscription in Google and add the new link once.</small>':'')+
   btn('feed:'+action+'_schedule',(info.active?'Replace link':'Create link')+' · Timetable and deadlines','primary')+
   btn('feed:'+action,(info.active?'Replace link':'Create link')+' · Deadlines only','outline')
  const setup='<ol><li>Copy the link below. It is shown once.</li><li>In Google Calendar on desktop choose <b>Other calendars → + → From URL</b>.</li><li>Paste it, leave public sharing off and select <b>Add calendar</b>. Subscribe only once. Do not import the same dates separately.</li></ol>'+
   '<label>Private link<input id="feedURL" readonly autocomplete="off" value="'+esc(link)+'"></label><div class="actions"><button type="button" id="copyURL" class="primary">Copy link</button><a class="calendarLink" target="_blank" rel="noopener noreferrer" href="https://calendar.google.com/calendar/u/0/r/settings/addbyurl">Open Google Calendar ↗</a></div><small id="copyResult" role="status"></small>'
  showDialog('Google Calendar','<div class="stack">'+intro+
    (link?setup:choices)+(info.active?btn('feed:revoke','Revoke link','link'):'')+
    btn('upload:deadline','Import deadlines from an .ics file','link')+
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
