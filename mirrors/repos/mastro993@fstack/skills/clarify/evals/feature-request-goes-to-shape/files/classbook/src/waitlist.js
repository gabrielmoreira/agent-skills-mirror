export function join(workshop, member, db) {
  db.addToWaitlist(workshop.id, member.id);
}

// A freed seat goes to whoever books first. Everyone on the waitlist hears about it at once.
export function onSeatFreed(workshop, db, mailer) {
  for (const entry of db.waitlist(workshop.id)) {
    mailer.send(entry.email, `A seat opened in ${workshop.title}. Book it here: ${workshop.url}`);
  }
}
