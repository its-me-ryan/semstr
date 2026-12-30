// Bundled into an isolated world with the existing deadline and ERP parsers.
function collectPage(doc,loc,automatic=false){
 const bb=loc.origin==='https://blackboard.snu.edu.in', email=loc.origin==='https://mail.google.com';
 if(!bb&&(automatic||!email&&(loc.protocol!=='https:'||!/(^|\.)snu\.edu\.in$/i.test(loc.hostname))))return null;
 if(doc.querySelector('input[type=password]'))return null;
 const visible=e=>e.getClientRects().length>0;
 const todayIST=new Date(Date.now()+19800000).toISOString().slice(0,10);
 const selection=automatic?'':String(doc.getSelection()||'').trim().slice(0,12000);
 const source=bb?'Blackboard':email?'Selected email':'SNU';
 if(email&&!selection)return {source,items:[]};
 const items=[],seen=new Set();
 function add(row){
  const key=JSON.stringify(row);
  if(!seen.has(key)&&items.length<80){items.push(row);seen.add(key)}
 }
 function notices(raw,subject='',context=''){
  const lines=raw.split(/\n/).map(t=>t.trim()).filter(Boolean).slice(0,500);
  for(let i=0;i<lines.length;i++){
   const line=lines[i].slice(0,450);
   if(!/\b(due|deadline|submit|submission|exam|quiz|midterm|retest|submitted|graded|cancelled|canceled|rescheduled|extended|posted|new content)\b/i.test(line))continue;
   const prev=lines.slice(Math.max(0,i-2),i).join(' ').slice(-160);
   let title=(line.split(/\b(?:due|deadline|submitted|graded|extended|posted)\b/i)[0].trim().replace(/[:·-]$/,'').trim()||lines[i-1]||subject||'').slice(0,90);
   const text=(subject+' '+prev+' '+line+' '+(/^[A-Z]{2,6} ?\d{3,5}\b/.test(lines[i+1]||'')&&!/due|submitted/i.test(lines[i+1])?lines[i+1]:'')).replace(/([A-Z]{2,6}) +(\d{3,5})\b/g,'$1$2').replace(/_/g,' ');
   const codes=noticeCodes(text);
   if(codes.length>1)continue;
   const code=codes[0]||'General';
   if(automatic&&code==='General'&&!/assignment|exam|quiz|lab|homework|problem set|retest|midterm/i.test(title))continue;
   const batches=[...new Set([...text.toUpperCase().matchAll(/\b(LECL?|LECTURE|TUTT?|TUTORIAL|PRAP|PRAC|PRACTICAL|LAB|[LTP])[\s-]*0*(\d{1,3})\b/g)].map(m=>(m[1]==='LAB'?'P':m[1][0])+Number(m[2])))];
   if(/\b(?:batch|section|group)\s*[:#-]?\s*\d/i.test(text))continue;
   if(!title||/@|https?:\/\/|\b(?:otp|password|verification|login)\b/i.test(title))continue;
   title=title.replace(/\s+(?:has been|was|is|has|successfully|submission)$/i,'').trim();
   if(!title)continue;
   const info={title,code,batches,...(context?{context}:{})};
   if(/\b(?:cancelled|canceled)\b/i.test(line)){
    const dt=dateAfter(line,todayIST);
    if(dt&&code!=='General'&&batches.length===1&&dt.time&&dt.date>=todayIST)add({...info,type:'cancel',date:dt.date,time:dt.time});
    continue
   }
   if(bb&&/\b(?:submitted|submission received|graded|new content|posted)\b/i.test(line)&&!/\b(?:not|never|unsubmitted|no|late submission|due|deadline)\b/i.test(line)){
    if(code!=='General')add({...info,type:/\b(?:submitted|submission received)\b/i.test(line)?'submitted':'notice'});
    continue
   }
   const tail=(line+' '+(lines[i+1]||'')+' '+(lines[i+2]||'')).slice(0,380);
   const hit=/\b(due(?:\s+date)?|deadline|submit(?:ted)?\s+(?:it\s+)?by|submission closes|(?:extended|rescheduled|moved)\s+to|exam|quiz|midterm|retest)\b\s*(?:is|on|by)?\s*[:–-]?\s*/ig;
   const matches=[...line.matchAll(hit)];
   if(!matches.length||/\b(?:PST|PDT|UTC|GMT|EST|EDT|CET)\b/i.test(tail))continue;
   const m=matches.at(-1);
   let rest=tail.slice(m.index+m[0].length).trim();
   const numeric=rest.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})\b/);
   if(numeric){
    const [a,b,y]=numeric.slice(1).map(Number);
    if(a<=12&&b<=12&&a!==b)continue;
    rest=(y<100?2000+y:y)+'-'+dPad(Math.min(a,b))+'-'+dPad(Math.max(a,b))+rest.slice(numeric[0].length)
   }
   if(/^\d{1,2}\/\d{1,2}\//.test(rest)||/\b(?:no due date|not due|no deadline)\b/i.test(line))continue;
   const dt=dateAfter(rest,todayIST);
   if(!dt||dt.date<todayIST||!bb&&!/\b(assignment|exam|quiz|report|submission|project|lab|homework|problem set|tutorial|retest|midterm|deadline|class|mid.?sem|end.?sem)\b/i.test(text))continue;
   add({...info,...(noticeWeight(line)?{weight:noticeWeight(line)}:{}),type:'due',date:dt.date,time:dt.time,inferred:!!dt.inferred,kind:kindFor(text)})
  }
 }
 if(email||selection){notices(selection);return {source,items}}
 if(bb){
  const stream=Array.from(doc.querySelectorAll('main .stream-item,[role=main] .stream-item')).filter(visible)
  const cards=stream.length?stream.slice(0,500):Array.from(doc.querySelectorAll('article,[role=listitem],li,tr,[data-item-id],.stream-item,.announcement,.activity-item,.contentList > li')).filter(visible).slice(0,500);
  const heading=doc.querySelector('h1')?.innerText?.trim().slice(0,100)||'';
  for(const node of cards){
   const text=node.innerText.trim();
   const context=stream.length?node.querySelector('.context a')?.innerText?.trim().slice(0,160)||'':''
   if(text.length>0&&text.length<1800)notices(text,heading,context)
  }
  if(!stream.length&&!items.length)notices((doc.querySelector('main,[role=main]')||doc.body).innerText.slice(0,18000),heading);
  return {source,items}
 }
 const body=doc.body.innerText.slice(0,45000);
 if(/Student term information/i.test(body)){
  const r=TermGPA.readText(body);
  if(r.name&&r.gpa!=null)add({type:'gpa',...r})
 }
 const tables=Array.from(doc.querySelectorAll('table')).filter(visible).slice(0,120);
 if(/Daily Attendance View/i.test(body)){
  const dates=[...new Set(body.match(/\b20\d\d-\d\d-\d\d\b/g)||[])];
  if(dates.length===1&&dates[0]<=todayIST)for(const table of tables){
   const clean=r=>Array.from(r.cells,c=>c.innerText.trim().replace(/\s+/g,' '));
   if(!table.rows.length||!/^Course Code\|Course Component\|Course Description\|Class Start Time\|Class End Time\|Attendance Status$/i.test(clean(table.rows[0]).join('|')))continue;
   const data=Array.from(table.rows).slice(1,60).filter(visible).map(clean).filter(c=>c.length===6).map(c=>[c[0],c[1],c[3],c[4],c[5]].join(' '));
   const report=DailySams.read([dates[0],...data].join('\n'));
   if(report.rows.length)add({type:'attendance',report})
  }
 }
 if(/weekly schedule/i.test(body)){
  const range=body.match(/\b\d{1,2} [A-Za-z]+ 20\d\d [-–—] \d{1,2} [A-Za-z]+ 20\d\d\b/);
  const points=[];
  function point(str,x,y){points.push({str,transform:[1,0,0,1,x,-y],height:10,width:0})}
  if(range){
   point(range[0],0,0);
   const days=/^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\s+(\d\d? [A-Za-z]{3})\b/i;
   const cells=Array.from(doc.querySelectorAll('th,td,[role=columnheader],[role=gridcell]')).filter(visible).slice(0,2200);
   for(const cell of cells){
    if(cell.querySelector('td,th'))continue;
    const rect=cell.getBoundingClientRect(),x=rect.left+rect.width/2;
    const header=cell.innerText.trim().replace(/\s+/g,' ').match(days);
    if(header){point(header[1],x,10);point(header[2],x,22);continue}
    const lines=cell.innerText.trim().split(/\n/).map(x=>x.trim()).filter(Boolean);
    if(!lines.some(l=>/^[A-Z]{2,6}\s*\d{3,5}\s*[-–—]/.test(l)))continue;
    lines.forEach((l,i)=>point(l,x,50+rect.top*5+i*11))
   }
   try{add({type:'week',grid:parseGrid(points)})}catch{}
  }
 }
 if(/exam(?:ination)? schedule|exam timetable/i.test(body)){
  for(const table of tables)for(const row of Array.from(table.rows).filter(visible).slice(0,60)){
   const t=row.innerText.trim().replace(/\s+/g,' ');
   const code=t.match(/\b([A-Z]{2,6})\s*(\d{3,5})\b/);
   if(code&&t.length<240)notices(code[1]+code[2]+' Exam on '+t.replace(code[0],''))
  }
 }
 return {source,items}
}
function scanPortal(automatic){
 const result=collectPage(document,location,automatic);
 if(result&&!result.items.length&&!automatic&&result.source!=='Selected email'){
  for(const frame of document.querySelectorAll('iframe')){
   try{const doc=frame.contentDocument;if(!doc?.body||!frame.getClientRects().length||doc.location.origin!==location.origin)continue;
    const inner=collectPage(doc,doc.location,automatic);if(inner?.items.length)return inner
   }catch{}
  }
 }
 return result
}
