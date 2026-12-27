import {createClient} from '@supabase/supabase-js'
import {googleAction} from './host-google.js'
const url=SUPA_URL, key=SUPA_KEY
const scope={
 mail:'gmail.readonly',gcal:'calendar.calendarlist.readonly calendar.events.readonly',
 gexport:'calendar.app.created',folders:'drive.file'
}
let user,provider,notice='',client,opening,grant=''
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
  const request=sessionStorage.getItem('semstr-grant')
  sessionStorage.removeItem('semstr-grant')
  const result=code?await auth.exchangeCodeForSession(code):null
  if(!result?.data.session)notice='Google sign-in was cancelled or expired. You can try again.'
  else if(request&&Object.hasOwn(scope,request)){
   provider=result.data.session.provider_token
   grant=request
   notice='Connected. Open Data & connections and choose the same action to review your selection.'
  }
 }
 const {data:{session}}=await auth.getSession()
 if(!session)return false
 const {data,error}=await auth.getUser()
 if(error||!data.user)throw Error('Session unavailable')
 if(!validEmail(data.user.email)||!data.user.email_confirmed_at||!data.user.identities?.some(i=>i.provider==='google'&&i.identity_data?.email_verified===true&&i.identity_data.email?.toLowerCase()===data.user.email.toLowerCase())){
  await auth.signOut({scope:'local'});provider=null;user=null;notice='Choose your verified @snu.edu.in Google account.';return false
 }
 user=data.user
 return true
}
const dirty=()=>writing||conflict||db.personal&&JSON.stringify(db.personal)!==cloudSaved
async function login(action){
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
  if(action)sessionStorage.setItem('semstr-grant',action)
  const scopes=action?scope[action].split(' ').map(s=>'https://www.googleapis.com/auth/'+s).join(' '):undefined
  const {error}=await sdk().auth.signInWithOAuth({provider:'google',options:{
   redirectTo:location.origin+'/',scopes,queryParams:{hd:'snu.edu.in',prompt:action?'consent':'select_account',...(user?{login_hint:user.email}:{})}
  }})
  if(error)throw error
 }catch{showDialog('Could not start sign-in','<p>Check your connection and allow session storage. Your existing desk has not changed.</p>')}
 finally{opening=false}
}
async function logout(){
 if(dirty()&&!confirm('There are unsaved changes. Sign out and discard them?'))return
 try{await sdk().auth.signOut({scope:'local'})}finally{
  provider=null;user=null;sessionStorage.removeItem('semstr-auth');sessionStorage.removeItem('semstr-grant')
  window.onbeforeunload=null
  db.personal=null;s=null;modal.close();app.replaceChildren();location.replace('/')
 }
}
function connect(action){
 if(!user||mode!=='personal'||guideState)return false
 if(provider&&action===grant)return true
 const note={mail:'Read Gmail to find academic notices. The permission covers all mail. No messages are changed.',gcal:'Read your calendars and events to preview deadlines.',gexport:'Create and manage a separate Semstr calendar and its events.',folders:'Manage the Drive files and folders you use with Semstr.'}
 showDialog('Connect Google','<p>'+note[action]+'</p><p>After returning, choose this action again. Only entries you select will be imported or exported.</p>',{label:'Continue with Google',run:()=>login(action)})
 return false
}
async function request(method,...args){
 const {data:{session}}=await sdk().auth.getSession()
 if(!user||!session||session.user.id!==user.id)throw Error('Sign in again')
 if(method==='readDesk'||method==='writeDesk'){
  const read=method==='readDesk'
  const {data,error}=await sdk().rpc(read?'semstr_read':'semstr_save', read?{}:{desk:JSON.parse(args[0]),expected:args[1]})
  if(error||!data)throw Error('Desk unavailable')
  return read?{rev:data.rev,json:data.desk?JSON.stringify(data.desk):null}:data
 }
 const needed={scanUniversityMail:'mail',calendarChoices:'gcal',calendarRows:'gcal',selectedToCalendar:'gexport',courseFolders:'folders'}[method]
 if(!provider||grant!==needed)throw Error('Connect Google first')
 try{return await googleAction(provider,method,args[0])}
 catch(e){if(e.status===401||e.status===403){provider=null;grant=''}throw e}
}
window.hosted={login,logout,start,connect,request,authenticated:()=>Boolean(user),feedback:()=>{if(notice)notify(notice);notice=''}}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
