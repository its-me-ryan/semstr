const {PGlite}=require('@electric-sql/pglite')
const fs=require('node:fs'),assert=require('node:assert/strict')
async function test(){
 const db=new PGlite()
 try {
 await db.exec(`create role authenticated; create role anon; create schema auth;
 create table auth.users (id uuid primary key,email text,email_confirmed_at timestamptz);
 create table auth.identities(user_id uuid,provider text,identity_data jsonb);
 create function auth.uid() returns uuid language sql stable as 'select current_setting(''test.uid'',true)::uuid';`)
 for(let i=1;i<=5;i++){
  const email=i===3?'outside@snu.edu.in.example':'student'+i+'@snu.edu.in'
  await db.query('insert into auth.users values ($1,$2,now())',[id(i),email])
  await db.query('insert into auth.identities values($1,$2,$3)',[id(i),i===5?'email':'google',JSON.stringify({email,email_verified:i!==4})])
 }
 const schema=fs.readFileSync('semstr.sql','utf8')
 await db.exec(schema);await db.exec(schema)
 function id(i){return '00000000-0000-0000-0000-00000000000'+i}
 const as=async i=>db.exec(`reset role; set test.uid='${id(i)}'; set role authenticated`)
 const rpc=async(query,p=[])=>(await db.query('select public.semstr_'+query+' as result',p)).rows[0].result
 const read=()=>rpc('read()')
 const save=(v,x)=>rpc('save($1,$2)',[v,JSON.stringify({courses:{},marks:{},tasks:[x]})])
 await db.exec('set role anon'); await assert.rejects(read,/permission denied/);await assert.rejects(()=>save(0,'x'),/permission denied/)
 for(let i=3;i<=5;i++){await as(i);await assert.rejects(read,/Verified SNU/);await assert.rejects(()=>save(0,'x'),/Verified SNU/)}
 await as(1);assert.equal((await db.query('select * from semstr_private.desks')).rows.length,0)
 assert.deepEqual(await read(),{rev:0,desk:null});assert.equal((await save(0,'A')).rev,1)
 assert.equal((await save(0,'overwrite')).conflict,true)
 await as(2);assert.equal((await read()).desk,null);assert.equal((await db.query('select * from semstr_private.desks')).rows.length,0);await assert.rejects(()=>db.query('insert into semstr_private.desks values($1,$2,1,now())',[id(1),JSON.stringify({courses:{},tasks:[],marks:{}})]),/row-level security/);assert.equal((await save(1,'other')).conflict,true)
 await save(0,'B');await as(1);assert.deepEqual((await read()).desk.tasks,['A'])
 assert.equal((await save(1,'new')).rev,2);assert.equal((await save(1,'old')).conflict,true)
 assert.deepEqual((await read()).desk.tasks,['new']);await as(2);assert.deepEqual((await read()).desk.tasks,['B'])
 await assert.rejects(()=>rpc('save(1,\'{}\')'),/check constraint/)
 console.log('Local Postgres passed: two isolated students, signed-out and non-SNU denial, provider and verification checks, invalid data and stale writes.')
 }finally{await db.close()}
}
test().catch(e=>{console.error(e.message);process.exitCode=1})
