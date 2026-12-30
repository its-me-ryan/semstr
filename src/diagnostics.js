// No creation of feeds, permission prompts or portal scans here.
async function checkConnections(){
 const desk=s,personal=mode==='personal',cloud=personal&&onlineBuild&&typeof hosted!=='undefined'&&!hosted.device&&hosted.authenticated()
 showDialog('Connection check','<div class="stack"><div id="health" role="status">Checking this browser…</div>'+
  '<div class="actions">'+btn('diagnose','Run again','outline')+btn('transfer','Back','link')+'</div></div>')
 const box=$('health'),active=()=>box&&box.isConnected&&modal.open&&s===desk&&$('health')===box
 const probe=async fn=>{
  let timer
  try{return await Promise.race([Promise.resolve().then(fn),new Promise(done=>{timer=setTimeout(()=>done(null),9000)})])}
  catch{return null}finally{clearTimeout(timer)}
 }
 const [remote,calendar,ext]=await Promise.all([
  cloud?probe(()=>callSnu('readDesk')):null,
  cloud?probe(()=>callSnu('calendarLink','status')):null,
  personal?probe(()=>samsPanel.ask('bridgeInfo')):null
 ])
 if(!active())return
 const c=ext?.controls
 const row=(label,value)=>'<div><strong>'+esc(label)+'</strong><p>'+esc(value)+'</p></div>'
 let html=row('Desk',!personal?'Demo · sign in or open a device desk to test connections.':!cloud?'Device desk · saved in this browser only.':
   !remote?'Cloud unavailable. Check your connection or sign in again.':writing?'Saving changes…':
   conflict||JSON.stringify(desk)!==cloudSaved?'Local changes pending. Back up your work before syncing.':
   remote.rev!==cloudRev?'A newer copy is available. Close this window and refresh the desk.':'Synced · server revision matches.')
 if(cloud&&(!remote||remote.rev!==cloudRev||conflict||JSON.stringify(desk)!==cloudSaved))html+=btn('sync','Check cloud copy','outline')
 html+=row('Google Calendar',!cloud?'Use a signed-in cloud desk to subscribe.':!calendar?'Status unavailable. Try again.':calendar.active?(calendar.schedule?'Timetable and deadlines':'Deadlines only')+' · One-way link active. Check your subscription in Google Calendar.':'Off · create a private calendar link to subscribe.')
 if(cloud)html+=btn('feed:status','Google Calendar sync','outline')
 if(personal){
  const outdated=!c?.version||['0.19.0','0.19.1'].includes(c.version)
  html+=row('Semstr Connect',!ext?'Not detected. Install or reload Connect in desktop Chrome, then refresh Semstr.':ext.other?'Paired with another desk. Disconnect there first.':!ext.enabled?'Installed · pair this browser.':outdated?'Update to Connect 0.19.2 for improved Gmail date checks.':'Paired · '+c.version+' · '+(c.auto?'Automatic':'Manual'))
  if(!ext||ext.enabled&&outdated)html+='<a class="blue" href="/Semstr-Connect.zip" download>Download Connect ZIP</a>'
  if(c){
   const wanted=desk.inboxFilter?.only?desk.inboxFilter.addresses.length:null
   for(const [key,title] of [['Inbox','Gmail'],['Blackboard','Blackboard'],['SNU','ERP']]){
    const linked=c.links?.[key]||0,when=ext.last?.[key]?.at
    let msg=!linked?'No tab linked. Open the source and link it in Connect.':!c.sources?.[key]?'Switched off.':linked+' tab(s) linked. Use Check all now to verify access.'
    if(key==='Inbox'){
     if(wanted!==c.senderCount)msg+=' Sender filter is out of sync. Save the desk and refresh.'
     else if(wanted===0)msg+=' Empty sender list blocks suggestions.'
     else if(wanted)msg+=' '+wanted+' allowed sender(s).'
    }
    html+=row(title,msg+(when?' Last read '+DailySams.local(when).replace('T',' ')+' IST.':' No successful read recorded.'))
   }
   html+=row('SAMS',!ext.sams?'Off or unpaired.':ext.sams.error==='No classes reported by SAMS.'?'No classes reported by SAMS.':ext.sams.error?'Last check failed. Reopen SNUlinks.':ext.sams.busy?'Checking…':ext.sams.at?'Last check '+DailySams.local(ext.sams.at).replace('T',' ')+' IST.':'Waiting for a check.')
  }
  html+=btn('connect','Open Semstr Connect','outline')+btn('senders','Gmail senders','outline')
 }
 html+='<h3>Manual import</h3><small>Missing an alert? Paste the complete notice and check the date before saving.</small>'+btn('upload:deadline','Paste a deadline','outline')
 box.innerHTML=html
}
