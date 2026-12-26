const assert=require('node:assert/strict'),fs=require('node:fs');
const js=fs.readFileSync('dist/app.js','utf8'), rows=fs.readFileSync('dist/schedule.js','utf8');
const {forecast,duration,draft}=Function(rows+js.slice(js.indexOf('const duration='),js.indexOf('const hrs='))+';return {forecast,duration,draft}')();
assert.equal(new Set(draft.map(x=>x.id)).size,236);
assert.equal(new Set(draft.map(x=>x.code+'.'+x.section)).size,11);
assert.equal(draft.filter(r=>r.type==='Practical').every(r=>duration(r)===60),true);
const now='2027-01-01T00:00',course=draft.filter(r=>r.code==='CED1001');
assert.equal(forecast(course,{},80,now).skip,420);
assert.equal(forecast(course,{},80,now).need,1920);
assert.equal(forecast(course,{},100,now).skip,0);
const row=(id,date,end,type='Lecture')=>({id,date,start:'08:00',end,type});
const a=row('a','2026-12-01','10:00','Practical'),b=row('b','2026-12-02','10:00'),c=row('c','2027-01-02','09:30'),d=row('d','2027-01-03','10:00');
assert.equal(forecast([a,b],{a:'Present',b:'Absent'},80,now).current,'33.3%');
assert.equal(forecast([a,b],{a:'Present'},80,now).pending,1);
assert.equal(forecast([a,b],{a:'Cancelled',b:'Present'},80,now).current,'100%');
assert.equal(forecast([a,b],{a:'Present',b:'Absent'},100,now).shortfall,120);
assert.equal(forecast([c,d],{},50,now).skip,90);
assert.equal(forecast([c,d],{},50,now).need,120);
assert.equal(forecast([c,d],{c:'Cancelled'},50,now).skip,0);
for(let code of new Set(draft.map(r=>r.code)))for(let t=1;t<=100;t++){
 const rs=draft.filter(r=>r.code===code),f=forecast(rs,{},t,now);
 assert.equal(f.need+f.skip,rs.length*60);assert.equal(f.need,60*Math.ceil(rs.length*t/100));
}
console.log("All timetable checks passed, including 600 course/target combinations, mixed durations, cancellation and unmarked time.");
