-- ============================================================================
-- MIGRATION: PUBLIC/AUTHENTICATED GRANTS & PERSISTENT CAMPAIGN DONATIONS
-- Safe & non-destructive additive upgrade for existing unified Supabase DBs.
-- Fixes 401/42501 permission denied errors on REST queries and adds the
-- campaign_donations table + create_campaign_donation RPC.
-- ============================================================================

create table if not exists public.campaign_donations (
  id uuid primary key default gen_random_uuid(),
  reference_id text not null unique check (char_length(trim(reference_id)) between 6 and 64),
  campaign_id uuid references public.campaigns (id) on delete set null,
  campaign_slug text not null check (char_length(trim(campaign_slug)) between 2 and 160),
  campaign_title_en text not null,
  campaign_title_ne text not null,
  category_slug text not null,
  organization_name text not null,
  amount_npr integer not null check (amount_npr between 50 and 1000000),
  supporter_note text not null default '' check (char_length(supporter_note) <= 240),
  donor_id uuid references auth.users (id) on delete set null,
  donor_locale public.content_locale not null default 'en',
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_campaign_donations_donor
  on public.campaign_donations (donor_id, created_at desc);

create index if not exists idx_campaign_donations_campaign
  on public.campaign_donations (campaign_slug, created_at desc);

alter table public.campaign_donations enable row level security;

drop policy if exists "campaign_donations_select_own_or_admin" on public.campaign_donations;
create policy "campaign_donations_select_own_or_admin"
  on public.campaign_donations for select
  using (
    donor_id = auth.uid()
    or public.has_platform_role(array['administrator', 'super_admin']::public.platform_role[])
  );

create or replace function public.create_campaign_donation(
  p_reference_id text,
  p_campaign_slug text,
  p_campaign_title_en text,
  p_campaign_title_ne text,
  p_category_slug text,
  p_organization_name text,
  p_amount_npr integer,
  p_supporter_note text default '',
  p_donor_locale public.content_locale default 'en'
)
returns table (
  id uuid,
  reference_id text,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_campaign_id uuid;
  v_clean_ref text := trim(coalesce(p_reference_id, ''));
  v_clean_slug text := trim(coalesce(p_campaign_slug, ''));
  v_clean_note text := left(trim(coalesce(p_supporter_note, '')), 240);
  v_inserted_id uuid;
  v_inserted_ref text;
  v_inserted_at timestamptz;
begin
  if char_length(v_clean_ref) < 6 then
    raise exception 'Invalid donation reference ID.';
  end if;
  if char_length(v_clean_slug) < 2 then
    raise exception 'Campaign selection is required.';
  end if;
  if p_amount_npr is null or p_amount_npr < 50 or p_amount_npr > 1000000 then
    raise exception 'Contribution amount must be between NPR 50 and NPR 1,000,000.';
  end if;

  select c.id into v_campaign_id
  from public.campaigns c
  where c.slug = v_clean_slug
  limit 1;

  insert into public.campaign_donations (
    reference_id,
    campaign_id,
    campaign_slug,
    campaign_title_en,
    campaign_title_ne,
    category_slug,
    organization_name,
    amount_npr,
    supporter_note,
    donor_id,
    donor_locale
  )
  values (
    v_clean_ref,
    v_campaign_id,
    v_clean_slug,
    left(trim(coalesce(nullif(p_campaign_title_en, ''), v_clean_slug)), 240),
    left(trim(coalesce(nullif(p_campaign_title_ne, ''), nullif(p_campaign_title_en, ''), v_clean_slug)), 240),
    left(trim(coalesce(nullif(p_category_slug, ''), 'civic-rights')), 120),
    left(trim(coalesce(nullif(p_organization_name, ''), 'Nepal Civic Awareness Platform')), 200),
    p_amount_npr,
    v_clean_note,
    auth.uid(),
    coalesce(p_donor_locale, 'en'::public.content_locale)
  )
  returning campaign_donations.id, campaign_donations.reference_id, campaign_donations.created_at
  into v_inserted_id, v_inserted_ref, v_inserted_at;

  return query select v_inserted_id, v_inserted_ref, v_inserted_at;
end;
$$;

revoke all on function public.create_campaign_donation(
  text, text, text, text, text, text, integer, text, public.content_locale
) from public;
grant execute on function public.create_campaign_donation(
  text, text, text, text, text, text, integer, text, public.content_locale
) to anon, authenticated;

-- Explicit PostgreSQL role grants required alongside RLS policies
grant usage on schema public to anon, authenticated;

grant select on
  public.awareness_categories,
  public.tags,
  public.articles,
  public.article_translations,
  public.article_categories,
  public.article_tags,
  public.educational_posters,
  public.poster_tags,
  public.discussions,
  public.discussion_comments,
  public.report_categories,
  public.campaigns,
  public.campaign_translations,
  public.campaign_resources,
  public.campaign_activities,
  public.campaign_updates,
  public.campaign_impact_records,
  public.organization_profiles,
  public.platform_settings
to anon;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
