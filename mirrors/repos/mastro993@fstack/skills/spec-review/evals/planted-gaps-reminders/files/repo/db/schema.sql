CREATE TABLE customers (
  id         SERIAL PRIMARY KEY,
  name       TEXT NOT NULL,
  email      TEXT NOT NULL
);

CREATE TABLE invoices (
  id          SERIAL PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  amount_cents INTEGER NOT NULL,
  due_date    DATE NOT NULL,
  status      TEXT NOT NULL CHECK (status IN ('open', 'paid', 'void'))
);
