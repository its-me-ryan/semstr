'use strict';
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),z=require('node:zlib');
let active='a@snu.edu.in',effective=active;
const users={},session={getActiveUser:()=>({getEmail:()=>active}),getEffectiveUser:()=>({getEmail:()=>effective})};
const cloud={Session:session,LockService:{getUserLock:()=>({waitLock(){},releaseLock(){}})},PropertiesService:{getUserProperties(){
 const map=users[active]??={};return {getProperty:k=>map[k]??null,setProperties:v=>Object.assign(map,v),setProperty:(k,v)=>map[k]=v,deleteProperty:k=>delete map[k]}
}},Utilities:{gzip:b=>({getBytes:()=>z.gzipSync(b)}),ungzip:b=>({getDataAsString:()=>z.gunzipSync(b).toString()}),newBlob:x=>Buffer.from(x),base64Encode:b=>b.toString('base64'),base64Decode:b=>Buffer.from(b,'base64')}};
vm.runInNewContext(fs.readFileSync('Code.gs','utf8'),cloud);
let original=JSON.stringify({courses:{},marks:{},tasks:[]});
assert.equal(cloud.readDesk().rev,0);assert.equal(cloud.writeDesk(original,0).rev,1);
assert.equal(cloud.writeDesk(original,0).conflict,true);
assert.equal(cloud.readDesk().json,original);
active=effective='other@snu.edu.in';assert.equal(cloud.readDesk().json,null);
active='a@snu.edu.in';assert.throws(()=>cloud.readDesk());assert.throws(()=>cloud.scanUniversityMail([]));
active=effective='x@snu.edu.in.invalid';assert.throws(()=>cloud.writeDesk(original,0));
console.log('Mock SNU identity, user isolation, revision and conflict tests passed.');
const ui={document:{getElementById:()=>({}),addEventListener(){}},localStorage:{getItem(){return null}},onlineBuild:false,setInterval(){},window:{},assert};
for(let file of ['schedule','app','academics','parser','data']){
 let source=fs.readFileSync('dist/'+file+'.js','utf8');
 if(file==='app')source=source.slice(0,source.indexOf('if(s)day=today();if(onlineBuild)'));
 vm.runInNewContext(source,vm.createContext(ui))
}
vm.runInContext(`
mode='demo';s=sampleDesk();validateDesk(s);
assert.throws(()=>validateDesk({...s,grades:{MAT1004:{grade:'invalid'}}}));
assert.equal(average([{grade:'O',credits:3},{grade:'A',credits:1}]).value,'9.50');
assert.equal(average([{grade:'Ab',plan:'O',credits:2}],true).value,'10.00');
assert.equal(average([{grade:'Ab',plan:'O',credits:2}]).value,'0.00');
let marksResult=assessment([{type:'Quiz',score:80,weight:10},{type:'Quiz',score:70,weight:10},{type:'Bonus',score:2}],1);
assert.equal(marksResult.final,10);assert.equal(marksResult.ignored,1);
assert.equal(parseSams('11 Jan - 1\\nMAT1004-LEC1 P',2027).rows[0].mark,'Present');
assert.equal(parseSams('11 Jan - 1\\nMAT1004-LEC9 P',2027).rows.length,0);
assert.equal(matchesBatch({title:'PRAC1',code:'CED1001'},sessions()),false);
assert.equal(matchesBatch({title:'PRAC3',code:'CED1001'},sessions()),true);
assert.equal(deadlineCandidates('MAT1004 Assignment 2 due 15 February 2027 at 5 pm')[0].time,'17:00');
assert.equal(deadlineCandidates('BEGIN:VCALENDAR\\nBEGIN:VEVENT\\nSUMMARY:MAT1004 Quiz\\nDTSTART:20270218T090000Z\\nEND:VEVENT\\nEND:VCALENDAR')[0].time,'14:30');
assert.equal(dashboard().includes('Next class'),false);
assert.ok(grades().includes('Recorded SGPA'));
`,ui);
console.log('Grades, backup validation, batch filtering, SAMS, email and calendar tests passed.');
active=effective='a@snu.edu.in';
let events=[],folders=[],read=0;
cloud.Calendar={CalendarList:{list:()=>({items:[{id:'sample',summary:'Course calendar'}]})},Calendars:{insert:()=>({id:'managed'})},Events:{list:(id)=>({items:id==='managed'?events:[]}),insert:(row,id)=>{assert.equal(id,'managed');events.push(row)}}};
cloud.Drive={Files:{create:details=>{folders.push(details);return {id:'f'+folders.length}}}};
cloud.Gmail={Users:{Messages:{list:()=>{read++;return {messages:[]}}},getProfile:()=>({emailAddress:active})}};
assert.equal(cloud.scanUniversityMail([{code:'MAT1004'}]).length,0);
assert.equal(read,2);assert.throws(()=>cloud.calendarRows('unknown'));
const event=[{title:'Test',due:'2027-02-01T09:00'}];
assert.equal(cloud.selectedToCalendar(event),1);assert.equal(cloud.selectedToCalendar(event),0);
cloud.courseFolders(['MAT1004']);cloud.courseFolders(['MAT1004']);assert.equal(folders.length,2);
console.log('Mock calendar selection and duplicates, Gmail read and Drive folder checks passed.');

