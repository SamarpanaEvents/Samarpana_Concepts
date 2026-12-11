begin;
alter table samarpana.enquiries add column if not exists customer_id text;
create index if not exists enquiries_customer_created_idx
    on samarpana.enquiries (customer_id, created_at desc) where customer_id is not null;
commit;
