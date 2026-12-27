'use strict';
function transfer(){
 const active=onlineBuild&&mode==='personal';
 showDialog('Data & connections',`<div class="stack"><small>${mode==='demo'?'Changes here affect only the demo.':active?'SNU account · '+esc(cloudLabel()):'Browser storage · Private preview'}</small>
 <h3>Import</h3>
 ${btn('upload:deadline','Blackboard, email or calendar file','outline')}${btn('upload:sams','SAMS attendance report','outline')}${btn('upload:classes','Timetable CSV','outline')}
 ${active?advanced(btn('mail','Review recent academic emails','outline')+btn('gcal','Import from Google Calendar','outline')+btn('gexport','Send selected deadlines to Calendar','outline')+btn('folders','Create course folders in Drive','outline')+btn('sync','Check cloud copy','outline')):'<small>Direct Blackboard and ERP access are unavailable. Review all suggestions before saving.</small>'}
 <h3>Keep a copy</h3><div class="actions">${btn('backup','Backup JSON','outline')}${btn('restore','Restore backup','outline')}${btn('calendar','Export calendar','outline')}</div><small>Calendar export includes scheduled classes and unfinished work. Import into an empty calendar to avoid duplicates.</small></div>`)
}
function chooseImport(which){
 let sam=which==='sams',csv=which==='classes';
 showDialog(sam?'Import SAMS':csv?'Timetable CSV':'Import deadlines',
 '<p>'+(sam?'Copy the date headers and status rows from Course-wise Attendance View. Only matching course, batch and completed class records are considered.':csv?'Use one row per meeting with these columns in order. Dates and times use IST. Only select your own sections.':'Paste an academic email or Blackboard notice, or select TXT, EML or ICS. Check all dates and times in IST. Recurring calendar entries and unsupported time zones are skipped.')+'</p>'+
 (sam?num('year','Report year',2027,2020,2100,1,true):'')+
 '<label>Paste text<textarea rows="5" maxlength="250000" name="body" placeholder="'+(sam?'11 Jan - 1   12 Jan - 1&#10;MAT1004-LEC1   P   A':csv?'code,name,section,type,date,start,end,room&#10;MAT1004,Maths,LEC1,Lecture,2027-01-11,10:00,11:00,B315':'MAT1004 Assignment 2 due 15 February 2027 at 5 pm')+'"></textarea></label><label>Or choose a file<input type="file" name="source" accept="'+(sam?'.txt':csv?'.csv,.tsv':'.txt,.ics,.eml')+'"></label><p id="importMsg" role="alert"></p>',{label:'Review matches',run:async d=>{
 try{
 if(d.source.size>250000)throw Error('Use a file under 250 KB.');
 const text=d.source.size?await d.source.text():d.body;
 if(!modal.open||!$('importMsg'))return;
 if(csv)return reviewClasses(text);
 if(sam)return reviewMarks(parseSams(text,d.year));
 reviewTasks(deadlineCandidates(text,{anchor:today()}).map(t=>({...t,context:/BEGIN:VCALENDAR/i.test(text)?t.notes:text})))
 }catch(e){if($('importMsg'))$('importMsg').textContent=e.message}
 }})
}
function reviewList(label,entries,note,apply){
 if(!entries.length){showDialog('No new matches','<p>'+esc(note||'Check the format and your confirmed courses. Existing items are skipped.')+'</p>'+btn('transfer','Back','link'));return}
 showDialog(label,'<small>'+esc(note)+'</small>'+entries.map((x,i)=>check('item'+i,x,false)).join('')+'<p class="warning" id="reviewError"></p>',{label:'Save selected',run:d=>{
 const ids=entries.map((_,i)=>i).filter(i=>d['item'+i]);if(!ids.length){$('reviewError').textContent='Select at least one entry.';return}
 apply(ids);finish()
 }})
}
function reviewMarks({rows,skipped}){
 let changes=rows.filter(x=>x.old!==x.mark);
 reviewList('Review attendance',changes.map(x=>esc(x.label)+' · '+(x.old?'<b class="warning">'+esc(x.old)+' → </b>':'')+x.mark),changes.length+' changes · '+skipped.length+' skipped. Select only confirmed SAMS records. '+(skipped[0]||''),ids=>ids.forEach(i=>s.marks[changes[i].id]=changes[i].mark))
}
function matchesBatch(t,known){
 const raw=[t.title,t.evidence,t.context].join(' ').toUpperCase();
 const sections=[...raw.matchAll(/\b(LECTURE|LEC|L|TUTORIAL|TUT|T|PRACTICAL|PRAC|LAB|P)[\s-]*0*(\d{1,3})\b/g)].map(m=>m[1][0]+Number(m[2]));
 if(!sections.length)return true;
 return sections.every(section=>known.some(r=>r.code===t.code&&section===(r.section.startsWith('LAB')?'P':r.section[0])+Number(r.section.match(/\d+$/)?.[0])))
}
const fingerprint=t=>[t.course,t.title.trim().toLowerCase().replace(/\s+/g,' '),t.due].join('|');
function reviewTasks(rows){
 let known=sessions(),seen=new Set(s.tasks.map(fingerprint)),accepted=[];
 for(let t of rows){
 if(!matchesBatch(t,known)||!goodDate(t.due)||t.code!=='General'&&!Object.hasOwn(s.courses,t.code))continue;
 let item={title:t.title.slice(0,90),kind:t.kind==='Assignment'?'Assignment':'Task',course:t.code,due:t.due+'T'+(t.time||'23:59'),done:false};
 if(!goodTime(item.due.slice(-5))||seen.has(fingerprint(item)))continue;
 seen.add(fingerprint(item));accepted.push({item,missing:!t.time,evidence:t.evidence||''})
 }
 reviewList('Check deadlines',accepted.map(({item,missing,evidence})=>'<span>'+esc(item.title)+'<br>'+esc(item.course+' · '+item.due.replace('T',' '))+(missing?' · Time assumed':'')+'<br><small>'+esc(evidence.slice(0,130))+'</small></span>'),accepted.length+(accepted.length===1?' suggestion.':' suggestions.')+' Verify your batch, date and time. Missing times default to 23:59 IST. Duplicates and conflicting sections are excluded.',ids=>{s.tasks.push(...ids.map(i=>accepted[i].item));assignmentIndex=0})
}
function validRow(r){
 return r&&typeof r.id==='string'&&r.id.length<200&&/^[A-Z0-9][A-Z0-9 ]{0,14}$/.test(r.code)&&typeof r.section==='string'&&r.section.length>0&&r.section.length<=64&&['Lecture','Tutorial','Practical'].includes(r.type)&&goodDate(r.date)&&goodTime(r.start)&&goodTime(r.end)&&r.start<r.end&&typeof r.room==='string'
}
function reviewClasses(text){
 let accepted=[],existing=sessions(),skipped=0;
 for(let row of text.trim().split(/\r?\n/)){
 if(/^code[,\t]/i.test(row))continue;
 let fields=row.split(/[,\t]/).map(v=>v.trim()),[code,name,section,type,date,start,end,room='']=fields;
 if(!code||!name||!section||!type||fields.length>8){skipped++;continue}
 code=code.toUpperCase();section=section.toUpperCase();type=type[0].toUpperCase()+type.slice(1).toLowerCase();
 let meeting={code,section,type,date,start,end,room,id:[code,section,date,start].join('-')};
 if(!validRow(meeting)||existing.some(x=>x.id===meeting.id||x.date===date&&start<x.end&&end>x.start&&s.marks[x.id]!=='Cancelled')){skipped++;continue}
 existing.push(meeting);accepted.push({meeting,name:name.slice(0,70)})
 }
 reviewList('Confirm sections',accepted.map(({meeting:r})=>esc([r.code,r.section,r.date,r.start+'–'+r.end,r.room].join(' · '))),skipped+' invalid, overlapping or duplicate rows skipped. Check each meeting against ERP.',ids=>{for(let i of ids){let {meeting:r,name}=accepted[i];s.courses[r.code]??=name;s.manual.push(r)}day=accepted[ids[0]].meeting.date;page='Timetable'})
}
function validateDesk(d){
 const check=ok=>{if(!ok)throw Error('Invalid or incompatible backup. Your current desk is unchanged.')};
 const pct=n=>Number.isFinite(n)&&n>=1&&n<=100;
 check(d&&typeof d.name==='string'&&pct(d.target)&&d.courses&&d.marks&&d.targets&&Array.isArray(d.sections)&&Array.isArray(d.manual)&&Array.isArray(d.tasks)&&Array.isArray(d.widgets)&&d.widgets.length);
 check(d.widgets.every(x=>['Schedule','Tasks','Attendance'].includes(x))&&Object.values(d.targets).every(pct));
 if(d.electives!==undefined)check(d.electives&&typeof d.electives==='object'&&!Array.isArray(d.electives)&&Object.entries(d.electives).every(([k,v])=>Object.hasOwn(d.courses,k)&&['UWE','CCC'].includes(v)));
 check(d.sections.every(x=>draft.some(r=>x===r.code+'.'+r.section))&&d.manual.every(validRow));
 for(let [k,name] of Object.entries(d.courses))check(/^[A-Z0-9][A-Z0-9 ]{0,14}$/.test(k)&&typeof name==='string');
 for(let v of Object.values(d.marks))check(['Present','Absent','Cancelled'].includes(v));
 for(let t of d.tasks)check(typeof t.title==='string'&&(!t.steps||typeof t.steps==='string')&&(!t.checked||Array.isArray(t.checked))&&typeof t.course==='string'&&typeof t.due==='string'&&t.due.length===16&&goodDate(t.due.slice(0,10))&&t.due[10]==='T'&&goodTime(t.due.slice(11))&&(!t.kind||['Assignment','Task'].includes(t.kind)));
 for(let g of Object.values(d.grades||{})){
 check(Number.isFinite(g.credits)&&Number.isFinite(g.goal)&&[g.grade,g.plan].every(k=>k==='Pending'||Object.hasOwn(gradePoints,k))&&Array.isArray(g.items));
 check(g.items.every(x=>typeof x.label==='string'&&Number.isFinite(x.score)&&Number.isFinite(x.weight)))
 }
 if(d.prior)check(Number.isFinite(d.prior.points)&&Number.isFinite(d.prior.credits));
 return d
}
function restore(){
 showDialog('Restore a desk','<p>Choose a Semstr JSON backup. Only the current '+(mode==='demo'?'demo':'personal')+' desk will be replaced after confirmation.</p><input aria-label="Backup file" type="file" name="file" accept=".json" required><p id="restoreError"></p>',{label:'Check backup',run:async d=>{
 try{
 if(d.file.size>1000000)throw Error('Backup too large.');
 const obj=JSON.parse(await d.file.text());if(obj.format!=='semstr-1')throw Error('Choose a Semstr backup.');
 let next=validateDesk(obj.desk);
 if(!modal.open||!$('restoreError'))return;
 showDialog('Confirm replacement','<p>'+esc(next.name)+' · '+next.tasks.length+' tasks · '+Object.keys(next.marks).length+' attendance marks</p><p>Download a safety copy before replacing this desk.</p>'+btn('backup','Save current backup','outline'),{label:'Replace this desk',run:()=>{s=db[mode]=next;enter(mode)}})
 }catch(e){if($('restoreError'))$('restoreError').textContent=e.message}
 }})
}
