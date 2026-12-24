-- Unified Google OAuth & Auth Profile Sync Trigger Update
-- Safely synchronizes display_name, safe HTTPS avatar URL (from Google OAuth metadata),
-- preferred_locale, and email_verified status from auth.users to public.user_profiles.
-- SECURITY: Never trusts client/OAuth metadata for roles or privileges; every new user
-- is strictly provisioned with the 'registered_citizen' role.

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  safe_name text;
  safe_locale public.content_locale;
  raw_avatar text;
  safe_avatar text;
  is_verified boolean;
begin
  safe_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(coalesce(new.email, 'Member'), '@', 1)
  );
  if char_length(safe_name) < 2 then
    safe_name := 'Member';
  end if;

  safe_locale := case
    when (new.raw_user_meta_data ->> 'preferred_locale') = 'ne' then 'ne'::public.content_locale
    else 'en'::public.content_locale
  end;

  raw_avatar := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'avatar_url'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'picture'), '')
  );
  safe_avatar := case
    when raw_avatar is not null and raw_avatar ~ '^https://' then left(raw_avatar, 500)
    else null
  end;

  is_verified := (new.email_confirmed_at is not null)
    or coalesce((new.raw_user_meta_data ->> 'email_verified')::boolean, false);

  insert into public.user_profiles (
    id,
    display_name,
    preferred_locale,
    avatar_path,
    role,
    account_status,
    email_verified
  )
  values (
    new.id,
    left(safe_name, 120),
    safe_locale,
    safe_avatar,
    'citizen',
    'active',
    is_verified
  )
  on conflict (id) do nothing;

  insert into public.role_assignments (user_id, role, reason)
  values (new.id, 'registered_citizen', 'Default role assigned on registration')
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists trg_on_auth_user_created on auth.users;
create trigger trg_on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

create or replace function public.handle_auth_user_updated()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  raw_avatar text;
  safe_avatar text;
  is_verified boolean;
begin
  raw_avatar := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'avatar_url'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'picture'), '')
  );
  safe_avatar := case
    when raw_avatar is not null and raw_avatar ~ '^https://' then left(raw_avatar, 500)
    else null
  end;

  is_verified := (new.email_confirmed_at is not null)
    or coalesce((new.raw_user_meta_data ->> 'email_verified')::boolean, false);

  update public.user_profiles
  set
    email_verified = is_verified,
    last_sign_in_at = new.last_sign_in_at,
    avatar_path = coalesce(nullif(avatar_path, ''), safe_avatar)
  where id = new.id;

  return new;
end;
$$;

drop trigger if exists trg_on_auth_user_updated on auth.users;
create trigger trg_on_auth_user_updated
after update of email_confirmed_at, last_sign_in_at, raw_user_meta_data on auth.users
for each row execute function public.handle_auth_user_updated();
