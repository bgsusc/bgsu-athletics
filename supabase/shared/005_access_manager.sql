-- Access Manager: coaches request access themselves; administrators grant sports from the
-- portal's Access Manager page instead of the SQL Editor. Shared project ("BGSU Hockey
-- Dashboard"). Apply after 001–004. Adds new objects only; existing tables, policies and
-- functions (private.sport_access, has_sport_access, my_sports, grant_sport, revoke_sport)
-- are unchanged and keep working.
--
-- Security model
--   * private.* is not exposed by the API; RLS is on with no policies, so tables are only
--     reachable through the SECURITY DEFINER functions below.
--   * Every admin_* function checks private.is_admin() FIRST and raises 42501 otherwise.
--   * A signed-in user can only read their own access (my_access) and file their own
--     request (request_access). New logins have NO sport until an administrator grants one.
--   * Every change is written to private.access_log.

-- ── Sports a grant may name (keep in sync with private.sport_access_sport_check) ──
create or replace function private.sport_ids() returns text[]
language sql immutable set search_path = '' as $$
  select array['hockey','volleyball','baseball','mens_basketball','mens_cross_country','football',
               'mens_golf','mens_soccer','womens_basketball','womens_cross_country','womens_golf',
               'gymnastics','womens_soccer','softball','swimming_diving','womens_tennis','womens_track_field']
$$;

-- ── Administrators (who may manage access) ──
create table if not exists private.admins (
  user_id  uuid primary key references auth.users(id) on delete cascade,
  added_at timestamptz not null default now()
);
alter table private.admins enable row level security;

-- ── Access requests filed by coaches after signing up ──
create table if not exists private.access_requests (
  user_id          uuid primary key references auth.users(id) on delete cascade,
  full_name        text not null check (char_length(full_name) between 2 and 80),
  requested_sports text[] not null default '{}',
  note             text check (note is null or char_length(note) <= 300),
  dismissed        boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
alter table private.access_requests enable row level security;

-- ── Audit trail of every access change ──
create table if not exists private.access_log (
  id           bigint generated always as identity primary key,
  at           timestamptz not null default now(),
  actor        uuid,
  actor_email  text,
  target       uuid,
  target_email text,
  action       text not null,
  detail       jsonb
);
alter table private.access_log enable row level security;

create or replace function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.admins where user_id = auth.uid())
$$;

create or replace function private.log_access(p_target uuid, p_action text, p_detail jsonb)
returns void language sql security definer set search_path = '' as $$
  insert into private.access_log (actor, actor_email, target, target_email, action, detail)
  values (auth.uid(), (select email from auth.users where id = auth.uid()),
          p_target, (select email from auth.users where id = p_target), p_action, p_detail)
$$;

create or replace function private.check_sports(p_sports text[]) returns text[]
language plpgsql immutable set search_path = '' as $$
declare bad text[];
begin
  select array_agg(s) into bad from unnest(coalesce(p_sports,'{}')) s where s <> all (private.sport_ids());
  if bad is not null then raise exception 'Unknown sport(s): %', array_to_string(bad, ', ') using errcode = '22023'; end if;
  return (select coalesce(array_agg(distinct s order by s), '{}') from unnest(coalesce(p_sports,'{}')) s);
end $$;

-- ── Signed-in user: what can I see? ──
create or replace function public.my_access() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'email',    (select email from auth.users where id = auth.uid()),
    'sports',   (select coalesce(jsonb_agg(sport order by sport), '[]') from private.sport_access where user_id = auth.uid()),
    'is_admin', private.is_admin(),
    'request',  (select jsonb_build_object('full_name', full_name, 'requested_sports', requested_sports,
                   'note', note, 'dismissed', dismissed, 'updated_at', updated_at)
                 from private.access_requests where user_id = auth.uid()))
  where auth.uid() is not null
$$;

-- ── Signed-in user: request access (their own row only) ──
create or replace function public.request_access(p_full_name text, p_sports text[], p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare sports text[];
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  sports := private.check_sports(p_sports);
  insert into private.access_requests (user_id, full_name, requested_sports, note)
  values (auth.uid(), trim(p_full_name), sports, nullif(trim(coalesce(p_note,'')), ''))
  on conflict (user_id) do update set full_name = excluded.full_name, requested_sports = excluded.requested_sports,
    note = excluded.note, dismissed = false, updated_at = now();
  perform private.log_access(auth.uid(), 'request', jsonb_build_object('sports', sports));
end $$;

-- ── Administrators only ──
create or replace function public.admin_list_coaches()
returns table (user_id uuid, email text, full_name text, created_at timestamptz, last_sign_in_at timestamptz,
               email_confirmed boolean, sports text[], requested_sports text[], note text,
               request_dismissed boolean, request_at timestamptz, is_admin boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Administrators only' using errcode = '42501'; end if;
  return query
    select u.id, u.email::text, r.full_name, u.created_at, u.last_sign_in_at, (u.email_confirmed_at is not null),
           coalesce((select array_agg(sa.sport order by sa.sport) from private.sport_access sa where sa.user_id = u.id), '{}'),
           coalesce(r.requested_sports, '{}'), r.note, coalesce(r.dismissed, false), r.updated_at,
           exists (select 1 from private.admins a where a.user_id = u.id)
    from auth.users u left join private.access_requests r on r.user_id = u.id
    order by u.email;
end $$;

create or replace function public.admin_set_sports(p_user_id uuid, p_sports text[])
returns text[] language plpgsql security definer set search_path = '' as $$
declare wanted text[]; before text[];
begin
  if not private.is_admin() then raise exception 'Administrators only' using errcode = '42501'; end if;
  if not exists (select 1 from auth.users where id = p_user_id) then raise exception 'No such login' using errcode = '22023'; end if;
  wanted := private.check_sports(p_sports);
  select coalesce(array_agg(sport order by sport), '{}') into before from private.sport_access where user_id = p_user_id;
  delete from private.sport_access where user_id = p_user_id and sport <> all (wanted);
  insert into private.sport_access (user_id, sport) select p_user_id, s from unnest(wanted) s on conflict do nothing;
  update private.access_requests set dismissed = true, updated_at = now() where user_id = p_user_id;
  perform private.log_access(p_user_id, 'set_sports', jsonb_build_object('before', before, 'after', wanted));
  return wanted;
end $$;

create or replace function public.admin_dismiss_request(p_user_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Administrators only' using errcode = '42501'; end if;
  update private.access_requests set dismissed = true, updated_at = now() where user_id = p_user_id;
  perform private.log_access(p_user_id, 'dismiss_request', null);
end $$;

create or replace function public.admin_set_admin(p_user_id uuid, p_is_admin boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Administrators only' using errcode = '42501'; end if;
  if p_is_admin then
    insert into private.admins (user_id) values (p_user_id) on conflict do nothing;
  else
    if (select count(*) from private.admins) <= 1 and exists (select 1 from private.admins where user_id = p_user_id) then
      raise exception 'There must always be at least one administrator' using errcode = '22023';
    end if;
    delete from private.admins where user_id = p_user_id;
  end if;
  perform private.log_access(p_user_id, case when p_is_admin then 'make_admin' else 'remove_admin' end, null);
end $$;

create or replace function public.admin_access_log(p_limit integer default 100)
returns table (at timestamptz, actor_email text, target_email text, action text, detail jsonb)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Administrators only' using errcode = '42501'; end if;
  return query select l.at, l.actor_email, l.target_email, l.action, l.detail from private.access_log l
    order by l.at desc limit least(greatest(coalesce(p_limit,100),1),500);
end $$;

-- ── Who may call what: signed-in users only (never anonymous visitors) ──
revoke all on function private.sport_ids(), private.is_admin(), private.log_access(uuid,text,jsonb),
  private.check_sports(text[]) from public, anon, authenticated;
revoke all on function public.my_access(), public.request_access(text,text[],text), public.admin_list_coaches(),
  public.admin_set_sports(uuid,text[]), public.admin_dismiss_request(uuid), public.admin_set_admin(uuid,boolean),
  public.admin_access_log(integer) from public, anon;
grant execute on function public.my_access(), public.request_access(text,text[],text), public.admin_list_coaches(),
  public.admin_set_sports(uuid,text[]), public.admin_dismiss_request(uuid), public.admin_set_admin(uuid,boolean),
  public.admin_access_log(integer) to authenticated;

-- ── First administrator: the owner's dashboard login ──
insert into private.admins (user_id)
select id from auth.users where lower(email) = 'bmorse@bgsu.edu'
on conflict do nothing;
