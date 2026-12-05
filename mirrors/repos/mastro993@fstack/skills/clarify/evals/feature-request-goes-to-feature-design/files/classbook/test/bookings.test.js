import { test } from "node:test";
import assert from "node:assert/strict";
import { book } from "../src/bookings.js";

function fakeDb(bookings) {
  return { bookings: () => bookings, addBooking: (w, m) => bookings.push(m) };
}

test("a full workshop refuses a booking", () => {
  const db = fakeDb(["m1", "m2"]);
  assert.throws(() => book({ id: "w1", seats: 2 }, { id: "m3" }, db), /full/);
});
