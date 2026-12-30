'use strict'
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
module.exports = function checkPortals({source,S,bb,snu,gmail,Clock,now}) {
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
  const C=vm.runInNewContext(fs.readFileSync('extension/connect-panel.js','utf8')+'\nConnect',{s,crypto:globalThis.crypto,window:{addEventListener(){}},Date:Clock,clock:()=>S.local(now),sessions:()=>[session],goodTime:()=>true,goodDate:S.dateOK,DailySams:S})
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
  return data
}
