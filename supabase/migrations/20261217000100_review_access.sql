create table if not exists public.review_entitlements (
  user_id uuid primary key references auth.users (id) on delete cascade,
  access_type text not null default 'free'
    check (access_type in ('free', 'lifetime', 'subscription')),
  free_reviews_remaining smallint not null default 1
    check (free_reviews_remaining between 0 and 1),
  subscription_status text not null default 'inactive'
    check (subscription_status in ('inactive', 'active', 'past_due', 'canceled')),
  subscription_current_period_end timestamptz,
  stripe_customer_id text unique,
  stripe_checkout_session_id text unique,
  stripe_subscription_id text unique,
  purchased_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.review_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  guest_id uuid,
  ip_hash text,
  usage_day date not null default (timezone('utc', now())::date),
  status text not null default 'reserved'
    check (status in ('reserved', 'completed', 'failed')),
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  constraint review_usage_one_actor check ((user_id is null) <> (guest_id is null))
);

create unique index if not exists review_usage_one_per_guest
  on public.review_usage (guest_id)
  where guest_id is not null and status <> 'failed';

create unique index if not exists review_usage_one_paid_per_user_day
  on public.review_usage (user_id, usage_day)
  where user_id is not null and status <> 'failed';

create index if not exists review_usage_ip_recent
  on public.review_usage (ip_hash, created_at desc)
  where ip_hash is not null and user_id is null and status <> 'failed';

alter table public.review_entitlements enable row level security;
alter table public.review_usage enable row level security;
revoke all on public.review_entitlements, public.review_usage from anon, authenticated;
grant all on public.review_entitlements, public.review_usage to service_role;

create or replace function public.create_free_review_entitlement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.review_entitlements (user_id)
  values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_review_entitlement on auth.users;
create trigger on_auth_user_created_review_entitlement
  after insert on auth.users
  for each row execute function public.create_free_review_entitlement();

insert into public.review_entitlements (user_id)
select id from auth.users
on conflict (user_id) do nothing;

create or replace function public.claim_review(
  p_user_id uuid,
  p_guest_id uuid,
  p_ip_hash text
)
returns table (allowed boolean, reason text, review_id uuid)
language plpgsql
security definer
set search_path = ''
as $$
declare
  entitlement public.review_entitlements%rowtype;
  new_review_id uuid;
begin
  if (p_user_id is null) = (p_guest_id is null) then
    return query select false, 'invalid_identity'::text, null::uuid;
    return;
  end if;

  if p_user_id is null then
    if p_ip_hash is not null then
      perform pg_advisory_xact_lock(hashtextextended(p_ip_hash, 0));
    end if;
    if p_ip_hash is not null and (
      select count(*) from public.review_usage
      where ip_hash = p_ip_hash
        and user_id is null
        and status <> 'failed'
        and created_at > now() - interval '24 hours'
    ) >= 3 then
      return query select false, 'ip_limit'::text, null::uuid;
      return;
    end if;

    insert into public.review_usage (guest_id, ip_hash)
    values (p_guest_id, p_ip_hash)
    on conflict do nothing
    returning id into new_review_id;

    if new_review_id is null then
      return query select false, 'guest_used'::text, null::uuid;
      return;
    end if;

    return query select true, 'guest_trial'::text, new_review_id;
    return;
  end if;

  select * into entitlement
  from public.review_entitlements
  where user_id = p_user_id
  for update;

  if not found then
    return query select false, 'account_unavailable'::text, null::uuid;
    return;
  end if;

  if entitlement.access_type = 'lifetime'
    or (entitlement.access_type = 'subscription'
      and entitlement.subscription_status = 'active'
      and entitlement.subscription_current_period_end > now()) then
    begin
      insert into public.review_usage (user_id, ip_hash)
      values (p_user_id, p_ip_hash)
      returning id into new_review_id;
    exception when unique_violation then
      return query select false, 'daily_limit'::text, null::uuid;
      return;
    end;
    return query select true, 'paid_daily'::text, new_review_id;
    return;
  end if;

  if entitlement.free_reviews_remaining > 0 then
    update public.review_entitlements
    set free_reviews_remaining = free_reviews_remaining - 1,
        updated_at = now()
    where user_id = p_user_id;

    insert into public.review_usage (user_id, ip_hash)
    values (p_user_id, p_ip_hash)
    returning id into new_review_id;

    return query select true, 'account_trial'::text, new_review_id;
    return;
  end if;

  return query select false, 'payment_required'::text, null::uuid;
end;
$$;

create or replace function public.complete_review(p_review_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.review_usage
  set status = 'completed', completed_at = now()
  where id = p_review_id and status = 'reserved';
  return found;
end;
$$;

create or replace function public.release_review(p_review_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  released_user_id uuid;
begin
  update public.review_usage
  set status = 'failed'
  where id = p_review_id and status = 'reserved'
  returning user_id into released_user_id;

  if not found then return false; end if;

  if released_user_id is not null then
    update public.review_entitlements
    set free_reviews_remaining = least(1, free_reviews_remaining + 1),
        updated_at = now()
    where user_id = released_user_id and access_type = 'free';
  end if;
  return true;
end;
$$;

revoke all on function public.create_free_review_entitlement() from public, anon, authenticated;
revoke all on function public.claim_review(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.complete_review(uuid) from public, anon, authenticated;
revoke all on function public.release_review(uuid) from public, anon, authenticated;
grant execute on function public.claim_review(uuid, uuid, text) to service_role;
grant execute on function public.complete_review(uuid) to service_role;
grant execute on function public.release_review(uuid) to service_role;
