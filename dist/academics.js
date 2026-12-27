'use strict';
const gradePoints={O:10,'A+':9,A:8,'B+':7,B:6,C:5,D:4,F:2,Ab:0};
const credits={CED1001:3,MAT1004:4,CED1002:4,ECE1002:3,MED1001:2,SOE4802:2};
const num=(n,l,v,min=0,max=100,step='any',required=false)=>input(n,l,v,'number',`min="${min}" max="${max}" step="${step}" ${required?'required':''}`);
const percent=n=>Math.round(n*100)/100+'%';
const courseKeys=()=>Object.keys(s.courses);
const getGrade=k=>s.grades?.[k]||{credits:credits[k]||0,grade:'Pending',plan:'Pending',goal:80,items:[]};
function assessment(items,best){
 const sorted=items.filter(x=>x.type==='Quiz').sort((a,b)=>b.score-a.score);
 const keep=best>0?sorted.slice(0,best):sorted;
 let final=0,weight=0,bonus=0;
 for(const item of items){
  if(item.type==='Bonus'){bonus+=item.score;continue}
  if(item.type==='Quiz'&&!keep.includes(item))continue;
  final+=item.weight*item.score/100;weight+=item.weight
 }
 return {final:final+bonus,weight,ignored:sorted.length-keep.length}
}
function average(rows,planned=false){
 let points=0,units=0;
 for(let g of rows){
  const letter=planned&&g.plan!=='Pending'?g.plan:g.grade;
  if(!Object.hasOwn(gradePoints,letter)||!g.credits)continue;
  points+=g.credits*gradePoints[letter];units+=g.credits
 }
 return {points,units,value:units?(points/units).toFixed(2):'—'}
}
function courseGrade(k,i){
 const g=getGrade(k),a=assessment(g.items,g.best);
 let left=100-a.weight,required=left?(g.goal-a.final)*100/left:Infinity;
 return `<section class="card"><div class="between"><span class="pill">${esc(k)}</span>${ic('grade:'+i,'edit','Edit '+k+' grades')}</div><h3>${esc(s.courses[k])}</h3>
 <div class="between"><span>Recorded · ${g.credits} credits</span><b>${g.grade}</b></div>
 <div class="between"><span>What if</span><b class="blue">${g.plan==='Pending'?'—':g.plan}</b></div>
 ${g.items.length?`<div><small>${percent(a.weight)} assessed · ${a.ignored} dropped</small><progress value="${a.weight}" max="100"></progress><b>${percent(a.final)} earned toward ${g.goal}%</b><p>${a.final>=g.goal?'Target reached':required>100?'Target out of reach at current weights':percent(required)+' needed on remaining work'}</p></div>`:''}
 <div class="between">${btn('grade:'+i,'Edit grades','link')}${btn('scores:'+i,'Assessments','outline')}</div></section>`
}
function grades(){
 const gs=courseKeys().map(getGrade),real=average(gs),plan=average(gs,true),prior=s.prior||{credits:0,points:0};
 let cum=real.units+prior.credits?((real.points+prior.credits*prior.points)/(real.units+prior.credits)).toFixed(2):'—';
 return `<div class="stack"><div class="card stack"><div class="two"><div><small>Recorded SGPA · ${real.units} graded credits</small><b class="metric">${real.value}</b></div><div><small>What-if SGPA · ${plan.units} credits</small><b class="metric blue">${plan.value}</b></div></div>
 <div class="between"><div><b>CGPA · ${prior.credits?cum:'Add prior credits'}</b><p>Only entered final grades count. Verify draft credits in ERP.</p></div>${btn('prior','Prior results','outline')}</div></div>
 <div class="grade-grid">${courseKeys().map(courseGrade).join('')||btn('class','Add your first class','outline','plus')}</div>
 <details class="card"><summary>Grade scale and projections</summary><p>${Object.entries(gradePoints).map(([key,v])=>key+' = '+v).join(' · ')}</p><p>What-if grades replace only the selected courses in your projection. Pending grades have no effect. Confirm grades in ERP, especially for relative grading.</p></details></div>`
}
function gradeForm(i){
 const k=courseKeys()[i],g=getGrade(k),list=['Pending',...Object.keys(gradePoints)];
 showDialog(esc(k)+' grades',num('credits','Credits',g.credits,0,30,.5,true)+pick('grade','Recorded grade',list,g.grade)+advanced(pick('plan','What-if grade',list,g.plan)+num('goal','Assessment goal (%)',g.goal,0,100,1,true)+'<small>Use Pending to remove a projection. Enter official results separately.</small>',g.plan!=='Pending'),{label:'Save grades',run:d=>{(s.grades??={})[k]={...g,credits:+d.credits,grade:d.grade,plan:d.plan,goal:+d.goal};finish()}})
}
function scoreForm(i){
 const k=courseKeys()[i],g=getGrade(k);
 const line=(v={})=>'<div class="scoreline stack"><div class="tableform">'+input('label','Name',v.label||'','text','required maxlength="35"')+num('score','Score %',v.score??'',0,100,.01,true)+num('weight','Weight %',v.weight??'',0,100,.01)+ic('removeScore','close','Remove assessment')+'</div>'+pick('type','Category',['Assessment','Quiz','Bonus'],v.type)+'</div>';
 showDialog(esc(k)+' assessments','<p>Enter marks as percentages. Bonuses add points directly. Give quizzes equal weight when dropping scores.</p><div id="lines" class="stack">'+(g.items.length?g.items.map(line).join(''):line())+'</div>'+btn('addScore','Add assessment','outline','plus')+num('best','Keep best N quizzes (0 keeps all)',g.best||0,0,100,1,true)+'<p class="warning" id="scoreError"></p>',{label:'Save assessments',run:d=>{
  const items=[...modal.querySelectorAll('.scoreline')].map(row=>{let x=n=>row.querySelector('[name="'+n+'"]').value;return {label:x('label'),score:+x('score'),weight:+x('weight'),type:x('type')}});
  if(items.some(v=>v.type!=='Bonus'&&!v.weight)||assessment(items,+d.best).weight>100.00001){$('scoreError').textContent='Enter a positive weight for each assessment. Counted weights cannot exceed 100%.';return}
  (s.grades??={})[k]={...g,items,best:+d.best};finish()
 }});
 modal.classList.add('wide');
 modal.querySelector('[data-action="addScore"]').onclick=()=>{$('lines').insertAdjacentHTML('beforeend',line());$('lines').lastElementChild.querySelector('input').focus()}
}
function simulate(){
 const first=sessions().find(r=>!inPast(r)&&s.marks[r.id]!=='Cancelled')?.date||today();
 showDialog('Plan time off','<p>Choose a day or date range, then select the classes you might miss. Nothing here changes your attendance.</p><div class="fields">'+input('from','From',first,'date','required min="'+today()+'"')+input('to','Through',first,'date','required min="'+today()+'"')+'</div><div class="stack" id="choices"></div><div id="effect" aria-live="polite"></div>',{label:'Done',run:()=>modal.close()});
 let form=modal.querySelector('form'),rows=[],list=$('choices');
 function compute(){
 let missed=rows.filter((r,i)=>form.elements['miss'+i]?.checked);
 $('effect').innerHTML=[...new Set(missed.map(r=>r.code))].map(code=>{
 let all=sessions().filter(r=>r.code===code&&s.marks[r.id]!=='Cancelled'),total=all.reduce((a,r)=>a+duration(r),0),loss=all.filter(r=>inPast(r)?s.marks[r.id]==='Absent':missed.includes(r)).reduce((a,r)=>a+duration(r),0);
 let goal=s.targets[code]||s.target,rate=(total-loss)*100/total;
 let paused=all.some(r=>inPast(r)&&!s.marks[r.id]);
 return '<div class="notice"><b>'+esc(code)+'</b> · '+(paused?'Mark past classes first.':'<b class="'+(rate>=goal?'good':'warning')+'">'+percent(rate)+'</b> projected · '+goal+'% target · '+(rate>=goal?'On track':'Below target'))+'</div>'
 }).join('')+'<small>Assumes you attend all other scheduled classes.</small>'
 }
 function draw(){
 let start=form.elements.from.value,end=form.elements.to.value;
 rows=sessions().filter(r=>!inPast(r)&&r.date>=start&&r.date<=end&&s.marks[r.id]!=='Cancelled');
 list.innerHTML=rows.map((r,i)=>check('miss'+i,esc(short(r.date)+' · '+r.start+' · '+r.code+' '+r.section),true)).join('')||'<p>No upcoming classes in this range.</p>';compute()
 }
 form.onchange=e=>{if(e.target.name==='from'&&e.target.value>form.elements.to.value)form.elements.to.value=e.target.value;e.target.type==='date'?draw():compute()};draw()
}
function saveFile(name,raw,type){
 const link=document.createElement('a'),url=URL.createObjectURL(new Blob([raw],{type}));
 link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),3000)
}
function backup(){saveFile('Semstr-'+mode+'-'+today()+'.json',JSON.stringify({format:'semstr-1',desk:s},null,2),'application/json')}
function planMeetings(x,existing,marks){
 if(!goodDate(x.date)||!goodTime(x.start)||!goodTime(x.end)||x.end<=x.start||!x.section)
  throw Error('Enter a batch, date and valid start and end times.');
 const count=Number(x.count);
 if(!Number.isInteger(count)||count<1||count>26)throw Error('Choose 1 to 26 weeks.');
 const dates=Array.from({length:count},(_,i)=>shift(x.date,i*7));
 const skip=x.skip.split(',').map(z=>z.trim()).filter(Boolean);
 if(skip.some(d=>!dates.includes(d)))throw Error('Each skipped date must match a class date. Use YYYY-MM-DD.');
 const rows=dates.filter(d=>!skip.includes(d)).map(date=>({
  code:x.code,section:x.section,date,start:x.start,end:x.end,type:x.type,room:x.room.trim(),
  id:[x.code,x.section,date,x.start].join('-')
 }));
 if(!rows.length)throw Error('Keep at least one class date.');
 for(const r of rows){
  if(!validRow(r))throw Error('Check the class details.');
  if(existing.some(z=>r.id===z.id||z.date===r.date&&r.start<z.end&&r.end>z.start&&marks[z.id]!=='Cancelled'))
   throw Error('Class conflict on '+r.date+'. Check the time or skip that date in Advanced options.')
 }
 return rows
}
function calendarSeries(rows,marks,types,now){
 const lastBySlot=new Map(),series=[];
 for(const r of [...rows].sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start))){
  if(!types?.[r.code]||marks[r.id]==='Cancelled'||r.date+'T'+r.end<=now)continue;
  const key=JSON.stringify([r.code,r.section,r.type,r.start,r.end,r.room,new Date(r.date+'T12:00Z').getUTCDay()]);
  let group=lastBySlot.get(key);
  if(!group||shift(group.at(-1).date,7)!==r.date){
   group=[];lastBySlot.set(key,group);series.push(group)
  }
  group.push(r)
 }
 return series
}
function eventTitle(r){
 return [s.electives?.[r.code],r.code,s.courses[r.code],r.section].filter(Boolean).join(' · ')
}
function googleEvent(rows){
 const r=rows[0],at=t=>(r.date+'T'+t).replace(/[-:]/g,'')+'00';
 const query=new URLSearchParams({action:'TEMPLATE',text:eventTitle(r),location:r.room||'',ctz:'Asia/Kolkata',
  dates:at(r.start)+'/'+at(r.end),details:r.type+' · '+r.section+' · Semstr'});
 if(rows.length>1)query.set('recur','RRULE:FREQ=WEEKLY;COUNT='+rows.length);
 return 'https://calendar.google.com/calendar/render?'+query
}
let exportGroups=[];
function electiveCalendar(code){
 const all=calendarSeries(sessions(),s.marks,s.electives,clock());
 exportGroups=all.filter(g=>!code||g[0].code===code);
 if(!code&&!Object.keys(s.electives||{}).length){addClass(true);return}
 showDialog('UWE & CCC calendar','<div class="stack"><p>Upcoming classes in IST. Check your batch and dates. Save each series once in Google Calendar, or use its calendar file.</p>'+
 (exportGroups.map((group,i)=>{
  const r=group[0],last=group.at(-1);
  return '<section class="series stack"><strong>'+esc(eventTitle(r))+'</strong><small>'+esc(r.type)+' · '+date(r.date,{weekday:'long'})+' · '+r.start+'–'+r.end+' IST'+(r.room?' · '+esc(r.room):'')+'</small>'+
  '<details><summary>'+short(r.date)+(group.length>1?' – '+short(last.date)+' · '+group.length+' classes':' · One class')+'</summary><p>'+group.map(x=>x.date).join(' · ')+'</p></details>'+
  '<div class="actions"><a class="calendarLink" target="_blank" rel="noreferrer noopener" href="'+esc(googleEvent(group))+'">Open in Google Calendar ↗</a>'+btn('electiveFile:'+i,'Download .ics','link')+'</div></section>'
 }).join('')||'<small>No upcoming meetings for this selection.</small>')+
 '<small>Calendar copies are separate. Edit them in Calendar if the schedule changes.</small>'+
 (code&&exportGroups.length<all.length?btn('electives','All upcoming electives','outline'):'')+
 btn('addElective','Add UWE or CCC','outline','plus')+'</div>')
}
function downloadElective(i){
 const group=exportGroups[i];
 if(group)exportCalendar(group)
}
function foldLine(line){
 let out='',size=0;
 const encoder=new TextEncoder();
 for(const c of line){
  const bytes=encoder.encode(c).length;
  if(size+bytes>75){out+='\r\n ';size=1}
  out+=c;size+=bytes
 }
 return out
}
function exportCalendar(selection){
 const escICS=x=>x.replaceAll('\\','\\\\').replaceAll(',','\\,').replaceAll(';','\\;').replace(/[\r\n]/g,' ');
 const stamp=x=>new Date(x+':00+05:30').toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
 let rows=(selection||sessions()).filter(r=>s.marks[r.id]!=='Cancelled').map(r=>[r.id,eventTitle(r),r.date+'T'+r.start,r.date+'T'+r.end,r.room]);
 if(!selection)rows.push(...pendingTasks().map(t=>[t.course+t.title+t.due,t.course+' · '+t.title,t.due,null,'']));
 let calendar=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Semstr//Semester//EN',...rows.flatMap(([id,title,start,end,room])=>['BEGIN:VEVENT','UID:'+encodeURIComponent(id)+'@semstr.local','DTSTAMP:'+stamp(clock()),'DTSTART:'+stamp(start),...(end?['DTEND:'+stamp(end)]:[]),'SUMMARY:'+escICS(title),'LOCATION:'+escICS(room||''),'END:VEVENT']),'END:VCALENDAR',''];
 saveFile(selection?'Semstr-'+selection[0].code+'-'+selection[0].date+'.ics':'Semstr.ics',calendar.map(foldLine).join('\r\n'),'text/calendar')
}
function priorForm(){
 showDialog('Prior results',num('prior','Previous CGPA',s.prior?.points??'',0,10,.01,true)+num('credits','Previous graded credits',s.prior?.credits??0,0,500,.5,true),{label:'Save prior results',run:d=>{s.prior={points:+d.prior,credits:+d.credits};finish()}})
}
