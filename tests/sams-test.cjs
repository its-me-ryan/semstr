'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),S=require('../extension/sams.js');
const day='2027-01-11',now=day+'T20:00',ts=Date.parse(now+':00+05:30');
const sessions=[
 {id:'a',code:'ABC1234',type:'Lecture',section:'LEC2',date:day,start:'10:00',end:'11:00'},
 {id:'b',code:'ABC1234',type:'Practical',section:'PRAC7',date:day,start:'16:05',end:'18:00'},
 {id:'c',code:'DEF2345',type:'Tutorial',section:'TUT4',date:day,start:'18:05',end:'19:00'}
];
const a='ABC1234\tLECL2\tSample course\t10:00:00\t11:00:00\tP';
const b='ABC1234 PRAP7 Example with punctuation 16:05:00 18:00:00 A';
const c='DEF2345 TUTT4 18:05:00 19:00:00 A';
const raw=[day,a,b,c].join('\n');
const rows=(data,marks={},meetings=sessions,when=now)=>S.match(S.read(data,day),meetings,marks,when).rows;
assert.deepEqual(rows(raw).map(x=>x.mark),['Present','Absent','Absent']);
assert.equal(rows([a,b].join('\n'),{a:'Absent'})[0].old,'Absent');
assert.equal(rows(a+'\n'+a).length,1);
for(const input of [a+'\n'+a.slice(0,-1)+'A',a.replace('LECL2','LECL3'),a.replace('11:00','11:01'),a.replace('10:00:00','10:00:20'),b.replace('PRAP7','LECL7'),a.slice(0,-1)+'NR','--No class found--',a.slice(0,-1),''])assert.equal(rows(input).length,0,input);
assert.equal(rows(a,{},[sessions[0],sessions[0]]).length,0);
assert.equal(rows(a,{a:'Cancelled'}).length,0);
assert.equal(rows(b,{},sessions,day+'T17:59').length,0);
assert.throws(()=>S.read(a));assert.throws(()=>S.read(raw,'2027-01-12'));assert.throws(()=>S.read('2027-02-30'));
assert.throws(()=>rows(a,{},sessions,'2027-01-10T23:59'));
assert.equal(S.plan(sessions,{c:'Cancelled'},now)[0].when,ts);
assert.equal(S.plan(sessions,{},now)[0].when,ts+3600000);
assert.equal(S.plan(sessions,{a:'Cancelled',b:'Cancelled',c:'Cancelled'},now).length,0);
assert.equal(S.local(ts),now);
console.log('Daily parser, conflict, cancellation and timing checks passed');
async function extension(){
 const alarms=new Map(),db={},listener={},tabs=[];
 const on=k=>({addListener:f=>listener[k]=f});
 let clock=ts-3600000;
 const chrome={
  storage:{local:{get:async()=>structuredClone(db),set:async v=>Object.assign(db,structuredClone(v)),remove:async k=>delete db[k]}},
  runtime:{onMessage:on('message'),onStartup:on('start'),onInstalled:on('install')},
  alarms:{clear:async n=>alarms.delete(n),clearAll:async()=>alarms.clear(),create:async(n,t)=>alarms.set(n,t.when),onAlarm:on('alarm')},
  tabs:{create:async opts=>{tabs.push(opts);return {id:tabs.length}},remove:async id=>{tabs[id-1]=null}},
  action:{setBadgeText:async()=>{},onClicked:on('click')}
 };
 const worker=vm.createContext({chrome,importScripts(){},DailySams:S,Date:class extends Date{static now(){return clock}}});
 vm.runInContext(fs.readFileSync('extension/sams-worker.js','utf8'),worker);
 const desk={origin:S.site,frameId:0,tab:{id:12}},sams={url:S.page,tab:{id:1,active:false},frameId:0};
 const owner='00000000-0000-0000-0000-000000000001';
 const send=(kind,options={},sender=desk)=>new Promise(done=>listener.message({kind,owner,...options},sender,done));
 const days=S.plan(sessions,{c:'Cancelled'},now);
 assert.equal((await send('status')).enabled,false);
 await send('enable',{days},{...desk,origin:'https://example.org'});assert.equal(db.config,undefined);
 await send('enable',{days});assert.equal(alarms.get('daily'),ts);
 clock=ts;await listener.alarm({name:'daily'});assert.equal(tabs[0].url,S.page);
 assert.equal(await send('probe',{},sams),true);
 await send('result',{text:raw},{...sams,tab:{id:2}});assert.equal(db.config.queue.length,0);
 await send('result',{text:'2027-01-10\n'+a},sams);assert.equal(db.config.queue.length,0);
 await send('result',{text:raw},sams);assert.equal(db.config.queue[0].rows.length,3);assert.equal(tabs[0],null);
 assert.equal((await send('status',{owner:owner.replace('1','2')})).other,true);
 assert.equal(alarms.get('retry'),ts+3600000);
 assert(!JSON.stringify(db).includes('Sample course'));
 await send('disable');assert.equal(alarms.size,0);assert.equal(db.config,undefined);
 const header='Course Code|Course Component|Course Description|Class Start Time|Class End Time|Attendance Status';
 const tr=line=>({getClientRects:()=>[1],cells:line.split('\t').map(innerText=>({innerText}))});
 const table={getClientRects:()=>[1],rows:[tr(header.replaceAll('|','\t')),tr(a)]};
 let fn,result;
 const content=vm.createContext({DailySams:S,location:new URL(S.page),document:{body:{innerText:'Daily Attendance View\n'+day+'\nCourse Code'},querySelector:()=>null,querySelectorAll:()=>[table]},setInterval:f=>{fn=f},clearInterval(){},chrome:{runtime:{sendMessage:async m=>{if(m.kind==='probe')return true;result=m}}},Date:worker.Date});
 await vm.runInContext(fs.readFileSync('extension/sams-content.js','utf8'),content);fn();
 assert.equal(result.text,day+'\nABC1234\tLECL2\t10:00:00\t11:00:00\tP');assert.equal(S.read(result.text).rows.length,1);
 console.log('Simulated Chromium alarms, page capture, queue isolation and disable passed')
}
extension().catch(e=>{console.error(e);process.exitCode=1})

