'use strict';
const TermGPA=(()=>{
 const key=name=>name.trim().toLowerCase().replace(/[\s._-]+/g,'');
 const range=(n,max)=>Number.isFinite(n)&&n>=0&&n<=max;
 const goodLabel=x=>typeof x==='string'&&x.trim().length>0&&x.length<=48&&!!key(x);
 const valid=r=>r&&goodLabel(r.name)&&range(r.credits,200)&&r.credits>0&&range(r.gpa,10);
 function validate(d){
  const history=d.termGPAs??[];
  if(!Array.isArray(history)||history.length>100||!history.every(valid)||
    (d.currentGPA!=null&&!valid(d.currentGPA))||(d.termName!=null&&!goodLabel(d.termName)))return false;
  const list=d.currentGPA?[...history,d.currentGPA]:history;
  return new Set(list.map(r=>key(r.name))).size===list.length
 }
 function tally(d,fallback={units:0,points:0}){
  const prior=d.prior||{credits:0,points:0};
  let credits=prior.credits,points=credits*prior.points;
  for(const r of d.termGPAs||[]){credits+=r.credits;points+=r.credits*r.gpa}
  const c=d.currentGPA;
  credits+=c?c.credits:fallback.units;
  points+=c?c.gpa*c.credits:fallback.points;
  return {credits,points,value:credits?(points/credits).toFixed(3):'—'}
 }
 function put(d,r,where,index=-1){
  const next={...d,termGPAs:[...(d.termGPAs||[])]};
  if(!valid(r))throw Error('Check the semester name, GPA and graded credits.');
  if(where==='current'){
   if(next.currentGPA&&index!==-2)throw Error('A current GPA already exists. Use Edit to correct it.');
   next.currentGPA=r;next.termName=r.name
  }else if(index>=0)next.termGPAs[index]=r;
  else next.termGPAs.push(r);
  if(!validate(next))throw Error('This semester already has a GPA. Edit the existing entry instead.');
  return next
 }
 function rollover(d,name,result){
  const log=[...(d.termGPAs||[])];
  if(result)log.push(result);
  if(!goodLabel(name)||(d.termName&&key(d.termName)===key(name))||log.some(r=>key(r.name)===key(name)))throw Error('Enter a different name for the new semester.');
  const next={name:d.name,target:d.target,widgets:[...d.widgets],compact:!!d.compact,termName:name.trim(),termGPAs:log,
    courses:{},manual:[],sections:[],base:false,targets:{},marks:{},tasks:[]};
  if(d.inboxFilter)next.inboxFilter=JSON.parse(JSON.stringify(d.inboxFilter));
  if(Array.isArray(d.calendarPDFs))next.calendarPDFs=JSON.parse(JSON.stringify(d.calendarPDFs));
  if(d.prior)next.prior={credits:d.prior.credits,points:d.prior.points};
  if(!validate(next))throw Error('Check the results for missing fields or duplicate semesters.');
  return next
 }
 function readText(text){
  const all=[...text.matchAll(/\b(?:S[ \t]*)?G[ \t]*P[ \t]*A[ \t]*[:=]?\s*(10|[0-9])[ \t]*[.,][ \t]*(\d{1,3})(?![\d.,])/gi)];
  const nums=[...new Set(all.map(m=>Number(m[1]+'.'+m[2])))];
  const labels=[...new Set([...text.matchAll(/\b(Monsoon|Spring|Summer|Winter|Fall|Autumn)\s+(20\d\d)\b/gi)].map(m=>m[1][0].toUpperCase()+m[1].slice(1).toLowerCase()+' '+m[2]))];
  const gpa=nums.length===1&&range(nums[0],10)&&labels.length<2?nums[0]:null;
  const lines=text.split(/\r?\n/).filter(l=>/\b[A-Z]{2,6}\s*\d{3,5}\b/.test(l)&&!/\b(?:TERM|GPA|SGPA|CGPA|FALL)\b/i.test(l));
  const values=lines.map(l=>l.match(/\b(\d{1,2}[.,]\d\d)\s+(?:[OABCDF][+]?|Ab)\b/i)?.[1]);
  const credits=values.length&&values.every(Boolean)?values.reduce((t,n)=>t+Number(n.replace(',','.')),0):0;
  return {name:labels.length===1?labels[0]:'',gpa,credits:credits>0&&credits<=200?+credits.toFixed(2):null}
 }
 return {validate,tally,put,rollover,readText,key}
})();
if(typeof module!=='undefined')module.exports=TermGPA;

