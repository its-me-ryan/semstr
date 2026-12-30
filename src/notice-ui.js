function proposedWeight(i){
 if(!Number.isFinite(i.weight)||i.weight<=0||i.weight>100||!['Exam','Quiz','Assignment'].includes(i.kind)||!i.code||i.code==='General'||!Object.hasOwn(s.courses,i.code))return null
 const label=String(i.title).split(' · ')[0].replace(new RegExp('^'+i.code+'\\s+','i'),'').trim().slice(0,50)
 if(!label||!/\b(quiz|exam|mid[ -]?sem|end[ -]?sem|midterm|retest|assignment|homework|project|lab report|problem set)\b/i.test(label))return null
 if(getGrade(i.code).items.some(x=>x.label.trim().toLowerCase()===label.toLowerCase()))return null
 return {code:i.code,label,weight:i.weight}
}
function gradeChoice(w){return 'Grades · '+esc(w.code+' · '+w.label+' · '+w.weight+'%')+'<small>Pending until scored. Skip if already included in a group.</small>'}
function addPendingWeights(rows){
 const updates=new Map()
 for(const w of rows){
  if(!w)continue
  const g=updates.get(w.code)||getGrade(w.code)
  if(g.items.some(x=>x.label.trim().toLowerCase()===w.label.toLowerCase()))return 'Duplicate grade component. Select just one.'
  const items=[...g.items,{label:w.label,type:/^quiz/i.test(w.label)?'Quiz':'Assessment',weight:w.weight,score:0,pending:true}]
  if(items.length>40||g.best&&new Set(items.filter(i=>i.type==='Quiz').map(i=>i.weight)).size>1||assessment(items.map(i=>({...i,pending:false})),g.best).weight>100.00001)return 'Review the weights in Grades or uncheck the grade suggestion.'
  updates.set(w.code,{...g,items})
 }
 if(updates.size)s.grades={...s.grades,...Object.fromEntries(updates)}
}
function parseSingleNotice(raw,meta){
 const item=noticeAssessment(raw,meta.anchor||today())
 if(!item||item.kind==='Assignment'||noticeCodes(raw).length>1||/\b(?:batch|section|group)\s*[:#-]?\s*\d/i.test(raw))return
 const code=courseFromText(raw)
 if(meta.gmail&&(code==='General'||item.date<today()))return
 return {code,kind:item.kind,title:item.label,due:item.date,time:item.time,weight:item.weight,evidence:String(raw).slice(0,130),context:raw}
}
