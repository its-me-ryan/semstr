'use strict';
const DailySams=(()=>{
 const page='https://markattendance.webapps.snu.edu.in/application/index/attendance_day_view';
 const site='https://semstr.vercel.app';
 // SAMS renders its report date in a read-only picker, outside innerText.
 function reportDates(doc,text){
  const days=new Set(text.match(/\b\d{4}-\d\d-\d\d\b/g)||[]);
  const field=doc.querySelector('input#class_date');
  if(field){
   const value=field.value.trim();
   if(!field.readOnly||!field.getClientRects().length||!dateOK(value))return [];
   days.add(value)
  }
  const [day]=days;
  return days.size===1&&dateOK(day)?[day]:[]
 }
 const dateOK=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
 const local=t=>new Date(t+19800000).toISOString().slice(0,16);
 const kinds={L:'Lecture',P:'Practical',T:'Tutorial'};
 function component(x){
  const m=String(x).trim().toUpperCase().match(/^(LECL|LEC|L|PRAP|PRAC|LAB|P|TUTT|TUT|T)[ -]?0*(\d{1,3})$/);
  if(!m||!+m[2])return '';
  return (m[1]==='LAB'?'P':m[1][0])+Number(m[2])
 }
 function time(x){
  const m=x.match(/^([01]?\d|2[0-3]):([0-5]\d)(?::00)?$/);
  return m?m[1].padStart(2,'0')+':'+m[2]:''
 }
 function read(text,selected=''){
  if(typeof text!=='string'||text.length>250000)throw Error('Paste one daily report under 250,000 characters.');
  const dates=[...new Set(text.match(/\b\d{4}-\d\d-\d\d\b/g)||[])];
  if(dates.length>1||selected&&dates.length&&dates[0]!==selected)throw Error('Conflicting dates. Paste a single day and verify the report date.');
  const date=dates[0]||selected;
  if(!dateOK(date))throw Error('Include the YYYY-MM-DD date above the table or choose the report date.');
  const rows=[];let skipped=0;
  if(/no class found/i.test(text))return {date,rows,empty:true,skipped};
  for(const line of text.replace(/\u00a0/g,' ').split(/[\r\n]+/)){
   const str=line.trim().replace(/\s+/g,' ').toUpperCase();
   if(!/^[A-Z]{2,6} ?\d{2,5}\b/.test(str))continue;
   const m=str.match(/^([A-Z]{2,6}) ?(\d{2,5}) ([A-Z]+[ -]?\d{1,4}) (?:.*? )?(\d{1,2}:\d\d(?::\d\d)?) (\d{1,2}:\d\d(?::\d\d)?) ([PA])$/);
   if(!m||!component(m[3])||!time(m[4])||time(m[4])>=time(m[5])||str.split(' ').filter(x=>/^\d+:\d\d/.test(x)).length!==2){skipped++;continue}
   rows.push({code:m[1]+m[2],batch:component(m[3]),start:time(m[4]),end:time(m[5]),status:m[6]})
  }
  return {date,rows,skipped,empty:false}
 }
 function match(report,known,marks,now){
  const {date,empty}=report,rows=[],skipped=[],byId=new Map();
  if(!dateOK(date)||date>now.slice(0,10))throw Error('Choose a completed day or today in IST.');
  if(empty)return {rows,skipped:['No class found. No attendance has been inferred.']};
  if(report.skipped)skipped.push(report.skipped+' unsupported row(s).');
  for(const r of report.rows){
   const label=[date,r.code,r.batch,r.start+'–'+r.end].join(' · ');
   const found=known.filter(k=>k.date===date&&k.code===r.code&&k.start===r.start&&k.end===r.end&&k.type===kinds[r.batch[0]]&&component(k.section)===r.batch);
   if(found.length!==1||!['P','A'].includes(r.status)||date+'T'+r.end>now){skipped.push(label+' needs an exact, completed timetable match.');continue}
   const id=found[0].id,old=marks[id]||'',mark=r.status==='P'?'Present':'Absent';
   if(old==='Cancelled'){skipped.push(label+' is cancelled.');continue}
   if(byId.has(id)){
    if(byId.get(id)?.mark!==mark){byId.set(id,null);skipped.push(label+' has conflicting statuses.')}
    continue
   }
   byId.set(id,{id,label,old,mark})
  }
  for(const row of byId.values())if(row)rows.push(row);
  if(!rows.length&&!skipped.length)skipped.push('No P or A records detected. Copy the table with one class per line.');
  return {rows,skipped}
 }
 // Only dates and end times are needed to set alarms, never course data.
 function plan(known,marks,now){
  const last=new Map(),today=now.slice(0,10);
  for(const r of known)if(r.date>=today&&dateOK(r.date)&&time(r.end)&&marks[r.id]!=='Cancelled'&&r.end>(last.get(r.date)||''))last.set(r.date,r.end);
  return Array.from(last).sort().map(([date,end])=>({date,when:Date.parse(date+'T'+end+':00+05:30')+7200000})).slice(0,200)
 }
 return {page,site,local,read,match,plan,dateOK,component,reportDates}
})();
if(typeof module!=='undefined')module.exports=DailySams;

