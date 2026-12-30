'use strict'
// A device desk is read only during an explicit review. Never link the two stores.
window.DeskTransfer=(()=>{
 const key='semstr.device.desk.v1', intent='semstr-copy'
 const stable=x=>JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?
   Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v)
 const summary=d=>esc(d.name)+' · '+Object.keys(d.courses).length+' courses · '+d.tasks.length+' tasks · '+Object.keys(d.marks).length+' marks'
 const pending=()=>writing||conflict||guideState||db.personal&&JSON.stringify(db.personal)!==cloudSaved
 const button=(id,label,cls='outline')=>'<button id="'+id+'" class="'+cls+'" type="button">'+label+'</button>'
 function review(){
  if(!hosted.authenticated()||pending()){notify('Finish syncing before copying your desk.');return}
  let raw,source
  try{
   raw=localStorage.getItem(key)
   const record=JSON.parse(raw)
   if(!/^[a-f0-9-]{36}$/i.test(record?.owner)||!Number.isSafeInteger(record.rev)||record.rev<1)throw Error()
   source=validateDesk(JSON.parse(record.json))
  }catch{return showDialog('Device desk unavailable','<p>Open your saved device desk in this browser profile first. You can also restore a JSON backup under Data &amp; connections.</p>'+btn('device','Open device desk','outline'))}
  const rev=cloudRev,owner=hosted.attendanceId(),previous=db.personal,original=JSON.stringify(previous)
  if(!owner||!!previous!==(rev>0))return
  if(previous&&stable(previous)===stable(source))return showDialog('Already copied','<p>Both desks match. Future edits stay separate.</p>')
  const backup=JSON.stringify({format:'semstr-1',desk:previous})
  if(previous&&new Blob([backup]).size>1000000)return showDialog('Copy paused','<p>Your current backup exceeds the restore limit. Both desks are unchanged.</p>')
  showDialog('Copy device desk to cloud','<div class="stack"><small>SNU account</small><strong>'+esc(hosted.email())+'</strong><div>From this device<br><b>'+summary(source)+'</b></div>'+
   '<small>Includes your timetable, attendance, tasks, grades and GPA history. Your device copy stays separate. Pair Connect separately for this desk.</small>'+
   (previous?'<div class="warning">This will replace the whole cloud desk, including grades and tasks.<br>'+summary(previous)+'</div>'+
    button('copyBackup','Download current cloud backup')+'<label class="row"><input type="checkbox" disabled id="copyConfirm">I saved the backup and want to replace this cloud desk.</label>':'<p>Your cloud desk is empty.</p>')+
    '<small id="copyNote" role="status"></small>'+button('copySave',previous?'Replace cloud desk':'Copy to cloud','primary')+'</div>')
  const save=$('copySave'),note=$('copyNote'),confirm=$('copyConfirm'),download=$('copyBackup')
  let busy=false
  if(previous){
   save.disabled=true
   download.onclick=()=>{saveFile('Semstr-cloud-'+today()+'.json',backup,'application/json');confirm.disabled=false}
   confirm.onchange=()=>{save.disabled=busy||!confirm.checked}
  }
  save.onclick=async()=>{
   if(busy||pending()||previous&&(confirm.disabled||!confirm.checked))return
   if(owner!==hosted.attendanceId()||cloudRev!==rev||original!==JSON.stringify(db.personal))return notify('Reopen the review. This desk changed.')
   try{if(localStorage.getItem(key)!==raw)throw Error()}catch{note.textContent='Device copy changed or is unavailable. Reopen the review.';return}
   busy=writing=true;save.disabled=true
   const close=modal.querySelector('[data-action="close"]'),block=e=>e.preventDefault()
   close.disabled=true;modal.addEventListener('cancel',block)
   note.textContent='Saving and checking your copy…'
   try{
    const result=await callSnu('writeDesk',JSON.stringify(source),rev)
    if(result.conflict){note.textContent='Cloud desk changed. Nothing replaced. Refresh and review both desks.';conflict=true;updateCloud('Conflict · Data & connections');return}
    const check=await callSnu('readDesk')
    if(owner!==hosted.attendanceId()||!check.json||result.rev!==check.rev||stable(JSON.parse(check.json))!==stable(source))throw Error()
    db.personal=s=validateDesk(JSON.parse(check.json));cloudRev=check.rev;cloudSaved=JSON.stringify(s)
    updateCloud('Synced');enter('personal');notify('Copied and verified. Your device desk is unchanged.')
   }catch{conflict=true;updateCloud('Refresh to check cloud copy');note.textContent='Could not verify the copy. Refresh to check your cloud desk before retrying. Your device desk is safe.'}
   finally{writing=false;modal.removeEventListener('cancel',block);close.disabled=false}
  }
 }
 function resume(){
  const requested=location.hash==='#transfer'
  if(requested)history.replaceState(null,'',location.pathname)
  let after=false
  try{after=sessionStorage.getItem(intent)==='1';sessionStorage.removeItem(intent)}catch{}
  if(!requested&&!after)return
  if(hosted.authenticated())return review()
  if(requested)showDialog('Copy your device desk','<div class="stack"><p>Sign in with your SNU account, then review the copy. Your device desk stays here.</p><label class="row"><input type="checkbox" id="copyRemember">Keep me signed in on this private browser</label>'+button('copyLogin','Sign in and review','primary')+btn('device','Back to device desk','outline')+'</div>')
  if(requested)$('copyLogin').onclick=()=>{
   try{sessionStorage.setItem(intent,'1')}catch{}
   hosted.login($('copyRemember').checked)
  }
 }
 return {review,resume}
})()
