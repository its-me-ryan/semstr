'use strict'
// Run after npm run build. Simulate a cloud read faster than the last scripts.
const vm=require('node:vm'),assert=require('node:assert/strict'),fs=require('node:fs')
const source=name=>fs.readFileSync('public/'+name,'utf8')
async function boot(kind) {
 const doc=new EventTarget(), app={}, calls=[]
 doc.createElement=()=>({setAttribute(){}})
 doc.getElementById=id=>id==='app'?app:null
 const desk={name:'Fixture',target:80,marks:{},courses:{},targets:{},sections:[],manual:[],tasks:[],widgets:['Tasks']}
 const hosted={start:async()=>kind!=='guest',feedback(){},request:async method=>{
  calls.push(method)
  return {rev:1,json:kind==='new'?null:JSON.stringify(kind==='invalid'?{}:desk)}
 }}
 const context=vm.createContext({document:doc,window:new EventTarget(),hosted,setInterval(){}})
 const run=s=>vm.runInContext(s,context)
 for(const [,name] of source('index.html').matchAll(/<script src="([^"]+)"/g)){
  if(!['schedule.js','cloud.js','app.js','data.js','term-gpa.js','parser.js','academics.js','guide.js'].includes(name))continue
  run(source(name))
  if(name==='app.js'){
   run("render=()=>app.innerHTML=mode==='personal'?'personal':'welcome'")
   await new Promise(resolve=>setImmediate(resolve))
   assert.doesNotMatch(app.innerHTML||'',/Could not open this desk/,'A fast response outran the desk validator')
   assert.equal(calls.length,0)
  }
 }
 doc.dispatchEvent(new Event('DOMContentLoaded'))
 doc.dispatchEvent(new Event('DOMContentLoaded'))
 await new Promise(resolve=>setImmediate(resolve))
 assert.deepEqual(calls,kind==='guest'?[]:['readDesk'])
 if(kind==='invalid')assert.match(app.innerHTML,/Could not open this desk/)
 else assert.equal(app.innerHTML,kind==='saved'?'personal':'welcome')
}
;(async()=>{for(const kind of ['saved','new','guest','invalid'])await boot(kind)
 console.log('Hosted startup passed for saved, new, signed-out and invalid desks. No writes.')})()

