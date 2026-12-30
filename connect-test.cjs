'use strict'
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const {unzipSync}=require('fflate')
const S=require('./sams.js')
fs.mkdirSync('public',{recursive:true})
require('./sams-build.cjs')
const zip=unzipSync(fs.readFileSync('public/Semstr-Connect.zip'))
const source=n=>Buffer.from(zip[n]).toString('utf8')
const manifest=JSON.parse(source('manifest.json'))
assert.equal(manifest.version,'0.19.1')
assert(!JSON.stringify(manifest).includes('<all_urls>'))
for(const file of Object.keys(zip))if(file.endsWith('.js'))new vm.Script(source(file))
const bb='https://blackboard.snu.edu.in',snu='https://example.snu.edu.in',gmail='https://mail.google.com'
const now=Date.parse('2027-01-12T10:00:00+05:30')
class Clock extends Date{static now(){return now}}
function scan(origin,innerText,selection='',cells=[],blocked=false){
 const document={body:{innerText},getSelection:()=>selection,querySelector:q=>q.includes('password')&&blocked?{}:null,querySelectorAll:q=>q.startsWith('th,')||q==='table'?cells:[]}
 return JSON.parse(JSON.stringify(vm.runInNewContext(source('read.js'),{document,location:new URL(origin),Date:Clock})))
}
const line='ABC1001 L2 Assignment 2 due 14 January 2027 5:00 PM'
const data=scan(bb,line)
assert.equal(data.items.length,1)
assert.equal(data.items[0].time,'17:00')
assert.equal(data.items[0].date,'2027-01-14')
assert.deepEqual(data.items[0].batches,['L2'])
assert.equal(scan(gmail,line).items.length,0)
assert.equal(scan(bb,'ABC1001 Assignment due 1/14/27, 11:59 PM').items[0].time,'23:59')
assert.equal(scan(bb,'ABC1001 Assignment due 1/4/27, 11:59 PM').items.length,0)
assert.deepEqual(scan(gmail,'unrelated',line).items,data.items)
assert.equal(scan('https://snu.edu.in.example.org',line),null)
assert.equal(scan(bb,line,'',[],true),null)
assert.equal(scan(bb,'ABC1001 L2 Assignment 2 submitted').items[0].type,'submitted')
assert.equal(scan(bb,'ABC1001 L2 Assignment 2 not submitted').items.length,0)
assert.equal(scan(bb,'ABC1001 L2 class cancelled on 14 January 2027 10:00 AM').items[0].type,'cancel')
assert.equal(scan(bb,'ABC1001 assignment 2 due 14 January 2027 11:00 PST').items.length,0)
const gpa=scan(snu,'Student term information\nSpring 2027\nABC 1001 Example 3.00 A\nGPA: 8.000')
assert.deepEqual(gpa.items,[{type:'gpa',name:'Spring 2027',gpa:8,credits:3}])
const cell=(x,y,innerText)=>({innerText,getClientRects:()=>[1],querySelector:()=>null,getBoundingClientRect:()=>({top:y,width:40,left:x*100})})
const cells='Monday Tuesday Wednesday Thursday Friday Saturday Sunday'.split(' ').map((v,i)=>cell(i,0,v+'\n'+(11+i)+' Jan'))
cells.push(cell(1,40,'ABC 1001 - L2\nLecture\n10:00AM - 11:00AM\nA110'))
const schedule=scan(snu,'My Weekly Schedule\n11 January 2027 - 17 January 2027','',cells)
assert.equal(schedule.items[0].grid.rows[0].date,'2027-01-12')
assert.equal(schedule.items[0].grid.rows[0].section,'LEC2')
const tr=t=>({...cell(0,0,t),cells:t.split('|').map(innerText=>({innerText}))})
const table={getClientRects:()=>[1],rows:[tr('Course Code|Course Component|Course Description|Class Start Time|Class End Time|Attendance Status'),tr('ABC1001|LECL2|Sample|10:00:00|11:00:00|P')]}
assert.equal(scan(snu,'Daily Attendance View 2027-01-11','',[table]).items[0].report.rows[0].status,'P')
const exams={...table,rows:[tr('ABC1001 20 January 2027 2:00 PM')]}
assert.equal(scan(snu,'Exam Schedule','',[exams]).items[0].time,'14:00')
const s={tasks:[],courses:{ABC1001:'Example'},marks:{}},session={...schedule.items[0].grid.rows[0],date:'2027-01-14',id:'1'}
const C=vm.runInNewContext(fs.readFileSync('connect-panel.js','utf8')+'\nConnect',{s,crypto:globalThis.crypto,window:{addEventListener(){}},Date:Clock,clock:()=>S.local(now),sessions:()=>[session],goodTime:()=>true,goodDate:S.dateOK,DailySams:S})
const due=data.items[0]
assert(!C.suggestion({...due,batches:['T2']}))
assert(!C.suggestion({...due,batches:['L3']}))
C.suggestion(due).apply()
assert(!C.suggestion(due))
assert.equal(C.reminders().length,2)
const before=JSON.stringify(s)
assert.equal(C.reminders().find(x=>x.type==='deadline').at,Date.parse('2027-01-13T17:00:00+05:30'))
assert.equal(C.reminders().find(x=>x.type==='class').at,Date.parse('2027-01-14T09:50:00+05:30'))
assert.equal(JSON.stringify(s),before)
for(const title of ['Assignment','Exam','Quiz']){
 const item={title,kind:title==='Assignment'?'Assignment':'Task',due:'2027-02-01T00:05',done:false}
 s.tasks.push(item)
 const expected=Date.parse('2027-01-31T00:05:00+05:30')
 assert.equal(C.reminders().filter(e=>e.at===expected).length,1)
 assert(!C.reminders().some(e=>e.at===expected+23*3600000))
 item.done=true;assert(!C.reminders().some(e=>e.at===expected))
 item.done=false;item.due='2027-01-13T09:00'
 assert.equal(C.reminders().length,2)
 s.tasks.pop()
}
C.suggestion({...due,time:'18:00'}).apply()
assert.equal(s.tasks.length,1)
assert.equal(s.tasks[0].due,'2027-01-14T18:00')
C.suggestion({...due,type:'submitted'}).apply()
C.suggestion({...due,type:'cancel',time:'10:00'}).apply()
assert.equal(C.reminders().length,0)
assert.equal(s.marks['1'],'Cancelled')
console.log('Packaged reader passed · notices, submissions, cancellations, selected email, ERP week, GPA, batch filtering, changes and duplicates')
async function exercise(){
 const storage={},events={},alarms=new Map(),notifications=[]
 const on=key=>({addListener:f=>events[key]=f})
 const chrome={storage:{local:{setAccessLevel:async()=>{},get:async()=>structuredClone(storage),set:async x=>Object.assign(storage,structuredClone(x)),remove:async k=>delete storage[k]}},
 alarms:{clear:async n=>alarms.delete(n),create:async(n,v)=>alarms.set(n,v.when),onAlarm:on('alarm')},
 action:{setBadgeText:async()=>{}},permissions:{contains:async()=>true,remove:async()=>true},
 runtime:{id:'demo',getURL:n=>'chrome-extension://demo/'+n,onInstalled:on('installed'),onStartup:on('start'),onMessage:on('msg')},
 notifications:{create:async a=>notifications.push(a)},scripting:{registerContentScripts:async()=>{},unregisterContentScripts:async()=>{}}}
 let time=now
 const context=vm.createContext({Date:class extends Date{static now(){return time}},crypto:globalThis.crypto,TextEncoder,URL,chrome,importScripts:(...files)=>files.forEach(f=>vm.runInContext(source(f),context))})
 vm.runInContext(source('sams-worker.js'),context)
 const owner='00000000-0000-0000-0000-000000000011'
 const desk={id:'demo',origin:S.site,frameId:0,tab:{id:1}},portal={...desk,origin:bb},popup={id:'demo',url:'chrome-extension://demo/popup.html'}
 const send=(kind,sender=desk,extra={})=>new Promise(r=>events.msg({owner,kind,...extra},sender,r))
 assert.equal(await send('bridgeOn',portal),undefined)
 assert((await send('bridgeOn',desk,{device:true})).enabled)
 assert.equal((await send('summary',popup)).device,true)
 assert.equal((await send('bridgeOff')).enabled,false)
 assert((await send('bridgeOn')).enabled)
 assert.equal((await send('summary',popup)).device,false)
 assert((await send('bridgeInfo',desk,{owner:owner.replace('11','22')})).other)
 assert.equal(await send('stream',portal,{data}),undefined)
 assert((await send('watch',popup,{on:true})).watch)
 assert.equal(await send('stream',{...portal,frameId:1},{data}),undefined)
 assert.equal((await send('stream',portal,{data})).added,1)
 assert.equal((await send('stream',portal,{data})).added,0)
 const info=await send('bridgeInfo')
 assert.equal(info.last.Blackboard.at,now)
 await send('bridgeDismiss',desk,{ids:[info.queue[0].id]})
 assert.equal((await send('stream',portal,{data})).added,0)
 const mem={},seenTabs=[],tabList=[{id:6,url:bb+'/list'},{id:7,url:'https://erp.snu.edu.in/schedule'},{id:8,url:'https://mail.google.com/mail'}]
 chrome.storage.session={get:async()=>structuredClone(mem),set:async v=>Object.assign(mem,v),remove:async k=>delete mem[k]}
 let active,opened=0
 chrome.tabs={query:async()=>[active],get:async id=>tabList.find(t=>t.id===id),create:async()=>({id:100+opened++})}
 chrome.scripting.executeScript=async({target,files})=>{
  assert.equal(files[0],'linked.js')
  seenTabs.push(target.tabId)
  return [{result:{source:['Blackboard','SNU','Selected email'][target.tabId-6],items:[]}}]
 }
 const control=(setting,on,extra)=>send('bridgeControl',desk,{setting,on,...extra})
 chrome.permissions.contains=async()=>false
 const request=await control('remind',true)
 assert.match(request.controls.message,/Chrome approval/)
 const approval=mem.approval,tab={...popup,tab:{id:100},frameId:0}
 assert(!request.remind)
 chrome.permissions.contains=async()=>true
 assert(!(await send('approveFeature',tab,{id:'bad',setting:'remind'})).enabled)
 assert((await send('approveFeature',tab,{id:approval.id,setting:'remind'})).enabled)
 assert(!(await send('approveFeature',tab,{id:approval.id,setting:'remind'})).enabled)
 assert(!(await control('remind',false)).remind)
 opened=0
 for(active of tabList)assert((await send('linkReport',popup)).linked)
 assert.equal((await send('bridgeInfo')).controls.links.SNU,1)
 assert((await send('bridgeCheck',desk,{owner:owner.replace('11','33')})).other)
 assert.equal(seenTabs.length,0)
 await send('bridgeCheck')
 assert.deepEqual(seenTabs.splice(0),[6,7,8])
 await control('Blackboard',false);await control('auto',true)
 assert(alarms.has('semstr-auto'))
 await events.alarm({name:'semstr-auto'})
 assert.deepEqual(seenTabs.splice(0),[7])
 await control('Selected email',false)
 await control('once',false,{when:time+120000})
 assert.equal(alarms.get('semstr-once'),time+120000)
 time+=120000;await events.alarm({name:'semstr-once'});await events.alarm({name:'semstr-once'})
 assert.deepEqual(seenTabs.splice(0),[7])
 await control('once',false,{when:time+120000})
 await control('auto',false)
 assert(!alarms.has('semstr-auto')&&!alarms.has('semstr-once'))
 await events.alarm({name:'semstr-auto'})
 assert.equal(seenTabs.length,0)
 await send('enable',desk,{days:[],manual:true})
 assert(storage.config.paused)
 await send('bridgeCheck')
 assert.equal(opened,1)
 await control('auto',true);assert(!storage.config.paused)
 await control('auto',false);assert(storage.config.paused)
 await send('disable')
 tabList[1].url='https://wrong.example'
 const report=(await send('bridgeCheck')).controls.report
 assert.match(report.results.join(' '),/relink/)
 await control('clearLinks',true);assert.equal(mem.links,undefined)
 await control('Blackboard',true);await control('Selected email',true)
 // Exercise the actual bundled function as Chrome would, outside the worker.
 const realScript=chrome.scripting.executeScript
 active=tabList[2];active.url=gmail+'/mail/u/0/#inbox'
 let account='demo@snu.edu.in',rowsRead=0
 const examples=[
 ['MAT1004 Quiz 2','on 14 January 2027 at 3:30 PM private content'],
 ['MAT1004 Quiz 2','on 14 January 2027 at 3:30 PM private content'],
 ['ABC1001 LECL2 Exam','21 January 2027 at 11:00 AM'],
 ['Assignment 3 deadline','2027-01-19 18:00'],
 ['Exam login OTP','20 January 2027'],
 ['Quiz postponed to','22 January 2027'],
 ['Exam','03/04/2027'],
 ['Exam','23 January 2027 or 24 January 2027'],
 ['MAT1004 CED1002 Exam','24 January 2027'],
 ['Quiz','5 January 2027'],['Private letter','19 January 2027'],
 ['Exam','tomorrow'],['Exam','11 June 2030']
 ]
 const visible={getClientRects:()=>[{}],querySelectorAll:()=>[{getAttribute:k=>k==='email'?'teacher@snu.edu.in':'Ada Teacher'}]}
 const gmailDoc={querySelector:()=>null,querySelectorAll:q=>{
  if(q.includes('aria-label'))return [{...visible,getAttribute:()=>'Google Account: Demo ('+account+')'}]
  rowsRead++
  return examples.map(([subject,preview])=>({...visible,querySelector:sel=>({innerText:sel==='.bog'?subject:preview})}))
 }}
 chrome.scripting.executeScript=async({target,func,args})=>{
  assert.equal(target.tabId,8)
  const result=await vm.runInNewContext('('+func.toString()+')(pin,rules,only)',{pin:args[0],rules:args[1],only:args[2],document:gmailDoc,location:new URL(active.url),Date:Clock,TextEncoder,crypto:globalThis.crypto})
  return [{result:structuredClone(result)}]
 }
 await control('SNU',false);await control('Blackboard',false)
 await control('auto',true)
 assert(!(await send('bridgeInfo')).controls.sources.Inbox)
 assert.match((await control('Inbox',true)).controls.message,/Link SNU inbox/)
 assert.equal(await send('linkInbox',desk),undefined)
 account='demo@gmail.com'
 assert((await send('linkInbox',popup)).error);assert.equal(rowsRead,0)
 account='demo@snu.edu.in'
 assert((await send('linkInbox',popup)).linked)
 assert(alarms.has('semstr-auto'))
 assert.equal(rowsRead,1)
 const snap=await send('bridgeInfo')
 assert.equal(snap.last.Inbox.count,3,JSON.stringify(snap.queue))
 assert.deepEqual(Array.from(snap.queue,x=>x.item.kind),['Quiz','Exam','Assignment'])
 assert.equal(snap.queue[0].item.time,'15:30')
 assert.equal(snap.queue[1].item.batches[0],'L2')
 assert.equal(snap.queue[2].item.time,'18:00')
 assert(!/private content|demo@snu|private letter/i.test(JSON.stringify([storage,mem,snap])))
 await events.alarm({name:'semstr-auto'})
 assert.equal(rowsRead,2);assert.equal((await send('bridgeInfo')).queue.length,3)
 account='second@snu.edu.in'
 assert.match((await send('bridgeCheck')).controls.report.results.join(' '),/account changed/)
 account='demo@snu.edu.in';active.url+='/message'
 await send('bridgeCheck');assert.equal(rowsRead,2)
 active.url=gmail+'/mail/u/0/#inbox'
 await control('auto',false);await events.alarm({name:'semstr-auto'});assert.equal(rowsRead,2)
 await send('bridgeCheck');assert.equal(rowsRead,3)
 await control('Inbox',false);await send('bridgeCheck');assert.equal(rowsRead,3)
 assert.equal((await send('bridgeInfo')).queue.length,0)
 const route=async rule=>send('bridgePlan',desk,{probe:true,rulesByCourse:[{code:'MAT1004',mail:true,faculty:'Ada Teacher',emails:'',bb:false,...rule}]})
 await route({emails:'other@snu.edu.in'});await control('Inbox',true)
 assert.equal((await send('bridgeCheck')).queue.length,0)
 await route({emails:'Teacher@SNU.EDU.IN'})
 const byEmail=await send('bridgeCheck')
 assert.equal(byEmail.queue.length,2)
 assert(byEmail.queue.every(q=>q.item.code==='MAT1004'))
 await route({});assert.equal((await send('bridgeCheck')).queue.length,2)
 await send('bridgePlan',desk,{probe:true,rulesByCourse:['MAT1004','CSE1002'].map(code=>({code,mail:true,emails:'teacher@snu.edu.in'}))})
 const multi=await send('bridgeCheck')
 assert.equal(multi.queue.length,1)
 assert.equal(multi.queue[0].item.code,'MAT1004')
 await route({mail:false});assert.equal((await send('bridgeCheck')).queue.length,0)
 await control('Blackboard',true);await send('watch',popup,{on:true})
 assert.equal((await send('stream',portal,{data:structuredClone(data)})).count,0)
 await route({code:data.items[0].code,bb:true})
 assert.equal((await send('stream',portal,{data:structuredClone(data)})).count,1)
 await send('bridgePlan',desk,{probe:true,rulesByCourse:[]})
 // User-entered addresses filter even when there is no timetable or course rule.
 const filter=allowedSenders=>send('bridgePlan',desk,{probe:true,rulesByCourse:[],allowedSenders})
 const toggleList=await filter(['office@example.edu'])
 assert.equal(toggleList.senderCount,1)
 assert.equal((await send('bridgeCheck')).queue.length,0)
 await filter(['Teacher@SNU.EDU.IN','teacher@snu.edu.in'])
 const teacher=await send('bridgeCheck')
 assert.equal(teacher.controls.senderCount,1)
 assert.equal(teacher.queue.length,3)
 assert(teacher.queue.some(q=>q.item.code==='General'))
 assert(!JSON.stringify(teacher.queue).includes('teacher@snu.edu.in'))
 examples.push(['MAT1004 Quiz 1 Announcement','Quiz 1 for Engineering Mathematics II will be conducted on 18 January 2027 at 10:00 AM. The quiz carries 10% weightage.'])
 const checkedQuiz=(await send('bridgeCheck')).queue.find(q=>q.item.title.startsWith('Quiz 1 ·'))
 assert.equal(checkedQuiz.item.weight,10)
 assert.equal(checkedQuiz.item.time,'10:00')
 assert.equal(checkedQuiz.item.code,'MAT1004')
 examples.pop()
 const original=visible.querySelectorAll
 visible.querySelectorAll=()=>[...original(),{getAttribute:()=>'outsider@example.edu'}]
 await filter(['teacher@snu.edu.in','outsider@example.edu'])
 assert.equal((await send('bridgeCheck')).queue.length,0)
 visible.querySelectorAll=()=>[{getAttribute:()=>null}]
 assert.equal((await send('bridgeCheck')).queue.length,0)
 visible.querySelectorAll=original
 await filter([])
 const beforeEmpty=rowsRead
 assert.equal((await send('bridgeCheck')).queue.length,0);assert.equal(rowsRead,beforeEmpty)
 await filter(null)
 assert.equal((await send('bridgeCheck')).queue.length,3)
 // Ultra nests a stream item inside a list row. Use the course context once.
 const streamNode={getClientRects:()=>[{}],innerText:'Illustrative Science\nQuiz 3 due 14 January 2027 13:00',querySelector:()=>({innerText:'Illustrative Science'})}
 const doc={body:{innerText:'Other course'},getSelection:()=>'',querySelector:()=>null,querySelectorAll:q=>q.startsWith('main .stream-item')?[streamNode]:[{...streamNode,innerText:line}]}
 const ultra=JSON.parse(JSON.stringify(vm.runInNewContext(source('read.js'),{document:doc,location:new URL(bb+'/ultra/stream'),Date:Clock})))
 assert.equal(ultra.items.length,1);assert.equal(ultra.items[0].context,'Illustrative Science')
 const alias=courseCodes=>send('bridgePlan',desk,{probe:true,allowedSenders:[],rulesByCourse:courseCodes.map(code=>({code,bb:true,courseName:'illustrative  science'}))})
 await alias(['ABC1001','ABC1002'])
 assert.equal((await send('stream',portal,{data:structuredClone(ultra)})).count,0)
 await alias(['ABC1001'])
 assert.equal((await send('stream',portal,{data:structuredClone(ultra)})).count,1)
 const bbItem=(await send('bridgeInfo')).queue.find(q=>q.source==='Blackboard').item
 assert.equal(bbItem.code,'ABC1001');assert.equal(bbItem.context,undefined)
 await filter(null)
 console.log('Manual sender filters, mixed threads, empty lists and Ultra course-name matching passed.')
 const priorRows=rowsRead
 await control('clearLinks',true);await control('auto',true);await events.alarm({name:'semstr-auto'});assert.equal(rowsRead,priorRows)
 chrome.scripting.executeScript=realScript;await control('SNU',true);await control('Blackboard',true)
 console.log('Inbox preview fixtures passed: opt-in, SNU account binding, automatic and manual checks, ambiguous dates, privacy, deduplication and removal.')
 console.log('Connect switches, owner binding, scheduled run, manual pause, SAMS, origin drift and unlink passed.')

 await send('watch',popup,{on:true})
 const oldPlan=[{type:'class',at:time+120000},{type:'deadline',at:time+60000+23*3600000},{type:'deadline',at:time+3600000}]
 delete storage.bridge.deadlineMinutes
 storage.bridge.plan=structuredClone(oldPlan)
 await events.installed()
 assert.equal(storage.bridge.remind,false)
 assert.equal(alarms.has('semstr-reminder'),false)
 assert.equal(storage.bridge.watch,true)
 assert.equal(storage.bridge.owner,owner)
 await send('remind',popup,{on:true})
 delete storage.bridge.deadlineMinutes
 storage.bridge.plan=structuredClone(oldPlan)
 await events.installed();await events.start()
 assert.equal(storage.bridge.remind,true)
 assert.equal(storage.bridge.deadlineMinutes,1440)
 assert.equal(alarms.get('semstr-reminder'),time+60000)
 assert.deepEqual(storage.bridge.plan.map(e=>e.at),[time+60000,time+120000])
 await send('bridgePlan',desk,{plan:oldPlan})
 assert.equal(alarms.get('semstr-reminder'),time+60000)
 assert.equal((await send('bridgePlan',desk,{probe:true})).deadlineMinutes,1440)
 await send('bridgePlan',desk,{deadlineMinutes:1440,plan:[{at:time+60000,type:'deadline'}]})
 time+=60000;await events.alarm({name:'semstr-reminder'})
 assert.equal(notifications.length,1)
 await events.alarm({name:'semstr-reminder'});assert.equal(notifications.length,1)
 assert.match(notifications[0].message,/24 hours/)
 console.log('24-hour assignment, exam and quiz timing, class alerts, legacy migration and opt-in preservation passed')
 time+=86400001;await events.alarm({name:'semstr-expire'})
 assert.equal(storage.bridge.seen.length,0)
 await send('bridgeOff');assert.equal(storage.bridge,undefined)
 assert.equal(alarms.size,0)
 console.log('Packaged worker passed in simulated Chromium · origin, opt-in, account separation, dismissal, expiry, alarms, disconnect')
}
exercise().catch(e=>{console.error(e);process.exitCode=1})

async function checkReport({value='2027-01-12',heading='',visible=true,readOnly=true,empty=false,field=true}={}){
 const box={getClientRects:()=>[1]}
 const row=cells=>({...box,innerText:cells.join(' '),cells:cells.map(innerText=>({innerText}))})
 const header=row(['Course Code','Course Component','Course Description','Class Start Time','Class End Time','Attendance Status'])
 const samples=[['ABC1001','LECL2','Sample','08:00:00','09:00:00','P'],['DEF2002','PRAP7','Sample','08:00:00','09:55:00','A']]
 const table={...box,rows:[header,...(empty?[row(['--No class found--'])]:samples.map(row))]}
 const input={value,readOnly,getClientRects:()=>visible?[1]:[]}
 const document={body:{innerText:['Daily Attendance View',heading,...table.rows.map(r=>r.innerText)].join('\n')},
  getSelection:()=>'',querySelector:s=>field&&s==='input#class_date'?input:null,querySelectorAll:s=>s==='table'?[table]:[]}
 const env={document,location:new URL(S.page),Date:Clock}
 const manual=vm.runInNewContext(source('read.js'),{...env}).items.find(i=>i.type==='attendance')?.report
 let tick,sent
 const chrome={runtime:{sendMessage:async m=>{if(m.kind==='probe')return true;sent=m}}}
 const context=vm.createContext({...env,chrome,setInterval:f=>{tick=f},clearInterval(){}})
 vm.runInContext(source('sams.js'),context)
 await vm.runInContext(source('sams-content.js'),context)
 tick()
 return {manual,scheduled:sent&&S.read(sent.text)}
}
async function testReports(){
 for(const opts of [{},{heading:'2027-01-12',field:false},{heading:'2027-01-12'}]){
  const {manual,scheduled}=await checkReport(opts)
  assert.deepEqual(JSON.parse(JSON.stringify(manual)),scheduled)
  assert.deepEqual(scheduled.rows.map(r=>r.status),['P','A'])
 }
 const past=await checkReport({value:'2027-01-11'})
 assert.equal(past.manual.date,'2027-01-11')
 assert.equal(past.scheduled,undefined)
 for(const opts of [{heading:'2027-01-11'},{value:'2027-01-13'},{value:'2026-02-30'},{visible:false},{readOnly:false},{field:false},{value:''}]){
  assert.deepEqual(await checkReport(opts),{manual:undefined,scheduled:undefined})
 }
 const blank=await checkReport({empty:true})
 assert.equal(blank.manual,undefined)
 assert.equal(blank.scheduled.empty,true)
 assert.equal(blank.scheduled.rows.length,0)
 console.log('Packaged manual and scheduled SAMS readers passed date picker, conflict and empty day checks')
}
testReports().catch(e=>{console.error(e);process.exitCode=1})
