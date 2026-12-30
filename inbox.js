// This isolated function is bundled with the date parser by sams-build.cjs.
// A link binds one Gmail account to one tab in the current Chrome session.
async function inboxReader(pin,rules=[],only=null){
 /* INBOX_DATE_PARSER */
 const error='Open your SNU Gmail Inbox list, check the account and link again.'
 if(location.origin!=='https://mail.google.com'||!/^\/mail\/u\/\d+\/?$/.test(location.pathname)||
    !/^#inbox(?:\?.*)?$/.test(location.hash)||document.querySelector('input[type=password]'))return {error}
 const chips=[...document.querySelectorAll('a[href^="https://accounts.google.com/SignOutOptions"][aria-label], [role="banner"] [aria-label*="Google Account:"]')]
 const accounts=new Set(chips.filter(e=>e.getClientRects().length).flatMap(e=>
   (e.getAttribute('aria-label')||'').toLowerCase().match(/[a-z0-9._%+-]+@[a-z0-9.-]+/g)||[]))
 if(accounts.size!==1||!Array.from(accounts)[0].endsWith('@snu.edu.in'))return {error}
 const token=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
   new TextEncoder().encode(location.pathname+'|'+Array.from(accounts)[0])))).join('.')
 if(pin===null)return {pin:token}
 if(!pin||pin!==token)return {error:'Gmail account changed. Relink the right SNU Inbox.'}
 if(only!==null&&(!Array.isArray(only)||!only.length))return {source:'Inbox',items:[],read:0}
 const rows=[...document.querySelectorAll('[role=main] tr.zA, [role=main] [role=row]')].filter(e=>e.getClientRects().length).slice(0,100)
 const today=new Date(Date.now()+19800000).toISOString().slice(0,10),items=[]
 let read=0
 for(const row of rows){
  let allowed
  if(rules.length||only!==null){
   const senders=[...row.querySelectorAll('[email]')]
   const norm=v=>String(v||'').toLowerCase().trim().replace(/\s+/g,' ')
   const names=v=>v.split(/[,;\n]/).map(norm).filter(Boolean)
   const from=[...new Set(senders.map(el=>norm(el.getAttribute('email'))))]
   if(only!==null&&(from.length!==1||!from[0]||!only.includes(from[0])))continue
   allowed=rules.filter(rule=>{
    if(!rule.mail)return false
    const addresses=names(rule.emails),faculty=names(rule.faculty)
    if(only!==null&&!addresses.length)return false
    return senders.length>0&&senders.every(el=>addresses.length?
     addresses.includes(norm(el.getAttribute('email'))):
     faculty.includes(norm(el.getAttribute('name')||el.innerText)))
   })
   if(!allowed.length){if(only===null)continue;allowed=null}
  }
  const get=q=>(row.querySelector(q)?.innerText||'').trim()
  const subject=get('.bog')||get('[data-thread-id]'),snippet=get('.y2')
  if(!subject)continue
  read++
  const s=(subject+' '+snippet).slice(0,600).replace(/[\u200b-\u200f]/g,'').replace(/\s+/g,' ').replace(/_/g,' ')
  if(/\b(?:otp|password|security|verification|passcode|login|receipt|payment|cancelled|canceled|postponed|submitted|graded|results?|scores?|no due date|not due|UTC|GMT|EST|EDT|PST|PDT|CET|tomorrow|today)\b/i.test(s))continue
  const codes=[...new Set((s.toUpperCase().match(/\b[A-Z]{2,6} ?\d{3,5}\b/g)||[]).map(x=>x.replace(' ','')))]
  if(codes.length>1||/\b(?:group|section|batch)\s*[:#-]?\s*\d/i.test(s))continue
  const batches=[...new Set([...s.toUpperCase().matchAll(/\b(LECL?|LECTURE|TUTT?|TUTORIAL|PRAP|PRAC|PRACTICAL|LAB|[LTP])[\s-]*0*(\d{1,3})\b/g)].map(m=>(m[1]==='LAB'?'P':m[1][0])+Number(m[2])))]
  if(batches.length>1||batches.length&&!codes.length)continue
  if(allowed){
   const matches=allowed.filter(r=>!codes.length||r.code===codes[0])
   if(matches.length!==1)continue
   codes[0]=matches[0].code
  }
  const match=/\b(quiz|mid[ -]?sem(?:ester)?|end[ -]?sem(?:ester)?|midterm|exam(?:ination)?|retest|assignment|homework|problem set|lab report|project)\b(?:\s*(?:no\.?|#)?\s*(\d{1,2})\b)?/i.exec(s)
  if(!match)continue
  const kind=kindFor(match[1])
  if(kind==='Assignment'&&!/\b(?:due|deadline|submit by|extension|extended)\b/i.test(s))continue
  const dates=[...s.matchAll(new RegExp('\\b(?:\\d{4}-\\d\\d?-\\d\\d?|\\d{1,2}[/.]\\d{1,2}[/.](?:\\d{4}|\\d{2})|'+DMONTH+'\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+\\d{4})?|\\d{1,2}(?:st|nd|rd|th)?[ -]+'+DMONTH+'(?:[ ,/-]+\\d{4})?)\\b','ig'))]
  if(dates.length!==1)continue
  const raw=s.slice(dates[0].index),num=/^(\d+)[/.](\d+)[/.]/.exec(raw)
  if(num&&(+num[1]<=12&&+num[1]!==+num[2]||+num[2]>12))continue
  const dt=dateAfter(raw,today)
  if(!dt||dt.date<today||dt.date>shift(today,200))continue
  // Never queue the subject, snippet, sender, account or message URL.
  const number=match[2]&&match.index+match[0].length<=dates[0].index?' '+match[2]:''
  const label=match[1][0].toUpperCase()+match[1].slice(1).toLowerCase()
  const title=label+number+' · '+dt.date+(dt.time?' '+dt.time:'')
  const item={type:'due',code:codes[0]||'General',title,batches,kind,date:dt.date,time:dt.time,inferred:!!dt.inferred}
  if(!items.some(i=>i.code===item.code&&i.title===title&&String(i.batches)===String(batches)))items.push(item)
  if(items.length===80)break
 }
 return (read||rows.length&&(only!==null||rules.length))?{source:'Inbox',items,read}:{error:'No readable Inbox rows. Check the Gmail layout or use a selection.'}
}

