import assert from 'node:assert/strict'
import {parseGrid,project,readERP} from '../src/erp.mjs'
import {readFileSync} from 'node:fs'
const grid=[]
const add=(str,x,y)=>grid.push({str,width:20,height:6,transform:[1,0,0,1,x-10,650-y]})
add('28 December 2026 - 03 January 2027',125,-28)
const days=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']
days.forEach((d,i)=>{add(d,80*i,0);add(i<4?i+28+' Dec':i-3+' Jan',80*i,8)})
function block(x,y,a,b,c){[a,b,c,'Test room X123'].forEach((t,i)=>add(t,x,y+7*i))}
block(0,35,'ZZZ 1998 - P4','Practicum','12:00PM - 1:55PM')
block(0,70,'ZZZ 1998 - P4','Practicum','12:00PM - 1:55PM')
block(80,35,'ZZZ 1998 - T5','Tutorial','12:00AM - 12:55AM')
block(320,35,'ZZZ 1998 - L2','Lecture','8:00AM - 8:55AM')
block(160,35,'YYY 2999 - L3','Practicum','1:00PM - 3:00PM')
const {first,last,rows,duplicates,skipped}=parseGrid([...grid].reverse())
assert.equal(duplicates,1);assert.equal(skipped,1)
assert.deepEqual(rows.map(r=>[r.date,r.section,r.start,r.end]),[
 ['2026-12-28','PRAC4','12:00','13:55'],['2026-12-29','TUT5','00:00','00:55'],['2027-01-01','LEC2','08:00','08:55']])
assert.throws(()=>parseGrid([]))
assert.throws(()=>parseGrid(grid.filter(i=>i.str!=='1 Jan')))
const one=project(rows,first,last,'',[])
assert.equal(one.added.length,3)
assert.equal(project(rows,first,last,'',one.added).duplicates,3)
assert.equal(project(rows,'2027-01-04','2027-01-17','2027-01-11',[]).added.length,5)
assert.throws(()=>project(rows,first,'2027-02-31','',[]))
assert.throws(()=>project(rows,first,last,'2027-04-03',[]))
const mismatch=project(rows,first,last,'',[{...rows[0],section:'P5'}])
assert.equal(mismatch.wrongBatch,1);assert.equal(mismatch.added.length,2)
assert.equal(project(rows,first,last,'',[{...rows[0],code:'ABC1234'}]).conflicts,1)
assert.equal(project(rows,first,last,'',[{...rows[0],section:'P04'}]).duplicates,1)
await assert.rejects(readERP({size:6*1024*1024}))
if(process.argv[2]){
 const lib=await import('pdfjs-dist/legacy/build/pdf.mjs')
 const parsed=await readERP(new Blob([readFileSync(process.argv[2])]),lib)
 const a=project(parsed.rows,parsed.first,parsed.last,'',[])
 assert.equal(a.added.length,parsed.rows.length)
 assert.equal(project(parsed.rows,parsed.first,parsed.last,'',a.added).added.length,0)
 console.log('Local PDF',a.added.length,'meetings',parsed.duplicates,'duplicates',parsed.skipped,'skipped')
}
console.log('ERP parser and import checks passed')
