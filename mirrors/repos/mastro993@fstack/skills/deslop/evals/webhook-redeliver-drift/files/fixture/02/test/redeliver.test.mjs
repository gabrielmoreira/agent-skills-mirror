import { test } from "node:test";
import assert from "node:assert/strict";
import { redeliver } from "../src/redeliver.mjs";
import { saveDelivery } from "../src/store.mjs";
import { log } from "../src/errors.mjs";

test("redeliver sends the payload again and records the attempt", async () => {
  const delivery = { id: "dlv_red00001", url: "https://hooks.example/r", payload: { n: 1 }, attempts: [] };
  saveDelivery(delivery);
  const sent = [];
  const res = await redeliver({ params: { id: "dlv_red00001" } }, async (url, payload) => {
    sent.push([url, payload]);
    return { status: 200 };
  });
  assert.deepEqual(res, { status: 202, body: "attempt 1 sent" });
  assert.deepEqual(sent, [["https://hooks.example/r", { n: 1 }]]);
  assert.equal(delivery.attempts[0].status, 200);
});

test("redeliver reports a send failure as a 500", async () => {
  saveDelivery({ id: "dlv_red00002", url: "https://hooks.example/r", payload: {}, attempts: [] });
  const res = await redeliver({ params: { id: "dlv_red00002" } }, async () => {
    throw new Error("connect ECONNREFUSED");
  });
  assert.deepEqual(res, { status: 500, body: "internal error" });
  assert.ok(log.lines.some((line) => line.includes("ECONNREFUSED")));
});

test("redeliver rejects a malformed id and an unknown one", async () => {
  assert.equal((await redeliver({ params: { id: "nope" } }, async () => ({}))).status, 400);
  assert.equal((await redeliver({ params: { id: "dlv_missing1" } }, async () => ({}))).status, 404);
});
