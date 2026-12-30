// Calculate with attendance minutes. Count each practical as a single credit hour.
function breakWindows(rows,marks,targets,defaultTarget,now,start,end,length,tasks,exam){
 const next=shift(now.slice(0,10),1)
 if(!goodDate(start)||!goodDate(end)||start<next||end<start||Date.parse(end)-Date.parse(start)>366*86400000||!Number.isInteger(length)||length<1||length>31)throw Error('Choose a future range up to one year and a break of 1–31 days.')
 const courses=new Map(),daily=new Map()
 for(const r of rows){
  if(marks[r.id]==='Cancelled')continue
  const c=courses.get(r.code)||{total:0,lost:0,pending:false,goal:targets[r.code]||defaultTarget}
  const minutes=duration(r)
  c.total+=minutes
  if(r.date+'T'+r.end<=now&&!marks[r.id])c.pending=true
  if(marks[r.id]==='Absent')c.lost+=minutes
  courses.set(r.code,c)
  if(r.date>=start&&r.date<=end){
   const entries=daily.get(r.date)||[]
   entries.push(r);daily.set(r.date,entries)
  }
 }
 const dates=new Set(tasks.filter(t=>!t.done).map(t=>t.due.slice(0,10)))
 const windows=[],blocked=new Set()
 for(let day=start;shift(day,length-1)<=end;day=shift(day,1)){
  const missed=new Map()
  let exams=false,work=0,minutes=0,count=0
  for(let i=0;i<length;i++){
   const d=shift(day,i)
   if(exam(d)){exams=true;break}
   if(dates.has(d))work++
   for(const r of daily.get(d)||[]){
    const m=duration(r)
    missed.set(r.code,(missed.get(r.code)||0)+m)
    minutes+=m;count++
   }
  }
  if(exams)continue
  let safe=true,margin=100
  const detail=[]
  for(const [code,loss] of missed){
   const c=courses.get(code),rate=100*(c.total-c.lost-loss)/c.total
   if(c.pending||rate+1e-8<c.goal){safe=false;blocked.add(code)}
   margin=Math.min(margin,rate-c.goal)
   detail.push({code,loss,rate,goal:c.goal})
  }
  if(safe)windows.push({from:day,to:shift(day,length-1),work,minutes,count,margin,detail})
 }
 windows.sort((a,b)=>a.work-b.work||a.minutes-b.minutes||b.margin-a.margin||a.from.localeCompare(b.from))
 const best=[]
 for(const r of windows){
  if(best.every(p=>p.to<r.from||r.to<p.from))best.push(r)
  if(best.length===3)break
 }
 return {best,blocked:[...blocked]}
}
function findBreak(){
 const first=shift(today(),1),rows=sessions(),last=rows.at(-1)?.date
 if(!last||last<first){showDialog('Find time off','<p>Add upcoming classes to compare breaks.</p>'+btn('Timetable','Open timetable','primary'));return}
 const until=[last,shift(first,366),Classes.termFor(first)?.end||last].filter(x=>x>=first).sort()[0]
 showDialog('Find time off','<p>Compare breaks within your timetable. Semstr avoids exam days and keeps each affected course at its own target.</p>'+
 '<div class="fields">'+input('after','Earliest start',first,'date','required min="'+first+'" max="'+last+'"')+input('before','Latest end',until,'date','required min="'+first+'" max="'+last+'"')+'</div>'+
 num('length','Days off, including weekends',Math.min(3,1+(Date.parse(until)-Date.parse(first))/86400000),1,31,1,true)+
 '<small>Fewer deadline days first, then fewer missed hours and more room above target. Assumes you attend all other classes. Verify your timetable and exam dates.</small><div id="breakResults" class="stack" aria-live="polite"></div>',
 {label:'Compare dates',run:compare})
 const f=modal.querySelector('form'),out=$('breakResults')
 const exams=new Set(Classes.examDays())
 out.before(f.querySelector('button.primary'))
 function compare(){
  try{
   const {best,blocked}=breakWindows(rows,s.marks,s.targets,s.target,clock(),f.elements.after.value,f.elements.before.value,+f.elements.namedItem('length').value,s.tasks,d=>exams.has(d))
   out.innerHTML=best.map((b,i)=>'<section class="notice stack"><strong>'+(i===0?'Best fit · ':'')+short(b.from)+(b.to===b.from?'':' – '+short(b.to))+'</strong><span>'+(!b.count?'No classes scheduled':hrs(b.minutes)+' missed · '+b.count+' classes')+' · '+(b.work?b.work+' days with deadlines':'No open deadlines')+'</span>'+
    b.detail.map(c=>'<small>'+courseDot(c.code)+esc(c.code)+' · '+hrs(c.loss)+' missed · '+percent(c.rate)+' projected · '+c.goal+'% target</small>').join('')+
    '<button type="button" class="outline" data-window="'+i+'">Review break</button></section>').join('')||'<p>No matching break. Try fewer days or widen the dates.</p>'
   if(blocked.length)out.insertAdjacentHTML('beforeend','<small>Some dates were excluded due to missing marks or targets in '+esc(blocked.join(', '))+'.</small>')
   out.querySelectorAll('[data-window]').forEach(el=>el.onclick=()=>{const b=best[+el.dataset.window];simulate(b.from,b.to)})
  }catch(e){out.textContent=e.message}
 }
 f.oninput=()=>{out.textContent='Choose Compare dates for the updated range.'}
 compare()
}
function gradeHint(a){
 if(!a.weight&&!a.final)return 'Enter a score and weight to preview your result.'
 if(a.weight>100.00001)return 'Counted weights exceed 100%.'
 const left=Math.max(0,100-a.weight)
 const hint=a.final>90+1e-8?'Above 90 · O guaranteed under your relative grading rule.':a.final+1e-8>=35?'Pass threshold met. Final scores from 35% through 90% use the normalized class curve.':left<.00001?'Below the pass threshold.':'Pass threshold not reached yet.'
 return percent(a.final)+' earned · '+percent(left)+' unassessed. '+hint+' Confirm the final letter in ERP.'
}
