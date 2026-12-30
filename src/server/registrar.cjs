'use strict'
// Public Registrar documents only. The endpoint accepts no URL or student input.
const index='https://snu.edu.in/home/mandatory-disclosure/academic-calendar-all/'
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
 const pdf=await import('pdfjs-dist/legacy/build/pdf.mjs')
 const {parseCalendar}=await import('./calendar-pdf.mjs')
 const term=await parseCalendar(bytes,pdf,entry)
 return {...term,revision:require('node:crypto').createHash('sha256').update(bytes).digest('hex').slice(0,16)}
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
 const params=new URL(req.url||'/api/calendar','https://semstr.vercel.app').searchParams
 if(params.has('feed'))return require('./deadlines.cjs').deadlines(req,res,params.get('feed'))
 if(req.method!=='GET')return res.status(405).end()
 try{
  const data=await feed()
  res.setHeader('Vercel-CDN-Cache-Control','public, s-maxage=3600, stale-while-revalidate=600')
  return res.status(200).json(data)
 }catch{return res.status(503).json({error:'Calendar source unavailable'})}
}
module.exports={handler,parse,discover,feed}
