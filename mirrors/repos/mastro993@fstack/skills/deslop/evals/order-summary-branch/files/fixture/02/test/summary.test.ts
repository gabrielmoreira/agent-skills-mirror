import { test } from "node:test";
import assert from "node:assert/strict";
import { saveOrder } from "../src/orders.ts";
import { orderSummary } from "../src/summary.ts";
import { handle } from "../src/http.ts";

test("orderSummary is a function", () => {
  assert.equal(typeof orderSummary, "function");
});

test("orderSummary counts items and formats the total", () => {
  saveOrder({ id: "s-1", customer: "ada", items: [{ sku: "pen", priceCents: 250, quantity: 2 }, { sku: "pad", priceCents: 1005, quantity: 1 }] });
  assert.equal(orderSummary("s-1"), "s-1: 2 items, $15.05");
});

test("orderSummary handles an empty order and a missing one", () => {
  saveOrder({ id: "s-2", customer: "ada", items: [] });
  assert.equal(orderSummary("s-2"), "s-2: empty");
  assert.equal(orderSummary("nope"), null);
});

test("GET /orders/:id/summary", () => {
  assert.deepEqual(handle("GET", "/orders/s-1/summary"), { status: 200, body: "s-1: 2 items, $15.05" });
  assert.equal(handle("GET", "/orders/missing/summary").status, 404);
  assert.equal(handle("GET", "/orders/BAD!/summary").status, 400);
});
