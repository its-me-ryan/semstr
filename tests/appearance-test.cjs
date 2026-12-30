'use strict'
// Exercise both generated apps through the actual toggle and settings handlers.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const memory=new Map(),storage={
 getItem:k=>memory.get(k)??null,
 setItem:(k,v)=>memory.set(k,String(v))
}
function load(prefix,localStorage=storage){
 const styles={},classes={},nav={},doc={
  documentElement:{style:{setProperty(k,v){styles[k]=v}},classList:{toggle(k,v){classes[k]=v}}},
  addEventListener(n,f){if(n==='click')doc.click=f},
  getElementById(){return {}},querySelector(){return nav}
 }
 const ctx=vm.createContext({document:doc,localStorage,window:new EventTarget(),setInterval(){},hosted:{authenticated:()=>true}})
 const run=code=>vm.runInContext(code,ctx)
 for (const name of ['schedule',prefix+'cloud',prefix+'app'])run(fs.readFileSync('public/'+name+'.js','utf8'))
 run("mode='personal';s=db.personal=fresh('Fixture',80,[]);theme();showDialog=(title,markup,options)=>window.form=options;finish=()=>theme();notify=message=>window.note=message")
 const toggle=()=>doc.click({target:{closest:()=>({dataset:{action:'theme'}})}})
 const accent=label=>{run('settings()');ctx.window.form.run({name:'Fixture',target:'80',accent:label,first:'Schedule',Tasks:true,Attendance:true})}
 return {run,styles,classes,toggle,accent,win:ctx.window}
}
for(const p of ['device-','']){
 memory.clear()
 const first=load(p)
 const before=first.run('JSON.stringify(s)')
 first.toggle()
 assert.equal(first.classes.dark,true)
 const second=load(p)
 assert.equal(second.classes.dark,true)
 second.accent('Teal')
 const saved=load(p)
 assert.equal(saved.classes.dark,true)
 assert.equal(saved.styles['--accent'],'#61dbbc')
 saved.toggle()
 const day=load(p)
 assert.equal(day.classes.dark,false)
 assert.equal(day.styles['--accent'],'#057b71')
 assert.equal(day.run('JSON.stringify(s)'),before)
 assert.equal(memory.size,2)
 day.accent('Violet')
 assert.equal(load(p).styles['--accent'],'#7445d9')
 for(const k of memory.keys())memory.set(k,'invalid')
 assert.equal(load(p).styles['--accent'],'#2455f5')
 const blocked=load(p,{getItem(){throw Error('denied')},setItem(){throw Error('denied')}})
 blocked.toggle();blocked.accent('Coral')
 assert.equal(blocked.styles['--accent'],'#ffac9d')
 assert.match(blocked.win.note,/theme/i)
}
console.log('Appearance survives refresh on both desks, validates colours and handles blocked storage.')

