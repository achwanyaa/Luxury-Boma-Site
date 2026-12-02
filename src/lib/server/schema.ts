// The database tables. Safe to run more than once.
// Prices are data, not code: they live in the "rates" table and are never committed.
export const schema = `

create table if not exists leads (
  id serial primary key,
  ref text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  status text not null default 'new',
  source text not null default 'website',
  name text not null default '',
  company text not null default '',
  phone text not null default '',
  property_type text not null default '',
  size_band text not null default '',
  size_text text not null default '',
  location text not null default '',
  wants jsonb not null default '[]'::jsonb,
  shoot_date date,
  notes text not null default '',
  package text not null default '',
  needs_you boolean not null default false,
  needs_reason text not null default '',
  last_inbound_at timestamptz,
  last_outbound_at timestamptz,
  next_follow_up_at timestamptz,
  follow_ups integer not null default 0,
  booked_for date,
  calendar_event_id text not null default '',
  lost_reason text not null default ''
);
create index if not exists leads_phone_idx on leads (phone);
create index if not exists leads_status_idx on leads (status);

create table if not exists messages (
  id serial primary key,
  lead_id integer not null references leads(id) on delete cascade,
  created_at timestamptz not null default now(),
  direction text not null,
  kind text not null default 'text',
  body text not null default '',
  link text not null default '',
  wa_id text unique,
  status text not null default 'sent'
);
create index if not exists messages_lead_idx on messages (lead_id);

create table if not exists events (
  id serial primary key,
  lead_id integer not null references leads(id) on delete cascade,
  created_at timestamptz not null default now(),
  text text not null
);
create index if not exists events_lead_idx on events (lead_id);

create table if not exists quotes (
  id serial primary key,
  lead_id integer not null references leads(id) on delete cascade,
  created_at timestamptz not null default now(),
  number text not null unique,
  token text not null unique,
  package text not null,
  size_band text not null,
  amount integer not null,
  upsell_package text not null default '',
  upsell_amount integer not null default 0,
  valid_until date not null,
  snapshot jsonb not null default '{}'::jsonb,
  sent_at timestamptz
);
create index if not exists quotes_lead_idx on quotes (lead_id);

create table if not exists rates (
  size_band text not null,
  package text not null,
  amount integer not null,
  primary key (size_band, package)
);

create table if not exists settings (
  key text primary key,
  value jsonb not null
);

create table if not exists rate_hits (
  bucket text not null,
  at timestamptz not null default now()
);
create index if not exists rate_hits_idx on rate_hits (bucket, at);

create table if not exists prospects (
  id serial primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  status text not null default 'new',
  kind text not null default 'agency',
  name text not null default '',
  company text not null default '',
  phone text not null default '',
  email text not null default '',
  website text not null default '',
  area text not null default '',
  notes text not null default '',
  source text not null default 'manual',
  place_id text unique,
  message text not null default '',
  contacted_at timestamptz,
  contacts integer not null default 0,
  follow_up_at timestamptz,
  lead_id integer
);
create index if not exists prospects_status_idx on prospects (status);
create index if not exists prospects_phone_idx on prospects (phone);
`;
