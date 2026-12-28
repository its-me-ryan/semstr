import {createClient} from '@supabase/supabase-js'
const url=SUPA_URL, key=SUPA_KEY
let user,notice='',client,opening
const storage={
 getItem:k=>sessionStorage.getItem(k),
 setItem(k,v){
  if(k==='semstr-auth'){
   const data=JSON.parse(v)
   delete data.provider_token
   delete data.provider_refresh_token
   v=JSON.stringify(data)
  }
  sessionStorage.setItem(k,v)
 },
 removeItem:k=>sessionStorage.removeItem(k)
}
function sdk(){
 if(!client)client=createClient(url,key,{auth:{storage,storageKey:'semstr-auth',detectSessionInUrl:false,flowType:'pkce'}})
 return client
}
const validEmail=e=>/^[a-z0-9._+-]+@snu\.edu\.in$/i.test(e)
async function start(){
 const auth=sdk().auth
 const params=new URLSearchParams(location.search)
 const code=params.get('code')
 if(code||params.has('error')||location.hash.includes('error=')){
  history.replaceState(null,'',location.pathname)
  sessionStorage.removeItem('semstr-grant')
  const result=code?await auth.exchangeCodeForSession(code):null
  if(!result?.data.session)notice='Sign-in did not finish. Choose your SNU Google Workspace account and try again.'
 }
 const {data:{session}}=await auth.getSession()
 if(!session)return false
 const {data,error}=await auth.getUser()
 if(error||!data.user)throw Error('Session unavailable')
 if(!validEmail(data.user.email)||!data.user.email_confirmed_at||!data.user.identities?.some(i=>i.provider==='google'&&i.identity_data?.email_verified===true&&i.identity_data.email?.toLowerCase()===data.user.email.toLowerCase())){
  await auth.signOut({scope:'local'});user=null;notice='Choose your verified @snu.edu.in Google account.';return false
 }
 user=data.user
 return true
}
const dirty=()=>writing||conflict||db.personal&&JSON.stringify(db.personal)!==cloudSaved
async function login(){
 if(opening||guideState)return
 if(dirty()){notify('Save or back up pending edits first.');return}
 opening=true
 try{
  const res=await fetch(url+'/auth/v1/settings',{headers:{apikey:key},cache:'no-store'})
  if(!res.ok)throw Error()
  const config=await res.json()
  if(!config.external?.google){
   showDialog('SNU sign-in is being set up','<p>The demo is available now. Explore the planner with sample data while Google sign-in is being configured.</p>'+btn('demo','Try the demo','primary'))
   return
  }
  sessionStorage.removeItem('semstr-grant')
  const {error}=await sdk().auth.signInWithOAuth({provider:'google',options:{
   redirectTo:location.origin+'/',queryParams:{hd:'snu.edu.in',prompt:'select_account'}
  }})
  if(error)throw error
 }catch{showDialog('Could not start sign-in','<p>Check your connection and allow session storage. Your existing desk has not changed.</p>')}
 finally{opening=false}
}
async function logout(){
 if(dirty()&&!confirm('There are unsaved changes. Sign out and discard them?'))return
 if(typeof Connect!=='undefined')await Connect.disconnect().catch(()=>{})
 try{await sdk().auth.signOut({scope:'local'})}finally{
  user=null;sessionStorage.removeItem('semstr-auth');sessionStorage.removeItem('semstr-grant')
  window.onbeforeunload=null
  db.personal=null;s=null;modal.close();app.replaceChildren();location.replace('/')
 }
}
// Hosted beta uses identity permissions only.
function connect(){return false}
async function request(method,...args){
 const {data:{session}}=await sdk().auth.getSession()
 if(!user||!session||session.user.id!==user.id)throw Error('Sign in again')
 if(method==='readDesk'||method==='writeDesk'){
  const read=method==='readDesk'
  const {data,error}=await sdk().rpc(read?'semstr_read':'semstr_save', read?{}:{desk:JSON.parse(args[0]),expected:args[1]})
  if(error||!data)throw Error('Desk unavailable')
  return read?{rev:data.rev,json:data.desk?JSON.stringify(data.desk):null}:data
 }
 throw Error('Optional integrations are unavailable during the beta')
}
window.hosted={attendanceId:()=>user?.id,login,logout,start,connect,request,authenticated:()=>Boolean(user),feedback:()=>{if(notice)notify(notice);notice=''}}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
