begin;

create schema if not exists samarpana;
revoke all on schema samarpana from public, anon, authenticated;

create table if not exists samarpana.categories (
    id text primary key,
    "order" integer not null,
    title text not null,
    malayalam text not null default '',
    kannada text not null default '',
    count text not null default '',
    icon text not null default '',
    tag text not null default '',
    image text not null default '',
    blurb text not null default ''
);

create table if not exists samarpana.vendors (
    id text primary key,
    name text not null,
    tagline text not null default '',
    categories text[] not null default '{}',
    district text not null default '',
    pincode text not null default '',
    rating double precision not null default 0,
    reviews_count integer not null default 0,
    years integer not null default 0,
    response_time text not null default '',
    featured boolean not null default false,
    verified boolean not null default false,
    image text not null default '',
    gallery text[] not null default '{}',
    about text not null default '',
    starting_price double precision not null default 0,
    packages jsonb not null default '[]',
    reviews jsonb not null default '[]'
);

create table if not exists samarpana.users (
    user_id text primary key,
    email text not null unique,
    name text not null,
    role text not null check (role in ('family', 'vendor', 'admin')),
    vendor_id text references samarpana.vendors (id),
    picture text,
    password_hash text,
    session_version integer not null default 0,
    created_at timestamptz not null default now()
);

create table if not exists samarpana.password_resets (
    user_id text primary key references samarpana.users (user_id) on delete cascade,
    token_digest text not null unique,
    requested_at timestamptz not null,
    expires_at timestamptz not null
);

create table if not exists samarpana.user_sessions (
    session_token text primary key,
    user_id text not null references samarpana.users (user_id) on delete cascade,
    expires_at timestamptz not null,
    created_at timestamptz not null default now()
);

create table if not exists samarpana.login_attempts (
    identifier text primary key,
    count integer not null default 0,
    locked_until timestamptz,
    updated_at timestamptz not null default now()
);

create table if not exists samarpana.favorites (
    user_id text primary key references samarpana.users (user_id) on delete cascade,
    vendor_ids text[] not null default '{}',
    updated_at timestamptz not null default now()
);

create table if not exists samarpana.baskets (
    user_id text primary key references samarpana.users (user_id) on delete cascade,
    items jsonb not null default '[]',
    updated_at timestamptz not null default now()
);

create table if not exists samarpana.availability (
    vendor_id text primary key,
    blocked_dates text[] not null default '{}',
    updated_at timestamptz not null default now()
);

create table if not exists samarpana.enquiries (
    id text primary key,
    name text not null,
    phone text not null,
    email text,
    event_date text,
    district text,
    notes text,
    items jsonb not null default '[]',
    status text not null,
    created_at timestamptz not null default now()
);

alter table samarpana.enquiries add column if not exists customer_id text;
create index if not exists enquiries_customer_created_idx
    on samarpana.enquiries (customer_id, created_at desc) where customer_id is not null;

create table if not exists samarpana.vendor_leads (
    id text primary key,
    business_name text not null,
    owner_name text not null,
    phone text not null,
    email text,
    categories text[] not null default '{}',
    district text,
    message text,
    status text not null,
    vendor_id text references samarpana.vendors (id),
    approved_at timestamptz,
    created_at timestamptz not null default now()
);

create table if not exists samarpana.notification_logs (
    id bigint generated always as identity primary key,
    type text not null,
    ref text not null,
    email_ok boolean not null default false,
    email_id text,
    wa_ok boolean not null default false,
    wa_status text,
    created_at timestamptz not null default now()
);

alter table samarpana.users add column if not exists google_subject text;
create unique index if not exists users_google_subject_idx on samarpana.users (google_subject);
create index if not exists vendors_categories_idx on samarpana.vendors using gin (categories);
create index if not exists sessions_expiry_idx on samarpana.user_sessions (expires_at);
create index if not exists enquiries_created_idx on samarpana.enquiries (created_at desc);
create index if not exists enquiries_items_idx on samarpana.enquiries using gin (items jsonb_path_ops);
create index if not exists vendor_leads_created_idx on samarpana.vendor_leads (created_at desc);

commit;
