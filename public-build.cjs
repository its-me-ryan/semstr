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
app=edit(app,'<section class="showcase">','<section class="wrap"><details class="advanced"><summary>Semstr Connect · Optional desktop tools</summary><div class="stack"><p>Review Blackboard deadlines and submissions, ERP timetables and grades, daily SAMS attendance and selected Gmail notices. You choose what to import. Class and deadline alerts are optional.</p><a class="blue" href="/Semstr-Connect.zip" download>Download Connect for Chrome</a><img src="/connect-guide.svg" alt="Extract ZIP, load unpacked, then pair your desk" style="display:block;width:100%;height:auto"><small>1. Extract the ZIP into a folder you can keep. Use a private desktop Chrome profile (120+).</small><small>2. Open chrome://extensions, turn on Developer mode and choose Load unpacked. Select the folder with manifest.json.</small><small>3. Refresh your desk. Choose Data &amp; connections → Semstr Connect → Pair this browser. Check for Connected.</small><small>Without Connect, import a timetable PDF, GPA screenshot or pasted report directly in your desk.</small></div></details></section><section class="showcase">')
app=edit(app,"<span>Semstr 0.10.2","<span>Semstr 0.12.0")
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
const remember='<label class="inline"><input id="remember" type="checkbox">Keep me signed in on this private browser</label>'
app=edit(app,'${hosted.authenticated()?"":btn("login","SNU Google sign-in · Cloud beta","link")}', '${hosted.authenticated()?btn("copyDesk","Copy a device desk","link"):btn("login","Sign in with SNU Google","link")+"<br>"+'+JSON.stringify(remember)+'}')
app=edit(app,"case 'device':","case 'copyDesk':window.DeskTransfer.review();break; case 'device':")
write('app.js',app)
let html=edit(read('index.html'),'src="host.js"','src="device.js"')
for(const name of ['app','cloud','data','gpa-ui']){
 html=edit(html,'src="'+name+'.js"','src="device-'+name+'.js"')
}
html=edit(html,'href="site.webmanifest"','href="device.webmanifest"')
write('device.webmanifest',JSON.stringify({...JSON.parse(read('site.webmanifest')),name:'Semstr · Device desk',start_url:'/device.html'}))
write('device.html',edit(html,'<title>Semstr','<title>Device desk · Semstr'))
fs.copyFileSync('device.js','public/device.js')
app=edit(app,'SNU cloud desk','Saved in this browser only')
app=edit(app,'Your desk syncs through Supabase using your SNU Google sign-in. Confirm your courses before you begin.','Use a private browser profile. Anyone using it can open this desk. Clearing site data or closing a private window removes your work. Export a backup regularly.')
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
for(const file of ['transfer.js','connect-guide.svg'])fs.copyFileSync(file,'public/'+file)
write('device-data.js',localData)
write('device-gpa-ui.js',read('gpa-ui.js').replaceAll('cloud copy','device copy').replaceAll('Cloud copy','Device copy').replaceAll('the cloud save','the device save').replace('Wait for Synced','Wait for Saved on device'))

