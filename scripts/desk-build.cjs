'use strict'
// Shared release layer for device and cloud builds. Fail on source drift.
const fs=require('node:fs')
function patch(file,apply){
 const path='public/'+file
 let text=fs.readFileSync(path,'utf8')
 const sub=(old,next)=>{
  if(!text.includes(old))throw Error(file+' missing '+old)
  text=text.replace(old,()=>next)
 }
 apply(sub)
 fs.writeFileSync(path,text)
}
for(const file of ['app.js','device-app.js'])patch(file,r=>{
 r('Semstr 0.14.1','Semstr 0.23.0')
 r('const key=',`function courseColor(code,source=s.courses){
 const n=Object.keys(source||{}).indexOf(code)
 return n<0?'var(--accent)':palette[n]||'hsl('+((n*137)%360)+' 62% 44%)'
}
function courseDot(code){return code&&code!=='General'?'<span aria-hidden="true" class="subjectDot" style="--subject:'+courseColor(code)+'"></span>':''}
const key=`)
 r('palette[Object.keys(preview?base:s.courses).indexOf(r.code)%6]','courseColor(r.code,preview?base:s.courses)')
 r('<div class="tile"><div class="datebox">','<div class="tile" ${preview?\'\':\'data-action="mark:\'+i+\'"\'}><div class="datebox">')
 r("ic('class','plus','Add class')","''")
 r("btn('class','Add class','link','plus')","(limit?btn('class','Add class','link','plus'):'')")
 r("</div>'+btn('assignment','Add assignment','','plus')","</div>'")
 r("<strong>${esc(code)}</strong>","<strong>${courseDot(code)}${esc(code)}</strong>")
 r('<section class="card stack"><div class="between"><div><small>${esc(code)}','<section class="card stack subjectCard" style="--subject:${courseColor(code)}"><div class="between"><div><small>${courseDot(code)}${esc(code)}')
 r('<span><strong class="${t.done?', '<span>${courseDot(t.course)}<strong class="${t.done?')
 r('</h2>${esc(t.course)} · ${when}', '</h2>${courseDot(t.course)}${esc(t.course)} · ${when}')
 r("${items.map(t=>`<div class=\"tile\">", "${items.map(t=>(t.done&&t===items.find(x=>x.done)?'<h3>Completed · '+items.filter(x=>x.done).length+'</h3><small>Kept for this semester. Untick to reopen or edit to delete.</small>':'')+`<div class=\"tile\">")
 r("btn('day:'+today(),'Today','outline')+btn('erp'", "(day!==today()?btn('day:'+today(),'Jump to today','outline'):'')+btn('erp'")
 r("btn('simulate','Plan time off','primary')","btn('simulate','Check dates','outline')+btn('findBreak','Find time off','primary')")
 r("case 'simulate':simulate();break;", "case 'simulate':simulate();break; case 'findBreak':findBreak();break;")
 r("case 'removeDraft':removeDraft();break;", "case 'removeDraft':if(writing||conflict){notify('Finish syncing or resolve the conflict first.');break}removeDraft();break;")
 r("+(mode==='personal'?btn('connect','Connect','link'):'')+'</div>':''}", "+'</div>':''}")
 r("btn('newSemester','Start new semester','outline')+pick('accent'", "pick('background','Background',backgrounds,db.background)+pick('accent'")
 r("advanced(pick('first'", "advanced('<a class=\"calendarLink\" href=\"/manual.html\" target=\"_blank\" rel=\"noopener\">Illustrated manual ↗</a>'+btn('newSemester','Start new semester','outline')+pick('first'")
 r("s.name=d.name.trim();s.target=+d.target;const previousAccent", "s.name=d.name.trim();s.target=+d.target;if(backgrounds.includes(d.background)&&db.background!==d.background){db.background=d.background;saveAppearance('background')}const previousAccent")
 r("const appearanceKey=", "const backgrounds=['Tide','Dawn','Forest','Graph paper','Plain']\nconst appearanceKey=")
 r("db.dark=localStorage.getItem", "const wall=localStorage.getItem(appearanceKey+'background');db.background=backgrounds.includes(wall)?wall:'Tide';db.dark=localStorage.getItem")
 r("const root=document.documentElement;root.classList", "const root=document.documentElement;if(root.dataset)root.dataset.wall=db.background||'Tide';root.classList")
 r("Theme and accent are saved", "Theme, background and accent are saved")
 r("Quick tour · 5 steps','primary')}","Quick tour · 8 steps','primary')}<a class=\"calendarLink\" href=\"/manual.html\" target=\"_blank\" rel=\"noopener\">Illustrated manual ↗</a>")
 r("Open Timetable → UWE / CCC. Enter one weekly slot per batch. Use Advanced options to skip holidays.","Open Timetable → Add UWE / CCC. Choose your batch and weekdays. Review the suggested dates.")


})
patch('academics.js',r=>{
 r('<section class="card"><div class="between"><span class="pill">${esc(k)}</span>${ic(\'grade:\'+i,\'edit\',\'Edit \'+k+\' grades\')}','<section class="card subjectCard" style="--subject:${courseColor(k)}"><div class="between"><span class="pill">${courseDot(k)}${esc(k)}</span>')
 r("btn('grade:'+i,'Edit grades','link')","btn('grade:'+i,'Edit grades','link','','Edit '+k+' grades')")
 r("g.credits?'Recorded · '+g.credits+' credits':'Confirm course credits'","g.credits?g.credits+' credits':'0 credits · excluded from GPA'")
 r("let left=100-a.weight,required=left?", "let left=Math.max(0,100-a.weight),required=left>1e-7?")
 r("a.final>=g.goal?", "a.final+1e-7>=g.goal?")
 r("required>100?", "required>100.000001?")
 r("needed on remaining work'}</p>", "needed on remaining work'}</p><small>${gradeHint(a)}</small>")
 r("What-if grades replace only", "For relative grading, 35 passes and a final score strictly above 90 guarantees O. From 35% through 90% inclusive, the letter depends on the normalized class curve. What-if grades replace only")
 r("pick('grade','Recorded grade',list,g.grade)+advanced(pick('plan','What-if grade',list,g.plan)+num", "pick('grade','Recorded grade',list,g.grade)+pick('plan','What-if grade',list,g.plan)+'<small>Use Pending for unknown results. A zero-credit course is excluded from SGPA.</small><p id=\"gradeError\" role=\"alert\"></p>'+advanced(num")
 r("run:d=>{(s.grades??={})[k]", "run:d=>{if(+d.credits===0&&(d.grade!=='Pending'||d.plan!=='Pending')&&!d.zero){$('gradeError').innerHTML=check('zero','Keep this grade outside GPA with zero credits',false);return}(s.grades??={})[k]")
 r("'<p class=\"warning\" id=\"scoreError\"></p>'", "'<p id=\"scorePreview\" class=\"notice\" aria-live=\"polite\"></p><p class=\"warning\" role=\"alert\" id=\"scoreError\"></p>'")
 r("  if(items.some", "  if(+d.best&&new Set(items.filter(x=>x.type==='Quiz').map(x=>x.weight)).size>1){$('scoreError').textContent='Use equal quiz weights when keeping the best scores.';return}\n  if(items.some")
 r("modal.classList.add('wide');", `modal.classList.add('wide');
 function preview(){
  const items=[...modal.querySelectorAll('.scoreline')].map(row=>{
   const field=n=>row.querySelector('[name="'+n+'"]')
   const bonus=field('type').value==='Bonus'
   field('weight').disabled=bonus
   field('weight').required=!bonus
   return {type:field('type').value,score:+field('score').value,weight:bonus?0:+field('weight').value,blank:field('score').value===''}
  })
  $('scorePreview').textContent=gradeHint(assessment(items.filter(x=>!x.blank),+modal.querySelector('[name="best"]').value))
  $('scoreError').textContent=''
 }
 modal.querySelector('form').oninput=preview
 modal.querySelector('form').onclick=e=>{if(e.target.closest('[data-action="removeScore"],[data-action="addScore"]'))queueMicrotask(()=>{if($('scorePreview'))preview()})}
 preview()`)
 r("function simulate(){", "function simulate(from,to){")
 r("const first=sessions().find", "const first=from||sessions().find")
 r("input('to','Through',first,", "input('to','Through',to||first,")
 r("let start=form.elements.from.value,end=form.elements.to.value;", "let start=form.elements.from.value,end=form.elements.to.value;form.elements.to.min=start;if(end<start){list.textContent='Choose an end date on or after your start date.';$('effect').textContent='';return}")
})
fs.appendFileSync('public/academics.js','\n'+fs.readFileSync('src/planner.js','utf8'))
patch('guide.js',r=>{
 r(" ['Attendance','.stats','Know", " ['Timetable','[data-action=\"snuCalendar\"]','Choose your calendar','Check the term dates or upload the one-page academic calendar. Existing classes only change when you confirm.'],\n ['Attendance','.stats','Know")
 r(" ['Tasks','.heading .actions','Capture", " ['Attendance','[data-action=\"findBreak\"]','Find a break','Compare dates around deadlines, exams and your personal targets. Review a suggestion without changing any marks.'],\n ['Tasks','.heading .actions','Capture")
 r("Open Help for detailed walkthroughs.']","Use Assessments to check your remaining goal.'],\n ['Today','nav [data-action=\"settings\"]','Make it yours','Change the background, colour and layout here. The illustrated manual is in Advanced options.'],")
 r("or Today to return.","or Jump to today to return.")
 r("Use Advanced options for projections.","Enter a what-if grade for a projection.")
 r("for(const [i,node] of [coach,ring].entries()){","for(const [i,node] of [[1,ring]]){")
 r("let side=vw-box.right>w+42||box.left>w+42;","let side=steps!==briefSteps&&(vw-box.right>w+42||box.left>w+42);")
 r("const above=!side", "const above=steps!==briefSteps&&!side")
 r("const x=side?","const x=steps===briefSteps?Math.max(12,(vw-w)/2):side?")
 r("let box=highlight.getBoundingClientRect();",`let box=highlight.getBoundingClientRect();
 if(steps===briefSteps&&box.bottom>vh-h-30){
  window.scrollBy(0,Math.min(box.top-16,box.bottom-vh+h+42))
  box=highlight.getBoundingClientRect()
 }`)
 r("duration:270,easing:'cubic-bezier(.2,.75,.25,1)'","duration:390,easing:'cubic-bezier(.22,.8,.25,1)'")
 r("coach.scrollTop=0;coach.focus({preventScroll:true});placeTour();", "coach.scrollTop=0;coach.focus({preventScroll:true});placeTour();if(document.fonts?.ready)document.fonts.ready.then(()=>{if(guideState&&stepIndex===index)placeTour()});")
})
fs.appendFileSync('public/style.css','\n'+fs.readFileSync('src/desk.css','utf8'))
for(const name of ['manual.css'])if(fs.existsSync('docs/'+name))fs.copyFileSync('docs/'+name,'public/'+name)

const book=fs.readFileSync('MANUAL.md','utf8')
const pictures=fs.existsSync('docs/manual-images.json')?JSON.parse(fs.readFileSync('docs/manual-images.json','utf8')):{}
const chapters=book.split('\n## '),intro=chapters.shift().split('\n\n')
const lines=text=>text.trim().split('\n\n').map(t=>{
 if(t.startsWith('<pre>')&&t.endsWith('</pre>'))return '<pre>'+t.slice(5,-6).replaceAll('&','&amp;').replaceAll('<','&lt;')+'</pre>'
 const image=t.match(/^!\[(.+?)\]\(https:\/\/semstr.vercel.app\/(manual-[a-z]+\.jpg)\)$/)
 if(image){
  if(!pictures[image[2]])throw Error('Missing '+image[2])
  const pic=Buffer.from(pictures[image[2]],'base64')
  if(pic[0]!==255||pic[1]!==216)throw Error('Bad image')
  fs.writeFileSync('public/'+image[2],pic)
  return '<figure><a href="/'+image[2]+'"><img loading="lazy" src="/'+image[2]+'" alt="'+image[1]+'"></a><figcaption>'+image[1]+'</figcaption></figure>'
 }
 return '<p>'+t.replaceAll('&','&amp;').replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\[(.+?)\]\((https:\/\/semstr.vercel.app\/.*?)\)/g,'<a href="$2">$1</a>')+'</p>'
}).join('\n')
const nav=chapters.map((c,i)=>'<a href="#part'+i+'">'+c.split('\n')[0]+'</a>').join('')
const sections=chapters.map((c,i)=>'<section id="part'+i+'"><small>'+String(i+1).padStart(2,'0')+'</small><h2>'+c.split('\n')[0]+'</h2>'+lines(c.slice(c.indexOf('\n'))) +'<a href="#contents">Back to contents ↑</a></section>').join('')
fs.writeFileSync('public/manual.html','<!doctype html><html lang="en"><meta charset="utf-8"><title>Using Semstr</title><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="manual.css"><main><header id="contents"><img src="mark.svg" alt="" width="48"><h1>Using Semstr</h1>'+lines(intro[1])+'<nav>'+nav+'</nav></header>'+sections+'</main></html>')

for(const file of ['app.js','device-app.js'])patch(file,r=>{
 r("case 'scores':scoreForm(+v);break;","case 'outline':outlineForm(+v);break; case 'scores':scoreForm(+v);break;")
})
patch('academics.js',r=>{
 r('assessed · ${a.ignored} dropped','assessed · ${g.items.filter(x=>x.pending).length} pending · ${a.ignored} dropped')
 r('function assessment(items,best){','function assessment(items,best){\n items=items.filter(x=>!x.pending);')
 r("btn('scores:'+i,'Assessments','outline')}</div>","btn('scores:'+i,'Assessments','outline')}</div>"+'$'+'{btn("outline:"+i,"Course setup · Slides & sources","outline")}')
 r("v.score??'',0,100,.01,true","v.pending?'':v.score??'',0,100,.01,false")
 r("Enter marks as percentages.","Enter marks as percentages. Leave ungraded scores blank to keep them pending.")
 r("score:+x('score'),weight:", "pending:x('score')==='',score:+x('score'),weight:")
 r("assessment(items,+d.best).weight","assessment(items.map(x=>({...x,pending:false})),+d.best).weight")
})
fs.appendFileSync('public/academics.js','\n'+fs.readFileSync('src/outline.js','utf8'))
require('esbuild').buildSync({stdin:{contents:"export {unzipSync} from 'fflate'",resolveDir:process.cwd()},bundle:true,format:'esm',minify:true,outfile:'public/outline-zip.mjs'})


// Calendar subscriptions and scheduled task visibility
for(const file of ['app.js','device-app.js']){
 patch(file,r=>{
  r('const pendingTasks=()=>s.tasks.filter(t=>!t.done)', 'const pendingTasks=()=>s.tasks.filter(t=>!t.done&&!isScheduled(t))')
  r("${items.map(t=>(t.done", "${all?taskActions():''}${items.map(t=>(t.done")
  r('Untick to reopen or edit to delete.', 'Untick to reopen.')
  r("all?kindOf(t)+' · '","all?taskType(t)+' · '")
  r("all?'No tasks yet.'","all?(s.tasks.length?'No tasks due yet.':'No tasks yet.')")
  r("t.title?'Edit '+kindOf(t).toLowerCase()", "t.title?'Edit '+taskType(t).toLowerCase()")
  r("['Assignment','Task'],t.title?kindOf(t):kind)", "['Assignment','Task','Exam','Quiz','Academic date'],t.title?taskType(t):kind)+'<small>Exams and quizzes appear in Tasks seven days before their date. Assignments appear immediately. Choose Academic date to include another date on a timetable link. Task stays off subscription links.</small>'")
  r("let item={...t,...d,title:d.title.trim()", "let item={...t,...d,calendarId:t.calendarId||crypto.randomUUID(),eventType:d.kind,kind:d.kind==='Assignment'?'Assignment':'Task',title:d.title.trim()")
  r("case 'remove':showDialog('Delete task?',btn('delete:'+v,'Confirm deletion','primary'));break;","case 'remove':taskRemoval(+v);break;")
  r("case 'delete':s.tasks.splice(+v,1);finish();break;", "case 'clearDone':taskRemoval('done');break;case 'pickTasks':taskRemoval('pick');break;case 'scheduled':scheduledDates();break;case 'feed':calendarSettings(v);break;")
 })
 fs.appendFileSync('public/'+file,'\n'+fs.readFileSync('src/tasks.js','utf8'))
}
for(const file of ['data.js','device-data.js'])patch(file,r=>{
 r("let item={title:t.title.slice(0,90),kind:", "let item={calendarId:crypto.randomUUID(),eventType:['Quiz','Exam','Assignment'].includes(t.kind)?t.kind:taskType({title:t.title,kind:'Task'}),title:t.title.slice(0,90),kind:")
 r(' Verify your batch, date and time.', ' Exams and quizzes appear in Tasks seven days before their date. Verify your batch, date and time.')
 if(file==='data.js')r('<h3>Keep a copy</h3>',"${active?btn('feed:status','Google Calendar sync','outline'):''}<h3>Keep a copy</h3>")
 else r('<h3>Keep a copy</h3>','<small>Automatic Google Calendar sync requires a signed-in cloud desk. You can export a calendar file here.</small><h3>Keep a copy</h3>')
})
patch('academics.js',r=>{
 r('rows.push(...pendingTasks().map','rows.push(...s.tasks.filter(t=>!t.done).map')
})

// Keep the same five destinations. Put connection settings in one place.
for(const prefix of ['','device-']){
 patch(prefix+'app.js',r=>{
  r("${mode==='personal'?btn('connect','Connect','link'):''}",'')
  r("case 'connect':Connect.open();break;", "case 'senders':senderList(v);break; case 'connect':Connect.open();break;")
  r("btn('connect','Connect a portal','outline')+btn('upload:classes','Upload timetable CSV','outline')+btn('class','Add class manually','outline')", "btn('class','Add class manually','outline')+'<details><summary>More ways to import</summary><div class=\"stack\">'+btn('connect','Connect a portal','outline')+btn('upload:classes','Upload timetable CSV','outline')+'</div></details>'")
  r("let banner=assignmentBanner();", "let banner=assignmentBanner();if(mode==='personal'&&!sessions().length&&!s.tasks.length)return '<section class=\"card stack\"><h2>Start with your timetable</h2><p>Add your classes once to set up Attendance and Grades. You can add deadlines from Tasks at any time.</p><div class=\"actions\">'+btn('erp','Import ERP PDF','primary')+btn('class','Add class manually','outline')+'</div><small>Use Data &amp; connections for Gmail senders, Blackboard and calendar options.</small>'+btn('quick','Take a quick tour','link')+'</section>'")
 })
 fs.appendFileSync('public/'+prefix+'app.js','\n'+fs.readFileSync('src/senders.js','utf8'))
 patch(prefix+'data.js',r=>{
  r('function validateDesk(d){',`function validateDesk(d){
 if(d?.inboxFilter!==undefined){
  const v=d.inboxFilter
  if(typeof v?.only!=='boolean'||!Array.isArray(v.addresses)||v.addresses.some(x=>typeof x!=='string')||JSON.stringify(parseSenders(v.addresses.join(',')))!==JSON.stringify(v.addresses))throw Error('Check Gmail sender addresses')
 }`)
  const path='public/'+prefix+'data.js',src=fs.readFileSync(path,'utf8')
  const block=src.slice(src.indexOf("showDialog('Data & connections'"),src.indexOf('function chooseImport'))
  const device=!!prefix
  r(block,"showDialog('Data & connections','<div class=\"stack\"><h3>Connections</h3>'+btn('senders','Gmail senders','outline')+btn('connect','Semstr Connect','outline')+'<small>Check linked tabs, review imports and set up Blackboard.</small>'+"+
   (device?"'<small>Use a cloud desk for Google Calendar sync.</small>'":"(active?btn('feed:status','Google Calendar sync','outline'):'')")+
   "+'<h3>Import</h3><div class=\"actions\">'+btn('erp','ERP timetable PDF','outline')+btn('upload:deadline','Deadlines','outline')+btn('upload:sams','Attendance','outline')+btn('upload:classes','Timetable CSV','outline')+'</div><details><summary>Backups, exports and storage</summary><div class=\"stack\">'+btn('backup','Backup JSON','outline')+btn('restore','Restore backup','outline')+btn('calendar','Export calendar','outline')+'<small>Includes classes and unfinished work. Avoid importing the same events twice.</small>'+(active?btn('sync','Check "+(device?'device':'cloud')+" copy','outline')+btn('copyDesk','"+(device?'Copy to cloud':'Copy from this device')+"','outline'):'')+'</div></details></div>')\n}\n")
 })
}

for(const f of ['notices.js','notice-ui.js'])fs.appendFileSync('public/parser.js','\n'+fs.readFileSync('src/'+f,'utf8'))
patch('parser.js',r=>{
 r('function deadlineCandidates(raw,meta={}){','function deadlineCandidates(raw,meta={}){if(!/BEGIN:VCALENDAR|^MIME-Version:|^From:/im.test(raw)&&String(raw).length<=1600){const hit=parseSingleNotice([meta.subject,raw].filter(Boolean).join("\\n"),meta);if(hit)return [hit]}')
})
fs.appendFileSync('public/cloud.js','\n'+fs.readFileSync('src/refresh.js','utf8'))
patch('cloud.js',r=>r("cloudRev=result.rev;cloudSaved=json;updateCloud('Synced')","cloudRev=result.rev;cloudSaved=json;updateCloud('Synced');signalDeskSaved()"))
for(const prefix of ['','device-']){
 fs.appendFileSync('public/'+prefix+'app.js','\n'+fs.readFileSync('src/diagnostics.js','utf8'))
 patch(prefix+'app.js',r=>r("case 'senders':","case 'diagnose':checkConnections();break;case 'senders':"))
 patch(prefix+'data.js',r=>{
  r("<h3>Connections</h3>'+btn('senders'","<h3>Connections</h3>'+btn('diagnose','Connection check','outline')+btn('senders'")
  r("accepted.push({item,missing:!t.time", "accepted.push({item,weight:proposedWeight(t),missing:!t.time")
  r("reviewList('Check deadlines',accepted.map","const weights=accepted.map((x,i)=>({w:x.weight,i})).filter(x=>x.w);reviewList('Check deadlines',accepted.map")
  r("</small></span>'),accepted.length+", "</small></span>').concat(weights.map(x=>gradeChoice(x.w))),accepted.length+")
  r("ids=>{s.tasks.push(...ids.map(i=>accepted[i].item));assignmentIndex=0}", "ids=>{const picks=ids.filter(i=>i<accepted.length),extras=ids.filter(i=>i>=accepted.length).map(i=>weights[i-accepted.length]);if(extras.some(x=>!picks.includes(x.i)))return 'Select the corresponding deadline too.';const error=addPendingWeights(extras.map(x=>x.w));if(error)return error;s.tasks.push(...picks.map(i=>accepted[i].item));assignmentIndex=0}")
  r("LECTURE|LEC|L|TUTORIAL|TUT|T|PRACTICAL|PRAC|LAB|P","LECTURE|LECL?|L|TUTORIAL|TUTT?|T|PRACTICAL|PRAC|PRAP|LAB|P")
  r("m=>m[1][0]+Number(m[2])","m=>(m[1]==='LAB'?'P':m[1][0])+Number(m[2])")
 })
}

for(const prefix of ['','device-']){
 patch(prefix+'app.js',r=>{
  r("s.base?draft.filter(r=>","s.base?draft.filter(r=>!s.hiddenSamples?.includes(r.id)&&")
  r("case 'removeDraft':","case 'manageClasses':manageClasses();break; case 'removeDraft':")
  r('<div class="actions">${mode===\'demo\'?btn(db.personal?', '<div class="actions">${[\'Timetable\',\'Attendance\'].includes(page)&&sessions().length?btn(\'manageClasses\',\'Manage classes\',\'outline\'):\'\'}${mode===\'demo\'?btn(db.personal?')
 })
 patch(prefix+'data.js',r=>r('check(d.sections.every', "if(d.hiddenSamples!==undefined)check(Array.isArray(d.hiddenSamples)&&d.hiddenSamples.every(id=>draft.some(r=>r.id===id)));check(d.sections.every"))
 fs.appendFileSync('public/'+prefix+'app.js','\n'+fs.readFileSync('src/manage-classes.js','utf8'))
}

// Blackboard review is local until saved. The existing calendar feed excludes eventType Task.
for(const prefix of ['','device-']){
 patch(prefix+'app.js',r=>{
  r("case 'manageClasses':","case 'bbCalendar':Connect.calendarChoice(+v);break;case 'manageClasses':")
  r("page==='Tasks'?taskCard(true)", "page==='Tasks'?((mode==='personal'?'<div id=\"bbQueue\" class=\"stack\"></div>':'')+taskCard(true))")
  r('let todo=pendingTasks().filter', 'let todo=(all?s.tasks.filter(t=>!t.done&&(!isScheduled(t)||t.bbType)).sort((a,b)=>a.due.localeCompare(b.due)):pendingTasks()).filter')
  r("${t.steps?btn('steps:'","${all&&t.bbType&&typeof Connect!=='undefined'?Connect.calendarButton(t):''}${t.steps?btn('steps:'")
  r("all?taskType(t)+' · '","all?(t.bbType?'Blackboard · '+esc(t.bbType):taskType(t))+' · '")
  if(!prefix){
   r("${all?taskActions():''}", "${all?taskActions():''}${all&&mode==='personal'?btn('feed:status','Google Calendar sync','link'):''}")
   r("pick('background','Background'", "(mode==='personal'?check('bbAuto','Automatically add high-confidence Blackboard dates',s.bbAuto===true)+'<small>Off by default. With Connect on Automatic, matched dates save to Tasks and your calendar feed. Anyone with your link can see them. Other dates wait in Tasks for review.</small>':'')+pick('background','Background'")
   r("s.name=d.name.trim();s.target=+d.target;", "if(mode==='personal')s.bbAuto=!!d.bbAuto;s.name=d.name.trim();s.target=+d.target;")
  }
 })
}
