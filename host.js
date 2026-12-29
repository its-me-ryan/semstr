import {createClient} from '@supabase/supabase-js'
const url=SUPA_URL, key=SUPA_KEY
let user,notice='',client,opening
const tabKey='semstr-auth', rememberedKey='semstr-auth-trusted', choice='semstr-login-mode'
let authKey=tabKey
// The PKCE verifier stays in this tab even on remembered devices.
const store=k=>k===rememberedKey?localStorage:sessionStorage
const storage={
 getItem:k=>store(k).getItem(k),
 setItem(k,v){
  if(k===authKey){
   const data=JSON.parse(v)
   delete data.provider_token
   delete data.provider_refresh_token
   v=JSON.stringify(data)
  }
  store(k).setItem(k,v)
 },
 removeItem:k=>store(k).removeItem(k)
}
function sdk(){
 if(!client)client=createClient(url,key,{auth:{storage,storageKey:authKey,detectSessionInUrl:false,flowType:'pkce'}})
 return client
}
const validEmail=e=>/^[a-z0-9._+-]+@snu\.edu\.in$/i.test(e)
async function start(){
 const params=new URLSearchParams(location.search)
 const code=params.get('code')
 const pending=sessionStorage.getItem(choice)
 sessionStorage.removeItem(choice)
 if(code)authKey=pending==='remember'?rememberedKey:tabKey
 else if(!storage.getItem(tabKey)){
  try{if(storage.getItem(rememberedKey))authKey=rememberedKey}catch{}
 }
 if(!code&&!params.has('error')&&!location.hash.includes('error=')&&!storage.getItem(authKey))return false
 const auth=sdk().auth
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
async function login(remember){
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
  const keep=remember??(document.getElementById('remember')?.checked===true)
  if(keep){localStorage.setItem(choice+'.probe','1');localStorage.removeItem(choice+'.probe')}
  const next=keep?rememberedKey:tabKey
  if(client&&next!==authKey){await client.auth.stopAutoRefresh();client=null}
  authKey=next
  sessionStorage.setItem(choice,keep?'remember':'tab')
  const {error}=await sdk().auth.signInWithOAuth({provider:'google',options:{
   redirectTo:location.origin+'/',queryParams:{hd:'snu.edu.in',prompt:'select_account'}
  }})
  if(error)throw error
 }catch{showDialog('Could not start sign-in','<p>Check your connection and allow browser storage, or leave Keep me signed in off. Your existing desk has not changed.</p>')}
 finally{opening=false}
}
async function logout(){
 if(dirty()&&!confirm('There are unsaved changes. Sign out and discard them?'))return
 if(typeof Connect!=='undefined')await Connect.disconnect().catch(()=>{})
 try{await sdk().auth.signOut({scope:'local'})}finally{
  user=null
  try{storage.removeItem(authKey);sessionStorage.removeItem('semstr-grant');sessionStorage.removeItem('semstr-copy')}catch{}
  window.onbeforeunload=null
  db.personal=null;s=null;modal.close();app.replaceChildren();location.replace('/')
 }
}
// Hosted beta uses identity permissions only.
function connect(){return false}
async function request(method,...args){
 const {data:{session}}=await sdk().auth.getSession()
 if(!user||!session||session.user.id!==user.id)throw Error('Sign in again')
 if(method==='calendarLink'){
  const {data,error}=await sdk().rpc('semstr_subscription',{operation:args[0]}).setHeader('Authorization','Bearer '+session.access_token)
  if(!user||session.user.id!==user.id||error||!data)throw Error('Calendar unavailable')
  return data
 }
 if(method==='readDesk'||method==='writeDesk'){
  const read=method==='readDesk'
  const {data,error}=await sdk().rpc(read?'semstr_read':'semstr_save', read?{}:{desk:JSON.parse(args[0]),expected:args[1]}).setHeader('Authorization','Bearer '+session.access_token)
  if(!user||session.user.id!==user.id)throw Error('Sign in again')
  if(error||!data)throw Error('Desk unavailable')
  return read?{rev:data.rev,json:data.desk?JSON.stringify(data.desk):null}:data
 }
 throw Error('Optional integrations are unavailable during the beta')
}
window.hosted={email:()=>user?.email,attendanceId:()=>user?.id,login,logout,start,connect,request,authenticated:()=>Boolean(user),feedback:()=>{if(notice)notify(notice);notice='';window.DeskTransfer?.resume()}}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})

// A logout or account switch in another tab must retire this desk.
window.addEventListener('storage',e=>{
 if(!user||authKey!==rememberedKey||(e.key!==rememberedKey&&e.key!==null))return
 try{if(JSON.parse(e.newValue)?.user?.id===user.id)return}catch{}
 user=null;db.personal=null;s=null;modal.close();app.replaceChildren()
 window.onbeforeunload=null;location.replace('/')
})
