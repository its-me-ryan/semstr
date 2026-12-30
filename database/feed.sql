-- Opt-in read-only calendar. Use after semstr.sql. No existing desk data changes.
create table semstr_private.subscriptions (
 owner uuid primary key references auth.users(id) on delete cascade,
 digest bytea not null unique check (octet_length(digest)=32)
);
alter table semstr_private.subscriptions enable row level security;
revoke all on semstr_private.subscriptions from public,anon,authenticated;
grant select,insert,update,delete on semstr_private.subscriptions to authenticated;
create policy own_subscription on semstr_private.subscriptions for all to authenticated
 using (owner=(select semstr_private.student())) with check (owner=(select semstr_private.student()));

create function public.semstr_subscription(operation text) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare me uuid := semstr_private.student(); secret text;
begin
 if operation='status' then
  return jsonb_build_object('active',exists(select 1 from semstr_private.subscriptions where owner=me));
 elsif operation='revoke' then
  delete from semstr_private.subscriptions where owner=me;
  return '{"active":false}'::jsonb;
 elsif operation in ('create','rotate') then
  secret:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');
  if operation='create' then
   insert into semstr_private.subscriptions values(me,sha256(convert_to(secret,'UTF8')));
  else
   update semstr_private.subscriptions set digest=sha256(convert_to(secret,'UTF8')) where owner=me;
   if not found then raise exception 'Open calendar settings again'; end if;
  end if;
  return jsonb_build_object('active',true,'secret',secret);
 end if;
 raise exception 'Invalid subscription action';
end $$;
revoke all on function public.semstr_subscription(text) from public,anon,authenticated;
grant execute on function public.semstr_subscription(text) to authenticated;

-- Calendar services cannot present an SNU login. The capability only returns
-- the deadline fields below. Keep privileged code in a non-API schema.
create schema semstr_feeds;
revoke all on schema semstr_feeds from public,anon,authenticated;
grant usage on schema semstr_feeds to anon;
create function semstr_feeds.events(ticket text) returns jsonb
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
       or (not (t ? 'eventType') and (t->>'kind'='Assignment' or
       t->>'title' ~* '^(?:[a-z]{2,6}[0-9]{3,5}[ :·-]+)?(quiz|exam(ination)?|mid[ -]?(term|sem(ester)?)|end[ -]?sem(ester)?|final exam|retest|class test|makeup test)\M')))), '[]'::jsonb))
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
create function public.semstr_deadlines(ticket text) returns jsonb
language sql stable security invoker set search_path='' as $$
 select semstr_feeds.events(ticket)
$$;
revoke all on function public.semstr_deadlines(text) from public,anon,authenticated;
grant execute on function public.semstr_deadlines(text) to anon;
