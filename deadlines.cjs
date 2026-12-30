'use strict'
const {createHash}=require('node:crypto')
const hash=s=>createHash('sha256').update(s).digest('hex')
const stamp=d=>new Date(d).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z')
const clean=v=>String(v).replace(/[\x00-\x1f\x7f]/g,' ').replace(/\s+/g,' ').trim()
function fold(line){
 let out='',size=0
 for(const ch of line){
  const n=Buffer.byteLength(ch)
  if(size+n>75){out+='\r\n ';size=1}
  size+=n;out+=ch
 }
 return out
}
const escapeText=v=>clean(v).replace(/[\\;,]/g,'\\$&')
function calendar({events,classes,revision,updated}){
 const rows=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Semstr//Deadlines//EN','CALSCALE:GREGORIAN','X-WR-CALNAME:'+(classes?'Semstr timetable and deadlines':'Semstr deadlines')]
 const seen=new Set()
 for(const t of events){
  if(!/^[a-f0-9]{64}$/.test(t.uid)||!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(t.due))continue
  const time=Date.parse(t.due+':00+05:30')
  if(!Number.isFinite(time)||new Date(time+19800000).toISOString().slice(0,16)!==t.due)continue
  const title=clean(t.course)+' · '+clean(t.title)
  const key=title.toLowerCase()+'|'+t.due
  if(seen.has(key)||seen.has(t.uid))continue
  seen.add(key);seen.add(t.uid)
  rows.push('BEGIN:VEVENT','UID:'+t.uid+'@semstr.vercel.app','DTSTAMP:'+stamp(updated),'LAST-MODIFIED:'+stamp(updated),
   'SEQUENCE:'+Number(revision),'DTSTART:'+stamp(time),'CLASS:PRIVATE','TRANSP:TRANSPARENT',
   'SUMMARY:'+escapeText(title),'END:VEVENT')
 }
 for(const c of classes||[]){
  if(!/^[a-f0-9]{64}$/.test(c.uid)||seen.has(c.uid))continue
  const valid=v=>/^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d$/.test(v)
  if(!valid(c.due)||!valid(c.end)||c.due.slice(0,10)!==c.end.slice(0,10)||c.end<=c.due)continue
  const start=Date.parse(c.due+':00+05:30'),end=Date.parse(c.end+':00+05:30')
  if(!Number.isFinite(start)||new Date(start+19800000).toISOString().slice(0,16)!==c.due)continue
  const key=JSON.stringify([c.course,c.section,c.due,c.end])
  if(seen.has(key))continue
  seen.add(key);seen.add(c.uid)
  rows.push('BEGIN:VEVENT','UID:'+c.uid+'@semstr.vercel.app','DTSTAMP:'+stamp(updated),'LAST-MODIFIED:'+stamp(updated),
   'SEQUENCE:'+Number(revision),'DTSTART:'+stamp(start),'DTEND:'+stamp(end),'CLASS:PRIVATE','TRANSP:OPAQUE',
   'SUMMARY:'+escapeText([c.course,c.title,c.section].filter(Boolean).join(' · ')),
   ...(c.room?['LOCATION:'+escapeText(c.room)]:[]),'END:VEVENT')
 }
 rows.push('END:VCALENDAR','')
 return rows.map(fold).join('\r\n')
}
async function deadlines(req,res,ticket){
 for(const k of ['Cache-Control','CDN-Cache-Control','Vercel-CDN-Cache-Control'])res.setHeader(k,'private, no-store, max-age=0')
 res.setHeader('X-Robots-Tag','noindex, nofollow, noarchive')
 if(!['GET','HEAD'].includes(req.method))return res.status(405).end()
 if(!/^[0-9a-f]{64}$/.test(ticket))return res.status(404).end()
 try{
  const r=await fetch(process.env.SUPABASE_URL+'/rest/v1/rpc/semstr_deadlines',{
   method:'POST',headers:{apikey:process.env.SUPABASE_PUBLISHABLE_KEY,'Content-Type':'application/json'},
   body:JSON.stringify({ticket}),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(9000)})
  if(!r.ok)throw Error()
  const raw=await r.text()
  if(!raw||raw==='null')return res.status(404).end()
  const body=calendar(JSON.parse(raw))
  res.setHeader('Content-Type','text/calendar; charset=utf-8')
  res.setHeader('Content-Disposition','inline; filename="Semstr.ics"')
  res.setHeader('ETag','"'+hash(body)+'"')
  return res.status(200).end(req.method==='HEAD'?undefined:body)
 }catch{return res.status(503).end()}
}
module.exports={calendar,deadlines}
