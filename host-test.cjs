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
 const schema=fs.readFileSync('semstr.sql','utf8')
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
 console.log('Local Postgres passed: two isolated students, signed-out and non-SNU denial, provider and verification checks, invalid data and stale writes.')
 }finally{await db.close()}
}
test().catch(e=>{console.error(e.message);process.exitCode=1})
