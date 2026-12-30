'use strict'
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const {unzipSync}=require('fflate')
const S=require('../extension/sams.js')
fs.mkdirSync('public',{recursive:true})
require('../scripts/sams-build.cjs')
const zip=unzipSync(fs.readFileSync('public/Semstr-Connect.zip'))
const source=n=>Buffer.from(zip[n]).toString('utf8')
const manifest=JSON.parse(source('manifest.json'))
assert.equal(manifest.version,'0.19.2')
assert(!JSON.stringify(manifest).includes('<all_urls>'))
for(const file of Object.keys(zip))if(file.endsWith('.js'))new vm.Script(source(file))
const bb='https://blackboard.snu.edu.in',snu='https://example.snu.edu.in',gmail='https://mail.google.com'
const now=Date.parse('2027-01-12T10:00:00+05:30')
class Clock extends Date{static now(){return now}}
const fixture = {source,S,bb,snu,gmail,Clock,now}
const data = require('./portals.cjs')(fixture)

// Synthetic notification with a parallel-batch audience.
const card = 'ABC1001\nQuiz 2 (Only for T4, T12) due soon: Friday, January 15, 2027 2:05:36 PM IST'
const document = {body:{innerText:card},getSelection:()=>'',querySelector:()=>null,querySelectorAll:()=>[]}
const {items} = vm.runInNewContext(source('read.js'),{document,location:new URL(bb),Date:Clock})
assert.equal(items.length,1)
const quiz = items[0]
assert.equal(quiz.time,'14:05')
for(const section of ['TUT4','TUT12','TUT3','LEC4']){
 const state = {s:{tasks:[]},window:{addEventListener(){}},DailySams:S,
  sessions:()=>[{code:'ABC1001',section}],goodDate:S.dateOK,goodTime:()=>true,
  clock:()=>S.local(now),crypto:globalThis.crypto}
 const panel = vm.runInNewContext(fs.readFileSync('extension/connect-panel.js','utf8')+'\nConnect',state)
 assert.equal(!!panel.suggestion(quiz),['TUT4','TUT12'].includes(section))
 assert(!panel.suggestion({...quiz,code:'XYZ9999'}))
 assert(!panel.suggestion({...quiz,title:'Quiz 2 (Only for T4, L4)',batches:['T4','L4']}))
 assert(!panel.suggestion({...quiz,title:'Quiz 2 (T4, T12)'}))
 assert.equal(state.s.tasks.length,0)
}
require('./worker.cjs')(fixture,data).catch(e=>{console.error(e);process.exitCode=1})
