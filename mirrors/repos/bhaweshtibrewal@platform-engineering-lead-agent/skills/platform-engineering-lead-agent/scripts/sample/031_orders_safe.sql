-- The same goal, first of three files. Nothing here waits for more than a moment.
set lock_timeout = '3s';
alter table orders add column public_id uuid;
alter table orders alter column public_id set default gen_random_uuid();
alter table orders add column currency text not null default 'EUR';
alter table orders add constraint orders_customer_fk
  foreign key (customer_id) references customers (id) not valid;
alter table customers add constraint customers_phone_there check (phone is not null) not valid;
alter table customers add column full_name text;
