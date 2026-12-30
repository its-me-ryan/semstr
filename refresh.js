// Only apply server data to an unchanged, idle cloud desk.
let refreshInFlight=false,lastDeskRead=0,deskSignal
function canRefreshDesk(){
 return mode==='personal'&&s&&s===db.personal&&page in tabs&&!guideState&&!modal.open&&!writing&&!conflict&&!document.hidden&&
  !document.activeElement?.matches?.('input,select,textarea,[contenteditable=true]')&&
  hosted.authenticated()&&JSON.stringify(s)===cloudSaved
}
async function refreshDesk(force=false){
 if(refreshInFlight||!canRefreshDesk()||!force&&Date.now()-lastDeskRead<3000)return
 const desk=s,rev=cloudRev,userId=hosted.attendanceId()
 const ready=()=>s===desk&&rev===cloudRev&&canRefreshDesk()&&hosted.attendanceId()===userId
 refreshInFlight=true
 try{
  const result=await callSnu('readDesk')
  if(!ready())return
  lastDeskRead=Date.now()
  if(result.rev===rev){if(cloudFlag==='Refresh failed · Retrying')updateCloud('Synced');return}
  if(!Number.isSafeInteger(result.rev)||result.rev<rev||!result.json)throw Error('Unexpected revision')
  const next=validateDesk(JSON.parse(result.json))
  if(!ready())return
  const changedTerm=desk.termName!==next.termName
  db.personal=s=next;cloudSaved=JSON.stringify(next);cloudRev=result.rev;assignmentIndex=0
  if(changedTerm&&typeof Connect!=='undefined')await Connect.reset().catch(()=>{})
  if(s===next&&!writing&&!conflict&&!modal.open&&mode==='personal'&&!guideState){updateCloud('Synced');render()}
 }catch{if(ready())updateCloud('Refresh failed · Retrying')}
 finally{refreshInFlight=false}
}
function signalDeskSaved(){try{deskSignal?.postMessage('refresh')}catch{}}
if(typeof document!=='undefined'&&typeof window!=='undefined'){
 try{
  if(typeof window.BroadcastChannel==='function'){
   deskSignal=new window.BroadcastChannel('semstr-desk-refresh')
   deskSignal.onmessage=e=>{if(e.data==='refresh')refreshDesk(true)}
  }
 }catch{}
 const check=()=>refreshDesk()
 window.addEventListener('focus',check)
 window.addEventListener('online',check)
 document.addEventListener('visibilitychange',check)
 if(typeof setInterval==='function')setInterval(check,45000)
}
