'use strict';
const assert=require('node:assert/strict'),T=require('../src/term-gpa.js');
const {readFileSync}=require('node:fs'),vm=require('node:vm');
const ctx={TermGPA:T};
for(const f of ['academics','data','gpa-ui'])vm.runInNewContext(readFileSync((f==='gpa-ui'?'src/':'dist/')+f+'.js','utf8'),ctx);
const old={name:'Demo',widgets:['Tasks'],compact:true,target:88,prior:{points:7,credits:20},courses:{TEST:'Example'},marks:{m:'Absent'},tasks:[],manual:[],sections:[],targets:{TEST:90},grades:{TEST:{credits:4,grade:'Pending',plan:'O',goal:90,items:[]}}};
const raw=JSON.stringify(old);
assert.ok(T.validate(old));
assert.equal(ctx.validateDesk(old),old);
const grades=Object.values(old.grades);
assert.equal(ctx.average(grades,true).value,'10.00');
assert.equal(T.tally(old,ctx.average(grades)).value,'7.000');
const entry={name:'Monsoon 2025',gpa:7.375,credits:20};
const ocr='Term: 2501 Monsoon 2025\n1 ABC 1101 Test course 10.00 A+\n2 DEF 1102 Other 10.00 A\nGPA: 7.375';
assert.deepEqual(T.readText(ocr),entry);
for(const line of ['CGPA: 7.35','GPA: 10.1','GPA: 9.0059','GPA: 6.000\nGPA: 5.000','Monsoon 2024\n'+ocr,''])assert.equal(T.readText(line).gpa,null);
assert.equal(T.readText('GPA: 0.000').gpa,0);
assert.equal(T.readText('G P A : 8,200').gpa,8.2);
assert.equal(T.readText('GPA: 7.375').credits,null);
const d=T.put(old,entry,'current');
assert.equal(T.tally(d,{units:20,points:200}).credits,40);
assert.equal(T.tally(d,{units:20,points:200}).value,'7.188');
assert.throws(()=>T.put(d,{...entry,name:'monsoon-2025'},'prior'));
assert.throws(()=>T.put(d,entry,'current'));
assert.throws(()=>T.rollover(d,'Monsoon 2025',entry));
const n=T.rollover(d,'Spring 2026',d.currentGPA);
ctx.validateDesk(n);
assert.deepEqual(n.termGPAs,[entry]);
assert.equal(n.currentGPA,undefined);
assert.equal(n.grades,undefined);
assert.deepEqual(n.prior,d.prior);
for(const k of ['courses','marks','targets','manual','tasks','sections'])assert.equal(Object.keys(n[k]).length,0);
assert.equal(T.tally(n).value,T.tally(d).value);
assert.equal(T.tally(n,{units:10,points:85}).value,'7.450');
const next=T.rollover(n,'Summer 2026',null);
assert.equal(T.tally(next).credits,40);
assert.equal(T.tally(T.put(next,{name:'Spring 2026',gpa:8.5,credits:10},'prior')).value,'7.450');
assert.equal(JSON.stringify(old),raw);
assert.ok(T.validate(JSON.parse(JSON.stringify(next))));
for(const bad of [{gpa:11},{gpa:NaN},{name:''},{credits:0},{credits:Infinity}])assert.throws(()=>T.put(n,{...entry,...bad},'prior'));
console.log('Term GPA reader, backup compatibility, weighted history and rollover passed.');

async function tryRoll(conflict){
 let submit,stored,downloaded,button={},confirmBox={},error={},calls=0;
 const el={downloadTerm:{},rollError:error,termConfirm:{querySelector:()=>confirmBox}};
 const form={addEventListener(){}};
 const mock={...ctx,mode:'personal',s:d,db:{personal:d},writing:false,conflict:false,cloudRev:14,cloudSaved:JSON.stringify(d),Blob,
  $:k=>el[k],showDialog:(title,content,opt)=>{submit=opt.run},modal:{querySelector:q=>q==='form'?form:button,querySelectorAll:()=>[],close(){}},
  today:()=>'2026-01-01',sessions:()=>[],courseKeys:()=>[],getGrade:()=>{},saveFile:(name,value)=>downloaded=JSON.parse(value),notify(){},render(){},updateCloud(){},
  input:()=>'',num:()=>'',check:()=>'',esc:s=>s,page:'Grades',day:'',assignmentIndex:0,
  callSnu:async(method,json,rev)=>{calls++;assert.equal(method,'writeDesk');assert.equal(rev,14);stored=JSON.parse(json);return conflict?{conflict:true}:{rev:15}}
 };
 vm.runInNewContext(readFileSync('src/gpa-ui.js','utf8')+'\nSemester.begin()',mock);
 assert.equal(button.disabled,true);
 el.downloadTerm.onclick();
 assert.deepEqual(downloaded,{format:'semstr-1',desk:d});
 confirmBox.checked=true;confirmBox.onchange();
 await submit({newName:'Spring 2026',confirmBackup:'on'});
 assert.equal(calls,1);
 assert.deepEqual(stored,n);
 assert.equal(mock.conflict,conflict);
 assert.deepEqual(JSON.parse(JSON.stringify(mock.s)),conflict?d:n);
 assert.equal(mock.cloudRev,conflict?14:15);
}
Promise.all([tryRoll(false),tryRoll(true)]).then(()=>console.log('Backup and simulated cloud rollover / stale revision passed.')).catch(e=>{console.error(e);process.exitCode=1});

// Exercise screenshot rows separately from the optional Connect summary reader.
async function subjectHistory(){
 globalThis.TermGPA=T;
 try{
  const {readTranscript}=await import('../src/read-gpa.mjs');
  const scan=readTranscript('Spring 2027\n1 | ABC | 1234 | Sample Mechanics | 3.00 | A+\nand Systems\n2 XYZ 3001 Probability 4,00 B +\n3 LAB1102 Design 1.00 F\nGPA: 7.125');
  assert.equal(scan.gpa,7.125);
  assert.equal(scan.credits,8);
  assert.deepEqual(scan.subjects,[
   {code:'ABC1234',title:'Sample Mechanics and Systems',credits:3,grade:'A+'},
   {code:'XYZ3001',title:'Probability',credits:4,grade:'B+'},
   {code:'LAB1102',title:'Design',credits:1,grade:'F'}
  ]);
  const result=T.withSubjects({name:scan.name,gpa:scan.gpa,credits:scan.credits},scan.subjects);
  const prior=T.put(old,result,'prior');
  assert.deepEqual(ctx.validateDesk(JSON.parse(JSON.stringify(prior))).termGPAs[0],result);
  assert.deepEqual(prior.courses,old.courses);
  assert.deepEqual(T.tally(prior),T.tally(T.put(old,{name:scan.name,gpa:scan.gpa,credits:8},'prior')));
  assert.deepEqual(T.rollover(T.put(old,result,'current'),'Fall 2027',result).termGPAs,[result]);
  const updated=T.merge(result,{subjects:[{...result.subjects[0],grade:'D'},{code:'MAT9901',title:'Math',grade:'Ab',credits:2}]});
  assert.equal(updated.subjects.length,4);
  assert.equal(updated.subjects[0].grade,'A+');
  assert.equal(T.merge(entry,result).gpa,entry.gpa);
  assert.throws(()=>T.withSubjects(entry,[...scan.subjects,scan.subjects[0]]));
  for(const patch of [{code:'?'},{grade:'invalid'},{credits:-1},{credits:Infinity},{title:'a'.repeat(141)}]){
   assert(!T.validate({termGPAs:[{...entry,subjects:[{...scan.subjects[0],...patch}]}]}))
  }
  const partial=readTranscript('Winter 2026\nABC 1001 First 2.00 A\nABC 1002 Unclear 1.00 ?','GPA: 7.125');
  assert(partial.incomplete);assert.equal(partial.credits,null);assert.equal(partial.gpa,7.125);
  assert.equal(partial.subjects.length,1);
  assert.equal(readTranscript('Spring 2027\nABC 1001 A 1.00 F\nFall 2027\nGPA: 6.000').subjects.length,0);
  assert.equal(readTranscript('Spring 2027\nGPA: 6.000').subjects.length,0);
  console.log('Passed subject grade extraction, official GPA, backup, rollover, partial reports and re-import.')
 }finally{delete globalThis.TermGPA}
}
subjectHistory().catch(e=>{console.error(e);process.exitCode=1});
