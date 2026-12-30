'use strict'
// Deliberately separate from host.js. No Google or Supabase client on this route.
window.hosted=(()=>{
 const key='semstr.device.desk.v1'
 let owner
 const lock=fn=>navigator.locks.request(key,fn)
 function read(){
  const raw=localStorage.getItem(key)
  if(raw===null)return null
  const current=JSON.parse(raw)
  if(!/^[a-f0-9-]{36}$/i.test(current?.owner)||!Number.isSafeInteger(current.rev)||current.rev<1||typeof current.json!=='string')throw Error('Invalid save')
  return current
 }
 async function start(){
  return lock(()=>{
   const current=read()
   owner=current?.owner||crypto.randomUUID()
   if(!current){
    const probe=key+'.probe.'+owner
    localStorage.setItem(probe,'1')
    localStorage.removeItem(probe)
   }
   return true
  })
 }
 async function request(method,json,expected){
  if(!owner)throw Error('Open this desk first')
  return lock(()=>{
   const current=read()
   if(current&&current.owner!==owner)throw Error('Reopen this desk')
   const rev=current?.rev||0
   if(method==='readDesk')return {rev,json:current?.json||null}
   if(method!=='writeDesk')throw Error('Unsupported operation')
   if(rev!==expected)return {conflict:true}
   if(typeof json!=='string')throw Error('Invalid data')
   validateDesk(JSON.parse(json))
   const next={owner,rev:rev+1,json}
   localStorage.setItem(key,JSON.stringify(next))
   return {rev:next.rev,conflict:false}
  })
 }
 function logout(){location.assign('/')}
 return {device:true,attendanceId:()=>owner,start,request,feedback(){},authenticated:()=>!!owner,connect:()=>false,logout,login:logout}
})()

