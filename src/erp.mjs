// Read only text positions in the SNU PeopleSoft weekly printout.
const weekdays=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const months='January February March April May June July August September October November December'.split(' ');
const dayMs=86400000;
const iso=d=>d.toISOString().slice(0,10);
function plus(d,n){return iso(new Date(Date.parse(d)+n*dayMs))}
const validDate=d=>/^(20\d\d)-\d\d-\d\d$/.test(d)&&isFinite(Date.parse(d))&&plus(d,0)===d;
function calendarDate(d,m,y){
 const i=months.findIndex(n=>n.toLowerCase()===m.toLowerCase());
 const out=[y,String(i+1).padStart(2,'0'),d.padStart(2,'0')].join('-');
 if(!validDate(out))throw Error('Check the dates on the weekly schedule.');
 return out
}
function hour(h,m,half){
 if(+h<1||+h>12||+m>59)return '';
 return String(+h%12+(half==='PM'?12:0)).padStart(2,'0')+':'+m
}
const codePattern=/^([A-Z]{2,6})\s*(\d{3,5})\s*[-–—]\s*(LEC|L|TUT|T|PRAC|LAB|P)\s*(\d{1,3})$/i;
const clockPattern=/^(\d{1,2}):(\d\d)\s*([AP]M)\s*[-–—]\s*(\d{1,2}):(\d\d)\s*([AP]M)$/;
const kind={L:['Lecture','LEC',/^Lecture$/i],T:['Tutorial','TUT',/^Tutorial$/i],P:['Practical','PRAC',/^(Practical|Practicum|Lab|Laboratory)$/i]};
export function parseGrid(items){
 const cells=items.filter(i=>i.str?.trim()).map(i=>({text:i.str.trim().replace(/\s+/g,' '),x:i.transform[4]+i.width/2,y:-i.transform[5],h:i.height}));
 const dates=cells.map(c=>c.text.match(/^(\d{1,2}) ([a-z]+) (20\d\d) [-–—] (\d{1,2}) ([a-z]+) (20\d\d)$/i)).filter(Boolean);
 if(dates.length!==1)throw Error('Print one complete week with selectable text and the date range.');
 const first=calendarDate(...dates[0].slice(1,4)),last=calendarDate(...dates[0].slice(4));
 if(plus(first,6)!==last)throw Error('Use the seven-day view in My Weekly Schedule.');
 const heads=cells.filter(c=>weekdays.includes(c.text)).sort((a,b)=>a.x-b.x);
 if(heads.length!==7||heads.some((c,i)=>c.text!==weekdays[new Date(plus(first,i)).getUTCDay()]||Math.abs(c.y-heads[0].y)>c.h))
  throw Error('Cannot match the weekday columns to the dates. Print the full grid.');
 const rows=[],seen=new Set();let duplicates=0,skipped=0;
 for(const [i,head] of heads.entries()){
  const date=plus(first,i),stamp=new Date(date);
  const tolerance=Math.min(head.x-(heads[i-1]?.x??-Infinity),(heads[i+1]?.x??Infinity)-head.x)*0.36;
  const col=cells.filter(c=>c.y>head.y&&Math.abs(c.x-head.x)<tolerance).sort((a,b)=>a.y-b.y);
  if(!col.some(c=>c.y-head.y<2.5*head.h&&c.text.replace(/^0/,'')===stamp.getUTCDate()+' '+months[stamp.getUTCMonth()].slice(0,3)))throw Error('A weekday date could not be verified. Print all seven columns.');
  for(let j=0;j<col.length;j++){
   const title=col[j],code=title.text.toUpperCase().match(codePattern);
   if(!code)continue;
   const [type,prefix,pattern]=kind[code[3]==='LAB'?'P':code[3][0]];
   const time=col[j+2]?.text.toUpperCase().match(clockPattern);
   if(!time||!pattern.test(col[j+1].text)||col[j+2].y-title.y>title.h*4){skipped++;continue}
   const start=hour(...time.slice(1,4)),end=hour(...time.slice(4));
   if(!start||end<=start){skipped++;continue}
   const roomCell=col[j+3], room=roomCell&&roomCell.y-col[j+2].y<=title.h*1.9&&!codePattern.test(roomCell.text)&&/^[\w. ()/-]{1,80}$/.test(roomCell.text)?roomCell.text:'';
   const row={code:code[1]+code[2],section:prefix+Number(code[4]),type,date,start,end,room};
   const key=JSON.stringify(row);
   if(seen.has(key)){duplicates++;continue}
   seen.add(key);rows.push(row)
  }
 }
 const times=cells.filter(c=>clockPattern.test(c.text.toUpperCase())).length;
 skipped=Math.max(skipped,times-rows.length-duplicates,cells.filter(c=>codePattern.test(c.text)).length-rows.length-duplicates);
 if(!rows.length)throw Error('No complete classes found. Use the original text PDF from ERP.');
 return {first,last,rows,duplicates,skipped}
}
export async function readERP(file,pdfLib){
 if(!file?.size||file.size>5*1024*1024)throw Error('Choose a weekly PDF up to 5 MB.');
 const pdf=pdfLib||await import('./pdf.min.mjs');
 if(!pdfLib)pdf.GlobalWorkerOptions.workerSrc=new URL('./pdf.worker.min.mjs',import.meta.url).href;
 const job=pdf.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,disableFontFace:true,useSystemFonts:false,enableXfa:false,verbosity:0});
 try{
  const doc=await job.promise;
  if(doc.numPages!==1)throw Error('Print the complete week on one page.');
  const page=await doc.getPage(1),{items}=await page.getTextContent();
  if(items.length>4000)throw Error('Please use a single ERP weekly grid.');
  return parseGrid(items)
 }finally{await job.destroy()}
}
function batch(section){
 return section.toUpperCase().replace(/^(LECTURE|LEC|L)\s*0*(\d+)$/,'L$2').replace(/^(PRACTICAL|LAB|PRAC|P)\s*0*(\d+)$/,'P$2').replace(/^(TUTORIAL|TUT|T)\s*0*(\d+)$/,'T$2')
}
export function project(rows,from,to,exclude,existing){
 if(!validDate(from)||!validDate(to)||to<from||(Date.parse(to)-Date.parse(from))>182*dayMs)throw Error('Choose a date range of up to 26 weeks.');
 const omit=exclude.split(/[\s,]+/).filter(Boolean);
 if(omit.some(d=>!validDate(d)||d<from||d>to))throw Error('Use YYYY-MM-DD for skipped dates within the selected range.');
 let added=[],conflicts=0,duplicates=0,wrongBatch=0;
 const known=existing.slice();
 for(const r of rows){
  if(known.some(x=>x.code===r.code&&x.type===r.type&&batch(x.section)!==batch(r.section))){wrongBatch++;continue}
  const offset=(new Date(r.date).getUTCDay()-new Date(from).getUTCDay()+7)%7;
  for(let date=plus(from,offset);date<=to;date=plus(date,7)){
   if(omit.includes(date))continue;
   const id=[r.code,r.section,date,r.start].join('-');
   if(known.some(x=>x.date===date&&x.start===r.start&&x.code===r.code&&batch(x.section)===batch(r.section)&&x.end===r.end)){duplicates++;continue}
   if(known.some(x=>x.id===id||x.date===date&&r.start<x.end&&r.end>x.start)){conflicts++;continue}
   const copy={...r,date,id};
   known.push(copy);added.push(copy)
  }
 }
 added.sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
 return {added,conflicts,duplicates,wrongBatch}
}


export function openERP(){
 const desk=s;
 showDialog('Import ERP timetable',
  '<p>In ERP, open My Weekly Schedule. Print the full grid to a one-page PDF with selectable text.</p>'+
  '<label>Weekly schedule<input type="file" name="pdf" accept=".pdf,application/pdf" required></label>'+
  '<small>Up to 5 MB. Your browser reads the PDF locally. Only confirmed classes are saved.</small>'+
  '<p id="erpStatus" role="status"></p>',{label:'Read schedule',run:async d=>{
   const msg=$('erpStatus'),button=modal.querySelector('form button.primary');
   if(button.disabled)return;
   button.disabled=true;msg.textContent='Reading the weekly grid…';
   try{
    const grid=await readERP(d.pdf);
    if(modal.open&&msg.isConnected&&s===desk)selectSlots(grid)
   }catch(e){
    msg.textContent=/^(Print|Cannot match|Choose a weekly|A weekday|Use the seven|No complete|Check the dates)/.test(e.message)?e.message:'Could not read this PDF. Print the complete week without password protection or use Timetable CSV.';
    button.disabled=false
   }
  }})
}
function slot(r){
 const d=new Date(r.date);
 return '<span><strong>'+esc(r.code+' · '+r.section)+'</strong> · '+esc(r.type)+'<br>'+weekdays[d.getUTCDay()].slice(0,3)+' '+r.date+' · '+r.start+'–'+r.end+'<br><small>'+esc(r.room||'Check room in ERP')+'</small></span>'
}
function selectSlots(grid,prev={}){
 const {first,last,rows,duplicates,skipped}=grid;
 const term=typeof Classes!=='undefined'&&Classes.termFor(first);
 const useTerm=term&&term.start<=last;

 showDialog('Choose your classes',
  '<p>'+first+' to '+last+' · IST<br>'+rows.length+' meetings · '+duplicates+' repeated blocks removed</p>'+
  (last<today()?'<p class="warning">This week is in the past. Check the term before importing.</p>':'')+
  (skipped?'<p class="warning">'+skipped+' incomplete or unsupported blocks skipped. Check ERP.</p>':'')+
  '<small>Check each lecture, tutorial and practical batch separately. Grades and Attendance follow the selected courses. Confirm credits in Grades. A single week can miss holidays and alternating classes.</small>'+
  '<div class="actions"><button type="button" class="link" id="erpAll">Select all</button><button type="button" class="link" id="erpClear">Clear</button></div>'+
  '<div id="erpSlots" class="stack">'+rows.map((r,i)=>check('r'+i,slot(r),!!prev['r'+i])).join('')+'</div>'+
  (useTerm?'<button type="button" id="erpTerm" class="outline">Use '+esc(term.name)+' teaching dates</button><small>Fills the semester range and skips university closures and exam dates. Check the dates below.</small>':'')+
  '<details class="advanced" '+(prev.from&& (prev.from!==first||prev.to!==last||prev.omit)?'open':'')+'><summary>Repeat weekly or skip dates</summary><div class="stack">'+
  '<small>Defaults to this week only. For a semester, choose your teaching dates. Every selected slot repeats weekly within that range.</small>'+
  input('from','First date',prev.from||first,'date','required')+input('to','Last date',prev.to||last,'date','required')+
  input('omit','Dates to skip',prev.omit||'','text','placeholder="YYYY-MM-DD, YYYY-MM-DD" maxlength="3000"')+'</div></details>'+
  '<p id="erpError" role="alert"></p>',{label:'Preview dates',run:d=>{
   try{
    const selection=rows.filter((_,i)=>d['r'+i]);
    if(!selection.length)throw Error('Select at least one class.');
    confirmRows(grid,d,project(selection,d.from,d.to,d.omit,sessions()))
   }catch(e){$('erpError').textContent=e.message}
  }});
 if(useTerm)$('erpTerm').onclick=()=>{
  const form=modal.querySelector('form')
  form.elements.from.value=term.start;form.elements.to.value=term.end
  const skip=term.events.filter(e=>['closed','exam'].includes(e.type)&&e.date>=term.start&&e.date<=term.end).map(e=>e.date)
  const old=form.elements.omit.value.split(/[\s,]+/).filter(d=>d>=term.start&&d<=term.end)
  form.elements.omit.value=[...new Set(old.concat(skip))].sort().join(', ')
  form.querySelector('details').open=true
 }
 for(const id of ['erpAll','erpClear'])$(id).onclick=()=>{for(const el of $('erpSlots').querySelectorAll('input'))el.checked=id==='erpAll'}
}
function confirmRows(grid,d,plan){
 const {added,conflicts,duplicates,wrongBatch}=plan;
 const back='<button class="link" type="button" id="erpBack">Back to classes</button>';
 const status='<p>'+added.length+' new meetings · '+d.from+' to '+d.to+'</p>'+
   '<small>Skipped '+duplicates+' existing meetings, '+conflicts+' time clashes and '+wrongBatch+' slots with a different batch. Existing classes and attendance are unchanged.</small>';
 const current=s;
 showDialog('Review dates',back+status+(added.length?
  '<p>Uncheck any dates you don’t want. Confirm these match your registration.</p>'+
  added.map((r,i)=>check('m'+i,slot(r),true)).join('')+'<p id="erpFinal" role="alert"></p>':
  '<p>No classes to add. Check the dates and your current batches.</p>'),added.length?{label:'Confirm import',run:x=>{
   const rows=added.filter((_,i)=>x['m'+i]);
   if(!rows.length){$('erpFinal').textContent='Select at least one date.';return}
   if(s!==current||!rows.every(validRow)||rows.some(r=>sessions().some(o=>o.id===r.id||o.date===r.date&&r.start<o.end&&r.end>o.start))){
    $('erpFinal').textContent='Timetable changed. Go back and review again.';return
   }
   const issue=applyTimetable(rows)
   if(issue){$('erpFinal').textContent=issue;return}
   finish()
  }}:undefined);
 $('erpBack').onclick=()=>selectSlots(grid,d)
}


export function reviewWeek(grid){
 if(!grid||!validDate(grid.first)||plus(grid.first,6)!==grid.last||!Array.isArray(grid.rows)||!grid.rows.length||grid.rows.length>140||
    ![grid.skipped,grid.duplicates].every(n=>Number.isInteger(n)&&n>=0)||
    grid.rows.some(r=>!validRow({...r,id:'review'})||r.date<grid.first||r.date>grid.last||!/^(LEC|TUT|PRAC)\d{1,3}$/.test(r.section))){
  showDialog('Check ERP','<p>Could not verify the week. Try the ERP PDF.</p>');return
 }
 selectSlots(grid)
}
