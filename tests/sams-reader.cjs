'use strict'
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const {unzipSync}=require('fflate')
const S=require('../extension/sams.js')
const zip=unzipSync(fs.readFileSync('public/Semstr-Connect.zip'))
const source=n=>Buffer.from(zip[n]).toString('utf8')
const now=Date.parse('2027-01-12T10:00:00+05:30')
class Clock extends Date{static now(){return now}}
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
