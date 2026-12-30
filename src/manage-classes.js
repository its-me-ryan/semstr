// One review for both desks. Use row references so filtering never shifts a selection.
function classChanges(desk,rows,selected,clear){
 const chosen=new Set(selected)
 const keep=rows.filter(r=>!chosen.has(r))
 const next={...desk,marks:{...desk.marks}}
 for(const r of selected){
  if(clear&&!['Present','Absent'].includes(next.marks[r.id]))continue
  if(!keep.some(k=>k.id===r.id))delete next.marks[r.id]
 }
 if(clear)return next
 next.manual=desk.manual.filter(r=>!chosen.has(r))
 next.courses={...desk.courses}
 if(desk.electives)next.electives={...desk.electives}
 for(const code of new Set(selected.map(r=>r.code))){
  if(keep.some(k=>k.code===code))continue
  delete next.courses[code]
  if(next.electives)delete next.electives[code]
 }
 if(desk.base){
  const samples=keep.filter(r=>!desk.manual.includes(r))
  next.sections=[...new Set(samples.map(r=>r.code+'.'+r.section))]
  next.base=!!samples.length
  const ids=new Set(samples.map(r=>r.id))
  next.hiddenSamples=draft.filter(r=>next.sections.includes(r.code+'.'+r.section)&&!ids.has(r.id)).map(r=>r.id)
 }
 return next
}
function manageClasses(){
 const desk=s,before=JSON.stringify(s),rows=sessions()
 if(!rows.length)return notify('No scheduled classes.')
 const marked=r=>['Present','Absent'].includes(desk.marks[r.id])
 const button=(id,text,cls='outline')=>'<button type="button" id="'+id+'" class="'+cls+'">'+text+'</button>'
 const label=r=>esc([r.code,r.section,r.type,desk.manual.includes(r)?'':'Sample'].filter(Boolean).join(' · '))+
  '<small>'+esc(r.date+' · '+r.start+'–'+r.end+' · '+(desk.marks[r.id]||'Unmarked'))+'</small>'
 const field=(name,title,key)=>'<label>'+title+'<select id="'+name+'"><option value="">All</option>'+
  [...new Set(rows.map(r=>r[key]))].sort().map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join('')+'</select></label>'
 let visible=[],chosen=new Set(),state={}
 function editor(){
  showDialog('Manage classes','<div class="stack"><small>Filter by course, batch or dates. Changing a filter clears the selection.</small>'+
   '<div class="fields">'+field('mcCourse','Course','code')+field('mcBatch','Batch','section')+
   '<label>From<input id="mcStart" type="date"></label><label>Through<input id="mcEnd" type="date"></label></div>'+
   '<div class="actions">'+button('mcAll','Select all matches')+button('mcNone','Deselect','link')+'</div>'+
   '<div id="mcList" class="mcList"></div><strong id="mcCount" role="status"></strong>'+
   '<div class="actions">'+button('mcRemove','Remove classes')+button('mcClear','Clear attendance')+'</div>'+
   '<small>Clear attendance resets Present and Absent only. Removing classes also removes their marks.</small>'+
   button('mcReset','Remove entire timetable','link')+'</div>')
  const ids=['mcCourse','mcBatch','mcStart','mcEnd']
  function count(){
   const n=[...chosen].filter(marked).length
   $('mcCount').textContent=chosen.size+' of '+visible.length+' selected · '+n+' attendance marks'
   $('mcRemove').disabled=!chosen.size
   $('mcClear').disabled=!n
   $('mcAll').disabled=!visible.length
  }
  function draw(){
   const {mcCourse:c,mcBatch:b,mcStart:a,mcEnd:z}=state
   visible=rows.filter(r=>(!c||r.code===c)&&(!b||r.section===b)&&(!a||r.date>=a)&&(!z||r.date<=z))
   $('mcList').innerHTML=visible.map((r,i)=>'<label class="row dateLine"><input type="checkbox" value="'+i+'" '+(chosen.has(r)?'checked':'')+'><span>'+label(r)+'</span></label>').join('')||'No matching classes.'
   count()
  }
  for(const id of ids){
   $(id).value=state[id]||''
   $(id).onchange=()=>{state[id]=$(id).value;chosen.clear();draw()}
  }
  $('mcList').onchange=e=>{chosen[e.target.checked?'add':'delete'](visible[+e.target.value]);count()}
  $('mcAll').onclick=()=>{chosen=new Set(visible);draw()}
  $('mcNone').onclick=()=>{chosen.clear();draw()}
  $('mcRemove').onclick=()=>review([...chosen],false)
  $('mcClear').onclick=()=>review([...chosen].filter(marked),true)
  $('mcReset').onclick=()=>review(rows,false)
  draw()
 }
 function review(items,clear){
  if(!items.length)return
  const all=!clear&&items.length===rows.length
  const title=clear?'Clear attendance':all?'Remove entire timetable':'Remove selected classes'
  const n=items.filter(r=>desk.marks[r.id]).length
  showDialog(title+'?', '<div class="stack">'+button('mcBack','← Back to selection','link')+
   '<strong>'+items.length+' classes · '+n+' marks or cancellations</strong>'+
   '<p>'+(clear?'Classes remain scheduled. Selected attendance returns to unmarked. Cancellations stay unchanged.':
   'These classes and their marks will be removed from Semstr. Courses without classes disappear from Grades and Attendance. Saved grades return if you add the same course code again. Subscribed timetables update on refresh.')+'</p>'+
   '<small>Your semester, tasks and GPA history stay intact. This does not edit ERP or SAMS.</small>'+
   '<div class="mcList">'+items.map(r=>'<div>'+label(r)+'</div>').join('')+'</div>'+
   button('mcBackup','Download backup')+'<small id="mcNote" role="alert">Save a backup first if you might need to restore these records.</small>'+
   button('mcConfirm',title,'primary')+'</div>')
  $('mcBack').onclick=editor
  $('mcBackup').onclick=()=>{if(s===desk)backup()}
  $('mcConfirm').onclick=()=>{
   if(s!==desk||JSON.stringify(s)!==before||writing||conflict){
    $('mcNote').textContent='Desk changed or sync pending. Finish syncing and reopen Manage classes.'
    return
   }
   const next=classChanges(desk,rows,items,clear)
   try{validateDesk(next)}catch{$('mcNote').textContent='Could not validate this change. Your desk is unchanged.';return}
   Object.assign(s,next)
   finish()
  }
 }
 editor()
}
