create table public.artist_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 140),
  bio text not null default '' check (char_length(bio) <= 3000),
  avatar text check (avatar ~ '^/media/[a-f0-9]{64}\.(jpg|webp|png)$'),
  website text check (website ~* '^https?://' and char_length(website) <= 2000),
  cv text check (cv ~* '^https?://' and char_length(cv) <= 2000),
  email text check (char_length(email) <= 254),
  socials text[] not null default '{}' check (cardinality(socials) <= 4 and array_to_string(socials,' ') !~* '(^| )(?!https?://)[^ ]')
);
create table public.artist_follows (
  follower uuid not null references public.artist_profiles(id) on delete cascade,
  following uuid not null references public.artist_profiles(id) on delete cascade,
  primary key (follower, following),
  check (follower <> following)
);
create index artist_follows_following on public.artist_follows(following);
create table public.artist_messages (
  id bigint generated always as identity primary key,
  sender uuid not null references public.artist_profiles(id) on delete cascade,
  recipient uuid not null references public.artist_profiles(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 4000),
  sent_at timestamptz not null default now(),
  check (sender <> recipient)
);
create index artist_messages_sender on public.artist_messages(sender, recipient, id desc);
create index artist_messages_recipient on public.artist_messages(recipient, sender, id desc);
create table public.artist_drafts (
  owner uuid not null references public.artist_profiles(id) on delete cascade,
  id text not null check (id ~ '^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$'),
  document jsonb not null check (jsonb_typeof(document) = 'object' and document ? 'id' and document ->> 'id' = id and octet_length(document::text) <= 2097152),
  updated_at timestamptz not null,
  primary key (owner, id)
);
alter table public.artist_profiles enable row level security;
alter table public.artist_follows enable row level security;
alter table public.artist_messages enable row level security;
alter table public.artist_drafts enable row level security;
revoke all on public.artist_profiles, public.artist_follows, public.artist_messages, public.artist_drafts from public, anon, authenticated;
grant select on public.artist_profiles, public.artist_follows to authenticated;
grant update(name,bio,avatar,website,cv,email,socials) on public.artist_profiles to authenticated;
grant insert (follower,following), delete on public.artist_follows to authenticated;
grant select, insert(sender,recipient,body) on public.artist_messages to authenticated;
grant select, insert, update on public.artist_drafts to authenticated;
create policy "Members can find artists" on public.artist_profiles for select to authenticated using (true);
create policy "Artists edit their profile" on public.artist_profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "Members can see follows" on public.artist_follows for select to authenticated using (true);
create policy "Members can follow" on public.artist_follows for insert to authenticated with check ((select auth.uid()) = follower);
create policy "Members can unfollow" on public.artist_follows for delete to authenticated using ((select auth.uid()) = follower);
create policy "Participants can read messages" on public.artist_messages for select to authenticated using ((select auth.uid()) in (sender, recipient));
create policy "Members can send messages" on public.artist_messages for insert to authenticated with check ((select auth.uid()) = sender);
create policy "Artists keep private drafts" on public.artist_drafts to authenticated using ((select auth.uid()) = owner) with check ((select auth.uid()) = owner);

-- Auth creates the profile before any authenticated request can find the artist.
-- The login email is never copied into the optional public contact field.
create schema if not exists artsocial_internal;
revoke all on schema artsocial_internal from public, anon, authenticated;
create table artsocial_internal.handles (
  username text primary key check (username ~ '^[a-z][a-z0-9_]{2,29}$'),
  account_id uuid not null unique references auth.users(id) on delete cascade,
  login_alias text not null unique check (login_alias ~ '^[a-f0-9-]{36}@artists[.]artsocial[.]invalid$')
);
-- Only an opaque login identifier is returned, never an Auth account email.
create function public.artist_login_alias(handle text) returns text
language sql stable security definer set search_path = '' as $$
  select login_alias from artsocial_internal.handles where username = lower(trim(handle))
$$;
revoke all on function public.artist_login_alias(text) from public;
grant execute on function public.artist_login_alias(text) to anon, authenticated, service_role;
create function artsocial_internal.new_artist() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.artist_profiles (id, name)
  values (new.id, coalesce(nullif(left(trim(new.raw_user_meta_data->>'name'),140),''), 'Artist'));
  if new.raw_app_meta_data ? 'artsocial_handle' then
    insert into artsocial_internal.handles(username,account_id,login_alias)
    values (new.raw_app_meta_data->>'artsocial_handle',new.id,new.email);
  end if;
  return new;
end $$;
revoke all on function artsocial_internal.new_artist() from public, anon, authenticated;
create trigger artsocial_new_artist after insert on auth.users
for each row execute function artsocial_internal.new_artist();
insert into public.artist_profiles(id,name)
select id, coalesce(nullif(left(trim(raw_user_meta_data->>'name'),140),''), 'Artist') from auth.users
on conflict (id) do nothing;

create function artsocial_internal.keep_latest_draft() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.updated_at < old.updated_at then return old; end if;
  return new;
end $$;
create trigger artsocial_latest_draft before update on public.artist_drafts
for each row execute function artsocial_internal.keep_latest_draft();

create function public.artist_inbox() returns table (
  peer uuid, name text, avatar text, body text, sent_at timestamptz
) language sql stable security invoker set search_path = '' as $$
  select p.id, p.name, p.avatar, m.body, m.sent_at
  from (
    select distinct on (peer_id) peer_id, body, sent_at, id
    from (
      select case when sender = (select auth.uid()) then recipient else sender end as peer_id,
        body, sent_at, id from public.artist_messages
      where (select auth.uid()) in (sender, recipient)
    ) visible order by peer_id, id desc
  ) m join public.artist_profiles p on p.id = m.peer_id order by m.id desc
$$;
revoke all on function public.artist_inbox() from public, anon;
grant execute on function public.artist_inbox() to authenticated;

-- Service-only registration throttle. Per-minute global cap also protects the
-- endpoint when the gateway does not provide a stable network address.
create table artsocial_internal.registrations (
  bucket text primary key,
  window_start timestamptz not null,
  attempts integer not null
);
create function public.allow_artist_registration(network_hash text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare t timestamptz := statement_timestamp(); used integer;
begin
  if network_hash !~ '^[a-f0-9]{64}$' then return false; end if;
  insert into artsocial_internal.registrations as r values ('global', t, 1)
    on conflict (bucket) do update set attempts = case when r.window_start < t - interval '1 minute' then 1 else r.attempts + 1 end,
      window_start = case when r.window_start < t - interval '1 minute' then t else r.window_start end returning attempts into used;
  if used > 90 then return false; end if;
  delete from artsocial_internal.registrations where window_start < t - interval '1 day';
  insert into artsocial_internal.registrations as r values (network_hash, t, 1)
    on conflict (bucket) do update set attempts = case when r.window_start < t - interval '10 minutes' then 1 else r.attempts + 1 end,
      window_start = case when r.window_start < t - interval '10 minutes' then t else r.window_start end returning attempts into used;
  return used <= 15;
end $$;
revoke all on function public.allow_artist_registration(text) from public, anon, authenticated;
grant execute on function public.allow_artist_registration(text) to service_role;
