// Grades setup uses the same desk record for scheduled courses in both builds.
function parseOutline(raw,anchor){
 const lines=String(raw).slice(0,80000).split(/[\n;|•]+/).map(l=>l.replace(/\s+/g,' ').trim()).filter(Boolean)
 const result={emails:[],names:[],weights:[],dates:[]}
 const unit=/\b(mid[- ]?term|mid[- ]?sem(?:ester)?|end[- ]?sem(?:ester)?|final(?: exam)?|exam(?:ination)?|quiz(?:zes)?|homework|assignments?|lab(?:oratory)?(?: report)?s?|practical|viva|presentation|project|participation|attendance|tutorials?|internal assessment|class test|test|report)\b(?:\s*(?:#|no\.?)?\s*\d{1,2}\b)?/i
 for(let j=0;j<lines.length;j++){
  const line=lines[j].slice(0,500)
  for(const addr of line.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/ig)||[])if(!result.emails.includes(addr))result.emails.push(addr)
  const prof=line.replace(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/ig,'').match(/^(?:course instructor|instructor|faculty|professor|prof\.?|dr\.?)\s*[:–-]?\s*((?:(?:dr|prof)\.?\s+)?[\p{L}. '-]{3,68})/iu)
  if(prof&&!prof[1].includes('@')&&!result.names.includes(prof[1].trim()))result.names.push(prof[1].trim())
  const m=unit.exec(line)
  if(!m)continue
  const next=lines[j+1]||''
  const text=line+(/^\d{1,3}(?:\.\d+)?\s*%$/.test(next)||/^\d{1,2}[\s/-][A-Za-z0-9]/.test(next)?' '+next:'')
  const mixed=(text.match(new RegExp(unit.source,'gi'))||[]).length>1
  const weights=[...text.matchAll(/(\d{1,3}(?:\.\d{1,2})?)\s*%/g)]
  const tail=text.slice(m.index+m[0].length)
  const label=(/^\s*(?:%|\.\d+\s*%|[./-]\d)/.test(tail)||new RegExp('^\\s*'+DMONTH+'\\b','i').test(tail)?m[1]:m[0]).trim().slice(0,35)
  if(!mixed&&weights.length===1&&+weights[0][1]>0&&+weights[0][1]<=100&&!/\b(?:minimum|pass|mandatory|eligibility|at least|each|bonus)\b/i.test(text)){
   result.weights.push({label,weight:+weights[0][1],type:/^quiz/i.test(label)?'Quiz':'Assessment'})
  }
  if(mixed||/\b(?:cancelled|canceled|today|tomorrow|postponed)\b/i.test(text))continue
  const dt=dateAfter(text,anchor)
  if(dt&&dt.date>=anchor&&dt.date<=shift(anchor,365)){
   result.dates.push({label,date:dt.date,time:dt.time})
  }
 }
 for(const k of ['weights','dates'])result[k]=[...new Map(result[k].map(i=>[JSON.stringify(i),i])).values()].slice(0,40)
 return result
}
async function outlineFile(file){
 if(!file?.size||file.size>12*1024*1024)throw Error('Choose a PDF, PPTX or text file up to 12 MB.')
 if(/\.txt$/i.test(file.name))return (await file.text()).slice(0,80000)
 const data=new Uint8Array(await file.arrayBuffer()),parts=[]
 if(/\.pptx$/i.test(file.name)){
  const {unzipSync}=await import('./outline-zip.mjs')
  let total=0,count=0
  const pack=unzipSync(data,{filter:f=>{
   if(!/^ppt\/slides\/slide\d+\.xml$/.test(f.name))return false
   if(++count>100||(total+=f.originalSize)>12*1024*1024)throw Error('Large slide deck')
   return true
  }})
  for(const key of Object.keys(pack).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}))){
   const xml=new TextDecoder().decode(pack[key])
   if(/<!DOCTYPE|<!ENTITY/i.test(xml))throw Error('Unexpected XML')
   const doc=new DOMParser().parseFromString(xml,'application/xml')
   for(const p of doc.getElementsByTagNameNS('*','p')){
    parts.push([...p.getElementsByTagNameNS('*','t')].map(x=>x.textContent).join(''))
   }
  }
 }else if(/\.pdf$/i.test(file.name)){
  const pdf=await import('./pdf.min.mjs')
  pdf.GlobalWorkerOptions.workerSrc='./pdf.worker.min.mjs'
  const job=pdf.getDocument({data,isEvalSupported:false,enableXfa:false,disableFontFace:true,useSystemFonts:false})
  try{
   const doc=await job.promise
   if(doc.numPages>100)throw Error('Large slide deck')
   for(let i=1;i<=doc.numPages;i++){
    const pg=await doc.getPage(i),rows=[]
    for(const t of (await pg.getTextContent()).items){
     if(!t.str?.trim())continue
     let row=rows.find(r=>Math.abs(r.y-t.transform[5])<3)
     if(!row){row={y:t.transform[5],cells:[]};rows.push(row)}
     row.cells.push(t)
    }
    for(const r of rows.sort((a,b)=>b.y-a.y))parts.push(r.cells.sort((a,b)=>a.transform[4]-b.transform[4]).map(t=>t.str).join(' '))
    pg.cleanup()
   }
  }finally{await job.destroy()}
 }else throw Error('Unsupported file')
 return parts.join('\n').slice(0,80000)
}
function outlineForm(i){
 const k=courseKeys()[i],g=getGrade(k),old=g.notice||{},desk=s,before=JSON.stringify(s)
 const field=(key,label,v)=>input(key,label,v||'','text','maxlength="500"')
 showDialog(esc(k)+' · Course setup',
  '<p>Import your first lecture slides or enter the details below. Only checked suggestions are added.</p>'+
  '<label>Course outline · PDF, PPTX or TXT<input type="file" id="outlineFile" accept=".pdf,.pptx,.txt"></label>'+
  '<details><summary>Paste slide text</summary><textarea id="outlinePaste" rows="5" maxlength="80000" style="width:100%"></textarea><button type="button" id="outlineRead" class="outline">Find details</button></details>'+
  '<small id="outlineStatus" role="status"></small><h3>Check for dates</h3>'+
  check('mail','Gmail from these professors',old.mail)+field('faculty','Professor names · separate with commas',old.faculty)+field('emails','Email addresses · separate with commas',old.emails)+
  '<small>Addresses take priority. Without addresses, Gmail uses exact display names, which can be imitated. Use the same account as your desk.</small>'+
  check('bb','Blackboard · '+esc(k),old.bb)+
  '<small>Once you set up a course, automatic inbox and Blackboard suggestions are limited to enabled courses. Configure each course you want. These preferences and contacts save with your desk and sync to paired Connect. Review the Inbox and Blackboard queues first. Changing filters clears those suggestions. Link the tabs in Connect.</small>'+
  '<div id="outlineRows" class="stack"></div><p id="outlineError" role="alert" class="warning"></p>',{label:'Save course setup',run:d=>{
   const fail=t=>$('outlineError').textContent=t
   if(desk!==s||JSON.stringify(s)!==before||typeof conflict!=='undefined'&&conflict)return fail('Desk changed. Reopen course setup.')
   const split=x=>x.split(/[,;\n]/).map(v=>v.trim()).filter(Boolean)
   const emails=split(d.emails),names=split(d.faculty)
   if(emails.some(e=>!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))||names.some(n=>n.length<2)||d.mail&&!emails.length&&!names.length)return fail('Add a professor name or valid email for Gmail.')
   const items=g.items.slice(),tasks=s.tasks.slice()
   for(const [j,row] of candidates.entries()){
    if(!d['include'+j])continue
    const label=d['label'+j].trim()
    if(!label)return fail('Enter a name for each selected entry.')
    if(row.weight!=null){
     const weight=Number(d['weight'+j])
     if(!(weight>0&&weight<=100))return fail('Use weights between 0 and 100%.')
     if(items.some(x=>x.label.trim().toLowerCase()===label.toLowerCase()))return fail(label+' already exists. Rename or uncheck it.')
     items.push({label,type:/^quiz/i.test(label)?'Quiz':'Assessment',weight,score:0,pending:true})
    }else{
     const date=d['date'+j],time=d['time'+j]
     if(!goodDate(date)||!goodTime(time)||time.length!==5)return fail('Confirm a date and time for each selected task.')
     const due=date+'T'+time
     if(tasks.some(t=>t.course===k&&t.title.toLowerCase()===label.toLowerCase()&&t.due===due))return fail(label+' already exists. Uncheck the duplicate.')
     const eventType=/^(?:final|test|class test|viva)\b/i.test(row.label)?'Exam':/^quiz/i.test(row.label)?'Quiz':kindFor(row.label)
     tasks.push({calendarId:crypto.randomUUID(),course:k,title:label,due,done:false,eventType,kind:eventType==='Assignment'?'Assignment':'Task'})
    }
   }
   if(g.best&&new Set(items.filter(x=>x.type==='Quiz').map(x=>x.weight)).size>1)return fail('Keep equal quiz weights for best-of grading.')
   if(assessment(items.map(x=>({...x,pending:false})),g.best).weight>100.00001)return fail('Counted weights exceed 100%. Check your existing assessments.')
   const notice={mail:!!d.mail,bb:!!d.bb,emails:emails.join(', '),faculty:names.join(', ')}
   ;(s.grades??={})[k]={...g,items,notice};s.tasks=tasks;finish()
  }})
 const candidates=[],box=$('outlineRows'),status=$('outlineStatus')
 let revision=0
 function show(raw){
  const a=parseOutline(raw,today())
  for(const [name,values] of [['faculty',a.names],['emails',a.emails]]){
   const f=modal.querySelector('[name="'+name+'"]')
   if(!f.value.trim())f.value=values.slice(0,8).join(', ').slice(0,500)
  }
  candidates.splice(0,candidates.length,...a.weights,...a.dates)
  status.textContent=raw.trim()?a.weights.length+' weights and '+a.dates.length+' dates found. Verify contacts and every value against the original.':'No readable text. Paste the slide text instead.'
  box.innerHTML=candidates.length?'<h3>Review imports</h3><small>Weights stay pending until scored. A group weight is a single component. Confirm times in IST. Exams and quizzes enter Tasks seven days before their date.</small>'+candidates.map((r,j)=>
   '<div class="stack card">'+check('include'+j,r.weight!=null?'Add assessment':'Schedule date',false)+
   input('label'+j,'Name',r.label,'text','maxlength="35"')+(r.weight!=null?num('weight'+j,'Weight %',r.weight,0,100,.01):input('date'+j,'Date',r.date,'date','')+input('time'+j,'Time (IST)',r.time,'time',''))+'</div>').join(''):''
 }
 $('outlineRead').onclick=()=>{revision++;show($('outlinePaste').value)}
 $('outlineFile').onchange=async e=>{
  const id=++revision
  box.innerHTML='';candidates.length=0;status.textContent='Reading locally…'
  try{const raw=await outlineFile(e.target.files[0]);if(id===revision&&box.isConnected)show(raw)}
  catch{if(id===revision)status.textContent='Could not read this file. Try a text PDF under 100 pages or paste the relevant text.'}
 }
}

