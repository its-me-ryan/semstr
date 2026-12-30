'use strict'
// Produce separate entry points. Device desks never load host.js or its SDK.
const fs=require('node:fs')
const read=n=>fs.readFileSync('public/'+n,'utf8'),write=(n,s)=>fs.writeFileSync('public/'+n,s)
const edit=(source,from,to)=>{
 if(!source.includes(from))throw Error('Missing build anchor '+from)
 return source.replace(from,()=>to)
}
let app=read('app.js')
const previous=app.split('\n').find(line=>line.includes("Sign in with SNU Google"))
const buttons='<div class="actions">${hosted.authenticated()?btn(db.personal?"personal":"setup",db.personal?"Open my desk":"Set up my desk","primary"):btn("device","Start on this device","primary")}${btn("demo","Try the demo","outline","play")}</div>'
app=edit(app,previous,' '+buttons)
const subtitle=app.split('\n').find(line=>line.includes('SNU Google sign-in · Private desk'))
app=edit(app,subtitle,' <small class="inline">${icon("lock")} ${hosted.authenticated()?"SNU cloud desk":"No account needed · Saves in this browser"}</small><div>${hosted.authenticated()?"":btn("login","SNU Google sign-in · Cloud beta","link")}</div></div>')
app=edit(app,"case 'login':","case 'device':location.assign('/device.html');break; case 'login':")
app=edit(app,"if(!hosted.authenticated()){hosted.login();break}","if(!hosted.authenticated()){location.assign('/device.html');break}")
app=edit(app,'<section class="showcase">','<section class="wrap"><details class="advanced"><summary>Semstr Connect · Optional desktop tools</summary><div class="stack"><p>Review Blackboard deadlines and submissions, ERP timetables and grades, daily SAMS attendance and dates from a linked SNU Gmail inbox or selected notice. You choose what to import. Class and deadline alerts are optional.</p><a class="blue" href="/Semstr-Connect.zip" download>Download Connect for Chrome</a><img src="/connect-guide.svg" alt="Extract ZIP, load unpacked, then pair your desk" style="display:block;width:100%;height:auto"><small>1. Extract the ZIP into a folder you can keep. Use a private desktop Chrome profile (120+).</small><small>2. Open chrome://extensions, turn on Developer mode and choose Load unpacked. Select the folder with manifest.json.</small><small>3. Refresh your desk. Choose Data &amp; connections → Semstr Connect → Pair this browser. Check for Connected.</small><small>Without Connect, import a timetable PDF, GPA screenshot or pasted report directly in your desk.</small></div></details></section><section class="showcase">')
app=edit(app,"<span>Semstr 0.10.2","<span>Semstr 0.14.1")
app=edit(app,"${btn('transfer','Data & connections','outline')}</div>","${btn('transfer','Data & connections','outline')}${mode==='personal'?btn('connect','Connect','link'):''}</div>")
// Store display choices separately from academic records. A change to one
// preference in a second tab must not overwrite the other preference.
app=edit(app,"function theme(){",`const appearanceKey='semstr.appearance.v1.'
function loadAppearance(){
 try{
  db.dark=localStorage.getItem(appearanceKey+'dark')==='true'
  const value=localStorage.getItem(appearanceKey+'accent')
  if(Object.values(colors).includes(value))db.accent=value
 }catch{}
}
function saveAppearance(field){
 try{localStorage.setItem(appearanceKey+field,String(db[field]))}
 catch{notify('Theme changed for this tab only. Allow site storage to keep it.')}
}
loadAppearance()
if(document.documentElement)theme()
function theme(){`)
app=edit(app,"db.dark=!db.dark;save();theme();","db.dark=!db.dark;saveAppearance('dark');theme();")
app=edit(app,"db.accent=colors[d.accent];","const previousAccent=db.accent;db.accent=colors[d.accent]||previousAccent;")
app=edit(app,"d.first!==x)];finish()","d.first!==x)];finish();if(db.accent!==previousAccent)saveAppearance('accent')")
app=edit(app,'The first widget stays visible.','The first widget stays visible. Theme and accent are saved in this browser.')
// Only the sandboxed demo and historic backups use the sample schedule.
app=app.replace(/<section class="showcase">[\s\S]*?<\/section><\/main>/,'</main>')
app=edit(app,app.split('\n').find(l=>l.includes("pick('seed'")),' <p>Start with your own timetable. Import your ERP PDF, connect a portal tab or add classes manually.</p>')
app=edit(app,app.split('\n').find(l=>l.includes("a.seed===")),' <p class="notice">Your timetable starts empty. Confirm your own batches to populate Attendance and Grades.</p>`}')
app=edit(app,'+setup.target,Object.keys(data)','+setup.target,[]')
app=edit(app,"enter('personal');quickTour()", "enter('personal');showDialog('Add your timetable','<div class=\"stack\"><p>Confirm your own classes to start Grades and Attendance.</p>'+btn('erp','Upload ERP PDF','primary')+btn('connect','Connect a portal','outline')+btn('upload:classes','Upload timetable CSV','outline')+btn('class','Add class manually','outline')+btn('quick','Optional tour with sample data','link')+'</div>')")
app=edit(app,'Choose the ECE draft in setup and keep only matching sections. Other branches can start empty and add weekly classes.','Import your timetable and confirm lecture, tutorial and practical batches separately. Check credits under Grades.')
app=edit(app,"case 'erp':","case 'removeDraft':removeDraft();break; case 'erp':")
app=edit(app,'<div class="heading between">',"${page==='Timetable'&&mode==='personal'&&s.base?'<div class=\"notice\">This desk includes legacy sample classes. '+btn('removeDraft','Remove sample timetable','outline')+'</div>':''}<div class=\"heading between\">")
app=edit(app,"<div class=\"heading between\">","${['Attendance','Grades'].includes(page)&&!courseKeys().length?'<div class=\"notice\">Confirm your timetable to populate both Grades and Attendance. '+btn('erp','Upload ERP PDF','outline')+(mode==='personal'?btn('connect','Connect','link'):'')+'</div>':''}<div class=\"heading between\">")
app=app.replaceAll('Object.keys(s.courses)', 'courseKeys()')
app=edit(app,'Confirm your courses before you begin.', 'Add your courses after setup.')
app+='\n'+removeDraft.toString()+'\n'+applyTimetable.toString()
function removeDraft(){
 if(mode!=='personal'||!s.base||guideState||writing||conflict)return
 const desk=s,signature=JSON.stringify(s)
 showDialog('Remove sample timetable?', '<p>This removes '+source().length+' draft sessions from the timetable and forecasts. Manual and imported meetings stay. Grades and marks remain stored. Only scheduled courses appear in the two tabs.</p><button type="button" class="outline" id="draftBackup">Download backup</button><p id="draftNote" role="status"></p>',{label:'Remove sample classes',run:()=>{
  if(!ready||desk!==s||signature!==JSON.stringify(s)||writing||conflict){$('draftNote').textContent='Save a backup first. If your desk changed, reopen this review.';return}
  s.sections=[];s.base=false;finish()
 }})
 let ready=false
 $('draftBackup').onclick=()=>{backup();ready=true;$('draftNote').textContent='Check the download before confirming.'}
}
// Common transaction for uploaded CSV, ERP PDF and Connect weekly reports.
function applyTimetable(rows,names={}){
 if(!rows.length||!rows.every(validRow)||conflict)return 'Check the schedule and resolve any sync conflict.'
 const courses={...s.courses},known=sessions()
 const batch=r=>DailySams.component(r.section)||r.section.toUpperCase()
 for(const r of rows){
  if(known.some(o=>o.id===r.id||o.date===r.date&&r.start<o.end&&r.end>o.start&&s.marks[o.id]!=='Cancelled'||o.code===r.code&&r.type===o.type&&batch(r)!==batch(o)))return 'A batch or class time conflicts. Review the selected rows.'
  known.push(r)
  if(!courses[r.code]||courses[r.code]===r.code)courses[r.code]=names[r.code]||r.code
 }
 const next={...s,courses,manual:s.manual.concat(rows)}
 if(new Blob([JSON.stringify(next)]).size>850000)return 'Too many entries. Try a shorter range.'
 validateDesk(next)
 Object.assign(s,next)
 day=rows[0].date;page='Timetable'
 return ''
}
let academics=read('academics.js')
academics=edit(academics,'const courseKeys=()=>Object.keys(s.courses);','const courseKeys=()=>[...new Set(sessions().map(r=>r.code))].sort();')
academics=edit(academics,'credits:credits[k]||0',"credits:mode==='demo'||s.base&&s.sections.some(x=>x.startsWith(k+'.'))?credits[k]||0:0")
academics=edit(academics,'Recorded · ${g.credits} credits',"${g.credits?'Recorded · '+g.credits+' credits':'Confirm course credits'}")
academics=edit(academics,'esc(s.courses[k])','esc(s.courses[k]||k)')
write('academics.js',academics)
let imports=read('data.js')
imports=edit(imports,'apply(ids);finish()', "const problem=apply(ids);if(typeof problem==='string'&&problem){$('reviewError').textContent=problem;return}finish()")
imports=edit(imports,"for(let i of ids){let {meeting:r,name}=accepted[i];s.courses[r.code]??=name;s.manual.push(r)}day=accepted[ids[0]].meeting.date;page='Timetable'","return applyTimetable(ids.map(i=>accepted[i].meeting),Object.fromEntries(ids.map(i=>[accepted[i].meeting.code,accepted[i].name])))")
imports=edit(imports,'code=code.toUpperCase();','code=code.toUpperCase().replace(/^([A-Z]{2,6}) +([0-9]{3,5})$/,"$1$2");')
imports=edit(imports,'!Object.hasOwn(s.courses,t.code)','!courseKeys().includes(t.code)')
write('data.js',imports)
let tour=read('guide.js').replace("seed:'Spring 2027 · ECE draft',",'')
tour=edit(tour,'Start empty or choose the draft ECE timetable.','Your timetable starts empty.')
tour=edit(tour,'#setup div:has(>strong):nth-of-type(2)','#setup .notice')
tour=edit(tour,'Deselect sections that don’t match before confirming.','Choose matching sections during import.')
write('guide.js',tour)

const remember='<label class="inline"><input id="remember" type="checkbox">Keep me signed in on this private browser</label>'
app=edit(app,'${hosted.authenticated()?"":btn("login","SNU Google sign-in · Cloud beta","link")}', '${hosted.authenticated()?btn("copyDesk","Copy a device desk","link"):btn("login","Sign in with SNU Google","link")+"<br>"+'+JSON.stringify(remember)+'}')
app=edit(app,"case 'device':","case 'copyDesk':window.DeskTransfer.review();break; case 'device':")
const editor=app.indexOf('function addClass('),next=app.indexOf('function mark(',editor)
if(editor<0||next<editor)throw Error('Missing class editor')
app=app.slice(0,editor)+'function addClass(elective=false){Classes.open(elective)}\n'+app.slice(next)
app=edit(app,"case 'electives':","case 'snuCalendar':Classes.calendar();break; case 'electives':")
app=edit(app,"btn('electives','UWE / CCC','outline','date')","btn('addElective','Add UWE / CCC','outline','plus')+(Object.keys(s.electives||{}).length?btn('electives','Elective calendar','outline','date'):'')")
app=edit(app,'<div class="heading between">',"${(page==='Today'||page==='Timetable')&&typeof Classes!=='undefined'?Classes.ribbon():''}<div class=\"heading between\">")
app=edit(app,'Check the full schedule before using forecasts.','Open SNU calendar to see the latest published dates. Review and confirm any changes to existing classes. Check the full schedule before using forecasts.')
write('style.css',read('style.css')+'\n'+fs.readFileSync('src/classes.css','utf8'))
fs.copyFileSync('src/calendar-pdf.mjs','public/calendar-pdf.mjs')
write('classes.js',edit(fs.readFileSync('src/classes.js','utf8'),'__OFFICIAL_DATES__',JSON.stringify(require('../src/academic-dates.json'))))
write('index.html',edit(read('index.html'),'</body>','<script src="classes.js"></script></body>'))
write('guide.js',read('guide.js').replace('#dialog [name="count"]','#dialog [name="repeat"] + span').replace('Set the number of weekly meetings including the first one. Overlapping meetings are flagged.','Choose Weekly, a teaching term and the days you meet. Review closures and clashes before saving.').replace('use Import ERP PDF','use Import ERP PDF').replace('or UWE / CCC for electives','or Add UWE / CCC for electives'))

write('app.js',app)
let html=edit(read('index.html'),'src="host.js"','src="device.js"')
for(const name of ['app','cloud','data','gpa-ui']){
 html=edit(html,'src="'+name+'.js"','src="device-'+name+'.js"')
}
html=edit(html,'href="site.webmanifest"','href="device.webmanifest"')
write('device.webmanifest',JSON.stringify({...JSON.parse(read('site.webmanifest')),name:'Semstr · Device desk',start_url:'/device.html'}))
write('device.html',edit(html,'<title>Semstr','<title>Device desk · Semstr'))
fs.copyFileSync('src/device.js','public/device.js')
app=edit(app,'SNU cloud desk','Saved in this browser only')
app=edit(app,'Your desk syncs through Supabase using your SNU Google sign-in. Add your courses after setup.','Use a private browser profile. Anyone using it can open this desk. Clearing site data or closing a private window removes your work. Export a backup regularly.')
app=edit(app,'Your private desk uses Supabase storage.','This desk saves only in this browser.')
app=edit(app,'Vercel serves the website. Supabase stores your account and private desk. Google is used for sign-in only. Only selected imports are saved. Export a backup before switching from an older build. Demo data is temporary.','Your desk stays in this browser profile. Export a JSON backup under Data &amp; connections before clearing site data or changing browsers. A cloud desk is separate.')
app=edit(app,"btn('logout','Sign out','link')","btn('logout','Leave device desk','link')")
app=edit(app,"case 'welcome':db.current='';go('Welcome');break;","case 'welcome':hosted.logout();break;")
app=edit(app,'Check your SNU sign-in, permissions and internet access. No entries were imported.','Check browser storage permissions. Back up any unsaved work before reloading.')
app=edit(app,'Copy a device desk','Copy to cloud')
app=edit(app,'window.DeskTransfer.review();', "if(!db.personal||writing||conflict||JSON.stringify(db.personal)!==cloudSaved){notify('Save your device desk before copying.');break}location.assign('/#transfer');")
write('device-app.js',app)
let cloud=edit(read('cloud.js'),"function updateCloud(text){","function updateCloud(text){if(text==='Synced')text='Saved on device';")
cloud=edit(cloud,"updateCloud('Synced');render();hosted.feedback()","if(!current.json){setup={step:1,name:'',target:80};page='Setup'} updateCloud('Synced');render();hosted.feedback()")
cloud=edit(cloud,'Opening your SNU desk','Opening this browser’s desk')
cloud=edit(cloud,'Check that you’re signed into the correct SNU account. No cloud data was replaced.','Use a current browser with site storage enabled. If your saved desk won’t open, keep site data intact. No data was replaced.')
cloud=edit(cloud,"btn('logout','Sign out'","btn('logout','Back to Semstr'")
cloud=edit(cloud,'Unsaved · Check connection','Unsaved · Export a backup and check storage')
write('device-cloud.js',cloud.replaceAll('cloud copy','device copy'))
let localData=edit(read('data.js'),'SNU account · ','Browser only · ').replaceAll('cloud copy','device copy')
localData=edit(localData,'</small>',`</small>\${active?btn('copyDesk','Copy to cloud','primary')+'<small>Review a one-time copy to your SNU account. The original stays here.</small>':''}`)
write('data.js',edit(read('data.js'),'</small>',`</small>\${active?btn('copyDesk','Copy from this device','outline'):''}`))
write('index.html',edit(read('index.html'),'</body>','<script src="transfer.js"></script></body>'))
for(const file of ['transfer.js','connect-guide.svg'])fs.copyFileSync((file==='transfer.js'?'src/':'extension/')+file,'public/'+file)
write('device-data.js',localData)
write('device-gpa-ui.js',read('gpa-ui.js').replaceAll('cloud copy','device copy').replaceAll('Cloud copy','Device copy').replaceAll('the cloud save','the device save').replace('Wait for Synced','Wait for Saved on device'))


require('./desk-build.cjs')
