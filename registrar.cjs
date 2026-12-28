'use strict'
// Public Registrar documents only. The endpoint accepts no URL or student input.
const index='https://snu.edu.in/home/mandatory-disclosure/academic-calendar-all/'
const months='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
const pad=n=>String(n).padStart(2,'0')
function discover(html){
 const list=[]
 for(const match of html.matchAll(/<a\b[^>]*\bhref=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)){
  const m=match[2].replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').match(/academic\s+calendar.*?\b(spring|summer|monsoon)\s+(20\d\d)\b/i)
  if(!m)continue
  let u
  try{u=new URL(match[1].replaceAll('&amp;','&'),index)}catch{continue}
  if(u.origin!=='https://snu.edu.in'||u.username||u.password||!/^\/site\/assets\/files\/\d+\/[\w.%-]+\.pdf$/i.test(u.pathname))continue
  const season=m[1][0].toUpperCase()+m[1].slice(1).toLowerCase()
  const name=season+' '+m[2]
  if(!list.some(x=>x.name===name))list.push({name,url:u.href})
 }
 if(!list.length)throw Error('Calendar index unavailable')
 return list
}
async function parse(bytes,entry){
 // Explicit imports keep the native canvas and PDF worker in the serverless bundle.
 const canvas=require('@napi-rs/canvas')
 for(const name of ['DOMMatrix','ImageData','Path2D'])globalThis[name]??=canvas[name]
 await import('pdfjs-dist/legacy/build/pdf.worker.mjs')
 const {getDocument,OPS,Util}=await import('pdfjs-dist/legacy/build/pdf.mjs')
 const job=getDocument({data:new Uint8Array(bytes),isEvalSupported:false,verbosity:0,disableFontFace:true})
 try{
  const pdf=await job.promise
  if(pdf.numPages!==1)throw Error('Unexpected layout')
  const page=await pdf.getPage(1)
  const items=(await page.getTextContent()).items.filter(i=>i.str?.trim()).map(i=>({t:i.str.trim(),x:i.transform[4]+i.width/2,y:i.transform[5]}))
  const title=items.find(i=>/academic calendar for/i.test(i.t))
  if(!title||!title.t.toLowerCase().includes(entry.name.toLowerCase()))throw Error('Wrong term')
  const cols=items.filter(i=>/^[A-Z][a-z]{2}-\d{2}$/.test(i.t)).sort((a,b)=>a.x-b.x)
  if(cols.length<2||cols.length>7)throw Error('Unsupported months')
  const dateCols=items.filter(i=>i.t==='Date'&&Math.abs(i.y-cols[0].y)<3).sort((a,b)=>a.x-b.x)
  if(dateCols.length!==cols.length)throw Error('Unsupported headers')
  // Check red fill only when the printed legend confirms the holiday colour.
  let matrix=[1,0,0,1,0,0],colour='',stack=[]
  const fills=[],ops=await page.getOperatorList()
  for(const [i,k] of ops.fnArray.entries()){
   const a=ops.argsArray[i]
   if(k===OPS.save)stack.push([matrix,colour])
   if(k===OPS.restore&&stack.length)[matrix,colour]=stack.pop()
   if(k===OPS.transform)matrix=Util.transform(matrix,a)
   if(k===OPS.setFillRGBColor)colour=a[0]
   if(k===OPS.constructPath&&a[0]===OPS.fill&&a[2]&&colour==='#ff0000'){
    const [l,b,r,t]=a[2],p=[l,b],q=[r,t]
    Util.applyTransform(p,matrix);Util.applyTransform(q,matrix)
    fills.push({left:Math.min(p[0],q[0]),right:Math.max(p[0],q[0]),bottom:Math.min(p[1],q[1]),top:Math.max(p[1],q[1])})
   }
  }
  const legend=items.find(i=>/^university holidays$/i.test(i.t))
  const red=legend&&fills.some(f=>Math.abs((f.bottom+f.top)/2-legend.y)<5&&f.right<legend.x)
  const events=[]
  for(const [j,col] of cols.entries()){
   const month=months.indexOf(col.t.slice(0,3))+1,year=2000+Number(col.t.slice(-2)),dx=dateCols[j].x
   if(!month||Math.abs(year-Number(entry.name.slice(-4)))>1)throw Error('Bad month')
   const count=new Date(Date.UTC(year,month,0)).getUTCDate()
   const nums=items.filter(i=>/^\d{1,2}$/.test(i.t)&&Math.abs(i.x-dx)<6&&i.y<col.y).sort((a,b)=>b.y-a.y).slice(0,count)
   if(nums.length!==count||nums.some((d,n)=>Number(d.t)!==n+1))throw Error('Unclear dates')
   const labels=items.filter(i=>i.x>dx+9&&i.x<(dateCols[j+1]?.x??Infinity)-9&&i.y<col.y-4&&i.y>nums.at(-1).y-6)
   for(const [n,num] of nums.entries()){
    const lines=labels.filter(i=>i.y<((nums[n-1]?.y??num.y+18)+num.y)/2&&i.y>=((nums[n+1]?.y??num.y-18)+num.y)/2).sort((a,b)=>b.y-a.y||a.x-b.x)
    if(!lines.length)continue
    const date=year+'-'+pad(month)+'-'+pad(n+1)
    const text=lines.map(i=>i.t).join(' ').replace(/\s+/g,' ').trim().slice(0,155)
    const holiday=!!red&&fills.some(f=>f.left<col.x&&f.right>col.x&&num.y+1>=f.bottom&&num.y+1<=f.top)
    const type=holiday||/\bno class(?:es)?(?: day)?\b/i.test(text)?'closed':/last teaching day/i.test(text)?'end':/start of (?:classes|summer)|classes (?:begin|start)|commencement of classes/i.test(text)?'start':/mid.?term exam|end.?term exam|summer end term/i.test(text)?'exam':/(?:first|1st) half finishes/i.test(text)?'halfEnd':/(?:second|2nd) half begins/i.test(text)?'halfStart':'info'
    events.push({date,type,text})
   }
  }
  const start=events.find(i=>i.type==='start')?.date,end=events.find(i=>i.type==='end'&&i.date>start)?.date
  if(!start||!end||start>=end)throw Error('Unconfirmed teaching dates')
  return {...entry,start,end,events:events.filter(e=>e.type!=='end'||e.date===end),revision:require('node:crypto').createHash('sha256').update(bytes).digest('hex').slice(0,16)}
 }finally{await job.destroy()}
}
async function read(url,limit){
 const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(12000)})
 if(!response.ok||Number(response.headers.get('content-length'))>limit)throw Error('Unavailable')
 const chunks=[];let size=0
 for await(const chunk of response.body){
  if((size+=chunk.length)>limit)throw Error('Oversize')
  chunks.push(chunk)
 }
 return Buffer.concat(chunks)
}
async function feed(){
 const all=discover((await read(index,1500000)).toString())
 const today=new Date(Date.now()+19800000).toISOString().slice(0,10)
 const next=all.filter(e=>e.name.slice(-4)+({Spring:'-05-31',Summer:'-07-31',Monsoon:'-12-31'}[e.name.split(' ')[0]])>=today).slice(0,5)
 const entries=next.length?next:all.slice(0,1)
 const terms=await Promise.all(entries.map(async e=>{
  try{return await parse(await read(e.url,2500000),e)}catch(error){console.warn('Calendar read',e.name,error.message.slice(0,180));return {...e,unavailable:true}}
 }))
 return {terms,checked:Date.now()}
}
async function handler(req,res){
 if(req.method!=='GET')return res.status(405).end()
 try{
  const data=await feed()
  res.setHeader('Vercel-CDN-Cache-Control','public, s-maxage=3600, stale-while-revalidate=600')
  return res.status(200).json(data)
 }catch{return res.status(503).json({error:'Calendar source unavailable'})}
}
module.exports={handler,parse,discover,feed}
