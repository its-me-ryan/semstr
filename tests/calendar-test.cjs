'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const {discover}=require('../src/server/registrar.cjs'),calendar=require('../src/academic-dates.json')
const fixture='<a href="/site/assets/files/24802/s27.pdf?v=2">Academic Calendar- Spring 2027</a>'
assert.equal(discover(fixture+fixture).length,1)
assert.throws(()=>discover(fixture.replace('/site','https://elsewhere.invalid/site')))
assert.throws(()=>discover(fixture.replace('s27.pdf','file.html')))
const ctx=vm.createContext({window:{addEventListener(){}},document:{getElementById(){return null},addEventListener(){}},setInterval(){},DailySams:require('../extension/sams.js')})
const run=s=>vm.runInContext(s,ctx)
for(const name of ['schedule','cloud','app','parser','data','classes'])run(fs.readFileSync('public/'+name+'.js','utf8'))
const C=run('Classes'),spring=C.termFor('2027-01-10')
assert.equal(spring.start,'2027-01-11')
assert.equal(spring.end,'2027-04-29')
assert.equal(C.range(spring,'First half').until,'2027-02-26')
assert.equal(C.range(spring,'Second half').from,'2027-03-11')
assert.equal(C.event('2027-01-26').type,'closed')
assert.equal(C.event('2027-01-14').type,'info')
assert.equal(C.event('2027-03-03').type,'exam')
assert.equal(C.termFor('2027-06-01').name,'Summer 2027')
const x={code:'ABC1234',type:'Lecture',room:'Hall',section:'LEC3',start:'09:30',end:'10:30',from:'2027-01-11',until:'2027-01-26',repeat:'Weekly',days:[1,2]}
const rows=C.plan(x,[],{})
assert.equal(rows.length,6)
assert.equal(C.dates({...x,repeat:'Once',until:x.from,days:[]}).length,1)
assert.equal(rows.filter(r=>r.include).length,5)
assert.equal(rows.at(-1).include,false)
assert.equal(C.plan(x,[rows[0].row],{})[0].include,false)
assert.throws(()=>C.plan({...x,section:'LEC1'},[rows[0].row],{}))
assert.throws(()=>C.plan({...x,start:'10:40'},[],{}))
assert.throws(()=>C.dates({...x,days:[]}))
assert.throws(()=>C.dates({...x,until:'2028-01-12'}))
const revision=structuredClone(calendar)
revision.checked+=60000
revision.terms[0].revision='revision2'
revision.terms[0].events.push({date:'2027-02-11',type:'closed',text:'Updated closure'})
ctx.fetch=async()=>({ok:true,json:async()=>revision})
ctx.AbortSignal=AbortSignal
;(async()=>{
 await C.sync()
 assert.equal(C.event('2027-02-11').type,'closed')
// Student-supplied dates stay with their own desk. Simulate refresh, switch and restore.
 const manual=structuredClone(spring)
 delete manual.url
 delete manual.revision
 manual.events.push({date:'2027-02-10',type:'closed',text:'Local closure'})
 ctx.custom=manual
 run('s={calendarPDFs:[custom]}')
 assert.equal(C.event('2027-02-10').text,'Local closure')
 let calls=0
 ctx.fetch=async()=>{calls++;return {ok:true,json:async()=>revision}}
 await C.sync()
 assert.equal(C.event('2027-02-10').text,'Local closure')
 run('s={}')
 assert.equal(C.event('2027-02-10')?.text!=='Local closure',true)
 assert.equal(C.event('2027-02-11').type,'closed')
 run('s={calendarPDFs:[null,{name:"bad"}]}')
 assert.equal(C.termFor('2027-01-10').name,'Spring 2027')
 calls=0
 for(const [start,expected] of [['2027-01-01',1],['2027-05-31',1],['2027-06-01',2],['2027-07-31',2],['2027-08-01',3],['2027-12-31',3],['2028-01-01',4]]){
  revision.checked=Date.parse(start+'T00:01:00+05:30')
  ctx.now=revision.checked
  run('Date.now=()=>now')
  await C.onOpen()
  await C.onOpen()
  assert.equal(calls,expected)
 }
 await C.sync()
 assert.equal(calls,5)
 const {readCalendar}=await import('../public/calendar-pdf.mjs')
 await assert.rejects(readCalendar(new Blob(['invalid'])),/Expected PDF/)
 await assert.rejects(readCalendar({size:5242881}),/5 MB/)
 assert.doesNotMatch(fs.readFileSync('public/classes.js','utf8'),/setInterval\(/)
 console.log('Manual calendar priority, switching desks, invalid PDFs, IST semester refresh and manual refresh passed.')
 ctx.fetch=async()=>{throw Error('offline')}
 await C.sync()
 assert.equal(C.event('2027-02-11').type,'closed')
 console.log('Calendar sources, teaching dates, holidays, half terms, multi-day repeats, conflicts, updates and offline fallback passed.')
})()
