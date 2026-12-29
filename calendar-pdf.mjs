// One parser for the public registrar feed and local, student-selected PDFs.
const months='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
const pad=n=>String(n).padStart(2,'0')
export async function readCalendar(file){
 if(!file?.size||file.size>5*1024*1024)throw Error('Choose a calendar up to 5 MB.')
 const bytes=new Uint8Array(await file.arrayBuffer())
 if(String.fromCharCode(...bytes.slice(0,5))!=='%PDF-')throw Error('Expected PDF')
 const pdf=await import('./pdf.min.mjs')
 pdf.GlobalWorkerOptions.workerSrc=new URL('./pdf.worker.min.mjs',import.meta.url).href
 return parseCalendar(bytes,pdf)
}
export async function parseCalendar(bytes,{getDocument,OPS,Util},entry){
 const job=getDocument({data:new Uint8Array(bytes),isEvalSupported:false,verbosity:0,disableFontFace:true,useSystemFonts:false,enableXfa:false})
 try{
  const pdf=await job.promise
  if(pdf.numPages!==1)throw Error('Unexpected layout')
  const page=await pdf.getPage(1)
  const items=(await page.getTextContent()).items.filter(i=>i.str?.trim()).map(i=>({t:i.str.trim(),x:i.transform[4]+i.width/2,y:i.transform[5]}))
  const title=items.find(i=>/academic calendar for/i.test(i.t))
  const match=title?.t.match(/\b(Spring|Summer|Monsoon)\s+(20\d\d)\b/i)
  const name=match&&match[1][0].toUpperCase()+match[1].slice(1).toLowerCase()+' '+match[2]
  if(!entry)entry={name}
  if(!name||entry.name!==name)throw Error('Wrong term')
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
  if(!start||!end||start>=end||!start.startsWith(name.slice(-4))||Date.parse(end)-Date.parse(start)>182*86400000)throw Error('Unconfirmed teaching dates')
  return {...entry,start,end,events:events.filter(e=>e.type!=='end'||e.date===end)}
 }finally{await job.destroy()}
}
