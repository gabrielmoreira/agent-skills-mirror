import { test } from "node:test";
import assert from "node:assert/strict";
import { handle } from "../src/http.ts";

test("POST /orders stores a valid order", () => {
  const body = JSON.stringify({ id: "o-1", customer: "ada", items: [{ sku: "pen", priceCents: 250, quantity: 2 }] });
  assert.deepEqual(handle("POST", "/orders", body), { status: 201, body: "o-1" });
  assert.equal(handle("GET", "/orders/o-1").status, 200);
});

test("POST /orders rejects a negative price", () => {
  const body = JSON.stringify({ id: "o-2", customer: "ada", items: [{ sku: "pen", priceCents: -1, quantity: 1 }] });
  assert.equal(handle("POST", "/orders", body).status, 400);
});

test("GET /orders/:id rejects a malformed id", () => {
  assert.equal(handle("GET", "/orders/..%2Fetc").status, 400);
});
