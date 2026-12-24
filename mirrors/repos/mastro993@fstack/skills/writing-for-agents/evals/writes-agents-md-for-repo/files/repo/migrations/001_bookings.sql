create table bookings (
  id bigserial primary key,
  berth text not null,
  arrives_at timestamptz not null,
  departs_at timestamptz not null
);
