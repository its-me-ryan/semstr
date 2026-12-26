'use strict';
const goodDate=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const goodTime=x=>typeof x==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(x);
const textLimit=(x,n)=>String(x||'').slice(0,n),plus=shift;
const courses=()=>Object.entries(s.courses).map(([code,name])=>({code,name}));
const MONTHS_D={jan:1,january:1,feb:2,february:2,mar:3,march:3,apr:4,april:4,may:5,jun:6,june:6,jul:7,july:7,aug:8,august:8,sep:9,september:9,sept:9,oct:10,october:10,nov:11,november:11,dec:12,december:12};
const DMONTH="(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)";
function dPad(n){return String(n).padStart(2,"0")}
function cleanText(raw){return String(raw||"").replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,"").replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/(?:div|p|tr|td|li|h[1-6])\s*>|<br\b[^>]*>/gi,"\n").replace(/<[^>]+>/g,"").replace(/&nbsp;|&#160;/gi," ").replace(/&amp;/gi,"&").replace(/&lt;/gi,"<").replace(/&gt;/gi,">").replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'").replace(/\r\n?/g,"\n").replace(/\u200b/g,"")}
function courseFromText(raw){let v=String(raw||"").toUpperCase();if(/\bMAT104\b/.test(v))return "MAT1004";for(let c of courses())if(new RegExp("\\b"+c.code+"\\b","i").test(v))return c.code;for(let c of courses())if(c.name.length>8&&v.includes(c.name.toUpperCase()))return c.code;return "General"}
function sourceLink(url){return typeof url==="string"&&/^https:\/\/(?:mail\.google\.com|blackboard\.snu\.edu\.in)\//i.test(url)?url:""}
function kindFor(text){return /\b(?:exam(?:ination)?|end[ -]?sem(?:ester)?|mid[ -]?sem(?:ester)?|midterm|retest|makeup test)\b/i.test(text)?"Exam":/\bquiz\b/i.test(text)?"Quiz":"Assignment"}
function dateAfter(raw,anchor){let s=String(raw||"").slice(0,250),m,year,month,day,len,inferred=false;
 let rx=new RegExp("(?:(?:Mon(?:day)?|Tue(?:sday)?|Wed(?:nesday)?|Thu(?:rsday)?|Fri(?:day)?|Sat(?:urday)?|Sun(?:day)?),?\\s+)?(?:(\\d{4})-(\\d{1,2})-(\\d{1,2})|(\\d{1,2})[/.](\\d{1,2})[/.](\\d{4}|\\d{2})|("+DMONTH+")\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(\\d{4}))?|(\\d{1,2})(?:st|nd|rd|th)?[ -]+("+DMONTH+")\\.?(?:[ ,/-]+(\\d{4}))?)","i");
 m=rx.exec(s);
 if(m){if(m[1]){year=+m[1];month=+m[2];day=+m[3]}else if(m[4]){day=+m[4];month=+m[5];year=+m[6];if(year<100)year+=2000;}else if(m[7]){month=MONTHS_D[m[7].toLowerCase()];day=+m[8];year=+m[9]||0;}else{day=+m[10];month=MONTHS_D[m[11].toLowerCase()];year=+m[12]||0;}
  if(!year){year=2027;inferred=true;if(goodDate(anchor)){year=+anchor.slice(0,4);let test=year+"-"+dPad(month)+"-"+dPad(day);if(test<plus(anchor,-7))year++;}}len=m.index+m[0].length;
 }else{let rel=/^\s*(?:on\s+|by\s+)?(today|tomorrow)\b/i.exec(s);if(!rel||!goodDate(anchor))return null;let d=rel[1].toLowerCase()==="today"?anchor:plus(anchor,1);year=+d.slice(0,4);month=+d.slice(5,7);day=+d.slice(8);len=rel[0].length;inferred=true;}
 let date=year+"-"+dPad(month)+"-"+dPad(day);if(!goodDate(date)||year<2026||year>2100)return null;
 let rest=s.slice(len).replace(/^\s*[,;-]?\s*(?:at|by)?\s*/i,""),t=/^(\d{1,2})(?::(\d{2})(?::\d{2})?)?\s*(a\.?m\.?|p\.?m\.?)\b/i.exec(rest)||/^(\d{1,2}):(\d{2})(?::\d{2})?\b/.exec(rest);
 let time="";if(t){let hh=+t[1],mm=+(t[2]||0);if(t[3]){if(hh<1||hh>12)return {date,time:"",inferred};hh=hh%12+(/^p/i.test(t[3])?12:0)}if(hh<24&&mm<60)time=dPad(hh)+":"+dPad(mm);}
 return {date,time,inferred};
}
function parseIcs(raw,meta){let rows=[],lines=String(raw).replace(/\r?\n[ \t]/g,"").split(/\r?\n/),obj=null;
 for(let line of lines){if(/^BEGIN:(VEVENT|VTODO)$/i.test(line)){obj={kind:/VTODO/i.test(line)?"Assignment":"Exam"};continue;}if(!obj)continue;if(/^END:(VEVENT|VTODO)$/i.test(line)){let dt=obj.due||obj.start,mt=/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(?:\d{2})?(Z)?)?$/.exec(dt||"");if(mt&&obj.title&&!obj.skip){let date=mt[1]+"-"+mt[2]+"-"+mt[3],time=mt[4]?mt[4]+":"+mt[5]:"";if(mt[6]&&time){let z=new Date(date+"T"+time+":00Z"),parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(z),v={};parts.forEach(x=>v[x.type]=x.value);date=v.year+"-"+v.month+"-"+v.day;time=v.hour+":"+v.minute;}if(goodDate(date)){rows.push({title:textLimit(obj.title,200),code:courseFromText(obj.title+" "+(obj.desc||"")),due:date,time,kind:kindFor(obj.title),notes:textLimit((obj.desc||"")+(obj.location?" · "+obj.location:""),500),source:meta.source||"Calendar file",url:sourceLink(meta.url),evidence:textLimit(obj.title+" · "+dt,350)});}}obj=null;continue;}
 let k=line.split(":")[0].split(";")[0].toUpperCase(),v=line.substring(line.indexOf(":")+1).replace(/\\n/gi," ").replace(/\\,/g,",").replace(/\\;/g,";");if(k==="STATUS"&&v==="CANCELLED"||k==="RRULE"||/;TZID=(?!Asia\/Kolkata[:;]|Asia\/Calcutta[:;])/i.test(line))obj.skip=true;if(k==="SUMMARY")obj.title=v;if(k==="DESCRIPTION")obj.desc=v;if(k==="LOCATION")obj.location=v;if(k==="DUE")obj.due=v;if(k==="DTSTART")obj.start=v;
 }return rows;}
function decodeEml(raw){let str=String(raw||"");if(!/^From:|^MIME-Version:|^Subject:/im.test(str))return str;
 let blank=str.search(/\r?\n\r?\n/),hdr=blank>=0?str.slice(0,blank):"",body=blank>=0?str.slice(blank).trim():str;
 let bound=/boundary="?([^"\r\n;]+)"?/i.exec(hdr);if(bound){let parts=body.split("--"+bound[1]),texts=parts.filter(x=>/Content-Type:\s*text\/(?:plain|html)/i.test(x));if(texts.length){let best=texts.find(x=>/Content-Type:\s*text\/plain/i.test(x))||texts[0];let ix=best.search(/\r?\n\r?\n/);hdr=best.slice(0,ix);body=best.slice(ix).trim();}}
 if(/Content-Transfer-Encoding:\s*base64/i.test(hdr)){try{body=new TextDecoder().decode(Uint8Array.from(atob(body.replace(/\s/g,"")),c=>c.charCodeAt(0)))}catch{}}else if(/Content-Transfer-Encoding:\s*quoted-printable/i.test(hdr)){body=body.replace(/=\r?\n/g,"").replace(/=([0-9A-F]{2})/gi,(_,h)=>String.fromCharCode(parseInt(h,16)))}
 return body;
}
function deadlineCandidates(raw,meta={}){raw=String(raw||"").slice(0,250000);if(/BEGIN:VCALENDAR/i.test(raw))return parseIcs(raw,meta);let content=cleanText(decodeEml(raw)),subject=String(meta.subject||"");let lines=content.split("\n").map(x=>x.replace(/\s+/g," ").trim()).filter(Boolean).slice(0,2500),out=[];
 if(subject&&!lines.includes(subject))lines.unshift(subject);
 let dueRx=/\b(?:due soon\s*:|due(?:\s+date)?\s*(?:on|by|:)?|deadline\s*(?:is|on|:|by|for)?|submit(?:ted)?\s+(?:it\s+)?(?:by|before|on)|submission(?:\s+deadline)?\s*(?:is|by|on|:|closes)|(?:exam(?:ination)?|quiz|mid[ -]?sem(?:ester)?|end[ -]?sem(?:ester)?|retest|midterm)\s+(?:is\s+)?(?:scheduled\s+(?:for|on)|on|will\s+be\s+held\s+on|will\s+take\s+place\s+on))\b\s*[:–-]?\s*/i;
 for(let i=0;i<lines.length;i++){let line=lines[i];if(/^(?:new grade|grade updated|grade and feedback|gradebook|your updates|email brought)/i.test(line))continue;let hit=dueRx.exec(line);if(!hit)continue;
  let tail=line.slice(hit.index+hit[0].length);if(tail.length<8&&lines[i+1])tail+=" "+lines[i+1];let found=dateAfter(tail,meta.anchor);if(!found)continue;
  // A digest places course on the next line; announcements usually place it in a header.
  let near=line+" "+(lines[i+1]||"");let code=courseFromText(near);if(code==="General")code=courseFromText((lines[i-1]||"")+" "+lines.slice(0,4).join(" ")+" "+subject);
  let head=line.slice(0,hit.index).trim().replace(/[:–-]+$/,"").replace(/^(?:Please\s+)?(?:note\s+that\s+)?/i,"");let title=head.length>3&&head.length<130?head:subject;
  let kind=kindFor(line+" "+subject);
  if(kind==="Exam"&&!/exam|midterm|retest|mid.?sem|end.?sem/i.test(title))title=subject||"Exam";
  if(!title||/^(?:daily notifications|your updates|gradebook|please|dear students)$/i.test(title))title=kind==="Exam"?"Exam":kind==="Quiz"?"Quiz":"Assignment / deadline";
  if(!/assignment|quiz|exam|report|submission|project|lab|homework|problem set|tutorial|retest|midterm|mid.?sem|end.?sem|deadline/i.test(line+" "+subject+" "+(lines[i-1]||"")))continue;
  if(meta.gmail&&code==="General")continue;
  if(meta.gmail&&found.date<today())continue;
  let evidence=textLimit(line+(lines[i+1]?" · "+lines[i+1]:""),350);
  out.push({title:textLimit(title,200),code,due:found.date,time:found.time,kind,notes:found.inferred?"Check inferred year/relative date before adding.":"",source:meta.source||"Pasted announcement",url:sourceLink(meta.url),evidence});
 }
 return distinctCandidates(out);
}
function taskKey(t){return [t.code,t.title.trim().replace(/\s+/g," ").toLowerCase(),t.due,t.time||""].join("|")}
function distinctCandidates(rows){let seen=new Set;return rows.filter(t=>{let k=taskKey(t);if(seen.has(k))return false;seen.add(k);return true})}


function parseSams(raw,year){
 const known=sessions(), rows=[],skipped=[],seen=new Set();let dates=[];
 for(let line of raw.split(/\r?\n/)){
   line=line.trim();if(!line)continue;
   let m=line.match(/^([A-Z]{2,6}\d{2,5})\s*[-–]\s*((?:LEC|TUT|PRAC|LAB|SEM)\s*\d+)\b(.*)$/i);
   if(m){
    let code=m[1].toUpperCase()==="MAT104"?"MAT1004":m[1].toUpperCase(),section=m[2].replace(/\s/g,"").toUpperCase();
    let tokens=m[3].trim().split(/[\s,;]+/).filter(Boolean);
    if(!dates.length||tokens.length!==dates.length){skipped.push(code+" "+section+": date/status columns do not match.");dates=[];continue;}
    for(let j=0;j<tokens.length;j++){
     let status=tokens[j].toUpperCase(),d=dates[j];
     if(status==="NR")continue;
     if(!["P","A"].includes(status)){skipped.push(code+" "+section+" "+d.date+": "+status+" needs manual interpretation.");continue;}
     if(!goodDate(d.date)||d.date>today()){skipped.push(code+" "+section+" "+d.date+": future or invalid date.");continue;}
     let choices=known.filter(x=>x.code===code&&x.section===section&&x.date===d.date).sort((a,b)=>a.start.localeCompare(b.start)),x=choices[d.number-1];
     if(!x||!inPast(x)){skipped.push(code+" "+section+" "+d.date+": no matching draft session.");continue;}
     if(seen.has(x.id)){skipped.push(code+" "+section+" "+d.date+": duplicate report entry.");continue;}
     seen.add(x.id);rows.push({id:x.id,mark:status==="P"?"Present":"Absent",label:code+" "+section+" · "+short(x.date),old:s.marks[x.id]||""});
    } dates=[];
   }else{
    let matches=[...line.matchAll(/\b(\d{1,2})\s+([A-Za-z]{3})\s*-\s*(\d+)\b/g)];
    if(matches.length){for(let z of matches){let mm=MONTHS_D[z[2].toLowerCase()];if(mm)dates.push({date:year+"-"+String(mm).padStart(2,"0")+"-"+String(z[1]).padStart(2,"0"),number:Number(z[3])});}}
   }
 }
 return{rows,skipped};
}

