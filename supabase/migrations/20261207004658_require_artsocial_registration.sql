-- Every newly created auth identity must have a pending username issued by
-- the application. Existing users and their sessions are unaffected.
create table artsocial_internal.pending_accounts (
  username text primary key check (username ~ '^[a-z][a-z0-9_]{2,29}$'),
  login_alias text not null unique,
  expires_at timestamptz not null
);
create function public.reserve_artist_registration(handle text) returns text
language plpgsql security definer set search_path = '' as $$
declare candidate text := pg_catalog.gen_random_uuid()::text || '@artists.artsocial.invalid';
begin
  if handle is null or handle !~ '^[a-z][a-z0-9_]{2,29}$' then return null; end if;
  delete from artsocial_internal.pending_accounts where expires_at <= statement_timestamp();
  if exists(select 1 from artsocial_internal.handles where username = handle) then return null; end if;
  insert into artsocial_internal.pending_accounts(username,login_alias,expires_at)
    values (handle, candidate, statement_timestamp() + interval '5 minutes')
    on conflict (username) do nothing;
  if not found then return null; end if;
  return candidate;
end $$;
revoke all on function public.reserve_artist_registration(text) from public, anon, authenticated;
grant execute on function public.reserve_artist_registration(text) to service_role;

create function artsocial_internal.require_registration() returns trigger
language plpgsql security definer set search_path = '' as $$
declare handle text;
begin
  delete from artsocial_internal.pending_accounts
    where login_alias = new.email and expires_at > statement_timestamp()
    returning username into handle;
  if not found then
    raise exception 'Use the ArtSocial registration form.' using errcode = '42501';
  end if;
  new.raw_app_meta_data := coalesce(new.raw_app_meta_data, '{}'::jsonb)
    || jsonb_build_object('artsocial_handle', handle);
  return new;
end $$;
revoke all on function artsocial_internal.require_registration() from public, anon, authenticated;
create trigger artsocial_require_registration before insert on auth.users
for each row execute function artsocial_internal.require_registration();
