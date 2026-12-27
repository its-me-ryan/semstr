'use strict';
const $=id=>document.getElementById(id), app=$('app'), modal=$('dialog');
const svg={sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4M18 18l1 1M5 19l1-1M18 6l1-1 M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0',moon:'M21 13A9 9 0 0 1 11 3a9.2 9.2 0 1 0 10 10Z',help:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2.3Q12 12 12 14m0 3h.01',plus:'M4 12h16M12 4v16',close:'M6 6l12 12M6 18 18 6',play:'M6 4 20 12 6 20Z',lock:'M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2M8 10V7a4 4 0 1 1 8 0v3m-4 5v1',edit:'M3 21l1-5L17 3l4 4L8 20Zm12-16 4 4',settings:'M4 6h3m5 0h8M4 18h9m5 0h2M7 4h5v4H7ZM13 16h5v4h-5Z',left:'M15 6 9 12l6 6',right:'M9 6l6 6-6 6',check:'M4 12l5 5L20 6',home:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',date:'M3 5h18v16H3ZM7 3v4m10-4v4M3 10h18',tasks:'M4 6l2 2 4-5m2 4h8M4 16l2 2 4-5m2 4h8',chart:'M5 20v-6m7 6V4m7 16V9'};
const icon=k=>'<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="'+svg[k]+'"/></svg>';
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const btn=(action,label,cls='',pic='',title='')=>`<button type="button" data-action="${action}" class="${cls}" ${title?'aria-label="'+esc(title)+'" title="'+esc(title)+'"':''}>${pic?icon(pic):''}${label}</button>`;
const ic=(a,i,t)=>btn(a,'','ic',i,t);
const input=(name,label,value='',type='text',attrs='required maxlength="64"')=>`<label>${label}<input name="${name}" value="${esc(value)}" type="${type}" ${attrs}></label>`;
const pick=(name,label,options,value)=>`<label>${label}<select name="${name}">${options.map(x=>'<option '+(value===x?'selected':'')+'>'+esc(x)+'</option>').join('')}</select></label>`;
const check=(name,label,checked)=>`<label class="row"><input type="checkbox" name="${name}" ${checked?'checked':''}>${label}</label>`;
function advanced(content,open=false){
 return '<details class="advanced"'+(open?' open':'')+'><summary>Advanced options</summary><div class="stack">'+content+'</div></details>'
}
const base={CED1001:'Forces in Action',MAT1004:'Engineering Mathematics II',CED1002:'Environment & Sustainability',ECE1002:'Connected Intelligence',MED1001:'The Matter of Materials',SOE4802:'Design to Reality: CAD'};
const palette=['#326aff','#9254d3','#12a087','#e48438','#008ab4','#d55583'];
const key='semstr.local.v1';
let db={dark:false,accent:'#2455f5'},persistent=true;
if(!onlineBuild)try{db=JSON.parse(localStorage.getItem(key))||db}catch{persistent=false}
function save(){if(onlineBuild){saveCloud();return}try{localStorage.setItem(key,JSON.stringify(db))}catch{persistent=false}}
let timer;
function notify(msg){clearTimeout(timer);$('notice').textContent=msg;timer=setTimeout(()=>$('notice').textContent='',3000)}
let mode=db.current||'', s=db[mode],page=s?'Today':'Welcome',day,setup,focusDay='2027-01-11',assignmentIndex=0,guideState=null;
const clock=()=>mode==='demo'?'2027-02-08T09:36':new Date(Date.now()+19800000).toISOString().slice(0,16);
const today=()=>clock().slice(0,10);
const date=(d,opts={weekday:'long',day:'numeric',month:'long'})=>new Date(d+'T12:00Z').toLocaleDateString('en-IN',{...opts,timeZone:'UTC'});
const shift=(d,n)=>new Date(Date.parse(d+'T12:00Z')+n*86400000).toISOString().slice(0,10);
const short=d=>date(d,{day:'numeric',month:'short'});
const duration=r=>r.type==='Practical'?60:(Date.parse(r.date+'T'+r.end+'Z')-Date.parse(r.date+'T'+r.start+'Z'))/60000;
function forecast(records,marks,target,now){
 const future=[];let earned=0,left=0,past=0,pending=0;
 for(const r of records){
  let mark=marks[r.id],m=duration(r);
  if(mark==='Cancelled')continue;
  if(r.date+'T'+r.end>now){left+=m;future.push(m);continue}
  if(!mark)pending++;
  past+=m;if(mark==='Present')earned+=m
 }
 let need=Math.max(0,Math.ceil((left+past)*target/100)-earned);
 // Only count reachable combinations of complete future classes.
 const budget=Math.max(0,left-need);
 const reachable=new Set([0]);
 for(const m of future)for(const n of [...reachable])if(n+m<=budget)reachable.add(n+m);
 let skip=0;for(const n of reachable)skip=Math.max(skip,n);
 if(need<=left)need=left-skip;
 return {current:!past||pending?'—':Number((100*earned/past).toFixed(1))+'%',pending,need,skip,shortfall:Math.max(0,need-left)}
}
const hrs=m=>m%60?Math.floor(m/60)+'h '+m%60+'m':m/60+'h';
const inPast=r=>r.date+'T'+r.end<=clock();
const source=()=>s.base?draft.filter(r=>s.sections.includes(r.code+'.'+r.section)):[];
const sessions=()=>source().concat(s.manual).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
const pendingTasks=()=>s.tasks.filter(t=>!t.done).sort((a,b)=>a.due.localeCompare(b.due));
function showDialog(title,content,submit){
 modal.classList.remove('wide');
 modal.innerHTML=`<div class="between"><h2 id="modalTitle">${title}</h2>${ic('close','close','Close')}</div>${submit?'<form class="stack">'+content+'<button class="primary">'+submit.label+'</button></form>':content}`;
 modal.setAttribute('aria-labelledby','modalTitle');
 if(submit)modal.querySelector('form').onsubmit=e=>{e.preventDefault();submit.run(Object.fromEntries(new FormData(e.target)))};
 if(!modal.open){if(guideState)modal.show();else modal.showModal()};modal.scrollTop=0
}
const tabs={Today:'home',Timetable:'date',Attendance:'chart',Tasks:'tasks',Grades:'chart'};
function nav(){
 let desk=page in tabs;
 return `<nav><div class="wrap between">${btn('welcome','<img src="mark.svg" alt="">semstr','brand','','Semstr home')}
 ${desk?'<div class="row navs">'+Object.keys(tabs).map(t=>btn(t,t,page===t?'chosen':'',tabs[t])).join('')+'</div>':''}
 <div class="row navright">${page==='Welcome'?btn('help','How it works','hide'):ic('help','help','Help centre')}
 ${ic('theme',db.dark?'sun':'moon',db.dark?'Light mode':'Dark mode')}
 ${desk?ic('settings','settings','Customise desk'):page==='Welcome'?btn(db.personal?'personal':'setup',db.personal?'My desk':'Get started','primary'):''}</div></div></nav>`
}
function timetableRow(r,i,preview=false){
 let mark=preview?'':s.marks[r.id],name=preview?base[r.code]:s.courses[r.code],color=palette[Object.keys(preview?base:s.courses).indexOf(r.code)%6];
 return `<div class="tile"><div class="datebox">${r.start}<small>${r.end}</small></div><div class="bar" style="--c:${color}"></div><div class="grow"><strong class="${mark==='Cancelled'?'done':''}">${esc(name)}</strong><small>${!preview&&s.electives?.[r.code]?esc(s.electives[r.code])+' · ':''}${esc(r.section)} · ${esc(r.room||r.type)}</small></div>
 ${preview?'':btn('mark:'+i,mark||(inPast(r)?'Mark':'Details'),'link')}</div>`
}
function week(d,action){
 let mon=shift(d,-((new Date(d+'T12:00Z').getUTCDay()+6)%7));
 return '<div class="week">'+Array.from({length:7},(_,i)=>{let x=shift(mon,i);return btn(action+':'+x,'<small>'+date(x,{weekday:'short'})+'</small><b>'+Number(x.slice(-2))+'</b>',x===d?'active':'')}).join('')+'</div>'
}
function landing(){
 return `<main class="landing"><div class="wrap hero"><div class="copy"><div class="eyebrow">SNU · Student planner</div><h1>Your semester,<br><em>sorted.<svg viewBox="0 0 250 17" fill="none"><path d="M3 14Q95 -5 246 10" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg></em></h1>
 <p>Track assignments, check your timetable and know how many hours you can skip. All in one place.</p>
 <div class="actions">${btn(db.personal?'personal':'setup',db.personal?'Open my desk':'Set up my desk','primary')}${btn('demo','Try the demo','outline','play')}</div>
 <small class="inline">${icon('lock')} ${onlineBuild?'SNU account · Private desk':'Private preview · Saved on this browser'}</small></div>
 <div class="art"><img src="desk.svg" alt="Three floating glass layers with the Semstr emblem"></div></div>
 <section class="showcase"><div class="wrap cols"><div><div class="eyebrow">Inside Semstr</div><h2>Know where to be.</h2><p>Pick a day to explore a sample week from the Spring 2027 ECE timetable. Each class shows the room and batch.</p></div>
 <div class="card"><div class="between"><h3>January 2027</h3><small>Sample · IST</small></div>${week(focusDay,'focus')}${draft.filter(r=>r.date===focusDay).map((r,i)=>timetableRow(r,i,true)).join('')||'<p class="empty">No classes scheduled.</p>'}</div></div></section></main>`
}
function fresh(name,target,sections){
 let courses=Object.fromEntries(Object.entries(base).filter(([k])=>sections.some(x=>x.startsWith(k+'.'))));
 return {name,target,courses,sections,base:!!sections.length,manual:[],tasks:[],marks:{},targets:{},widgets:['Schedule','Tasks','Attendance'],compact:false}
}
function sampleDesk(){
  let d=fresh('Alex',80,[...new Set(draft.map(r=>r.code+'.'+r.section))]);
  draft.filter(r=>r.date+'T'+r.end<'2027-02-08T09:36').forEach((r,i)=>d.marks[r.id]=i%7===5?'Absent':'Present');
  d.tasks=['Submit problem set 3','Finish lab record','Review design sketches'].map((title,i)=>({title,kind:i===2?'Task':'Assignment',course:['MAT1004','ECE1002','SOE4802'][i],due:['2027-02-08T17:00','2027-02-09T12:00','2027-02-11T16:00'][i]}));
  return d
}
function startDemo(){
 if(!db.demo)db.demo=sampleDesk()
 enter('demo')
}
function enter(m){assignmentIndex=0;mode=db.current=m;s=db[m];day=today();go('Today')}
function onboarding(){
 let a=setup;
 return `<main class="wrap setup stack"><small>Personal setup · ${a.step} of 2</small><progress value="${a.step}" max="2"></progress>
 <form id="setup" class="card stack">${a.step===1?`<h1>Make it yours.</h1><p>${onlineBuild?'Your personal desk syncs to your SNU account. Confirm your courses before you begin.':'Your desk stays in this browser. SNU sign-in is unavailable in this preview.'}</p>
 ${input('name','First name',a.name,'text','required maxlength="30" autocomplete="given-name" pattern=".*[^ ].*"')}${input('target','Personal attendance target (%)',a.target,'number','min="1" max="100" required')}
 ${pick('seed','Starting timetable',['Start empty','Spring 2027 · ECE draft'],a.seed)}
 <small>You can set different targets for each course later.</small>`:`<h1>Review your desk</h1>
 <p>${esc(a.name)} · ${a.target}% target · India Standard Time</p>
 ${a.seed==='Start empty'?'<p class="notice">Your timetable will start empty. Add courses and classes from the Timetable tab.</p>':'<p>Keep only sections that match your registration. This draft covers 11 January to 29 April. No other batches will be added.</p>'+Object.keys(base).map(c=>'<div><strong>'+base[c]+'</strong><div class="actions">'+[...new Set(draft.filter(r=>r.code===c).map(r=>r.section))].map(k=>check(c+'.'+k,k,true)).join('')+'</div></div>').join('')}`}
 <div class="between">${btn(a.step===1?'welcome':'back','Back','outline')}<button class="primary">${a.step===1?'Review setup':'Confirm and open desk'}</button></div></form></main>`
}
function setupSubmit(e){
 e.preventDefault();let data=Object.fromEntries(new FormData(e.target));
 if(setup.step===1){setup={...data,step:2};render();scrollTo(0,0);return}
 db.personal=fresh(setup.name.trim(),+setup.target,Object.keys(data));enter('personal');quickTour()
}
function schedule(d,limit=false){
 let list=sessions().filter(r=>r.date===d);
 return `<section class="card"><div class="between"><h2>${limit?'Today’s classes':date(d)}</h2>${limit?btn('Timetable','Timetable','link'):ic('class','plus','Add class')}</div>
 ${!limit?'<div class="between">'+ic('prev','left','Previous week')+'<input aria-label="Choose date" id="jump" type="date" value="'+d+'" style="max-width:180px">'+ic('next','right','Next week')+'</div>'+week(d,'day'):''}
 ${list.map((r,i)=>timetableRow(r,i)).join('')||'<div class="empty"><p>No classes on '+short(d)+'.</p>'+btn('class','Add class','link','plus')+(s.base&&d<source()[0]?.date?btn('day:'+source()[0].date,'First scheduled day','link'):'')+'</div>'}</section>`
}
function taskCard(all=false){
 let todo=pendingTasks().filter(t=>all||kindOf(t)==='Task'),items=all?todo.concat(s.tasks.filter(t=>t.done)):todo.slice(0,4);
 return `<section class="card"><div class="between"><h2>${all?'Tasks and assignments':'Other tasks'}</h2>${all?'':ic('task','plus','Add task')}</div>
 ${items.map(t=>`<div class="tile"><label class="row grow"><input type="checkbox" data-task="${s.tasks.indexOf(t)}" ${t.done?'checked':''}><span><strong class="${t.done?'done':''}">${esc(t.title)}</strong><small class="${!t.done&&t.due<clock()?'warning':''}">${all?kindOf(t)+' · ':''}${esc(t.course)} · ${t.due.slice(0,10)===today()?'Today':short(t.due.slice(0,10))}, ${t.due.slice(11)}${t.priority==='High'?' · High priority':''}${t.minutes?' · '+esc(t.minutes)+' min':''}</small></span></label>${t.steps?btn('steps:'+s.tasks.indexOf(t),'Steps','link'):''}${ic('task:'+s.tasks.indexOf(t),'edit','Edit task')}</div>`).join('')||'<div class="empty"><p>'+(all?'No tasks yet.':'No other tasks due.')+'</p></div>'}
 ${!all&&s.tasks.length?btn('Tasks','View all tasks','link'):''}</section>`
}
function att(code,full){
 let rows=sessions().filter(r=>r.code===code),target=s.targets[code]||s.target;
 let f=forecast(rows,s.marks,target,clock());
 let missing=rows.find(x=>inPast(x)&&!s.marks[x.id]);
 if(!full)return `<div class="tile"><div class="grow"><strong>${esc(code)}</strong><small>${f.pending?'Forecast paused':f.shortfall?'Target out of reach':hrs(f.skip)+' can skip · '+hrs(f.need)+' must attend'}</small></div>${missing?btn('day:'+missing.date,'Mark','link'):'<b>'+f.current+'</b>'}</div>`;
 return `<section class="card stack"><div class="between"><div><small>${esc(code)}</small><h2>${esc(s.courses[code])}</h2></div>${ic('target:'+Object.keys(s.courses).indexOf(code),'settings','Set course target')}</div>
 <div class="stats"><div>Current attendance<strong>${f.current}</strong></div><div>Personal target<strong>${target}%</strong></div>
 <div>Must attend<strong>${f.pending?'—':hrs(f.need)}</strong></div><div>Can skip<strong class="good">${f.pending?'—':hrs(f.skip)}</strong></div></div>
 ${missing?'<div class="notice">Forecast paused. '+f.pending+' past classes need a mark. '+btn('day:'+missing.date,'Review '+short(missing.date),'link')+'</div>':f.shortfall?'<p class="warning">Even with perfect attendance from now, you’d fall short by '+hrs(f.shortfall)+'.</p>':''}</section>`
}
function kindOf(t){
 // A v0.1 personal task never becomes an assignment without an explicit choice.
 if(t.kind)return t.kind;
 if(mode==='demo'&&['Submit problem set 3','Finish lab record'].includes(t.title))return 'Assignment';
 return 'Task'
}
function assignmentBanner(){
 const list=pendingTasks().filter(t=>kindOf(t)==='Assignment');
 if(!list.length)return '<div><div class="eyebrow">Assignments</div><h2>No open assignments</h2>Add a deadline to track it here.</div>'+btn('assignment','Add assignment','','plus');
 assignmentIndex=Math.min(assignmentIndex,list.length-1);
 const t=list[assignmentIndex],idx=s.tasks.indexOf(t),d=t.due.slice(0,10);
 const when=(t.due<clock()?'Overdue · ':'Due ')+(d===today()?'today':d===shift(today(),1)?'tomorrow':short(d))+' at '+t.due.slice(11)+' IST';
 return `<div class="grow"><div class="eyebrow">Assignments · ${assignmentIndex+1} of ${list.length}</div>
 <h2>${esc(t.title)}</h2>${esc(t.course)} · ${when}</div>
 <div class="actions">${list.length>1?ic('cycle:-1','left','Previous assignment')+ic('cycle:1','right','Next assignment'):''}
 ${ic('task:'+idx,'edit','Edit assignment')}${btn('complete:'+idx,'Mark done','','check')}</div>`
}
function dashboard(){
 let d=today();
 let cards={Schedule:()=>schedule(d,true),Tasks:()=>taskCard(),Attendance:()=>'<section class="card"><div class="between"><h2>Attendance</h2>'+btn('Attendance','Details','link')+'</div>'+(Object.keys(s.courses).map(k=>att(k,false)).join('')||'<p class="empty">Add a class to start tracking.</p>')+'</section>'};
 let banner=assignmentBanner();
 return '<div class="next card between">'+banner+'</div><div class="'+(s.compact?'stack':'cols')+'"><div class="stack">'+s.widgets.filter((_,i)=>s.compact||i%2===0).map(k=>cards[k]()).join('')+'</div><div class="stack">'+s.widgets.filter((_,i)=>!s.compact&&i%2===1).map(k=>cards[k]()).join('')+'</div></div>'
}
function desk(){
 let content=page==='Grades'?grades():page==='Today'?dashboard():page==='Timetable'?schedule(day):page==='Tasks'?taskCard(true):`<div class="stack"><details><summary>How are hours counted?</summary><p>All confirmed batches count toward one course target. Practicals count as one hour. Other classes use their scheduled length. Only whole classes can be skipped. Mark past classes to resume a paused forecast.</p></details><div class="two">${Object.keys(s.courses).map(k=>att(k,true)).join('')||btn('class','Add a class','outline','plus')}</div></div>`;
 return `<main class="wrap desk"><div class="between"><div class="cache"><span class="pill" id="syncLabel">${mode==='demo'?'Demo · Sample records':onlineBuild?esc(cloudLabel()):'Local desk'}</span>${btn('transfer','Data & connections','outline')}</div><small>${short(today())} · ${clock().slice(-5)} IST</small></div>
 <div class="heading between"><div><h1>${page==='Today'?'Hello, '+esc(s.name):page}</h1><p>${page==='Today'?date(today())+' · '+pendingTasks().length+' open tasks':page==='Timetable'?'Select a class to review its attendance.':page==='Grades'?'Recorded results and what-if estimates':page==='Tasks'?pendingTasks().reduce((sum,t)=>sum+(Number(t.minutes)||0),0)+' min planned · Deadlines in IST':'Personal targets by course'}</p></div>
 <div class="actions">${mode==='demo'?btn(db.personal?'personal':'setup',db.personal?'My desk':'Set up my desk','outline'):''}${page==='Timetable'?btn('day:'+today(),'Today','outline')+btn('electives','UWE / CCC','outline','date')+btn('class','Add class','primary','plus'):page==='Attendance'?btn('upload:sams','Import SAMS','outline')+btn('simulate','Plan time off','primary'):page==='Grades'?btn('prior','Prior results','primary'):page==='Today'?btn('assignment','Add assignment','primary','plus'):btn('upload:deadline','Import deadlines','outline')+btn('task','Add task','primary','plus')}</div></div>${content}</main>`
}
function settings(){
 showDialog('Customise your desk',input('name','First name',s.name,'text','required maxlength="30" pattern=".*[^ ].*"')+input('target','Default attendance target (%)',s.target,'number','required min="1" max="100"')+
 pick('accent','Accent colour',['Electric blue','Violet','Teal','Coral'],Object.keys(colors).find(k=>colors[k]===db.accent))+
 advanced(pick('first','First widget',['Schedule','Tasks','Attendance'],s.widgets[0])+
 '<div class="actions">'+['Schedule','Tasks','Attendance'].map(k=>check(k,k,s.widgets.includes(k))).join('')+'</div>'+check('compact','Single column layout',s.compact)+'<small>The first widget stays visible.</small>')+`<small>${onlineBuild?'Your personal desk is stored in your SNU account.':'This browser stores your desk, including marks and tasks.'} Use a personal device.</small>`,{label:'Save preferences',run:d=>{
 s.name=d.name.trim();s.target=+d.target;db.accent=colors[d.accent];s.compact=!!d.compact;s.widgets=[d.first,...['Schedule','Tasks','Attendance'].filter(x=>d[x]&&d.first!==x)];finish()
 }})
}
const colors={'Electric blue':'#2455f5',Violet:'#7445d9',Teal:'#057b71',Coral:'#c44137'};
function theme(){
 const root=document.documentElement;root.classList.toggle('dark',!!db.dark);root.style.setProperty('--a',db.accent);root.style.setProperty('--hue',[0,38,-65,145][Object.values(colors).indexOf(db.accent)]+'deg');
 root.style.setProperty('--accent',db.dark?['#88a7ff','#beabff','#61dbbc','#ffac9d'][Object.values(colors).indexOf(db.accent)]:db.accent)
}
function task(i,kind='Task'){
 let t=s.tasks[i]||{};
 showDialog(t.title?'Edit '+kindOf(t).toLowerCase():'New '+kind.toLowerCase(),pick('kind','Type',['Assignment','Task'],t.title?kindOf(t):kind)+input('title','What needs doing?',t.title,'text','required maxlength="90" pattern=".*[^ ].*"')+pick('course','Course',['General',...Object.keys(s.courses)],t.course)+input('due','Due in IST',t.due||today()+'T18:00','datetime-local','required min="2000-01-01T00:00" max="2100-12-31T23:59"')+advanced('<div class="fields">'+pick('priority','Priority',['Normal','High','Low'],t.priority)+input('minutes','Planned minutes',t.minutes||'','number','min="0" max="9999"')+'</div><label>Steps, one per line<textarea name="steps" rows="3" maxlength="1200">'+esc(t.steps||'')+'</textarea></label>',!!(t.steps||t.minutes||t.priority&&t.priority!=='Normal'))+(t.title?btn('remove:'+i,'Delete task','outline'):''),{label:'Save task',run:d=>{
 assignmentIndex=0;let item={...t,...d,title:d.title.trim(),checked:t.steps===d.steps?t.checked||[]:[]};if(t.title)s.tasks[i]=item;else s.tasks.push(item);finish()
 }})
}
function addClass(elective=false){
 const d=page==='Timetable'?day:today();
 showDialog(elective?'Add UWE or CCC':'Add class',
 pick('category','Course type',elective?['UWE','CCC']:['Regular','UWE','CCC'])+
 '<div class="fields"><label>Course code<input name="code" required maxlength="15" pattern="[a-zA-Z0-9][a-zA-Z0-9 ]*" list="codes" placeholder="Course code"><datalist id="codes">'+courseKeys().map(x=>'<option>'+esc(x)+'</option>').join('')+'</datalist></label>'+
 input('name','Course name','','text','required maxlength="70" pattern=".*[^ ].*"')+
 pick('type','Component',['Lecture','Practical','Tutorial'])+input('section','Batch','LEC1')+
 input('date','First class',d,'date','required min="2000-01-01" max="2099-12-31"')+
 input('count','Weeks incl. first',1,'number','min="1" max="26" required')+
 input('start','Starts (IST)','09:00','time')+input('end','Ends (IST)','10:00','time')+'</div>'+
 '<small id="repeatHint" aria-live="polite"></small>'+
 advanced(input('room','Room','','text','maxlength="40"')+input('skip','Skip dates (YYYY-MM-DD, comma separated)','','text','maxlength="350" placeholder="2027-01-26"'))+
 '<p id="error" role="alert" class="warning"></p>',{label:'Add to timetable',run:x=>{
 const code=x.code.trim().toUpperCase(),section=x.section.trim().toUpperCase();
 try{
  const rows=planMeetings({...x,code,section},sessions(),s.marks);
  if(x.category!=='Regular')(s.electives??={})[code]=x.category;
  else if(s.electives)delete s.electives[code];
  s.courses[code]=x.name.trim();s.manual.push(...rows);day=rows[0].date;go('Timetable');
  if(x.category!=='Regular')electiveCalendar(code)
 }catch(e){$('error').textContent=e.message}
 }});
 const form=modal.querySelector('form'),fields=form.elements;
 let chosen=fields.category.value;
 fields.category.onchange=()=>{chosen=fields.category.value};
 fields.code.oninput=()=>{
  const code=fields.code.value.trim().toUpperCase(),c=s.courses[code];
  fields.name.readOnly=!!c;fields.name.value=c||'';
  fields.category.value=s.electives?.[code]||chosen
 };
 fields.type.onchange=()=>fields.section.value={Lecture:'LEC1',Tutorial:'TUT1',Practical:'PRAC1'}[fields.type.value];
 form.oninput=()=>{
  const n=+fields.count.value,first=fields.date.value;
  $('repeatHint').textContent=(first&&n>1&&n<=26&&Number.isInteger(n)?'Weekly through '+short(shift(first,7*(n-1)))+'. ':'')+
   (fields.category.value==='Regular'?'':'Applies to this course. Review calendar dates after adding.')
 };
 form.oninput()
}
function mark(i){
 let r=sessions().filter(x=>x.date===(page==='Timetable'?day:today()))[i];
 let past=inPast(r);
 showDialog(esc(s.courses[r.code]),'<div class="stack"><p>'+date(r.date)+' · '+r.start+'–'+r.end+' IST<br>'+esc(r.section)+' · '+esc(r.room||r.type)+' · '+hrs(duration(r))+' attendance credit</p>'+
 (past?pick('status','Attendance',['Unmarked','Present','Absent','Cancelled'],s.marks[r.id]):pick('status','Class status',['Scheduled','Cancelled'],s.marks[r.id])+'<small>Mark attendance after class ends.</small>')+(s.manual.includes(r)?advanced(pick('category','Course type for all batches',['Regular','UWE','CCC'],s.electives?.[r.code])+
 btn('drop:'+s.manual.indexOf(r),'Remove class','outline')):'')+'</div>',{label:'Save',run:d=>{
 if(d.category==='Regular'&&s.electives)delete s.electives[r.code];
 if(['UWE','CCC'].includes(d.category))(s.electives??={})[r.code]=d.category;
 if(['Unmarked','Scheduled'].includes(d.status))delete s.marks[r.id];else s.marks[r.id]=d.status;finish()}})
}
function help(){
 showDialog('How Semstr works',`<div class="stack">${btn('quick','Quick tour · 5 steps','primary')}
 <details><summary>Where does my data go?</summary><p>${onlineBuild?'Your personal desk syncs to this SNU account. Demo data is temporary. Check the sync label before closing.':'This browser stores your entries. Clearing site data removes them. Save a backup under Data & connections. This preview does not connect to SNU.'}</p></details>
 <details><summary>How do I review my batches?</summary><p>Choose the ECE draft in setup and keep only matching sections. Other branches can start empty and add weekly classes. Check the full schedule before using forecasts.</p></details>
 <details><summary>How do the hours work?</summary><p>Semstr adds attendance time across all course sections. Practicals count as one hour. Past classes need a mark. Skip hours are the remaining time after reserving enough to hit your target. Allow for whole classes when deciding. Check official records in SAMS.</p></details>
 <details><summary>How do I schedule UWEs and CCCs?</summary><p>Open Timetable → UWE / CCC. Enter one weekly slot per batch. Use Advanced options to skip holidays. Check the dates before saving in Google Calendar. Later changes in Semstr need a separate calendar edit.</p></details>
 <details><summary>Detailed walkthroughs</summary>${btn('full:0','All topics','link')}<div class="actions">${chapters.map(([name,step])=>btn('full:'+step,name,'outline')).join('')}</div></details><small>Uses sample data. Back and Next move between steps. Escape returns to your screen.</small>${page==='Welcome'?btn('demo','Open sample desk','outline'):''}</div>`)
}
function render(){
 theme();app.innerHTML=nav()+(persistent?'':'<p role="alert" class="notice">Browser storage unavailable. Changes may be lost on reload.</p>')+(page==='Welcome'?landing():page==='Setup'?onboarding():desk())+
 '<footer class="wrap summary between"><span>Semstr 0.5 · SNU Delhi NCR</span>'+btn('help','Help centre','link','help')+'</footer>';
 if($('setup'))$('setup').onsubmit=setupSubmit;
 if($('jump'))$('jump').onchange=e=>{if(e.target.value){day=e.target.value;render()}}
}
function finish(){modal.close();save();render();notify(onlineBuild?(mode==='personal'?cloudLabel():'Demo updated'):persistent?'Saved on this browser':'Storage unavailable')}
function go(t){modal.close();page=t;if(t==='Timetable'&&!day)day=today();save();render();scrollTo(0,0)}
document.addEventListener('change',e=>{let i=e.target.dataset.task;if(i!==undefined){s.tasks[i].done=e.target.checked;save();render()}});
document.addEventListener('click',e=>{
 let el=e.target.closest('[data-action]');if(!el)return;
 let [a,v]=el.dataset.action.split(':');
 if(guideState&&!el.closest('#coach'))return;
 if(a in tabs){if(a==='Timetable')day=today();go(a);return}
 switch(a){
 case 'reconnect':startCloud();break;
 case 'transfer':transfer();break;
 case 'upload':chooseImport(v);break;
 case 'backup':backup();break;
 case 'restore':restore();break;
 case 'calendar':exportCalendar();break;
 case 'simulate':simulate();break;
 case 'grade':gradeForm(+v);break;
 case 'scores':scoreForm(+v);break;
 case 'removeScore':el.closest('.scoreline').remove();break;
 case 'prior':priorForm();break;
 case 'steps':{const task=s.tasks[+v],steps=task.steps.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 showDialog(esc(task.title),steps.map((step,i)=>check('part'+i,esc(step),task.checked?.includes(i))).join(''),{label:'Save progress',run:d=>{task.checked=steps.map((x,i)=>i).filter(i=>d['part'+i]);finish()}});break}
 case 'gcal':case 'gexport':case 'folders':linkServices(a).catch(()=>showDialog('Service unavailable','<p>Check your SNU account permissions.</p>'));break;
 case 'mail':case 'sync':(a==='mail'?scanMail():checkCloud()).catch(()=>showDialog('Connection unavailable','<p>Check your SNU sign-in, permissions and internet access. No entries were imported.</p>'));break;
 case 'welcome':db.current='';go('Welcome');break;
 case 'close':modal.close();break;
 case 'theme':db.dark=!db.dark;save();theme();document.querySelector('nav').outerHTML=nav();break;
 case 'focus':focusDay=v;render();break;
 case 'help':help();break;
 case 'demo':modal.close();startDemo();break;
 case 'personal':enter('personal');break;
 case 'setup':if(db.personal){enter('personal');break}setup={step:1,name:'',target:80};go('Setup');break;
 case 'back':setup.step=1;render();break;
 case 'tour':tour(+v);break;
 case 'quick':quickTour();break;
 case 'full':steps=fullSteps;tour(+v);break;
 case 'electives':electiveCalendar();break;
 case 'addElective':addClass(true);break;
 case 'electiveFile':downloadElective(+v);break;
 case 'endtour':endTour();break;
 case 'task':task(v);break;
 case 'assignment':task(undefined,'Assignment');break;
 case 'cycle':{let n=pendingTasks().filter(t=>kindOf(t)==='Assignment').length;assignmentIndex=(assignmentIndex+Number(v)+n)%n;render();break}
 case 'complete':s.tasks[+v].done=true;assignmentIndex=0;finish();break;
 case 'remove':showDialog('Delete task?',btn('delete:'+v,'Confirm deletion','primary'));break;
 case 'delete':s.tasks.splice(+v,1);finish();break;
 case 'settings':settings();break;
 case 'day':day=v;go('Timetable');break;
 case 'prev':case 'next':day=shift(day,a==='prev'?-7:7);render();break;
 case 'class':addClass();break;
 case 'mark':mark(+v);break;
 case 'drop':showDialog('Remove this session?',btn('discard:'+v,'Confirm removal','primary'));break;
 case 'discard':{let [r]=s.manual.splice(+v,1);delete s.marks[r.id];if(!sessions().some(z=>z.code===r.code)){
  delete s.courses[r.code];if(s.electives)delete s.electives[r.code]
 }finish();break}
 case 'target':{let k=Object.keys(s.courses)[+v];showDialog(esc(k)+' target',input('t','Course target (%)',s.targets[k]||'','number','min="1" max="100" placeholder="'+s.target+'"')+'<small>Leave blank to follow your default of '+s.target+'%.</small>',{label:'Save target',run:d=>{if(d.t)s.targets[k]=+d.t;else delete s.targets[k];finish()}});break}
 }
});
if(s)day=today();if(onlineBuild)startCloud();else render();
setInterval(()=>{if(!guideState&&page in tabs&&!modal.open&&mode==='personal'&&!document.hidden&&!document.activeElement.matches('input,select,button'))render()},60000);



