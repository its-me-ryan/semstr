'use strict'
const Classes=(()=>{
 const published=__OFFICIAL_DATES__,key='semstr.snu.calendar.v1'
 const index='https://snu.edu.in/home/mandatory-disclosure/academic-calendar-all/'
 const iso=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d
 const valid=t=>t&&/^(Spring|Monsoon|Summer) 20\d\d$/.test(t.name)&&/^https:\/\/snu\.edu\.in\/site\/assets\/files\/\d+\/[\w.%-]+\.pdf(?:\?.*)?$/i.test(t.url)&&iso(t.start)&&iso(t.end)&&t.start<t.end&&Array.isArray(t.events)&&t.events.every(e=>iso(e.date)&&typeof e.text==='string')
 let data=published,status='Saved SNU dates',busy,notice=''
 try{
  const prev=JSON.parse(localStorage.getItem(key))
  if(prev?.checked>=published.checked&&prev.terms?.length&&prev.terms.every(valid))data=prev
 }catch{}
 const manualValid=t=>t&&typeof t.name==='string'&&/^(Spring|Monsoon|Summer) 20\d\d$/.test(t.name)&&iso(t.start)&&iso(t.end)&&t.start<t.end&&t.start.startsWith(t.name.slice(-4))&&Array.isArray(t.events)&&t.events.length<=250&&t.events.every(e=>e&&iso(e.date)&&['closed','exam','info','start','end','halfStart','halfEnd'].includes(e.type)&&typeof e.text==='string'&&e.text.length<=155)
 const uploads=()=>Array.isArray(s?.calendarPDFs)?s.calendarPDFs.filter(manualValid):[]
 function terms(){
  const custom=uploads()
  return data.terms.filter(t=>!custom.some(x=>x.name===t.name)).concat(custom).sort((a,b)=>a.start.localeCompare(b.start))
 }
 // IST windows for Spring, Summer and Monsoon. Only a successful lookup counts.
 function semester(ms){
  const d=new Date(ms+19800000),m=d.getUTCMonth()
  return d.getUTCFullYear()+'-'+(m<5?'spring':m<7?'summer':'monsoon')
 }
 function onOpen(){
  if(data===published||semester(data.checked)!==semester(Date.now()))return sync()
 }
 const termFor=d=>terms().find(t=>t.end>=d)
 const event=d=>terms().flatMap(t=>t.events).find(e=>e.date===d)
 const dateText=d=>date(d,{month:'short',day:'numeric',year:'numeric'})
 const nowText=()=>new Date(data.checked).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})+' IST'
 const link=(url,label)=>'<a class="blue" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' ↗</a>'
 const ids=t=>t.name+'-'+t.revision
 function message(){
  const upcoming=terms().flatMap(t=>t.events).sort((a,b)=>a.date.localeCompare(b.date)).find(e=>e.date>=today()&&['closed','start','halfStart','halfEnd','end','exam'].includes(e.type))
  return notice||(!upcoming?'See published terms':short(upcoming.date)+' · '+upcoming.text)
 }
 function ribbon(){
  return '<div class="between registrar">'+btn('snuCalendar','SNU calendar','link','date')+'<small id="termNote">'+esc(message())+'</small></div>'
 }
 async function sync(){
  if(busy)return busy
  busy=(async()=>{
   try{
    const res=await fetch('/api/calendar',{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(26000)})
    if(!res.ok)throw Error()
    const next=await res.json(),fresh=next.terms.filter(valid)
    if(!Number.isFinite(next.checked)||!fresh.length)throw Error()
    if(next.checked<data.checked){status='Saved SNU dates';return}
    const previous=data.terms
    const alerts=fresh.filter(t=>!uploads().some(u=>u.name===t.name)&&!previous.some(x=>ids(x)===ids(t)))
    const merged=previous.filter(t=>!fresh.some(x=>x.name===t.name)).concat(fresh).sort((a,b)=>b.start.localeCompare(a.start)).slice(0,9)
    data={terms:merged,checked:next.checked,partial:fresh.length!==next.terms.length}
    if(data.partial)notice='Check SNU for terms awaiting verification'
    else if(alerts.length)notice='Updated · '+alerts.map(x=>x.name).join(', ')+' · Review dates'
    status=data.partial?'Some terms unavailable. Verify the saved dates with SNU.':'Checked SNU'
    try{localStorage.setItem(key,JSON.stringify(data))}catch{}
   }catch{status='Live check unavailable. Showing saved dates.'}
   const note=$('termNote')
   if(note)note.textContent=message()
  })().finally(()=>{busy=null})
  return busy
 }
 function updateUpload(term,remove=false){
  if(conflict||!manualValid(term)){notify('Reopen your desk and try again.');return}
  const next=uploads().filter(t=>t.name!==term.name)
  if(!remove)next.push(term)
  if(next.length)s.calendarPDFs=next
  else delete s.calendarPDFs
  notice=''
  finish()
  calendar(term.name)
 }
 async function previewUpload(input,selected){
  const file=input.files[0],desk=s,button=$('chooseCalendar'),note=$('uploadStatus')
  if(!file)return
  input.value=''
  if(file.size>5*1024*1024||!file.size){note.textContent='Choose a nonempty PDF up to 5 MB.';return}
  button.disabled=true
  note.textContent='Reading calendar on this device…'
  try{
   const {readCalendar}=await import('./calendar-pdf.mjs')
   const term=await readCalendar(file)
   if(!manualValid(term))throw Error('Unsupported calendar')
   if(!input.isConnected||!modal.open||desk!==s)return
   const existing=terms().find(t=>t.name===term.name)
   const rows=term.events.map(e=>'<div class="between dateLine"><strong>'+short(e.date)+'</strong><span>'+esc(e.text)+(e.type==='closed'?' · No classes':e.type==='exam'?' · Exam':'')+'</span></div>').join('')
   showDialog('Review calendar PDF','<div class="between"><button class="outline" type="button" id="backUpload">Back</button><strong>'+esc(term.name)+'</strong></div>'+
    '<div class="notice"><strong>'+dateText(term.start)+' – '+dateText(term.end)+'</strong><br>'+term.events.length+' calendar entries · '+term.events.filter(e=>e.type==='closed').length+' closures</div>'+
    '<small>Check the dates against your PDF. '+(existing?'These dates will take priority over the current calendar for this term. ':'')+'Only the extracted calendar entries are saved to this desk. Existing classes and attendance stay unchanged.</small>'+
    '<details><summary>Review all dates</summary>'+rows+'</details><small id="pdfIssue" role="alert"></small>',{label:'Use these dates',run:()=>{
     if(desk!==s||conflict){$('pdfIssue').textContent='Your desk changed. Reopen the calendar and try again.';return}
     updateUpload(term)
    }})
   $('backUpload').onclick=()=>calendar(selected)
  }catch{note.textContent='Could not read this calendar. Choose the original one-page SNU academic calendar PDF with selectable text, or use Refresh dates. No dates changed.'}
  finally{button.disabled=false}
 }

 function calendar(selected){
  notice='';const list=terms(),t=list.find(a=>a.name===selected)||termFor(today())||list.at(-1)
  const manual=uploads().includes(t)
  const hasSource=data.terms.some(x=>x.name===t.name)
  const hits=sessions().filter(r=>r.date>=today()&&!s.marks[r.id]&&t.events.some(e=>e.date===r.date&&e.type==='closed'))
  showDialog('SNU academic calendar','<div class="stack"><div class="between">'+link(index,'All SNU calendars')+'<button id="refreshTerms" type="button" class="outline">Refresh dates</button></div>'+
   '<div class="stack"><button class="outline" type="button" id="chooseCalendar">Upload calendar PDF</button><input type="file" id="calendarFile" aria-label="SNU calendar PDF" accept=".pdf,application/pdf" style="display:none" hidden><small id="uploadStatus" role="status">One-page SNU academic calendar · Up to 5 MB · Read on this device</small></div>'+
   '<small id="termState" role="status">'+esc(status+' · '+nowText())+'</small>'+pick('term','Teaching term',list.map(a=>a.name),t.name)+
   '<div class="notice"><strong>'+dateText(t.start)+' – '+dateText(t.end)+'</strong><br>'+(manual?'Using your PDF · '+(hasSource?'Overrides registrar dates':'Only on this desk'):link(t.url,'Registrar PDF'))+'</div>'+
   (manual?'<button class="outline" id="removeCalendar">'+(hasSource?'Use registrar dates':'Remove uploaded dates')+'</button>':'')+
   (hits.length?'<button class="outline" id="reviewClosed">Review '+hits.length+' classes on closure dates</button>':'')+
   '<small>Holidays and no-class days are marked. Restricted holidays stay on the timetable. Check individual exam schedules and make-up classes with your department.</small>'+
   t.events.map(e=>'<div class="between dateLine"><strong>'+short(e.date)+'</strong><span>'+esc(e.text)+(e.type==='closed'?' · No classes':'')+'</span></div>').join('')+'</div>')
  modal.querySelector('[name="term"]').onchange=e=>calendar(e.target.value)
  const file=$('calendarFile')
  $('chooseCalendar').onclick=()=>file.click()
  file.onchange=()=>previewUpload(file,t.name)
  if(manual)$('removeCalendar').onclick=()=>{
   showDialog(hasSource?'Restore registrar dates?':'Remove uploaded dates?','<p>This removes the uploaded dates for '+esc(t.name)+' from this desk. Saved classes and attendance stay as they are.</p><button type="button" class="outline" id="keepCalendar">Keep my PDF dates</button>',{label:hasSource?'Restore registrar dates':'Remove dates',run:()=>updateUpload(t,true)})
   $('keepCalendar').onclick=()=>calendar(t.name)
  }
  $('refreshTerms').onclick=async e=>{
   const button=e.currentTarget;button.disabled=true;$('termState').textContent='Checking SNU…'
   await sync();if(button.isConnected&&modal.open)calendar(t.name)
  }
  if(hits.length)$('reviewClosed').onclick=()=>{
   const current=s,raw=JSON.stringify(s)
   showDialog('Review closure dates','<small>Only checked meetings will be marked Cancelled. This updates attendance forecasts and reminders. Existing marks are protected.</small>'+
    hits.map((r,i)=>check('r'+i,esc([r.code,r.section,r.date,r.start,event(r.date)?.text].join(' · ')),false)).join('')+'<small id="closedNote"></small>',{label:'Cancel selected classes',run:x=>{
     const rows=hits.filter((_,i)=>x['r'+i])
     if(current!==s||raw!==JSON.stringify(s)||conflict||!rows.length||rows.some(r=>event(r.date)?.type!=='closed')){$('closedNote').textContent='Select current meetings or reopen the calendar to review changes.';return}
     rows.forEach(r=>s.marks[r.id]='Cancelled');finish()
    }})
  }
 }
 const weekday=d=>new Date(d+'T12:00Z').getUTCDay()
 const weekdays=['Sun','Mon','Tue','Wed','Thu','Fri','Sat']
 function dates(x){
  if(!iso(x.from)||!iso(x.until)||x.until<x.from||Date.parse(x.until)-Date.parse(x.from)>182*86400000)throw Error('Choose an end date within 26 weeks of the first date.')
  const days=[]
  for(let d=x.from;d<=x.until;d=shift(d,1))if(x.repeat==='Once'||x.days.includes(weekday(d)))days.push(d)
  if(!days.length)throw Error('Choose a weekday inside your date range.')
  return days
 }
 function plan(x,known,marks){
  if(!goodTime(x.start)||!goodTime(x.end)||x.end<=x.start)throw Error('Choose an end time after the start time.')
  const batch=DailySams.component(x.section)||x.section
  const other=known.find(r=>r.code===x.code&&r.type===x.type&&(DailySams.component(r.section)||r.section)!==batch)
  if(other)throw Error('Your '+x.code+' '+x.type.toLowerCase()+' batch is '+other.section+'. Check the batch before adding dates.')
  return dates(x).map(d=>{
   const row={code:x.code,type:x.type,room:x.room,section:x.section,start:x.start,end:x.end,date:d,id:[x.code,x.section,d,x.start].join('-')}
   if(!validRow(row))throw Error('Check course code, batch and times.')
   const clash=known.find(o=>o.id===row.id||o.date===d&&o.start<row.end&&row.start<o.end&&marks[o.id]!=='Cancelled')
   const note=event(d)
   return {row,clash,note,include:!clash&&!['closed','exam'].includes(note?.type)}
  })
 }
 function range(t,part){
  return {from:part==='Second half'?t.events.find(e=>e.type==='halfStart')?.date||t.start:t.start,
    until:part==='First half'?t.events.find(e=>e.type==='halfEnd')?.date||t.end:t.end}
 }
 const button=(id,label,cls='outline')=>'<button type="button" class="'+cls+'" id="'+id+'">'+esc(label)+'</button>'
 const normalize=code=>code.trim().toUpperCase().replace(/^([A-Z]{2,6}) +(\d{3,5})$/,'$1$2')
 function open(elective=false,prev){
  const d=page==='Timetable'?day:today(),list=terms(),term=termFor(d),x=prev||{category:elective?'UWE':'Regular',type:'Lecture',section:'LEC1',code:'',name:'',room:'',repeat:elective?'Weekly':'Once',from:elective&&term?term.start:d,until:term?.end||shift(d,42),start:'09:00',end:'10:00',term:term?.name||'Custom dates',part:'Full term'}
  const options=courseKeys().map(code=>'<option value="'+esc(code)+'">'+esc(s.courses[code])+'</option>').join('')
  const pill=(n,v,active)=>'<label><input type="radio" name="'+n+'" value="'+v+'" '+(active===v?'checked':'')+'><span>'+v+'</span></label>'
  const init=x.days||[]
  showDialog('Add class','<div class="classPanel stack">'+
   '<div class="choices" role="group" aria-label="Course type">'+['Regular','UWE','CCC'].map(v=>pill('category',v,x.category)).join('')+'</div><small id="categoryNote"></small>'+
   '<div class="fields"><label>Course code<input name="code" list="codes" maxlength="15" required value="'+esc(x.code)+'" placeholder="e.g. ENG1234" autocomplete="off"><datalist id="codes">'+options+'</datalist></label>'+
   input('name','Course name',x.name,'text','required maxlength="70" placeholder="e.g. Creative writing"')+
   pick('type','Component',['Lecture','Tutorial','Practical'],x.type)+input('section','Batch',x.section,'text','required maxlength="24" placeholder="e.g. LEC2"')+
   input('start','Starts · IST',x.start,'time','required')+input('end','Ends · IST',x.end,'time','required')+'</div>'+
   '<div class="choices" aria-label="Repeat">'+['Once','Weekly'].map(v=>pill('repeat',v,x.repeat)).join('')+'</div>'+
   '<div class="stack" id="repeatOptions">'+pick('term','Use SNU dates',['Custom dates',...list.map(t=>t.name)],x.term)+
   '<div id="parts">'+pick('part','Teaching period',['Full term','First half','Second half'],x.part)+'</div>'+
   '<strong>Class days</strong><div class="choices days" role="group" aria-label="Class days">'+[1,2,3,4,5,6,0].map(i=>'<label><input type="checkbox" name="weekday" value="'+i+'" '+(init.includes(i)?'checked':'')+'><span>'+weekdays[i]+'</span></label>').join('')+'</div></div>'+
   '<div class="fields"><label><span id="dateLabel">Class date</span><input type="date" name="from" min="2000-01-01" max="2099-12-31" required value="'+x.from+'"></label>'+
   '<label id="endLabel">Through<input type="date" name="until" min="2000-01-01" max="2099-12-31" required value="'+x.until+'"></label></div>'+
   input('room','Room (optional)',x.room,'text','maxlength="40" placeholder="Building or room"')+
   '<small id="repeatHint" aria-live="polite"></small><small id="classIssue" role="alert" class="warning"></small></div>',
   {label:'Review dates',run:()=>{
    try{
     const entry=values()
     if(!/^[A-Z0-9][A-Z0-9 ]{0,14}$/.test(entry.code)||!entry.name||!entry.section)throw Error('Enter a valid course code, name and batch.')
     const prefix=DailySams.component(entry.section)
     if(prefix&&prefix[0]!==entry.type[0])throw Error('Match the batch to the component, for example LEC2 for a lecture.')
     const choices=plan(entry,sessions(),s.marks)
     review(entry,choices)
    }catch(e){$('classIssue').textContent=e.message}
   }})
  const form=modal.querySelector('form'),f=form.elements
  function values(){
   const obj=Object.fromEntries(new FormData(form))
   obj.code=normalize(obj.code);obj.section=obj.section.trim().toUpperCase();obj.name=obj.name.trim();obj.room=obj.room.trim()
   obj.days=[...form.querySelectorAll('[name="weekday"]:checked')].map(v=>+v.value)
   if(obj.repeat==='Once'){obj.until=obj.from;obj.term=f.term.value;obj.part=f.part.value}
   return obj
  }
  function refresh(){
   const weekly=f.repeat.value==='Weekly',term=list.find(t=>t.name===f.term.value)
   $('repeatOptions').hidden=$('endLabel').hidden=f.until.disabled=!weekly
   $('parts').hidden=!term?.events.some(e=>e.type==='halfStart')||!term?.events.some(e=>e.type==='halfEnd')
   $('dateLabel').textContent=weekly?'From':'Class date'
   $('categoryNote').textContent={Regular:'Your main courses',UWE:'University-wide elective',CCC:'Common core curriculum · choose the correct half for short courses'}[f.category.value]
   $('classIssue').textContent=''
   try{
    const obj=values(),ds=dates(obj)
    $('repeatHint').textContent=ds.length+' possible meeting'+(ds.length===1?'':'s')+' · '+short(ds[0])+(ds.length>1?' – '+short(ds.at(-1)):'')+'. Review closures and clashes next.'
   }catch(e){$('repeatHint').textContent=e.message}
  }
  function applyRange(){
   const t=list.find(a=>a.name===f.term.value)
   if(t){
    const r=range(t,f.part.value)
    f.from.value=r.from;f.until.value=r.until
   }
  }
  function batch(){
   const r=sessions().find(r=>r.code===normalize(f.code.value)&&r.type===f.type.value)
   f.section.value=r?.section||({Lecture:'LEC1',Tutorial:'TUT1',Practical:'PRAC1'})[f.type.value]
  }
  let suggested=''
  function fillCourse(){
   const code=normalize(f.code.value)
   if(s.courses[code]){f.name.value=suggested=s.courses[code];f.category.value=s.electives?.[code]||'Regular';batch()}
   else if(suggested&&f.name.value===suggested){f.name.value='';suggested=''}
  }
  f.code.oninput=fillCourse
  form.onchange=e=>{
   const name=e.target.name
   if(name==='type')batch()
   if(name==='term'){f.part.value='Full term';applyRange()}
   if(name==='part')applyRange()
   if(name==='repeat'&&f.repeat.value==='Weekly')applyRange()
   if(name==='repeat'&&f.repeat.value==='Once')f.from.value=d
   if(['from','until'].includes(name)&&f.repeat.value==='Weekly')f.term.value='Custom dates'
   refresh()
  }
  form.oninput=refresh;refresh()
 }
 function review(x,choices){
  const current=s,source=data
  const chosen=choices.filter(i=>i.include).length
  const cls=choices.filter(i=>i.clash).length
  const existing=Object.hasOwn(s.courses,x.code)
  showDialog('Review classes','<div class="stack">'+button('backEditor','← Edit details','link')+
   '<strong>'+esc([x.category,x.code,x.name].join(' · '))+'</strong><small>'+esc([x.section,x.start+'–'+x.end+' IST',x.room].filter(Boolean).join(' · '))+'</small>'+
   (existing&&(s.courses[x.code]!==x.name||(s.electives?.[x.code]||'Regular')!==x.category)?'<p class="warning">The new name and category apply to every batch of this course.</p>':'')+
   '<p class="notice" id="classCount"></p><small>Exam and closure dates start unchecked. Overlapping classes are blocked. Check your batch and dates against ERP.</small>'+
   choices.map(({row:r,clash,note,include},i)=>'<label class="row dateLine"><input name="pick'+i+'" type="checkbox" '+(clash?'disabled':include?'checked':'')+'><span>'+date(r.date,{weekday:'short',day:'numeric',month:'short',year:'numeric'})+
     (clash?'<small class="warning"> · Clashes with '+esc(clash.code+' '+clash.start)+'</small>':note?'<small> · '+esc(note.text)+'</small>':'')+'</span></label>').join('')+
   '<small id="reviewProblem" role="alert" class="warning"></small></div>',{label:'Add to timetable',run:fields=>{
    const rows=choices.filter((c,i)=>!c.clash&&fields['pick'+i]).map(c=>c.row)
    if(!rows.length||current!==s||data!==source&&JSON.stringify(source.terms.map(ids).sort())!==JSON.stringify(data.terms.map(ids).sort())){$('reviewProblem').textContent='Check your dates again before saving.';return}
    const error=applyTimetable(rows,{[x.code]:x.name})
    if(error){$('reviewProblem').textContent=error;return}
    s.courses[x.code]=x.name
    if(x.category==='Regular'){if(s.electives)delete s.electives[x.code]}
    else (s.electives??={})[x.code]=x.category
    go('Timetable')
    notify(rows.length+' meeting'+(rows.length===1?'':'s')+' added')
    if(x.category!=='Regular')electiveCalendar(x.code)
   }})
  const form=modal.querySelector('form')
  function count(n){
   $('classCount').textContent=n+' of '+choices.length+' selected'+(cls?' · '+cls+' time conflicts':'')
   const submit=form.querySelector('button.primary')
   submit.disabled=!n;submit.textContent=n?'Add '+n+' meeting'+(n===1?'':'s'):'Choose dates'
  }
  count(chosen)
  form.onchange=()=>count(form.querySelectorAll('input:checked:not(:disabled)').length)
  $('backEditor').onclick=()=>open(false,x)
 }
 if(typeof fetch==='function'&&typeof document!=='undefined'){
  document.addEventListener('DOMContentLoaded',onOpen,{once:true})
 }
 return {examDays:()=>terms().flatMap(t=>t.events.filter(e=>e.type==="exam").map(e=>e.date)),open,sync,onOpen,dates,plan,range,event,ribbon,calendar,termFor}
})()

