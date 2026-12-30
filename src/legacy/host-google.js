// Google data stays between this tab and Google until the student saves reviewed items.
const g='https://www.googleapis.com',cal=g+'/calendar/v3',drive=g+'/drive/v3/files'
const gmail='https://gmail.googleapis.com/gmail/v1/users/me/messages'
const enc=encodeURIComponent
const iso=t=>new Date(+new Date(t)+19800000).toISOString().slice(0,16)
function messageBody(part){
 const plain=[],html=[]
 function read(p){
  if(!p||p.filename||p.body?.attachmentId||p.mimeType==='message/rfc822')return
  if(p.body?.data&&['text/plain','text/html'].includes(p.mimeType)){
   const bytes=Uint8Array.from(atob(p.body.data.replaceAll('-','+').replaceAll('_','/')),x=>x.charCodeAt(0))
   ;(p.mimeType==='text/plain'?plain:html).push(new TextDecoder().decode(bytes))
  }
  p.parts?.forEach(read)
 }
 read(part)
 return cleanText((plain.length?plain:html).join('\n')).slice(0,22000)
}
export async function googleAction(token,method,items){
 async function api(url,data){
  const res=await fetch(url,{method:data?'POST':'GET',headers:{Authorization:'Bearer '+token,...(data?{'Content-Type':'application/json'}:{})},body:data?JSON.stringify(data):undefined,redirect:'error',cache:'no-store'})
  if(!res.ok)throw Object.assign(Error('Google action unavailable'),{status:res.status})
  return res.json()
 }
 if(method==='scanUniversityMail'){
  const codes=items.map(x=>x.code).filter(x=>/^[A-Z0-9]{2,15}$/.test(x)).slice(0,30)
  if(!codes.length)return []
  const q='newer_than:30d {from:donotreply@blackboard.com (from:snu.edu.in {'+codes.join(' ')+'})} {due deadline assignment submission exam quiz retest}'
  const {messages=[]}=await api(gmail+'?maxResults=40&q='+enc(q)),out=[]
  for(let i=0;i<messages.length;i+=4){
   const batch=await Promise.all(messages.slice(i,i+4).map(m=>api(gmail+'/'+enc(m.id)+'?format=full&fields=internalDate,payload,snippet')))
   for(const m of batch){
    const subject=m.payload.headers.find(h=>h.name.toLowerCase()==='subject')?.value||''
    out.push({subject,body:messageBody(m.payload)||m.snippet,anchor:iso(Number(m.internalDate)).slice(0,10)})
   }
  }
  return out
 }
 if(method==='calendarChoices'){
  const page=await api(cal+'/users/me/calendarList?maxResults=100')
  return (page.items||[]).filter(x=>x.summary!=='Semstr deadlines').map(x=>({id:x.id,title:x.summaryOverride||x.summary}))
 }
 if(method==='calendarRows'){
  const params=new URLSearchParams({timeMin:new Date().toISOString(),timeMax:new Date(Date.now()+60*86400000).toISOString(),singleEvents:true,orderBy:'startTime',maxResults:200})
  const page=await api(cal+'/calendars/'+enc(items)+'/events?'+params)
  return (page.items||[]).filter(e=>e.status!=='cancelled'&&e.start&&e.summary).map(e=>{
   const t=e.start.date||iso(e.start.dateTime)
   return {title:e.summary.slice(0,90),due:t.slice(0,10),time:t.slice(11),evidence:e.summary.slice(0,200)}
  })
 }
 if(method==='selectedToCalendar'){
  if(!items.length||items.length>25)throw Error()
  const storageKey='semstr.calendar.'+(await api(g+'/oauth2/v3/userinfo')).sub
  let id=localStorage.getItem(storageKey)
  if(!id){
   id=(await api(cal+'/calendars',{summary:'Semstr deadlines',timeZone:'Asia/Kolkata'})).id
   localStorage.setItem(storageKey,id)
  }
  let added=0
  for(const x of items){
   const time=Date.parse(x.due+':00+05:30')
   const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([x.title,time])))
   const eventId=Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')
   try{
    await api(cal+'/calendars/'+enc(id)+'/events',{id:eventId,summary:x.title,start:{dateTime:new Date(time).toISOString()},end:{dateTime:new Date(time+900000).toISOString()},visibility:'private'})
    added++
   }catch(e){if(e.status!==409)throw e}
  }
  return added
 }
 if(method==='courseFolders'){
  async function folder(name,parent){
   if(!/^[a-zA-Z0-9 •-]+$/.test(name))throw Error()
   const mimeType='application/vnd.google-apps.folder'
   const q="trashed=false and mimeType='"+mimeType+"' and name='"+name+"' and '"+parent+"' in parents"
   const found=await api(drive+'?q='+enc(q)+'&fields=files(id)')
   return found.files[0]?.id||(await api(drive,{name,mimeType,parents:[parent]})).id
  }
  const root=await folder('Semstr • Spring 2027','root')
  for(const code of items)await folder(code,root)
  return root
 }
 throw Error('Unknown action')
}
