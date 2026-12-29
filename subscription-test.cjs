
const {calendar}=require('./deadlines.cjs')
const {handler}=require('./registrar.cjs')
const assert=require('node:assert/strict')
async function test(){
 const event={title:'Quiz, 1;\\\r\nBEGIN:VALARM '+'📝'.repeat(30),uid:'f'.repeat(64),course:'ABC1001',due:'2027-03-01T01:30'}
 const fake={events:[event,event,{...event,uid:'c'.repeat(64),due:'2027-02-31T01:30'}],updated:'2026-12-29T09:30:00Z',revision:42}
 const text=calendar(fake)
 assert(text.includes('DTSTART:20270228T200000Z'))
 assert(text.includes('SEQUENCE:42'))
 assert(text.includes('Quiz\\, 1\\;'))
 assert(!text.includes('\nBEGIN:VALARM'))
 assert(text.split('\r\n').every(line=>Buffer.byteLength(line)<=75))
 assert.equal(text.split('BEGIN:VEVENT').length,2)
 assert(!calendar({...fake,events:[]}).includes('BEGIN:VEVENT'))
 let calls=0
 global.fetch=async()=>{calls++;return new Response(JSON.stringify(calls===1?fake:null))}
 const res={h:{},setHeader(k,v){this.h[k]=v},status(n){this.code=n;return this},end(s){this.body=s}}
 const read=async ticket=>handler({method:'GET',url:'/api/calendar?feed='+ticket},res)
 await read('invalid')
 assert.equal(res.code,404);assert.equal(calls,0)
 await read('1'.repeat(64))
 assert.equal(res.code,200);assert.equal(res.body,text);assert.match(res.h['Cache-Control'],/no-store/)
 assert.match(res.h['Content-Type'],/text\/calendar/)
 await read('0'.repeat(64))
 assert.equal(res.code,404);assert.equal(res.body,undefined)
 global.fetch=async()=>{throw Error('Offline')}
 await read('2'.repeat(64));assert.equal(res.code,503)
 console.log('Subscriptions passed deduplication, escaping, line folding, IST, invalid links and no-store responses.')
}
test().catch(e=>{console.error(e);process.exitCode=1})
