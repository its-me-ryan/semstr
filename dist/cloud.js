'use strict';
const onlineBuild=typeof google!=='undefined'&&!!google.script?.run;
let cloudRev=0, cloudSaved='',cloudFlag='Connecting',writing=false,conflict=false;
const cloudLabel=()=>cloudFlag;
function updateCloud(text){cloudFlag=text;if($('syncLabel')&&!guideState)$('syncLabel').textContent=text}
function callSnu(method,...args){return new Promise((resolve,reject)=>{google.script.run.withSuccessHandler(resolve).withFailureHandler(reject)[method](...args)})}
async function startCloud(){
 app.innerHTML='<main class="wrap setup"><section class="card">Opening your SNU desk…</section></main>';
 try{
 const current=await callSnu('readDesk');
 cloudRev=current.rev;
 if(current.json){const personal=validateDesk(JSON.parse(current.json));db.personal=s=personal;db.current=mode='personal';page='Today';day=today();cloudSaved=JSON.stringify(personal)}
 updateCloud('Synced');render()
 }catch(e){app.innerHTML='<main class="wrap setup"><section class="card stack"><h2>Could not open this desk</h2><p>Check that you’re signed into the correct SNU account. No cloud data was replaced.</p>'+btn('reconnect','Try again','primary')+'</section></main>'}
}
async function saveCloud(){
 if(!onlineBuild||writing||conflict||!db.personal||guideState)return;
 const json=JSON.stringify(db.personal);if(json===cloudSaved)return;
 writing=true;updateCloud('Saving…');
 try{
 const result=await callSnu('writeDesk',json,cloudRev);
 if(result.conflict){conflict=true;updateCloud('Conflict · Data & connections');return}
 cloudRev=result.rev;cloudSaved=json;updateCloud('Synced')
 }catch{updateCloud('Unsaved · Check connection');return}
 finally{writing=false}
 if(JSON.stringify(db.personal)!==cloudSaved)saveCloud()
}
async function checkCloud(){
 if(writing){notify('Save in progress');return}
 const current=await callSnu('readDesk');
 if(current.rev===cloudRev){modal.close();await saveCloud();notify(cloudFlag);return}
 conflict=true;updateCloud('Conflict · Data & connections');
 const next=validateDesk(JSON.parse(current.json));
 showDialog('Newer cloud copy','<p>This browser has an older revision. Back up your local entries before loading the new revision. Nothing has been overwritten.</p>'+btn('backup','Download local changes','outline'),{label:'Load newer cloud copy',run:()=>{cloudSaved=JSON.stringify(next);cloudRev=current.rev;conflict=false;db.personal=s=next;updateCloud('Synced');enter('personal')}})
}
async function scanMail(){
 const token=s;
 showDialog('Academic email','<p>Scanning the last 30 days for course notices. Email bodies are used only for this review.</p>');
 const rows=await callSnu('scanUniversityMail',courses());
 if(s!==token||!modal.open||!modal.querySelector('h2').textContent.includes('Academic email'))return;
 reviewTasks(rows.flatMap(m=>deadlineCandidates(m.body,{...m,gmail:true}).map(x=>({...x,context:m.subject+' '+m.body}))))
}
window.addEventListener('online',()=>saveCloud());
window.addEventListener('beforeunload',e=>{if(onlineBuild&&db.personal&&cloudSaved!==JSON.stringify(db.personal)){e.preventDefault();e.returnValue=''}});
if(!onlineBuild&&'serviceWorker' in navigator&&location.protocol.startsWith('http')&&!location.hostname.endsWith('.chatgpt.site')){
 navigator.serviceWorker.register('./sw.js').catch(()=>{})
}
async function linkServices(action){
 const active=s;
 if(!onlineBuild||mode!=='personal'||guideState)return;
 const error=()=>showDialog('Could not finish','<p>Check the connected account and service permissions. Check the destination before retrying a partial export.</p>');
 const loading=()=>showDialog('Working…','<p>Keep this window open while Semstr checks your account.</p>');
 const valid=()=>s===active&&modal.open&&!guideState&&modal.querySelector('h2').textContent==='Working…';
 if(action==='gcal'){
 loading();const cals=await callSnu('calendarChoices');
 if(!valid())return;
 showDialog('Choose a calendar','<p>Review up to 200 events from the next 60 days. Selected events will become tasks or assignments.</p><label>Calendar<select name="choice" required>'+cals.map((c,i)=>'<option value="'+i+'">'+esc(c.title)+'</option>').join('')+'</select></label>',{label:'Preview events',run:async d=>{
 try{loading();let list=await callSnu('calendarRows',cals[d.choice].id);if(valid())reviewTasks(list.map(x=>({...x,code:courseFromText(x.title),kind:/assignment|deadline|due|submit/i.test(x.title)?'Assignment':'Task'})))}catch{error()}
 }});return
 }
 const drive=action==='folders',items=drive?courseKeys():pendingTasks().filter(x=>x.due>=clock());
 if(!items.length){showDialog('Nothing to export','<p>Add a course or a future task first.</p>');return}
 showDialog(drive?'Create course folders':'Export selected deadlines',
 '<p>'+(drive?'Create folders in your own Drive under Semstr • Spring 2027. No files will be moved or shared.':'Select up to 25 deadlines for a separate Semstr calendar. Exact matches in that calendar are skipped. Later edits require manual reconciliation.')+'</p>'+
 items.map((v,i)=>check('opt'+i,esc(drive?v:v.title+' · '+v.due.replace('T',' ')),false)).join('')+'<p id="selectionError"></p>',{label:drive?'Create selected folders':'Add selected deadlines',run:async d=>{
 let list=items.filter((v,i)=>d['opt'+i]);
 if(!list.length||list.length>(drive?30:25)){$('selectionError').textContent='Check the number of selected entries.';return}
 try{
 loading();let result=drive?await callSnu('courseFolders',list):await callSnu('selectedToCalendar',list.map(v=>({title:v.course+' · '+v.title,due:v.due})));
 if(valid())showDialog('Export complete',drive?'<a href="https://drive.google.com/drive/folders/'+encodeURIComponent(result)+'" target="_blank" rel="noopener noreferrer">Open course folders</a>':'<p>'+Number(result)+' new deadlines added.</p>')
 }catch{error()}
 }})
}

