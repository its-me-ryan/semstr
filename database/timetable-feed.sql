-- Apply once after feed.sql. Keep all earlier tickets limited to deadlines.
-- A change of scope always issues a fresh ticket. Desk records are untouched.
alter table semstr_private.subscriptions add column include_schedule boolean not null default false;

create or replace function public.semstr_subscription(operation text) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare me uuid := semstr_private.student(); secret text;
 full_feed boolean := operation in ('create_schedule','rotate_schedule');
begin
 if operation='status' then
  return coalesce((select jsonb_build_object('active',true,'schedule',include_schedule)
   from semstr_private.subscriptions where owner=me),'{"active":false}'::jsonb);
 elsif operation='revoke' then
  delete from semstr_private.subscriptions where owner=me;
  return '{"active":false}'::jsonb;
 elsif operation in ('create','rotate','create_schedule','rotate_schedule') then
  secret:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');
  if operation in ('create','create_schedule') then
   insert into semstr_private.subscriptions(owner,digest,include_schedule) values(me,sha256(convert_to(secret,'UTF8')),full_feed);
  else
   update semstr_private.subscriptions set digest=sha256(convert_to(secret,'UTF8')),include_schedule=full_feed where owner=me;
   if not found then raise exception 'Open calendar settings again'; end if;
  end if;
  return jsonb_build_object('active',true,'schedule',full_feed,'secret',secret);
 end if;
 raise exception 'Invalid subscription action';
end $$;
revoke all on function public.semstr_subscription(text) from public,anon,authenticated;
grant execute on function public.semstr_subscription(text) to authenticated;

-- Return only confirmed timetable fields. Never expand the bundled sample schedule.
create or replace function semstr_feeds.events(ticket text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare payload jsonb;
begin
 if ticket is null or ticket !~ '^[0-9a-f]{64}$' then return null; end if;
 select jsonb_build_object('revision',d.revision,'updated',d.saved_at,'events',
  coalesce((select jsonb_agg(jsonb_build_object(
    'course',left(t->>'course',15),'title',left(t->>'title',90),'due',t->>'due',
    'uid',encode(sha256(convert_to(jsonb_build_array(d.owner,
        case when t->>'calendarId' ~ '^[a-f0-9-]{36}$' then t->>'calendarId' else null end,
        case when (t->>'calendarId' ~ '^[a-f0-9-]{36}$') is not true
          then jsonb_build_array(t->>'course',t->>'title',t->>'due') end
      )::text,'UTF8')),'hex')))
   from jsonb_array_elements(d.body->'tasks') as x(t)
   where coalesce(t->>'done','false')='false' and jsonb_typeof(t->'title')='string'
     and jsonb_typeof(t->'course')='string' and t->>'due' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}$'
     and (t->>'eventType' in ('Quiz','Exam','Assignment')
       or (f.include_schedule and t->>'eventType'='Academic date')
       or (not (t ? 'eventType') and (t->>'kind'='Assignment' or
       t->>'title' ~* '^(?:[a-z]{2,6}[0-9]{3,5}[ :·-]+)?(quiz|exam(ination)?|mid[ -]?(term|sem(ester)?)|end[ -]?sem(ester)?|final exam|retest|class test|makeup test)\M')))), '[]'::jsonb))
 || case when f.include_schedule then jsonb_build_object('classes',
  coalesce((select jsonb_agg(jsonb_build_object(
    'course',c->>'code','title',left(d.body->'courses'->>(c->>'code'),100),
    'section',left(c->>'section',64),'room',left(c->>'room',80),
    'due',(c->>'date')||'T'||(c->>'start'),'end',(c->>'date')||'T'||(c->>'end'),
    'uid',encode(sha256(convert_to(jsonb_build_array(d.owner,'class',c->>'id')::text,'UTF8')),'hex')))
   from jsonb_array_elements(case when jsonb_typeof(d.body->'manual')='array'
     then d.body->'manual' else '[]'::jsonb end) as rows(c)
   where jsonb_typeof(c->'id')='string' and length(c->>'id') between 1 and 199
    and c->>'code' ~ '^[A-Z0-9][A-Z0-9 ]{0,14}$'
    and jsonb_typeof(c->'section')='string' and jsonb_typeof(c->'room')='string'
    and c->>'type' in ('Lecture','Tutorial','Practical')
    and c->>'date' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
    and c->>'start' ~ '^[0-9]{2}:[0-9]{2}$' and c->>'end' ~ '^[0-9]{2}:[0-9]{2}$'
    and c->>'start' < c->>'end'
    and (d.body->'marks'->>(c->>'id')) is distinct from 'Cancelled'
   ),'[]'::jsonb)) else '{}'::jsonb end
 into payload from semstr_private.subscriptions f
 join semstr_private.desks d on d.owner=f.owner
 where f.digest=sha256(convert_to(ticket,'UTF8'))
 and exists (select 1 from auth.users u join auth.identities i on i.user_id=u.id
   where u.id=f.owner and u.email_confirmed_at is not null
    and lower(i.identity_data->>'email')=lower(u.email)
    and semstr_private.workspace_identity(i.provider,i.provider_id,i.identity_data));
 return payload;
end $$;
revoke all on function semstr_feeds.events(text) from public,anon,authenticated;
grant execute on function semstr_feeds.events(text) to anon;
