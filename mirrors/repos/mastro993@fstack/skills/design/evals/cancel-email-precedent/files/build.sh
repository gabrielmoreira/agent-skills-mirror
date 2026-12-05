#!/usr/bin/env bash
# clinicbook: patient messages already go through one registry: a template per kind in
# src/notifications/templates.js and notify(kind, appointment) in send.js, called from
# appointments.js. A cancellation message is one more template plus a notify call in
# cancelAppointment(): the precedent settles the design, so no prototype and no ADR.
REPO=clinicbook
source ./lib.sh
start_repo main
put package.json <<'JSON'
{
  "name": "clinicbook",
  "private": true,
  "type": "module",
  "scripts": { "test": "node --test" }
}
JSON
put README.md <<'MD'
# clinicbook

Appointment booking for a physiotherapy clinic. Patients get a message when they book and a reminder
the day before.

- `src/appointments.js`: book, reschedule, and cancel appointments.
- `src/notifications/`: patient messages, one template per kind.
MD
put docs/adr/0001-one-notification-registry.md <<'MD'
# 0001: Patient messages go through one registry

Every patient message is a template in `src/notifications/templates.js`, sent with
`notify(kind, appointment)`. Adding a message means adding a template and a `notify` call; the
channel (email or SMS, from the patient's preference) is chosen in one place.
MD
put src/notifications/templates.js <<'JS'
// One template per message kind. Each returns { subject, body } for an appointment.
export const templates = {
  booked: (a) => ({
    subject: 'Your appointment is booked',
    body: `See you on ${a.date} at ${a.time} with ${a.therapist}.`,
  }),
  rescheduled: (a) => ({
    subject: 'Your appointment has moved',
    body: `Your appointment is now on ${a.date} at ${a.time}.`,
  }),
  reminder: (a) => ({
    subject: 'Reminder: appointment tomorrow',
    body: `Tomorrow at ${a.time} with ${a.therapist}.`,
  }),
};
JS
put src/notifications/send.js <<'JS'
import { templates } from './templates.js';

export const sent = [];

// Sends a patient message by email or SMS, following the patient's preference.
export function notify(kind, appointment) {
  const template = templates[kind];
  if (!template) throw new Error(`no template for ${kind}`);
  const { subject, body } = template(appointment);
  const channel = appointment.patient.prefers === 'sms' ? 'sms' : 'email';
  sent.push({ channel, to: appointment.patient[channel === 'sms' ? 'phone' : 'email'], subject, body });
}
JS
put src/appointments.js <<'JS'
import { notify } from './notifications/send.js';

const appointments = new Map();

export function bookAppointment(appointment) {
  appointments.set(appointment.id, { ...appointment, status: 'booked' });
  notify('booked', appointment);
}

export function rescheduleAppointment(id, date, time) {
  const a = appointments.get(id);
  Object.assign(a, { date, time });
  notify('rescheduled', a);
}

export function cancelAppointment(id) {
  const a = appointments.get(id);
  a.status = 'cancelled';
}
JS
put test/notifications.test.js <<'JS'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { notify, sent } from '../src/notifications/send.js';

test('sms patients get an sms', () => {
  notify('reminder', { time: '09:00', therapist: 'Ida', patient: { prefers: 'sms', phone: '+10000000000' } });
  assert.equal(sent.at(-1).channel, 'sms');
});
JS
commit "Booking with patient messages"
