-- GoTrue can write admin app metadata after the initial auth.users INSERT.
-- Keep one immutable username per account, enforcing uniqueness in the same
-- transaction as the trusted metadata update.
create function artsocial_internal.register_artist_handle() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.raw_app_meta_data ? 'artsocial_handle'
      and new.email ~ '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}@artists[.]artsocial[.]invalid$'
      and not exists (select 1 from artsocial_internal.handles where account_id = new.id) then
    insert into artsocial_internal.handles(username, account_id, login_alias)
      values (new.raw_app_meta_data->>'artsocial_handle', new.id, new.email);
  end if;
  return new;
end $$;
revoke all on function artsocial_internal.register_artist_handle() from public, anon, authenticated;
create trigger artsocial_artist_handle_update after update of raw_app_meta_data on auth.users
for each row execute function artsocial_internal.register_artist_handle();

insert into artsocial_internal.handles(username, account_id, login_alias)
select raw_app_meta_data->>'artsocial_handle', id, email
from auth.users
where raw_app_meta_data->>'artsocial_handle' ~ '^[a-z][a-z0-9_]{2,29}$'
  and email ~ '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}@artists[.]artsocial[.]invalid$'
order by created_at, id
on conflict do nothing;
