'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const example='MAT1004 – Quiz 1 Announcement\nDear students,\nQuiz 1 for Engineering Mathematics II will be conducted on 18 January 2027 at 10:00 AM. The quiz carries 10% weightage.\nVenue: B101.'
const fixture=()=>({name:'Student',courses:{MAT1004:'Engineering Mathematics II'},manual:[{id:'demo',date:'2027-01-18',type:'Lecture',code:'MAT1004',start:'10:00',end:'11:00',section:'LEC2',room:''}],base:false,sections:[],targets:{},marks:{},tasks:[],target:80,widgets:['Tasks'],inboxFilter:{only:true,addresses:['faculty@example.edu']}})
async function check(prefix){
 const elements={dialog:{open:false},health:{isConnected:true}},doc=Object.assign(new EventTarget(),{getElementById:k=>elements[k]??={}})
 let fetchDesk=async()=>({json:JSON.stringify(fixture()),rev:1}),commits=0
 const hosted={device:!!prefix,authenticated:()=>true,attendanceId:()=>1,request:async method=>{if(method==='calendarLink')return {active:false};if(method==='readDesk')return fetchDesk();throw Error('Unexpected write')}}
 const ctx=vm.createContext({Blob,hosted,fixture,crypto:globalThis.crypto,window:new EventTarget(),document:doc,setInterval(){},setTimeout,clearTimeout,DailySams:require('../extension/sams.js'),samsPanel:{ask:async()=>null},done(){commits++}})
 const run=x=>vm.runInContext(x,ctx)
 for(const key of ['schedule',prefix+'cloud','connect-panel',prefix+'app','term-gpa','academics','parser',prefix+'data','classes'])run(fs.readFileSync('public/'+key+'.js','utf8'))
 run("s=db.personal=fixture();mode='personal';page='Tasks';cloudSaved=JSON.stringify(s);cloudRev=1;render=()=>{};finish=done;showDialog=(title,html,action)=>{globalThis.review={title,html,action};modal.open=true}")
 if(!prefix){
  const requests=[]
  const original=hosted.request
  elements.linkProgress={isConnected:true}
  elements.dialog.addEventListener=()=>{}
  ctx.location={origin:'https://semstr.vercel.app'}
  ctx.confirm=()=>true
  hosted.request=async(method,op)=>{
   assert.equal(method,'calendarLink');requests.push(op)
   return op==='status'?{active:false}:{active:true,schedule:true,secret:'f'.repeat(64)}
  }
  await run("calendarSettings('status')")
  assert.match(ctx.review.html,/feed:create_schedule/)
  assert.match(ctx.review.html,/MAT1004 · Engineering Mathematics II · LEC2/)
  assert.match(ctx.review.html,/Import deadlines from an .ics file/)
  assert.deepEqual(requests,['status'])
  await run("calendarSettings('create_schedule')")
  assert.match(ctx.review.html,/Active link · Timetable and deadlines/)
  assert.match(ctx.review.html,/api\/calendar\?feed=f{64}/)
  assert.deepEqual(requests,['status','create_schedule'])
  hosted.request=original
  assert.equal(run("taskType({eventType:'Academic date'})"),'Academic date')
  assert.doesNotMatch(run("calendarPreview({...s,marks:{demo:'Cancelled'}})"),/LEC2/)
  assert.doesNotMatch(fs.readFileSync('public/data.js','utf8'),/Import from Google Calendar/)
 }
 {
  const bb=run('Connect')
  const q={id:'a',source:'Blackboard',item:{type:'due',code:'MAT1004',batches:['L2'],title:'Quiz 1',date:'2099-02-04',time:'10:00',inferred:false,kind:'Quiz'}}
  const edit=fields=>({...q,id:'b',item:{...q.item,...fields}})
  run("s=db.personal=fixture();s.grades={MAT1004:{notice:{bb:true}}}")
  assert.equal(bb.autoBB([q]),0)
  assert.equal(bb.blackboardDates([edit({batches:['L3']})]).length,0)
  bb.saveBB(bb.blackboardDates([q])[0],false)
  assert.doesNotMatch(run('calendarPreview(s)'),/Quiz 1/)
  assert.match(run('taskCard(true)'),/Quiz 1/)
  if(!prefix){
   bb.calendarChoice(0);ctx.review.action.run({})
   assert.match(run('calendarPreview(s)'),/Quiz 1/)
   bb.calendarChoice(0);ctx.review.action.run({})
   assert.doesNotMatch(run('calendarPreview(s)'),/Quiz 1/)
  }
  run('s.tasks=[];s.bbAuto=true')
  assert.equal(bb.blackboardDates([q]).length,0)
  run('s.bbAccepted=[]')
  for(const queue of [[q,edit({date:'2099-02-05'})],[edit({time:''})],[edit({inferred:true})],[edit({weight:10})],[{...q,source:'Inbox'}]])
   assert.equal(bb.autoBB(queue),0)
  assert.equal(bb.autoBB([q]),prefix?0:1)
  assert.equal(bb.autoBB([edit({time:'11:30'})]),0)
  if(!prefix)assert.match(run('taskCard(true)'),/On calendar feed/)
  run('s=db.personal=fixture();cloudSaved=JSON.stringify(s);modal.open=false')
  commits=0
 }
 const manual=text=>run('deadlineCandidates')(text,{anchor:'2026-12-30'})
 for(const line of ['MAT1004 Quiz 1 on 18 January 2027 at 10:00 AM',example,'MAT1004 Quiz 1 at 10am on Jan 18, 2027']){
  const dates=manual(line)
  assert.equal(dates.length,1);assert.equal(dates[0].time,'10:00');assert.equal(dates[0].due,'2027-01-18')
 }
 for(const score of [35,75,90]){
  const hint=run('gradeHint')({weight:100,final:score})
  assert.match(hint,/normalized class curve/);assert.doesNotMatch(hint,/guaranteed/)
 }
 assert.match(run('gradeHint')({weight:100,final:90.01}),/O guaranteed/)
 const rows=manual(example)
 assert.equal(rows[0].weight,10)
 assert(!run('noticeAssessment')('MAT1004 Quiz on 18 Jan 2027 or 20 Jan 2027','2026-12-30'))
 assert(!run('noticeAssessment')('MAT1004 Quiz postponed to 18 Jan 2027','2026-12-30'))
 assert(!run('noticeWeight')('All quizzes together carry 10% weightage'))
 assert(!run('noticeWeight')('Quiz 1 minimum passing score 10%'))
 assert.equal(run('noticeAssessment')('MAT1004 Quiz 1 Dec. 19, 2026 at 5 pm Quiz 1 Dec. 19, 2026 at 5 pm','2026-12-01').time,'17:00')
 assert.equal(run('noticeDate')('Exam Date: Dec 19, 2026 Time: 9:30am','2026-12-01').time,'09:30')
 assert(!run('matchesBatch')({...rows[0],context:'PRAP7'},fixture().manual))
 run('reviewTasks')(rows);assert.match(ctx.review.html,/Grades.*10%/)
 ctx.review.action.run({item1:'on'});assert.equal(commits,0)
 ctx.review.action.run({item0:'on'});assert.equal(run('s.tasks.length'),1);assert(!run('s.grades'))
 run('s=db.personal=fixture()');run('reviewTasks')(rows);ctx.review.action.run({item0:'on',item1:'on'})
 assert.equal(run('s.grades.MAT1004.items[0].weight'),10)
 assert.equal(run('s.grades.MAT1004.items[0].pending'),true)
 assert.equal(run('assessment(s.grades.MAT1004.items).weight'),0)
 assert(!run('proposedWeight')(rows[0]))
 assert(run('addPendingWeights')([{code:'MAT1004',label:'Exam',weight:95}]))
 assert.equal(run('s.grades.MAT1004.items.length'),1)
 assert(run('validateDesk(s)'))
 assert.equal(run("TermGPA.rollover(s,'Next',null).inboxFilter.addresses.length"),1)
 run('s=db.personal=fixture();cloudSaved=JSON.stringify(s)')
 await run('checkConnections()')
 assert.match(elements.health.innerHTML,/Not detected/)
 assert.match(elements.health.innerHTML,prefix?/Device desk/:/server revision matches/)
 assert.equal(elements.health.innerHTML.includes('feed:status'),!prefix)
 ctx.samsPanel.ask=async()=>({enabled:true,controls:{version:'0.19.2',auto:true,sources:{Inbox:true},links:{Inbox:1},senderCount:1},last:{Inbox:{at:Date.now()}}})
 await run('checkConnections()');assert.match(elements.health.innerHTML,/1 allowed sender/);assert.match(elements.health.innerHTML,/Last read/)
 if(prefix)return
 ctx.samsPanel.ask=async()=>({enabled:true,controls:{version:'0.19.1',sources:{},links:{}},sams:{error:'No classes reported by SAMS.'}})
 await run('checkConnections()')
 assert.match(elements.health.innerHTML,/Update to Connect 0\.19\.2/)
 assert.match(elements.health.innerHTML,/No classes reported by SAMS/)
 assert.doesNotMatch(elements.health.innerHTML,/Last check failed/)
 const updated={...fixture(),target:91}
 fetchDesk=async()=>({rev:2,json:JSON.stringify(updated)})
 await run('refreshDesk(true)');assert.equal(run('cloudRev'),1)
 run('modal.open=false');await run('refreshDesk(true)');assert.equal(run('cloudRev'),2);assert.equal(run('s.target'),91)
 let resolve
 fetchDesk=()=>new Promise(r=>{resolve=r})
 const waiting=run('refreshDesk(true)');run('s.target=86')
 resolve({rev:3,json:JSON.stringify(fixture())});await waiting
 assert.equal(run('cloudRev'),2);assert.equal(run('s.target'),86)
 run('s.target=91;writing=true');await run('refreshDesk(true)');assert.equal(run('cloudRev'),2)
 run('writing=false');fetchDesk=async()=>({rev:4,json:'{}'})
 await run('refreshDesk(true)');assert.equal(run('s.target'),91);assert.equal(run('cloudRev'),2)
}
Promise.all(['','device-'].map(check)).then(()=>console.log('Reviewed weights, diagnostics, missing extension, rollover, cloud refresh and edit protection passed.')).catch(e=>{console.error(e);process.exitCode=1})
