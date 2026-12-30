// Shared by the two desks and the isolated Connect readers.
function noticeWeight(raw){
 if(/\b(?:attendance|minimum|passing|pass mark|scored?|bonus|each|aggregate|combined|total weight|at least|average|quizzes)\b/i.test(raw))return
 const matches=[...raw.matchAll(/(\d+(?:\.\d{1,2})?)\s*%/g)]
 if(matches.length!==1||!/\b(?:weight(?:age|ed)?|worth|carries|counts? (?:for|towards?)|of (?:the |your )?(?:final |course )?grade)\b/i.test(raw))return
 const value=+matches[0][1]
 if(value>0&&value<=100)return value
}
function noticeCodes(text){
 const clean=String(text).replace(new RegExp('\\b(?:'+DMONTH+'|spring|summer|monsoon|fall|winter|year|term|batch|sem|quiz|test|exam|in|on|at|of|for|by|room)\\.?\\s+\\d{3,5}\\b','gi'), ' ')
 return [...new Set((clean.match(/\b(?:[A-Za-z]{2,6}\d{3,5}|[A-Z]{2,6} \d{3,5})\b/g)||[]).map(x=>x.toUpperCase().replace(' ','')))]
}
function noticeDate(text,anchor){
 // A subject can be repeated in the preview. Conflicting dates are ambiguous.
 const str=String(text).replace(new RegExp('\\b(quiz|exam|assignment|test)\\s+\\d{1,2}\\s+(?='+DMONTH+'\\.?\\s+\\d{1,2}\\b)','ig'),'$1 ')
  .replace(/(\d{1,2})(st|nd|rd|th)\s+of\s+/ig,'$1$2 ').replace(/\b(\d{1,2})-(\d{1,2})-(\d{4})\b/g,'$1/$2/$3')
 const rx=new RegExp('\\b(?:\\d{4}-\\d\\d?-\\d\\d?|\\d{1,2}[/.]\\d{1,2}[/.](?:\\d{4}|\\d{2})|'+DMONTH+'\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+\\d{4})?|\\d{1,2}(?:st|nd|rd|th)?[ -]+'+DMONTH+'\\.?(?:[ ,/-]+\\d{4})?)\\b','ig')
 let chosen=null
 for(const hit of str.matchAll(rx)){
  const numeric=/^(\d+)[/.](\d+)[/.]/.exec(hit[0])
  if(numeric&&(+numeric[1]<=12&&+numeric[1]!==+numeric[2]||+numeric[2]>12))return null
  const tail=str.slice(hit.index+hit[0].length).replace(/^\s*[,;·-]?\s*(?:\((?:mon|tue|wed|thu|fri|sat|sun)[a-z]*\)\s*)?(?:time\s*[:–-]\s*|from\s+|@\s*)?/i,'')
  const dt=dateAfter(hit[0]+' '+tail,anchor)
  if(!dt||chosen&&chosen.date!==dt.date)return null
  const before=str.slice(0,hit.index).match(/\b(?:at\s+)?(\d{1,2}(?::\d\d)?\s*[ap]\.?m\.?|\d{1,2}:\d{2})\s*(?:IST\s*)?(?:on|,)\s*$/i)
  const early=before&&dateAfter(hit[0]+' '+before[1],anchor)?.time
  if(early&&dt.time&&early!==dt.time)return null
  if(!dt.time&&early)dt.time=early
  if(chosen?.time&&dt.time&&chosen.time!==dt.time)return null
  if(!chosen||dt.time)chosen=dt
 }
 return chosen
}
function noticeAssessment(text,anchor){
 const msg=String(text).replace(/\s+/g,' ').trim()
 if(!msg||msg.length>1600||/\b(?:cancelled|canceled|postponed|submitted|graded|results?|scores?|no due date|not due|UTC|GMT|EST|EDT|PST|PDT|CET|tomorrow|today|password|otp|verification|login)\b/i.test(msg)||/^(?:re|fw|fwd):/i.test(msg))return null
 const tests=[...msg.matchAll(/\b(quiz|mid[ -]?sem(?:ester)?|end[ -]?sem(?:ester)?|midterm|exam(?:ination)?|retest|assignment|homework|problem set|lab report|project)\b(?:\s*(?:no\.?|#)?\s*(\d{1,2})\b)?/ig)]
 if(!tests.length||new Set(tests.map(t=>kindFor(t[1]))).size!==1)return null
 const kind=kindFor(tests[0][1])
 if(kind==='Assignment'&&!/\b(?:due|deadline|submit by|extended)\b/i.test(msg))return null
 const date=noticeDate(msg,anchor)
 if(!date)return null
 const nums=[...new Set(tests.filter(t=>t[2]&&!new RegExp('^\\s*(?:'+DMONTH+'\\b(?!\\.?\\s+\\d{1,2}\\b)|[./-]\\d)','i').test(msg.slice(t.index+t[0].length))).map(t=>t[2]))]
 if(nums.length>1)return null
 const first=tests[0][1],label=first[0].toUpperCase()+first.slice(1).toLowerCase()+(nums.length?' '+nums[0]:'')
 return {...date,label,kind,weight:noticeWeight(msg)}
}
