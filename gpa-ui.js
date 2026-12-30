'use strict';
const Semester=(()=>{
 const T=TermGPA;
 const button=(id,label,cls='outline')=>'<button type="button" class="'+cls+'" id="'+id+'">'+label+'</button>';
 function breakdown(r){
  if(!r.subjects?.length)return '<small>GPA only · Edit to add subjects or import the term screenshot again.</small>';
  const rows=r.subjects.map(x=>'<div class="between"><div style="min-width:0;overflow-wrap:anywhere"><strong>'+esc(x.code)+'</strong>'+(x.title?'<small>'+esc(x.title)+'</small>':'')+
    '<small>'+x.credits+' credit'+(x.credits===1?'':'s')+'</small></div><strong>'+esc(x.grade)+'</strong></div>').join('');
  return '<details class="advanced"><summary>View grades · '+r.subjects.length+' subject'+(r.subjects.length===1?'':'s')+'</summary><div class="stack">'+rows+'</div></details>'
 }
 const list=d=>(d.termGPAs||[]).map((r,i)=>'<section class="stack"><div class="between"><span>'+esc(r.name)+'<small>'+r.credits+' credits · GPA '+r.gpa.toFixed(3)+'</small></span>'+btn('termEdit:'+i,'Edit','link','edit','Edit '+r.name)+'</div>'+breakdown(r)+'</section>').join('');
 function subjectRow(x={}){
  return '<section class="stack scoreline" data-subject>'+
   '<div class="fields">'+input('courseCode','Course code',x.code||'','text','required maxlength="16" placeholder="ABC1001"')+
   input('courseTitle','Subject name',x.title||'','text','maxlength="140" placeholder="Optional"')+'</div>'+
   '<div class="fields">'+num('courseCredits','Credits',x.credits??'',0,200,.01,true)+
   pick('courseLetter','Grade',['Choose',...T.grades],x.grade||'Choose')+'</div>'+
   '<button type="button" class="link" data-drop-subject>Remove subject</button></section>'
 }
 function subjectFields(r,ocr){
  const rows=r.subjects||[];
  return '<details class="advanced" id="termSubjects" '+(ocr||rows.length?'open':'')+'><summary>Subject grades</summary><div class="stack">'+
   '<small>Check course codes, credits and letters against ERP, especially + signs. Confirmed rows are saved with this semester on your desk. The reported GPA determines your CGPA.</small>'+
   '<div class="stack" id="subjectRows">'+rows.map(subjectRow).join('')+'</div>'+button('addSubject','Add subject','outline')+
   '</div></details><small id="subjectSummary" role="status"></small>'
 }
 function readRows(){
  return [...$('subjectRows').querySelectorAll('[data-subject]')].map(row=>{
   const val=name=>row.querySelector('[name="'+name+'"]').value;
   return {code:val('courseCode'),title:val('courseTitle'),credits:val('courseCredits'),grade:val('courseLetter')}
  })
 }
 function bindSubjects(){
  const rows=$('subjectRows'),form=modal.querySelector('form');
  const refresh=()=>{
   const data=readRows(),total=+data.reduce((n,r)=>n+(Number(r.credits)||0),0).toFixed(2);
   const mismatch=total!==Number(form.elements.units.value);
   $('subjectSummary').textContent=!data.length?'Saving a GPA summary only. Add subjects above to keep individual grades.':
    data.length+' subject'+(data.length===1?'':'s')+' · '+total+' credits'+(mismatch?' · Different from graded credits. Check for missing or excluded subjects.':'')
  };
  $('addSubject').onclick=()=>{
   if(readRows().length>=80){$('termError').textContent='Up to 80 subjects can be saved per semester.';return}
   rows.insertAdjacentHTML('beforeend',subjectRow());refresh();rows.lastElementChild.querySelector('input').focus()
  };
  rows.onclick=e=>{
   const b=e.target.closest('[data-drop-subject]');if(!b)return;
   b.closest('[data-subject]').remove();refresh()
  };
  form.addEventListener('input',refresh);refresh()
 }
 function overview(real){
  const r=s.currentGPA,tot=T.tally(s,real);
  const summary=r?'<div class="between"><div><small>Reported term GPA · '+esc(r.name)+'</small><b class="metric">'+r.gpa.toFixed(3)+'</b><small>'+r.credits+' graded credits</small></div>'+btn('termEdit:-2','Edit reported GPA','link')+'</div>'+breakdown(r):'';
  const discrepancy=r&&real.units&&Math.abs(real.points/real.units-r.gpa)>=.0005;
  return '<div class="stack">'+summary+(discrepancy?'<small class="notice">The course estimate differs from your reported GPA. The reported value is used for this term.</small>':'')+
    '<div class="between"><div><b>Estimated CGPA · '+tot.value+'</b><small>'+tot.credits+' graded credits · Verify credits and retakes in ERP.</small></div>'+btn('prior','Prior results','outline')+'</div>'+
    ((s.termGPAs||[]).length?'<details class="advanced"><summary>Previous semesters · '+s.termGPAs.length+'</summary>'+list(s)+'</details>':'')+
    (s.prior?.credits?'<small>Earlier CGPA · '+s.prior.points.toFixed(3)+' over '+s.prior.credits+' credits</small>':'')+
    '<div class="actions">'+btn('termAdd','Enter term GPA','link')+btn('newSemester','Start new semester','link')+'</div></div>'
 }
 function edit(r={},index=-1,source='manual'){
  const ocr=source==='image',incomplete=r.incomplete,desk=s;
  let updating=false;
  if(ocr&&r.name){
   const matches=t=>t&&T.key(t.name)===T.key(r.name);
   const found=matches(s.currentGPA)?-2:(s.termGPAs||[]).findIndex(matches);
   if(found!==-1){
    index=found;updating=true;
    r=T.merge(found===-2?s.currentGPA:s.termGPAs[index],r)
   }
  }
  const isNew=index===-1,hasCurrent=!!s.currentGPA;
  const data=r.gpa==null?'':(+r.gpa).toFixed(3);
  showDialog(ocr?'Check the screenshot':'Term GPA',
   (ocr?'<small>'+(data?'Check the detected values against ERP before saving.':'No single GPA was clear. Enter the value printed by ERP or try a closer crop.')+'</small>':'')+
   (updating?'<small class="notice">This semester is already saved. Your recorded GPA, credits and existing grades are kept. Review new subjects and edit any corrections below.</small>':'')+
   (incomplete?'<small class="notice">Some rows could not be read. Check the list against ERP and add missing subjects.</small>':'')+
   (isNew&&!hasCurrent?pick('scope','Apply to',['Current semester','Previous semester'],(s.termName&&r.name?T.key(r.name)!==T.key(s.termName):ocr)?'Previous semester':'Current semester'):'<small>'+(index===-2?'Current semester':'Previous semester')+'</small>')+
   input('term','Semester',r.name??(hasCurrent?'':s.termName||''),'text','required maxlength="48" placeholder="e.g. Spring 2027"')+
   '<div class="fields">'+num('gpa','Reported term GPA',data,0,10,.001,true)+num('units','Graded credits',r.credits??'',.01,200,.01,true)+'</div>'+
   '<small>Use the credits ERP counts toward GPA. Confirm any failed or repeated course. Skip terms already included in your previous CGPA.</small>'+
   subjectFields(r,ocr)+
   (ocr?button('readAgain','Choose another screenshot','link'):'')+
   (isNew||updating?'':button('eraseGpa','Remove this GPA','link'))+
   '<p class="warning" id="termError" role="alert"></p>',{label:'Confirm GPA',run:d=>{
    try{
     const where=index===-2||isNew&&!hasCurrent&&d.scope==='Current semester'?'current':'prior';
     if(s!==desk)throw Error('Your desk changed. Reopen Grades before saving.');
     const result=T.withSubjects({name:d.term.trim(),gpa:+d.gpa,credits:+d.units},readRows());
     if(updating&&T.key(result.name)!==T.key(r.name))throw Error('This scan matched a saved term. Choose another screenshot to add a different term.');
     if(r.subjects?.length&&!result.subjects&&!confirm('Remove all subject details and keep only the GPA summary?'))return;
     const next=T.put(s,result,where,index);
     Object.assign(s,next);page='Grades';finish()
    }catch(e){$('termError').textContent=e.message}
   }});
  bindSubjects();
  if(ocr)$('readAgain').onclick=scan;
  if(!isNew&&!updating)$('eraseGpa').onclick=()=>{
   if(!confirm('Remove this GPA entry and its saved subject grades? Your active timetable stays unchanged.'))return;
   if(index===-2)delete s.currentGPA;else s.termGPAs.splice(index,1);
   finish()
  }
 }
 function scan(){
  showDialog('Read GPA screenshot','<p>Choose an ERP Student term information screenshot. Include the semester, all subject rows and the GPA line. Choose Previous semester for past results. You can check or edit each row before saving.</p><label>Screenshot<input name="image" type="file" accept="image/png,image/jpeg,image/webp" required></label><small>Reading happens on your device. The image is never uploaded. The first use downloads the text reader.</small><p role="status" id="gpaStatus"></p>'+button('gpaManual','Enter manually','link'),{label:'Read screenshot',run:async d=>{
    const status=$('gpaStatus'),submit=modal.querySelector('form button.primary'),desk=s;
    if(submit.disabled)return;
    submit.disabled=true;status.textContent='Loading the local reader…';
    try{
     const {readImage}=await import('./ocr/read.mjs');
     const result=await readImage(d.image,status);
     if(status.isConnected&&modal.open&&desk===s&&result)edit(result,-1,'image')
    }catch(e){
     status.textContent=/^(Choose a PNG|Crop the screenshot)/.test(e.message)?e.message:'Could not read this image. Try a clearer crop or enter the GPA manually.';
     submit.disabled=false
    }
  }});
  $('gpaManual').onclick=()=>edit()
 }
 function begin(){
  const desk=s,kind=mode,snapshot=JSON.stringify(desk),rev=cloudRev;
  const count=Object.keys(desk.courses).length;
  const raw=JSON.stringify({format:'semstr-1',desk},null,2);
  const ready=()=>s===desk&&mode===kind&&JSON.stringify(s)===snapshot&&(kind==='demo'||!conflict&&!writing&&cloudRev===rev&&cloudSaved===snapshot);
  if(!ready()||new Blob([raw]).size>1000000){
   showDialog('Check your backup','<p>Wait for Synced and resolve any pending changes first. If your desk is too large to restore, keep a backup and reduce its size before switching.</p>'+btn('transfer','Data & connections','outline'));return
  }
  const result=desk.currentGPA;
  const gs=courseKeys().map(getGrade),real=average(gs);
  const complete=gs.length&&gs.every(r=>r.grade!=='Pending'&&r.credits>0);
  showDialog('Start new semester',
   '<p>'+(kind==='demo'?'Demo only. ':'')+'Download a full backup before clearing '+count+' courses, '+sessions().length+' classes, '+Object.keys(desk.marks).length+' attendance marks and '+desk.tasks.length+' tasks. Confirmed subject grades saved with a term GPA carry forward. Other course details, assessments and projections stay in the backup.</p>'+
   '<small>Your prior GPA results, name, default attendance target and layout carry forward. Restore a downloaded file under Data & connections.</small>'+
   (result?'<div class="notice">Carrying forward '+esc(result.name)+' · '+result.gpa.toFixed(3)+' GPA · '+result.credits+' credits</div>':
    '<div class="stack"><strong>Finishing semester</strong>'+
    (real.units?'<small>Course estimate · '+(real.points/real.units).toFixed(3)+' over '+real.units+' graded credits. Check your official result.</small>':'')+
    input('closing','Semester name',desk.termName||'','text','maxlength="48" placeholder="e.g. Monsoon 2026"')+
    '<div class="fields">'+num('points','Term GPA',complete?(real.points/real.units).toFixed(3):'',0,10,.001)+num('units','Graded credits',complete?real.units:'',.01,200,.01)+'</div>'+
    check('pending','Results pending · carry only earlier GPAs for now',false)+'</div>')+
   input('newName','New semester','','text','required maxlength="48" placeholder="e.g. Spring 2027"')+
   button('downloadTerm','Download full backup')+
   '<div id="termConfirm" hidden>'+check('confirmBackup','I saved the backup and verified the GPA details. Clear this semester from my desk.',false)+'</div>'+
   '<p id="rollError" role="alert" class="warning"></p>',{label:'Clear and start new semester',run:async d=>{
    const error=$('rollError');
    if(submit.disabled)return;
    try{
     if(!downloaded||!d.confirmBackup)throw Error('Download and confirm your backup first.');
     if(!ready())throw Error('Your desk changed. Close this window and download a fresh backup.');
     let end=result;
     if(!end&&!d.pending){
      if(!d.points||!d.units||!d.closing?.trim())throw Error('Confirm your term name, GPA and graded credits, or choose results pending.');
      end={name:d.closing.trim(),credits:+d.units,gpa:+d.points}
     }
     validateDesk(JSON.parse(raw).desk);
     const next=validateDesk(T.rollover(desk,d.newName,end));
     const json=JSON.stringify(next);
     if(kind==='personal'){
      submit.disabled=true;for(const field of modal.querySelectorAll('form input,form button'))field.disabled=true;modal.oncancel=e=>e.preventDefault();modal.querySelector('[data-action="close"]').disabled=true;
      writing=true;updateCloud('Saving…');
      try{
       const saved=await callSnu('writeDesk',json,rev);
       if(saved.conflict||!saved.rev){conflict=true;updateCloud('Conflict · Data & connections');throw Error('Cloud copy changed. Check the latest desk before switching.')}
       cloudSaved=json;cloudRev=saved.rev;updateCloud('Synced')
      }catch(e){
       if(!conflict){updateCloud('Check cloud copy');throw Error('Could not confirm the cloud save. Keep your backup and check the cloud copy.')}
       throw e
      }finally{writing=false;for(const field of modal.querySelectorAll('form input,form button'))field.disabled=false;modal.oncancel=null;modal.querySelector('[data-action="close"]').disabled=false}
     }
     if(kind==='personal'&&typeof Connect!=='undefined')await Connect.reset().catch(()=>{});
     if(kind==='personal'&&typeof signalDeskSaved==='function')signalDeskSaved();
     s=db[kind]=next;day=today();assignmentIndex=0;page='Timetable';modal.close();render();notify('Started '+next.termName)
    }catch(e){error.textContent=e.message;submit.disabled=false}
   }});
  let downloaded=false;
  const submit=modal.querySelector('form button.primary'),confirmBox=$('termConfirm').querySelector('input');
  submit.disabled=true;
  $('downloadTerm').onclick=()=>{
   if(!ready()){ $('rollError').textContent='Your desk changed. Reopen this window.';return }
   saveFile('Semstr-'+kind+'-'+today()+'-backup.json',raw,'application/json');
   downloaded=true;$('termConfirm').hidden=false
  };
  confirmBox.onchange=()=>{submit.disabled=!confirmBox.checked};
  const form=modal.querySelector('form');
  form.addEventListener('input',e=>{if(e.target!==confirmBox){confirmBox.checked=false;submit.disabled=true}});
  if(!result)form.elements.pending.onchange=()=>{for(const k of ['points','units','closing'])form.elements[k].disabled=form.elements.pending.checked}
 }
 return {overview,scan,edit,begin}
})();

