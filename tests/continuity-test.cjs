'use strict'
// All sessions, accounts and desks are synthetic. No calls to live services.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const read=n=>fs.readFileSync('public/'+n,'utf8')
function store(){
 const map=new Map()
 return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)}
}
const tabKey='semstr-auth',privateKey=tabKey+'-trusted'
async function signIn(keep){
 const email='fixture@snu.edu.in',user={email,id:'fake',email_confirmed_at:'yes',identities:[{provider:'google',identity_data:{email,email_verified:true}}]}
 const localStorage=store(),tab=store()
 const load=(sessionStorage,search='')=>{
  const window=new EventTarget(),ctx={window,localStorage,sessionStorage,location:{search,hash:'',replace(){}},URLSearchParams,
   document:{getElementById:()=>({checked:keep})},history:{replaceState(){}},writing:false,conflict:false,db:{},guideState:null,
   modal:{close(){}},app:{replaceChildren(){}},fetch:async()=>({ok:true,json:async()=>({external:{google:true}})}),
   showDialog:t=>assert.fail(t),createClient:(_,__,{auth:{storage,storageKey:k}})=>{
    const verifier=k+'-code-verifier',get=()=>JSON.parse(storage.getItem(k))
    return {auth:{
     signInWithOAuth:()=>{storage.setItem(verifier,'pkce');return {}},
     exchangeCodeForSession:()=>{assert.equal(storage.getItem(verifier),'pkce');storage.removeItem(verifier)
      storage.setItem(k,JSON.stringify({user,provider_token:'discard',provider_refresh_token:'discard'}));return {data:{session:get()}}},
     getSession:()=>({data:{session:get()}}),getUser:()=>({data:{user}}),signOut:()=>storage.removeItem(k)
    }}
   },SUPA_URL:'test',SUPA_KEY:'test'}
  vm.runInNewContext(fs.readFileSync('src/host.js','utf8').replace(/^import .*$/m,''),ctx)
  return window.hosted
 }
 const home=load(tab)
 assert.equal(await home.start(),false)
 await home.login()
 assert.equal(localStorage.getItem(privateKey+'-code-verifier'),null)
 const callback=load(tab,'?code=fake')
 assert(await callback.start())
 assert.doesNotMatch((keep?localStorage:tab).getItem(keep?privateKey:tabKey),/discard/)
 assert.equal(!!localStorage.getItem(privateKey),keep)
 assert(await load(tab).start())
 assert.equal(await load(store()).start(),keep)
 await callback.logout()
 assert.equal(await load(tab).start(),false)
 assert.equal(await load(store()).start(),false)
}
function desk(old=false,fail=''){
 const device=JSON.stringify({name:'Device',courses:{},tasks:[],marks:{},sections:[],manual:[],widgets:['Tasks'],targets:{},target:85,prior:{points:7,credits:20}})
 let raw=JSON.stringify({owner:'1'.repeat(36),rev:2,json:device}),saved,writes=0
 const nodes={copyBackup:{},copySave:{},copyNote:{},copyConfirm:{disabled:true}}
 const ctx={s:null,window:{},hosted:{authenticated:()=>true,attendanceId:()=>'owner',email:()=>'test@snu.edu.in'},db:{personal:old?{...JSON.parse(device),name:'Cloud'}:undefined},
  localStorage:{getItem:()=>raw},writing:false,conflict:false,guideState:null,cloudRev:old?5:0,Blob,
  TermGPA:{validate:()=>true},$:id=>nodes[id],modal:{querySelector:()=>({}),addEventListener(){},removeEventListener(){}},
  showDialog:(title,text)=>Object.assign(ctx,{title,text}),esc:x=>x,btn:()=>'',notify(){},today:()=>'',enter(){},
  saveFile:(_,data)=>ctx.backup=JSON.parse(data),updateCloud:x=>ctx.label=x,
  callSnu:async(method,json,rev)=>{
   if(method==='readDesk')return {json:fail==='read'?'{}':JSON.stringify(Object.fromEntries(Object.entries(saved).reverse())),rev:ctx.cloudRev+1}
   assert.equal(rev,old?5:0);writes++;saved=JSON.parse(json);return {conflict:fail==='conflict',rev:rev+1}
  }}
 ctx.cloudSaved=JSON.stringify(ctx.db.personal)
 vm.runInNewContext(read('data.js')+'\n'+read('transfer.js'),ctx)
 const review=ctx.window.DeskTransfer.review
 review()
 return {ctx,nodes,review,apply:()=>nodes.copySave.onclick(),count:()=>writes,change:v=>raw=v}
}
async function run(){
 await signIn(true);await signIn(false);await sdkTest()
 assert(!read('device.html').includes('transfer.js'))
 assert.match(read('index.html'),/transfer.js/)
 assert.match(read('device-data.js'),/Copy to cloud/)
 assert.match(read('app.js'),/Keep me signed in/)
 let d=desk()
 assert.equal(d.count(),0)
 await Promise.all([d.apply(),d.apply()])
 assert.equal(d.count(),1);assert.equal(d.ctx.label,'Synced')
 assert.equal(d.ctx.db.personal.prior.credits,20)
 d.review();assert.equal(d.ctx.title,'Already copied')
 d=desk(true);await d.apply();assert.equal(d.count(),0)
 d.nodes.copyBackup.onclick();assert.equal(d.ctx.backup.desk.name,'Cloud')
 await d.apply();assert.equal(d.count(),0)
 d.nodes.copyConfirm.checked=true;d.nodes.copyConfirm.onchange()
 await d.apply();assert.equal(d.ctx.db.personal.name,'Device')
 d=desk();d.change('{}');await d.apply();assert.equal(d.count(),0)
 d.review();assert.equal(d.ctx.title,'Device desk unavailable')
 d=desk();d.ctx.hosted.attendanceId=()=>null;await d.apply();assert.equal(d.count(),0)
 for(const f of ['conflict','read']){
  d=desk(false,f);await d.apply();assert(d.ctx.conflict);assert.equal(d.ctx.db.personal,undefined)
 }
 const doc={},window=new EventTarget(),box={isConnected:true,nextElementSibling:{}}
 let state=null
 const C=vm.runInNewContext(read('connect-panel.js')+'\nConnect',{window,mode:'personal',DailySams:require('../extension/sams.js'),hosted:{device:true},showDialog(){},
  btn:(_,label)=>label,esc:x=>x,$:k=>k==='connectBox'?box:doc,modal:{open:true},samsPanel:{ask:async()=>state}})
 for(const [value,status] of [[null,'not detected'],[{enabled:false},'Ready to pair'],[{other:true},'another desk'],[{enabled:true,queue:[],last:{},deadlineMinutes:1440},'Connected · Device desk']]){
  state=value;C.open();await new Promise(r=>setImmediate(r));assert(box.innerHTML.includes(status))
 }
 state={enabled:true,queue:[],last:{},deadlineMinutes:1440,controls:{auto:false,sources:{SNU:true},links:{SNU:1}}}
 C.open();await new Promise(r=>setImmediate(r))
 assert.match(box.innerHTML,/Check all now/)
 assert.match(box.innerHTML,/Timetable CSV/)
 assert.match(box.innerHTML,/Schedule once/)
 console.log('Passed simulated sign-in restart, sign-out, copy safety, readback and Connect setup states.')
}
run().catch(e=>{console.error(e);process.exitCode=1})
// Run the actual installed SDK with local, synthetic HTTP responses only.
async function sdkTest(){
 const email='tester@snu.edu.in',user={email,id:'student',email_confirmed_at:'date',identities:[{provider:'google',identity_data:{email_verified:true,email}}]}
 const localStorage=store(),sessionStorage=store()
 sessionStorage.setItem('semstr-login-mode','remember')
 sessionStorage.setItem(privateKey+'-code-verifier',JSON.stringify('fake'))
 const fake=async(url,opts)=>{
  const path=new URL(url).pathname
  if(path.endsWith('semstr_read'))assert.equal(new Headers(opts.headers).get('authorization'),'Bearer fixture')
  return Response.json(path.endsWith('/token')?{access_token:'fixture',refresh_token:'fake',expires_in:3600,token_type:'bearer',provider_token:'exclude',user}:path.endsWith('/user')?user:{rev:0,desk:null})
 }
 const load=search=>{
  const ctx={SUPA_URL:'https://stub.invalid',SUPA_KEY:'fake',window:new EventTarget(),localStorage,sessionStorage,location:{hash:'',search},history:{replaceState(){}},URLSearchParams,createClient:(u,k,o)=>require('@supabase/supabase-js').createClient(u,k,{...o,global:{fetch:fake}})}
  vm.runInNewContext(fs.readFileSync('src/host.js','utf8').replace(/^import .*$/m,''),ctx)
  return ctx.window.hosted
 }
 assert(await load('?code=demo').start())
 assert.doesNotMatch(localStorage.getItem(privateKey),/exclude/)
 const next=load('')
 assert(await next.start())
 assert.equal((await next.request('readDesk')).rev,0)
 console.log('Supabase SDK callback, remembered session and desk read passed with mocked HTTP.')
}
