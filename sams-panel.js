'use strict';
const samsPanel=(()=>{
 const S=DailySams;
 let currentPlan='';
 const owner=()=>mode==='personal'&&!guideState&&s===db.personal&&hosted.attendanceId();
 const days=()=>S.plan(sessions(),s.marks,clock());
 function ask(kind,extra={}){
  const account=owner();
  if(!account)return Promise.resolve(null);
  return new Promise(resolve=>{
   const id=crypto.randomUUID();
   function finish(v){clearTimeout(timer);window.removeEventListener('message',onMessage);resolve(owner()===account?v:null)}
   function onMessage(e){
    if(e.source===window&&e.origin===S.site&&e.data?.channel==='semstr-sams-response'&&e.data.id===id)finish(e.data.result)
   }
   window.addEventListener('message',onMessage);
   const timer=setTimeout(()=>finish(null),kind==='bridgeCheck'?30000:5000);
   window.postMessage({channel:'semstr-sams-request',id,request:{kind,owner:account,...extra}},S.site)
  })
 }
 async function sync(){
  if(!owner()||location.origin!==S.site||conflict)return;
  const schedule=days(),signature=owner()+JSON.stringify(schedule);
  if(currentPlan===signature)return;
  const status=await ask('paired');
  if(status?.enabled&&owner()&&signature===owner()+JSON.stringify(days())){
   await ask('plan',{days:schedule});currentPlan=signature
  }
 }
 const button=(id,label)=>'<button type="button" class="outline" id="'+id+'">'+esc(label)+'</button>';
 function review(report,queued=false){
  const {rows,skipped}=S.match(report,sessions(),s.marks,clock());
  const updates=rows.filter(x=>x.mark!==x.old);
  const note=updates.length+' to review · '+(rows.length-updates.length)+' unchanged. '+(skipped[0]||'')+
    (skipped.length>1?' Plus '+(skipped.length-1)+' more skipped.':'');
  const desk=s;
  showDialog('Daily attendance',button('samsBack','Back to SAMS')+
    '<p>'+esc(report.date)+' · IST</p><small>'+esc(note)+'</small>'+
    (queued?'<div class="notice">Check the SAMS account, date and batches before saving. The report does not identify the student.</div>'+button('samsDismiss','Remove this report from queue'):'')+
    updates.map((r,i)=>check('row'+i,esc(r.label)+' · <strong>'+esc((r.old?r.old+' → ':'')+r.mark)+'</strong>',false)).join('')+
    '<p class="warning" id="samsReviewMsg" role="alert"></p>',updates.length?{label:'Save selected',run:d=>{
     const chosen=updates.filter((_,i)=>d['row'+i]);
     if(!chosen.length){$('samsReviewMsg').textContent='Choose at least one confirmed record.';return}
     const fresh=S.match(report,sessions(),s.marks,clock()).rows;
     if(s!==desk||chosen.some(x=>!fresh.some(y=>x.id===y.id&&x.old===y.old&&x.mark===y.mark))){$('samsReviewMsg').textContent='Your timetable changed. Please review again.';return}
     for(const x of chosen)s.marks[x.id]=x.mark;
     finish()
    }}:undefined);
  $('samsBack').onclick=open;
  if(queued)$('samsDismiss').onclick=async()=>{await ask('dismiss',{date:report.date});if(modal.open&&$('samsDismiss'))open()}
 }
 function daily(){
  showDialog('Daily Attendance View',
   '<p>Copy the date and table from SAMS. Each row should include the course, component, start, end and P or A.</p>'+
   '<label>Daily table<textarea name="report" required rows="6" maxlength="250000" placeholder="YYYY-MM-DD&#10;ABC1001 LECL2 Example 10:00:00 11:00:00 P"></textarea></label>'+
   input('reportDate','Report date if missing from the paste','','date','max="'+today()+'"')+
   '<small>Cancelled, future and unmatched classes stay untouched. Check differences before saving.</small><p role="alert" id="dailyError"></p>'+button('dailyBack','Back'),
   {label:'Review matches',run:d=>{try{review(S.read(d.report,d.reportDate))}catch(e){$('dailyError').textContent=e.message}}});
  $('dailyBack').onclick=open
 }
 function open(){
  showDialog('Import SAMS','<div class="stack"><small>Choose the view you copied from SNUlinks → SAMS.</small>'+
   button('dailyPaste','Daily Attendance View')+button('regularPaste','Course-wise report')+
   '<details class="advanced"><summary>Semstr Connect · Daily checks</summary><div id="samsConnect" class="stack"><p>Checking extension…</p></div></details></div>');
  $('dailyPaste').onclick=daily;$('regularPaste').onclick=()=>chooseImport('sams');
  const box=$('samsConnect');
  const install='<a class="blue" href="/Semstr-Connect.zip" download>Download extension ZIP</a><small>Experimental for desktop Chrome, Edge, Brave and Opera. Live SAMS compatibility is unverified. Extract the ZIP, open Manage extensions, turn on Developer mode and choose Load unpacked. Select the extracted folder and reload Semstr. Enable only on a private device.</small>';
  if(!owner()){box.innerHTML=install+'<small>Open a device or SNU cloud desk to enable checks.</small>';return}
  async function refresh(kind='status',extra={}){
   box.textContent='Checking…';
   const state=await ask(kind,extra);
   if(!box.isConnected)return;
   if(!state){box.innerHTML=install;return}
   if(state.other){box.textContent='Paired with another desk. Disable it there or remove the extension first.';return}
   const info='<small>Opens the SAMS day view in a background tab two hours after the last scheduled class (IST), with one later check if time allows. Requires a running browser and active SNU session. Keep the same account in both sites. Checks continue after signing out of Semstr until you disable them. Only selected changes are saved.</small>';
   if(state.error&&!state.enabled){box.textContent=state.error;return}
   if(!state.enabled){
    box.innerHTML=info+'<small>On this device the extension keeps your desk identifier, check times and up to seven daily reports. Disabling clears these. Use only where permitted by SNU.</small>'+button('samsEnable','Enable attendance checks');
    $('samsEnable').onclick=()=>refresh('enable',{days:days()});return
   }
   const next=!state.paused&&days().find(x=>x.when>Date.now());
   box.innerHTML=(state.paused?'<small>Manual mode. Scheduled SAMS checks are paused. Choose Automatic under Connect to resume.</small>':info)+'<small>Last checked · '+(state.at?S.local(state.at).replace('T',' ')+' IST':'Never')+'</small><small>'+esc(state.busy?'Checking SAMS. Refresh shortly.':state.error||(state.paused?'Manual only.':'Checks enabled.'))+'</small>'+
    (next?'<small>Next planned time · '+S.local(next.when).replace('T',' ')+' IST</small>':'')+
    state.queue.map((r,i)=>button('dailyQ'+i,'Review '+r.date+' · '+r.rows.length+' records')).join('')+
    button('samsRefresh','Refresh queue')+button('samsNow','Check SAMS now')+button('samsOff','Disable and clear local reports');
   state.queue.forEach((r,i)=>$('dailyQ'+i).onclick=()=>review(r,true));
   $('samsRefresh').onclick=()=>refresh();$('samsNow').onclick=()=>refresh('check');
   $('samsOff').onclick=()=>{if(confirm('Disable checks and clear queued reports? Saved attendance stays in your desk.'))refresh('disable')}
  }
  refresh()
 }
 return {open,sync,ask,review,disconnect:()=>ask('disable')}
})();

