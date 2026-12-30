// The desk owns the list. Connect receives only the active filter for this desk.
function parseSenders(text){
 const entries=String(text).trim().toLowerCase().split(/[\s,;]+/).filter(Boolean)
 if(entries.some(v=>v.length>254||v.split('@')[0].length>64||!/^[a-z0-9_%+-]+(?:\.[a-z0-9_%+-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(v)))
  throw Error('Use full email addresses only, without names or wildcards.')
 const unique=[...new Set(entries)]
 if(unique.length>100)throw Error('Keep up to 100 different senders.')
 return unique
}
function senderList(back='transfer'){
 const desk=s,initial=JSON.stringify(s.inboxFilter),list=s.inboxFilter?.addresses||[]
 const courses=courseKeys().map(k=>s.grades?.[k]?.notice).filter(n=>n?.mail&&n.emails).map(n=>n.emails)
 showDialog('Gmail senders',
  '<p>Choose who can suggest deadlines from your SNU inbox. Use a professor, TA or department address.</p>'+
  '<label>Sender email addresses<textarea name="addresses" id="senderText" rows="5" placeholder="lecturer@example.edu&#10;office@example.edu" spellcheck="false" autocapitalize="none" autocomplete="off" style="width:100%">'+esc(list.join('\n'))+'</textarea></label>'+
  '<small>Separate with commas or new lines. Edit or remove a line to change the list.</small>'+
  (courses.length?'<button type="button" class="outline" id="addTeachers">Add course emails</button>':'')+
  check('only','Only check these addresses',s.inboxFilter?.only!==false)+
  '<small id="senderHint" role="status"></small><small>Requires Connect 0.18 or later and a linked SNU Inbox. Changes apply after the desk saves and Connect syncs. Changing the filter clears pending inbox suggestions. Manual selections stay separate.</small>'+
  '<details><summary>How matching works</summary><p>Exact addresses only. Threads with unknown or mixed senders are skipped. Course codes or a unique course email can identify the course. Otherwise, a notice without a code goes to General. Check every suggested date.</p><p>The list saves with this desk and its backups. Paired Connect keeps the active list locally. Your cloud desk also syncs it with Supabase.</p></details>'+
  '<p id="senderError" role="alert" class="warning"></p>'+btn(back==='connect'?'connect':'transfer','Back','outline'),
  {label:'Save senders',run:d=>{
   const err=$('senderError')
   if(s!==desk||initial!==JSON.stringify(s.inboxFilter)||conflict){err.textContent='The desk changed. Reopen Gmail senders.';return}
   let addresses
   try{addresses=parseSenders(d.addresses||'')}catch(e){err.textContent=e.message;return}
   if(!d.only&&desk.inboxFilter?.only&&!confirm('Stop filtering by these addresses? Your course rules will apply. Without course rules, any sender can match.'))return
   s.inboxFilter={only:!!d.only,addresses};finish()
   notify(mode==='demo'?'Demo only · No inbox linked':d.only?(addresses.length?'Saved · Link your inbox in Semstr Connect':'No senders allowed · Inbox suggestions paused'):'Saved · Using course settings')
  }})
 const field=$('senderText'),toggle=modal.querySelector('[name="only"]')
 function hint(){
  $('senderError').textContent=''
  try{
   const n=parseSenders(field.value).length
   $('senderHint').textContent=!toggle.checked?'Using course settings. Without course filters, any sender can match.':n?n+' unique sender'+(n===1?'':'s')+' · Exact matches only':'An empty list blocks all automatic inbox suggestions.'
  }catch(e){$('senderHint').textContent=e.message}
 }
 if(courses.length)$('addTeachers').onclick=()=>{
  try{field.value=parseSenders([field.value,...courses].join('\n')).join('\n');toggle.checked=true;hint()}
  catch(e){$('senderError').textContent=e.message}
 }
 field.oninput=toggle.onchange=hint;hint()
}
