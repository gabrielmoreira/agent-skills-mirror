import { onSeatFreed } from "./waitlist.js";

export function book(workshop, member, db) {
  if (db.bookings(workshop.id).length >= workshop.seats) {
    throw new Error("workshop is full");
  }
  db.addBooking(workshop.id, member.id);
}

export function cancel(workshop, member, db, mailer) {
  db.removeBooking(workshop.id, member.id);
  onSeatFreed(workshop, db, mailer);
}
