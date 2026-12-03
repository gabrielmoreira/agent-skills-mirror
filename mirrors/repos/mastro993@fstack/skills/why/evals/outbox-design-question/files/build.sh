#!/usr/bin/env bash
# placeOrder first mailed inside the transaction (emails for rolled-back orders, #26 -> PR #27 moved it
# after the commit), then lost emails on restarts (#29 -> PR #31 added the outbox). PR #34 split the
# file, so blame points there.
source ./lib.sh
start_repo main
put package.json <<'EOF'
{
  "name": "shop",
  "private": true,
  "type": "module"
}
EOF
put src/orders.js <<'EOF'
import { mailer } from './mailer.js';

export async function placeOrder(db, order) {
  await db.transaction(async (tx) => {
    await tx.insert('orders', order);
    await mailer.send(order.email, 'order-confirmation', { orderId: order.id });
    await tx.insert('payments', { orderId: order.id, amount: order.total });
  });
}
EOF
put src/mailer.js <<'EOF'
export const mailer = {
  async send(to, template, data) {
    const res = await fetch('https://mail.example/send', {
      method: 'POST',
      body: JSON.stringify({ to, template, data }),
    });
    if (!res.ok) throw new Error(`mailer: ${res.status}`);
  },
};
EOF
commit "Send order confirmation email"
git push -q -u origin main

put src/orders.js <<'EOF'
import { mailer } from './mailer.js';

export async function placeOrder(db, order) {
  await db.transaction(async (tx) => {
    await tx.insert('orders', order);
    await tx.insert('payments', { orderId: order.id, amount: order.total });
  });
  await mailer.send(order.email, 'order-confirmation', { orderId: order.id });
}
EOF
commit "Send the confirmation email after the order commits (#27)" 27

put src/orders.js <<'EOF'
import { mailer } from './mailer.js';

export async function placeOrder(db, order) {
  await db.transaction(async (tx) => {
    await tx.insert('orders', order);
    await tx.insert('payments', { orderId: order.id, amount: order.total });
    await tx.insert('outbox', { template: 'order-confirmation', to: order.email, data: { orderId: order.id } });
  });
}

export async function drainOutbox(db) {
  for (const row of await db.select('outbox', { sentAt: null })) {
    try {
      await mailer.send(row.to, row.template, row.data);
      await db.update('outbox', row.id, { sentAt: new Date() });
    } catch {
      // left unsent; the next drain picks it up
    }
  }
}
EOF
put migrations/004_outbox.sql <<'EOF'
CREATE TABLE outbox (
  id SERIAL PRIMARY KEY,
  template TEXT NOT NULL,
  "to" TEXT NOT NULL,
  data JSONB NOT NULL,
  sent_at TIMESTAMPTZ
);
EOF
commit "Queue confirmation emails through an outbox table (#31)" 31

mkdir -p src/orders src/outbox
put src/orders/place-order.js <<'EOF'
export async function placeOrder(db, order) {
  await db.transaction(async (tx) => {
    await tx.insert('orders', order);
    await tx.insert('payments', { orderId: order.id, amount: order.total });
    await tx.insert('outbox', {
      template: 'order-confirmation',
      to: order.email,
      data: { orderId: order.id },
    });
  });
}
EOF
put src/outbox/drain.js <<'EOF'
import { mailer } from '../mailer.js';

export async function drainOutbox(db) {
  for (const row of await db.select('outbox', { sentAt: null })) {
    try {
      await mailer.send(row.to, row.template, row.data);
      await db.update('outbox', row.id, { sentAt: new Date() });
    } catch {
      // left unsent; the next drain picks it up
    }
  }
}
EOF
git rm -q src/orders.js
commit "Split orders.js into orders/ and outbox/ modules (#34)" 34
git push -q origin main
