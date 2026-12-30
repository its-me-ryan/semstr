const {PGlite}=require('@electric-sql/pglite')
const fs=require('node:fs'),assert=require('node:assert/strict')
async function test(){
 const db=new PGlite()
 try {
 await db.exec(`create role authenticated; create role anon; create role supabase_auth_admin; create schema auth;
 create table auth.users (id uuid primary key,email text,email_confirmed_at timestamptz,raw_app_meta_data jsonb default '{"provider":"google"}');
 create table auth.identities(user_id uuid,provider text,identity_data jsonb,provider_id text);
 create function auth.uid() returns uuid language sql stable as 'select current_setting(''test.uid'',true)::uuid';`)
 for(let i=1;i<=8;i++){
  const email=i===3?'outside@snu.edu.in.example':'student'+i+'@snu.edu.in'
  await db.query('insert into auth.users values ($1,$2,now())',[id(i),email])
  await db.query('insert into auth.identities values($1,$2,$3,$4)',[id(i),i===5?'email':'google',JSON.stringify({email,email_verified:i!==4,iss:i===8?'wrong':'https://accounts.google.com',sub:id(i),custom_claims:{hd:i===6?undefined:i===7?'other.edu':'snu.edu.in'}}),id(i)])
 }
 const schema=fs.readFileSync('database/semstr.sql','utf8')
 await db.exec(schema);await db.exec(schema)
 function id(i){return '00000000-0000-0000-0000-00000000000'+i}
 const hook=async user=>(await db.query('select public.semstr_before_user_created($1) as decision',[JSON.stringify({user})])).rows[0].decision
 await db.exec('grant usage on schema auth to supabase_auth_admin; grant select,insert on auth.users,auth.identities to supabase_auth_admin;set role supabase_auth_admin')
 const ok={email:'demo@snu.edu.in',app_metadata:{provider:'google'}}
 assert.deepEqual(await hook(ok),{})
 for(const user of [{}, {...ok,email:'outside@gmail.com'}, {...ok,email:'x@snu.edu.in.example'}, {...ok,app_metadata:{provider:'email'},user_metadata:{hd:'snu.edu.in'}}])
  assert.equal((await hook(user)).error.http_code,403)
 await assert.rejects(()=>db.query('insert into auth.users values($1,$2,now())',[id(9),'outside@gmail.com']),/signup required/)
 const insertPair=async hd=>db.transaction(async tx=>{
  await tx.query('insert into auth.users values($1,$2,now())',[id(9),ok.email])
  await tx.query('insert into auth.identities values($1,$2,$3,$4)',[id(9),'google',JSON.stringify({email:ok.email,email_verified:true,iss:'https://accounts.google.com',sub:'9',custom_claims:{hd}}),'9'])
 })
 for(const hd of [undefined,'invalid.edu'])await assert.rejects(()=>insertPair(hd),/Workspace identity required/)
 await insertPair('snu.edu.in')
 await db.exec('reset role')
 const as=async i=>db.exec(`reset role; set test.uid='${id(i)}'; set role authenticated`)
 const rpc=async(query,p=[])=>(await db.query('select public.semstr_'+query+' as result',p)).rows[0].result
 const read=()=>rpc('read()')
 const save=(v,x)=>rpc('save($1,$2)',[v,JSON.stringify({courses:{},marks:{},tasks:[x]})])
 await db.exec('set role anon'); await assert.rejects(read,/permission denied/);await assert.rejects(()=>save(0,'x'),/permission denied/)
 for(let i=3;i<=8;i++){await as(i);await assert.rejects(read,/Verified SNU/);await assert.rejects(()=>save(0,'x'),/Verified SNU/)}
 await as(9);await assert.rejects(()=>hook(ok),/permission denied/);assert.equal((await read()).desk,null);await as(1);assert.equal((await db.query('select * from semstr_private.desks')).rows.length,0)
 assert.deepEqual(await read(),{rev:0,desk:null});assert.equal((await save(0,'A')).rev,1)
 assert.equal((await save(0,'overwrite')).conflict,true)
 await as(2);assert.equal((await read()).desk,null);assert.equal((await db.query('select * from semstr_private.desks')).rows.length,0);await assert.rejects(()=>db.query('insert into semstr_private.desks values($1,$2,1,now())',[id(1),JSON.stringify({courses:{},tasks:[],marks:{}})]),/row-level security/);assert.equal((await save(1,'other')).conflict,true)
 await save(0,'B');await as(1);assert.deepEqual((await read()).desk.tasks,['A'])
 assert.equal((await save(1,'new')).rev,2);assert.equal((await save(1,'old')).conflict,true)
 assert.deepEqual((await read()).desk.tasks,['new']);await as(2);assert.deepEqual((await read()).desk.tasks,['B'])
 await assert.rejects(()=>rpc('save(1,\'{}\')'),/check constraint/)

 await db.exec('reset role')
 await db.exec(fs.readFileSync('database/feed.sql','utf8'))
 const sub=op=>rpc('subscription($1)',[op])
 const feed=async token=>{await db.exec('reset role;set role anon');return rpc('deadlines($1)',[token])}
 await as(3);await assert.rejects(()=>sub('create'),/Verified SNU/)
 await as(1)
 assert.deepEqual(await sub('status'),{active:false})
 const a=(await sub('create')).secret
 assert.equal(a.length,64)
 await assert.rejects(()=>sub('create'),/duplicate/)
 const event={title:'Quiz 1',course:'MATH',kind:'Task',due:'2027-04-01T08:00',steps:'hidden',calendarId:id(1)}
 const seed=async (rev,tasks)=>rpc('save($1,$2)',[rev,JSON.stringify({courses:{},marks:{},tasks})])
 await seed(2,[event,{...event,done:true},{...event,title:'Read chapter',kind:'Task'},{...event,calendarId:id(2),title:'Module',eventType:'Exam'},{...event,title:'Notes',eventType:'Task'},{...event,title:'Submission',kind:'Assignment',calendarId:id(3)}])
 await db.exec('reset role')
 await db.exec(fs.readFileSync('database/timetable-feed.sql','utf8'))
 await as(1)
 assert.deepEqual(await sub('status'),{active:true,schedule:false})
 const first=await feed(a)
 assert.equal(first.events.length,3)
 assert.equal(JSON.stringify(first).includes('hidden'),false)
 assert.equal(await feed('0'.repeat(64)),null)
 await assert.rejects(()=>sub('status'),/permission denied/)
 await assert.rejects(()=>read(),/permission denied/)
 await as(2);assert.equal((await sub('status')).active,false)
 const b=(await sub('create')).secret
 assert.deepEqual((await feed(b)).events,[])
 await as(1);await seed(3,[{...event,due:'2027-04-02T09:00'}])
 const second=await feed(a)
 assert.equal(second.events.length,1);assert.equal(second.events[0].uid,first.events.find(x=>x.title==='Quiz 1').uid)
 await as(1);const rotated=(await sub('rotate')).secret
 assert.equal(await feed(a),null);assert.equal((await feed(rotated)).events.length,1)
 await as(1);await sub('revoke');assert.equal(await feed(rotated),null)
 assert.deepEqual((await feed(b)).events,[])
 await as(1)
 const schedule=(await sub('create_schedule')).secret
 assert.deepEqual(await sub('status'),{active:true,schedule:true})
 const row={code:'ABC1001',id:'hidden-id',date:'2027-01-16',start:'09:00',end:'10:30',room:'Hall 4',type:'Practical',section:'PRAP7',extra:'hidden'}
 const testDesk={manual:[row,{...row,id:'skip',room:'hidden'}],marks:{skip:'Cancelled','hidden-id':'Present'},courses:{ABC1001:'Signals'},grades:{ABC1001:'hidden'},tasks:[event,{...event,title:'Orientation',eventType:'Academic date',calendarId:id(5)},{...event,title:'hidden',eventType:'Task'}]}
 await rpc('save($1,$2)',[4,JSON.stringify(testDesk)])
 const full=await feed(schedule)
 assert.equal(full.classes.length,1);assert.equal(full.events.length,2)
 assert.equal(full.classes[0].title,'Signals');assert.equal(full.classes[0].room,'Hall 4')
 assert.equal(full.classes[0].end,'2027-01-16T10:30')
 assert.doesNotMatch(JSON.stringify(full),/hidden|Present|Cancelled/)
 assert.equal((await feed(b)).classes,undefined)
 await as(1);row.start='09:30'
 await rpc('save($1,$2)',[5,JSON.stringify(testDesk)])
 const edited=await feed(schedule)
 assert.equal(edited.classes[0].uid,full.classes[0].uid)
 assert.equal(edited.classes[0].due,'2027-01-16T09:30')
 await as(1);const simple=(await sub('rotate')).secret
 assert.equal(await feed(schedule),null)
 assert.equal((await feed(simple)).classes,undefined)
 assert.equal((await feed(simple)).events.length,1)
 await as(1);const enhanced=(await sub('rotate_schedule')).secret
 assert.equal(await feed(simple),null);assert.equal((await feed(enhanced)).classes.length,1)
 await as(1);await sub('revoke');assert.equal(await feed(enhanced),null)
 console.log('Calendar subscriptions passed owner isolation, narrow fields, revocation, stable UIDs and rotation.')
 console.log('Local Postgres passed: two isolated students, signed-out and non-SNU denial, provider and verification checks, invalid data and stale writes.')
 }finally{await db.close()}
}
test().catch(e=>{console.error(e.message);process.exitCode=1})
