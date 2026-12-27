-- Dedicated Semstr project. Only a verified Google identity with its original
-- SNU address can access a desk. No access based on editable profile metadata.
begin;
create schema if not exists semstr_private;
revoke all on schema semstr_private from public, anon, authenticated;
create table if not exists semstr_private.desks (
 owner uuid primary key references auth.users(id) on delete cascade,
 body jsonb not null check (
    jsonb_typeof(body) = 'object' and body ?& array['courses','tasks','marks']
    and jsonb_typeof(body->'tasks') = 'array'
    and jsonb_typeof(body->'courses') = 'object'
    and jsonb_typeof(body->'marks') = 'object'
    and octet_length(body::text) <= 1000000
 ),
 revision bigint not null check (revision > 0),
 saved_at timestamptz not null default now()
);
alter table semstr_private.desks enable row level security;
revoke all on semstr_private.desks from public, anon, authenticated;
-- Signup is limited to the Google provider on this dedicated project.
-- Auth hooks run before the linked identity exists. This first filter uses only
-- GoTrue's provider and email. Never authorize a desk from the hook payload.
create or replace function public.semstr_before_user_created(event jsonb)
returns jsonb language sql immutable security invoker set search_path = '' as $$
 select case when event #>> '{user,app_metadata,provider}' = 'google'
     and lower(event #>> '{user,email}') ~ '^[a-z0-9._+-]+@snu[.]edu[.]in$'
   then '{}'::jsonb
   else '{"error":{"http_code":403,"message":"Use your SNU Google Workspace account to sign in."}}'::jsonb end
$$;
revoke all on function public.semstr_before_user_created(jsonb) from public, anon, authenticated;
grant execute on function public.semstr_before_user_created(jsonb) to supabase_auth_admin;
grant usage on schema semstr_private to supabase_auth_admin;

-- Supabase Auth records Google's verified ID-token claims on auth.identities.
-- Require the exact issuer, provider subject, verified email and hosted domain.
create or replace function semstr_private.workspace_identity(provider text, subject text, identity_data jsonb)
returns boolean language sql immutable security invoker set search_path = '' as $$
 select coalesce(provider='google'
  and identity_data->>'iss'='https://accounts.google.com'
  and subject<>'' and identity_data->>'sub'=subject
  and identity_data->'email_verified'='true'::jsonb
  and identity_data#>>'{custom_claims,hd}'='snu.edu.in'
  and lower(identity_data->>'email') ~ '^[a-z0-9._+-]+@snu[.]edu[.]in$',false)
$$;
revoke all on function semstr_private.workspace_identity(text,text,jsonb) from public,anon,authenticated;
grant execute on function semstr_private.workspace_identity(text,text,jsonb) to supabase_auth_admin;

-- Keep the same pre-insert filter in force even when the dashboard hook is off.
create or replace function semstr_private.check_signup() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
 if public.semstr_before_user_created(jsonb_build_object('user',
    jsonb_build_object('email',new.email,'app_metadata',new.raw_app_meta_data))) ? 'error'
 then raise exception 'SNU Google signup required' using errcode='42501'; end if;
 return new;
end $$;
revoke all on function semstr_private.check_signup() from public,anon,authenticated;
create or replace trigger semstr_signup before insert on auth.users
 for each row execute function semstr_private.check_signup();

-- On a new OAuth signup, Auth writes the identity and user in one transaction.
-- Rejecting an invalid identity rolls back the account too. On later logins,
-- student() rechecks the current provider record on every desk operation.
create or replace function semstr_private.check_identity() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
 if not semstr_private.workspace_identity(new.provider,new.provider_id,new.identity_data)
 then raise exception 'SNU Google Workspace identity required' using errcode='42501'; end if;
 return new;
end $$;
revoke all on function semstr_private.check_identity() from public,anon,authenticated;
create or replace trigger semstr_identity before insert on auth.identities
 for each row execute function semstr_private.check_identity();

create or replace function semstr_private.student() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare student_id uuid := auth.uid();
begin
 if student_id is null or not exists (
   select 1 from auth.users u join auth.identities i on i.user_id=u.id
   where u.id=student_id and u.email_confirmed_at is not null
   and lower(i.identity_data->>'email')=lower(u.email)
   and semstr_private.workspace_identity(i.provider,i.provider_id,i.identity_data)
 ) then raise exception 'Verified SNU Google account required' using errcode='42501'; end if;
 return student_id;
end $$;
revoke all on function semstr_private.student() from public, anon, authenticated;
grant execute on function semstr_private.student() to authenticated;

grant usage on schema semstr_private to authenticated;
grant execute on function semstr_private.student() to authenticated;
grant select,insert,update on semstr_private.desks to authenticated;
drop policy if exists own_desk on semstr_private.desks;
create policy own_desk on semstr_private.desks for all to authenticated
 using (owner = (select semstr_private.student()))
 with check (owner = (select semstr_private.student()));

create or replace function public.semstr_read() returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
declare student_id uuid := semstr_private.student();
begin
 return coalesce((select jsonb_build_object('rev',revision,'desk',body)
   from semstr_private.desks where owner=student_id),
   jsonb_build_object('rev',0,'desk',null));
end $$;

create or replace function public.semstr_save(expected bigint, desk jsonb) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare student_id uuid := semstr_private.student(); new_rev bigint;
begin
 if expected=0 then
   insert into semstr_private.desks(owner,body,revision) values(student_id,desk,1)
   on conflict (owner) do nothing returning revision into new_rev;
 elsif expected>0 then
   update semstr_private.desks set body=desk, revision=revision+1, saved_at=now()
    where owner=student_id and revision=expected returning revision into new_rev;
 else raise exception 'Invalid revision'; end if;
 return jsonb_build_object('rev',new_rev,'conflict',new_rev is null);
end $$;
revoke all on function public.semstr_read(), public.semstr_save(bigint,jsonb) from public,anon,authenticated;
grant execute on function public.semstr_read(), public.semstr_save(bigint,jsonb) to authenticated;
commit;
