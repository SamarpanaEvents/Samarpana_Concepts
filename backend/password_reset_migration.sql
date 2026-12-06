begin;

alter table samarpana.users add column if not exists session_version integer not null default 0;

create table if not exists samarpana.password_resets (
    user_id text primary key references samarpana.users (user_id) on delete cascade,
    token_digest text not null unique,
    requested_at timestamptz not null,
    expires_at timestamptz not null
);

commit;
