-- Written by a coding agent. All tests are green.
alter table orders add column public_id uuid not null default gen_random_uuid();
alter table orders add column currency text not null default 'EUR';
create index orders_customer on orders (customer_id);
alter table orders add constraint orders_customer_fk
  foreign key (customer_id) references customers (id);
alter table customers alter column phone set not null;
alter table customers rename column name to full_name;
