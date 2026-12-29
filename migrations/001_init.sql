create table if not exists opportunities (
  id text primary key,
  owner_key text not null,
  title text not null,
  category text not null,
  link text not null,
  deadline date,
  pay_or_cost text not null default '',
  ph_payout_method text not null default '',
  status text not null default 'not_started',
  notes text not null default '',
  source text not null,
  source_id text not null,
  summary text not null default '',
  location_text text not null default '',
  employment_text text not null default '',
  open_to_ph boolean not null default false,
  payout_ok boolean not null default false,
  zero_cost boolean not null default true,
  part_time_friendly boolean not null default false,
  ai_risk boolean not null default false,
  needs_review boolean not null default false,
  review_reasons text not null default '',
  archived boolean not null default false,
  archived_reason text not null default '',
  posted_at timestamptz,
  first_seen_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_key, source, source_id)
);

create index if not exists opportunities_owner_archived_idx
  on opportunities (owner_key, archived, deadline);

create table if not exists earnings (
  id text primary key,
  owner_key text not null,
  earned_on date not null,
  source text not null,
  amount numeric(14, 2) not null,
  currency text not null,
  platform text not null default '',
  amount_php numeric(14, 2) not null,
  fx_rate numeric(18, 8) not null,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists earnings_owner_date_idx
  on earnings (owner_key, earned_on);

create table if not exists settings (
  owner_key text primary key,
  digest_frequency text not null default 'weekly',
  digest_email text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists fetch_runs (
  id text primary key,
  owner_key text not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  added_count integer not null default 0,
  archived_count integer not null default 0,
  source_report jsonb not null default '[]'::jsonb
);

create table if not exists fx_rates (
  currency text primary key,
  php_per_unit numeric(18, 8) not null,
  as_of date not null,
  fetched_at timestamptz not null default now()
);
