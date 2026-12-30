'use strict'
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm')
const source=n=>fs.readFileSync('public/'+n,'utf8')
const html=source('device.html')
assert(!html.includes('host.js'))
assert(!source('index.html').includes('device.js'))
assert(!/fetch\(|supabase|sessionStorage/i.test(source('device.js').replace(/\/\/.*$/gm,'')))
const memory=new Map()
let blocked=false
const store={getItem:k=>memory.get(k)??null,removeItem:k=>memory.delete(k),setItem(k,v){if(blocked)throw Error('quota');memory.set(k,v)}}
async function open(){
 const doc=new EventTarget(), app={}
 doc.getElementById=id=>id==='app'?app:null
 doc.createElement=()=>({setAttribute(){}})
 const w=new EventTarget()
 Object.assign(w,{window:w,document:doc,location:{origin:'https://semstr.vercel.app',hash:''},setInterval(){},crypto:globalThis.crypto,
  navigator:{locks:{request:async(name,fn)=>fn()}},localStorage:store})
 const context=vm.createContext(w),run=s=>vm.runInContext(s,context)
 for(const [,n] of html.matchAll(/<script src="([^"]+)"/g))run(source(n))
 run('render=()=>app.innerHTML=page')
 doc.dispatchEvent(new Event('DOMContentLoaded'))
 await new Promise(resolve=>setImmediate(resolve))
 return {app,run,host:w.hosted}
}
;(async()=>{
 const a=await open(),b=await open()
 assert.equal(a.app.innerHTML,'Setup')
 assert.equal(memory.size,0)
 const initial=a.run("JSON.stringify(fresh('Test',82,[]))")
 assert.equal((await a.host.request('writeDesk',initial,0)).rev,1)
 await assert.rejects(()=>b.host.request('writeDesk',initial,0))
 const c=await open()
 assert.equal(c.app.innerHTML,'Today')
 assert.equal(c.run('cloudLabel()'),'Saved on device')
 assert.equal(c.host.attendanceId(),a.host.attendanceId())
 assert.equal(c.run('s.target'),82)
 const next=initial.replace('82','90')
 assert.equal((await c.host.request('writeDesk',next,1)).rev,2)
 assert.equal((await a.host.request('writeDesk',initial,1)).conflict,true)
 await assert.rejects(()=>c.host.request('writeDesk','{}',2))
 blocked=true
 await assert.rejects(()=>c.host.request('writeDesk',initial,2))
 blocked=false
 assert.equal((await c.host.request('readDesk')).json,next)
 assert.equal(memory.size,1)
 assert.equal((await open()).run('s.target'),90)
 const key=[...memory.keys()][0]
 memory.set(key,'broken')
 assert.match((await open()).app.innerHTML,/Could not open/)
 assert.equal(memory.get(key),'broken')
 console.log('Device desk passed · independent startup, validation, reload, owner, stale tab, full storage and damaged copy')
})()

