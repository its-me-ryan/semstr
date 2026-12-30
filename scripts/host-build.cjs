'use strict'
const fs=require('node:fs'),esbuild=require('esbuild')
const url=process.env.SUPABASE_URL, key=process.env.SUPABASE_PUBLISHABLE_KEY
if(!/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(url)||!/^sb_publishable_[a-zA-Z0-9_-]+$/.test(key))
 throw Error('Set the Supabase project URL and publishable key. Secret keys are forbidden.')
fs.mkdirSync('public',{recursive:true})
for(const n of fs.readdirSync('dist')){
 if(!/^[\w-]+\.(js|css|html|webmanifest|svg)$/.test(n)||n==='sw.js')continue
 let src=fs.readFileSync('dist/'+n,'utf8')
 const change=(a,b)=>{if(!src.includes(a))throw Error(n+' source drift: '+a);src=src.replace(a,()=>b)}
 if(n==='index.html')change('<div id="app"></div>','<div id="app"><a href="/privacy.html">Privacy policy</a></div>')
 if(n==='index.html')change('<script src="app.js">','<script src="sams.js"></script><script src="sams-panel.js"></script><script src="connect-panel.js"></script><script src="app.js">')
 if(n==='index.html')change('<script src="academics.js">','<script src="term-gpa.js"></script><script src="gpa-ui.js"></script><script src="academics.js">')
 if(n==='academics.js'){
  change(src.split('\n').find(l=>l.includes('<b>CGPA ·')), ' ${Semester.overview(real)}</div>')
  change('Recorded SGPA ·','Course estimate ·')
  change("s.prior?.points??'',0,10,.01,true","s.prior?.points??'',0,10,.001,true")
  change("showDialog('Prior results',num(", "showDialog('Prior results','<small>Only include terms outside your individual GPA entries. Set credits to zero to remove this earlier total.</small>'+num(")
 }
 if(n==='guide.js'){
  change('.heading [data-action="prior"]','.heading [data-action="gpaScan"]')
  change('Enter prior graded credits and your previous CGPA to combine them with recorded semester grades.', 'Read your ERP screenshot here. Confirm the term GPA and credits. Start new semester keeps your GPA history after a backup.')
 }
 if(n==='app.js'){
  // A cached login can return before data.js registers validateDesk.
  change("if(onlineBuild)startCloud();else render();","if(onlineBuild)document.addEventListener('DOMContentLoaded',startCloud,{once:true});else render();")
  change("btn('prior','Prior results','primary')","btn('gpaScan','Read GPA screenshot','primary')")
  change("case 'prior':priorForm();break;", "case 'prior':priorForm();break; case 'connect':Connect.open();break; case 'gpaScan':Semester.scan();break; case 'termAdd':Semester.edit();break; case 'termEdit':Semester.edit(+v===-2?s.currentGPA:s.termGPAs[+v],+v);break; case 'newSemester':Semester.begin();break;")
  change("pick('accent','Accent colour'", "btn('newSemester','Start new semester','outline')+pick('accent','Accent colour'")
  change("?'Select a class to review its attendance.'","?(s.termName?esc(s.termName)+' · ':'')+'Select a class to review its attendance.'")
 }
 if(n==='data.js'){
  change('if(d.prior)check(', 'check(TermGPA.validate(d)); if(d.prior)check(')
  change("<h3>Import</h3>","${btn('connect','Semstr Connect','outline')}<h3>Import</h3>${btn('erp','ERP timetable PDF','outline')}")
  const connectors=src.split('\n').find(line=>line.includes("btn('mail'"))
  change(connectors," ${active?btn('sync','Check cloud copy','outline'):''}")
 }
 if(n==='index.html')change('<script src="schedule.js">','<script src="host.js"></script><script src="schedule.js">')
 if(n==='cloud.js'){
  change("if(JSON.stringify(db.personal)!==cloudSaved)saveCloud()", "if(JSON.stringify(db.personal)!==cloudSaved)saveCloud();else Connect.sync().catch(()=>{})")
  change("const onlineBuild=typeof google!=='undefined'&&!!google.script?.run;","const onlineBuild=true;")
  change(src.split('\n').find(l=>l.startsWith('function callSnu(')),'function callSnu(method,...args){return hosted.request(method,...args)}')
  change("const current=await callSnu('readDesk');","if(!await hosted.start()) {render();hosted.feedback();return}\n const current=await callSnu('readDesk');")
  change("updateCloud('Synced');render()","updateCloud('Synced');render();hosted.feedback()")
  change("'+btn('reconnect','Try again','primary')+","'+btn('reconnect','Try again','primary')+btn('logout','Sign out','outline')+")
  change("if($('syncLabel')&&!guideState)","if($('syncLabel')&&!guideState&&mode==='personal')")
 }
 if(n==='guide.js'){
  change('Import timetable rows, export a calendar or save and restore a JSON backup. Always use a private device for personal records.', 'Pair Semstr Connect on a private browser for optional imports and reminders. Manual imports, calendar export and backups also work without it.')
  change('Paste a date-wise report from SAMS.', 'Choose Daily Attendance View to paste one day, or Course-wise report for multiple dates.')
  change('Add a class or choose UWE / CCC to schedule electives.', 'Use Import ERP PDF for a weekly grid or UWE / CCC for electives.')
  change('Add a class for the selected day.', 'Add a single class here or use Import ERP PDF to choose batches and repeat a week across teaching dates.')
 }
 if(n==='app.js'){
  change("case 'upload':chooseImport(v);break;", "case 'upload':if(v==='sams')samsPanel.open();else chooseImport(v);break;")
  change("if($('setup'))$('setup').onsubmit", "if(page in tabs&&!guideState)queueMicrotask(()=>{samsPanel.sync().catch(()=>{});Connect.sync().catch(()=>{})});if($('setup'))$('setup').onsubmit")
  change("btn('electives','UWE / CCC'", "btn('erp','Import ERP PDF','outline')+btn('electives','UWE / CCC'")
  change("case 'transfer':transfer();break;", "case 'erp':import('./erp.mjs').then(m=>m.openERP()).catch(()=>notify('Could not load the importer. Refresh and try again.'));break; case 'transfer':transfer();break;")
  change("case 'setup':if(db.personal)","case 'logout':hosted.logout();break;\n case 'login':hosted.login();break;\n case 'setup':if(!hosted.authenticated()){hosted.login();break}if(db.personal)")
  change("case 'gcal':case 'gexport':case 'folders':linkServices(a)","case 'gcal':case 'gexport':case 'folders':if(!hosted.connect(a))break;linkServices(a)")
  change("case 'mail':case 'sync':(a===","case 'mail':case 'sync':if(a==='mail'&&!hosted.connect(a))break;(a===")
  change("db.personal?'Open my desk':'Set up my desk'","db.personal?'Open my desk':hosted.authenticated()?'Set up my desk':'Sign in with SNU Google'")
  change("SNU account · Private desk","SNU Google sign-in · Private desk")
  change("Your personal desk is stored in your SNU account.","Your private desk uses Supabase storage.")
  change("Your personal desk syncs to your SNU account.","Your desk syncs through Supabase using your SNU Google sign-in.")
  change("Your personal desk syncs to this SNU account. Demo data is temporary. Check the sync label before closing.","Vercel serves the website. Supabase stores your account and private desk. Google is used for sign-in only. Only selected imports are saved. Export a backup before switching from an older build. Demo data is temporary.")
  change('<span>Semstr 0.5 · SNU Delhi NCR</span>',"<span>Semstr 0.10.2 · Independent SNU planner</span><a class=\"blue\" href=\"/privacy.html\" target=\"_blank\" rel=\"noopener noreferrer\">Privacy policy</a>'+(hosted.authenticated()?btn('logout','Sign out','link'):'')+'")
 }
 fs.writeFileSync('public/'+n,src)
}
for(const n of ['term-gpa.js','gpa-ui.js'])fs.copyFileSync('src/'+n,'public/'+n)
fs.mkdirSync('public/ocr',{recursive:true})
fs.copyFileSync('src/read-gpa.mjs','public/ocr/read.mjs')
for(const n of ['tesseract.esm.min.js','worker.min.js','worker.min.js.LICENSE.txt'])
 fs.copyFileSync('node_modules/tesseract.js/dist/'+n,'public/ocr/'+n)
for(const [input,out] of [
 ['tesseract.js-core/tesseract-core-lstm.wasm.js','tesseract-core-lstm.wasm.js'],
 ['@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz','eng.traineddata.gz'],
 ['tesseract.js/LICENSE.md','tesseract-license.txt'],['tesseract.js-core/LICENSE','core-license.txt']
])fs.copyFileSync('node_modules/'+input,'public/ocr/'+out)
require('./sams-build.cjs')
fs.copyFileSync('src/erp.mjs','public/erp.mjs')
for(const name of ['pdf.min.mjs','pdf.worker.min.mjs'])
 fs.copyFileSync('node_modules/pdfjs-dist/legacy/build/'+name,'public/'+name)
fs.copyFileSync('node_modules/pdfjs-dist/LICENSE','public/pdfjs-LICENSE.txt')
fs.copyFileSync('src/privacy.html','public/privacy.html')
esbuild.buildSync({entryPoints:['src/host.js'],bundle:true,minify:true,format:'iife',target:'es2022',outfile:'public/host.js',
 define:{SUPA_URL:JSON.stringify(url),SUPA_KEY:JSON.stringify(key)}})
require('./public-build.cjs')
for(const n of fs.readdirSync('public').filter(n=>n.endsWith('.js')))new (require('node:vm').Script)(fs.readFileSync('public/'+n,'utf8'),{filename:n})
for(const n of ['app.js','index.html']){
 if(!fs.readFileSync('public/'+n,'utf8').includes('href="/privacy.html"'))throw Error('Missing privacy link')
}
if(/gmail\.readonly|calendar\.events\.readonly|drive\.file|calendar\.app\.created/.test(fs.readFileSync('public/host.js','utf8')))throw Error('Unexpected Google scope')
console.log('Hosted Semstr build ready.')
