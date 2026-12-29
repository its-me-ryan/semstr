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
function calendar({events,revision,updated}){
 const rows=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Semstr//Deadlines//EN','CALSCALE:GREGORIAN','X-WR-CALNAME:Semstr deadlines']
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
   'SUMMARY:'+title.replace(/[\\;,]/g,'\\$&'),'END:VEVENT')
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
  res.setHeader('Content-Disposition','inline; filename="Semstr-deadlines.ics"')
  res.setHeader('ETag','"'+hash(body)+'"')
  return res.status(200).end(req.method==='HEAD'?undefined:body)
 }catch{return res.status(503).end()}
}
module.exports={calendar,deadlines}
