begin;

alter table samarpana.users
    add column if not exists google_subject text;

create unique index if not exists users_google_subject_idx
    on samarpana.users (google_subject);

commit;
