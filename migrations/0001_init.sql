create table if not exists opportunities (
  id text primary key,
  owner_key text not null,
  title text not null,
  category text not null,
  link text not null,
  deadline text,
  pay_or_cost text not null default '',
  ph_payout_method text not null default '',
  status text not null default 'not_started',
  notes text not null default '',
  source text not null,
  source_id text not null,
  summary text not null default '',
  location_text text not null default '',
  employment_text text not null default '',
  open_to_ph integer not null default 0,
  payout_ok integer not null default 0,
  zero_cost integer not null default 1,
  part_time_friendly integer not null default 0,
  ai_risk integer not null default 0,
  needs_review integer not null default 0,
  review_reasons text not null default '',
  archived integer not null default 0,
  archived_reason text not null default '',
  posted_at text,
  first_seen_at text not null default (datetime('now')),
  updated_at text not null default (datetime('now')),
  unique (owner_key, source, source_id)
);

create index if not exists opportunities_owner_archived_idx
  on opportunities (owner_key, archived, deadline);

create table if not exists earnings (
  id text primary key,
  owner_key text not null,
  earned_on text not null,
  source text not null,
  amount real not null,
  currency text not null,
  platform text not null default '',
  amount_php real not null,
  fx_rate real not null,
  notes text not null default '',
  created_at text not null default (datetime('now'))
);

create index if not exists earnings_owner_date_idx
  on earnings (owner_key, earned_on);

create table if not exists settings (
  owner_key text primary key,
  digest_frequency text not null default 'weekly',
  digest_email text not null default '',
  updated_at text not null default (datetime('now'))
);

create table if not exists fetch_runs (
  id text primary key,
  owner_key text not null,
  started_at text not null default (datetime('now')),
  finished_at text,
  added_count integer not null default 0,
  archived_count integer not null default 0,
  source_report text not null default '[]'
);

create table if not exists fx_rates (
  currency text primary key,
  php_per_unit real not null,
  as_of text not null,
  fetched_at text not null default (datetime('now'))
);
