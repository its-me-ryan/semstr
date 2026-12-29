const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
for(const p of ['','device-']){
 const ctx=vm.createContext({window:new EventTarget(),document:{getElementById(){},addEventListener(){}},setInterval(){},DailySams:require('./sams.js')})
 const run=s=>vm.runInContext(s,ctx)
 for(const n of ['schedule',p+'cloud',p+'app','term-gpa','academics','parser',p+'data','classes'])run(fs.readFileSync('public/'+n+'.js','utf8'))
 const {breakWindows,gradeHint,assessment,average,T}=run('({breakWindows,gradeHint,assessment,average,T:TermGPA})')
 const rows=Array.from({length:5},(_,i)=>({code:'A',id:'t'+i,date:'2027-03-0'+(i+1),start:'09:00',end:i===4?'11:00':'10:00',type:i===4?'Practical':'Lecture'}))
 const plan=(marks,targets,days=1)=>breakWindows(rows,marks,targets,80,'2027-03-01T20:00','2027-03-02','2027-03-05',days,[{due:'2027-03-02T10:00'}],d=>d==='2027-03-03')
 assert.equal(plan({},{}).best.length,0)
 assert.equal(plan({t0:'Present'},{}).best[0].from,'2027-03-04')
 assert.equal(plan({t0:'Present'},{}).best[1].minutes,60)
 assert.equal(plan({t0:'Present'},{},2).best.length,0)
 assert.equal(plan({t0:'Absent'},{}).best.length,0)
 assert.equal(plan({t0:'Present',t1:'Cancelled'},{}).best[0].minutes,0)
 assert.equal(plan({t0:'Present'},{A:60},2).best.length,1)
 const g=[{credits:3,grade:'A',plan:'O'},{credits:1,grade:'B',plan:'Pending'},{credits:0,grade:'O',plan:'O'},{credits:7,grade:'Pending',plan:'Pending'}]
 assert.equal(average(g).value,'7.50')
 assert.equal(average(g,true).value,'9.00')
 assert.equal(T.tally({currentGPA:{credits:1,gpa:6},prior:{credits:3,points:8}},average(g)).value,'7.500')
 for(const [v,rx] of [[34.99,/Below/],[35,/Pass threshold met/],[90,/Pass threshold met/],[90.01,/O guaranteed/]]){
  assert.match(gradeHint(assessment([{weight:100,score:v}])),rx)
 }
 const a=assessment([{type:'Quiz',score:80,weight:20},{type:'Quiz',score:50,weight:20},{type:'Bonus',score:2},{type:'Assessment',score:90,weight:80}],1)
 assert.equal(a.final,90);assert.equal(a.weight,100);assert.equal(a.ignored,1)
 run("s={courses:{A:'Alpha',B:'Beta'}}")
 assert.equal(run("courseColor('B')"),run("palette[1]"))
}
console.log('Both builds passed break ranking, practical credits, pending and cancelled marks, GPA and grade boundaries.')
