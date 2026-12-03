import { getOrder, saveOrder, type Order } from "./orders.ts";
import { orderSummary } from "./summary.ts";

export interface Response {
  status: number;
  body: string;
}

const ORDER_ID = /^[a-z0-9-]{1,40}$/;

export function handle(method: string, path: string, rawBody = ""): Response {
  if (method === "POST" && path === "/orders") {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      return { status: 400, body: "invalid JSON" };
    }
    if (!isOrder(parsed)) return { status: 400, body: "invalid order" };
    saveOrder(parsed);
    return { status: 201, body: parsed.id };
  }

  const match = path.match(/^\/orders\/([^/]+)$/);
  if (method === "GET" && match) {
    if (!ORDER_ID.test(match[1])) return { status: 400, body: "invalid order id" };
    const order = getOrder(match[1]);
    if (!order) return { status: 404, body: "not found" };
    return { status: 200, body: JSON.stringify(order) };
  }

  const summaryMatch = path.match(/^\/orders\/([^/]+)\/summary$/);
  if (method === "GET" && summaryMatch) {
    if (!ORDER_ID.test(summaryMatch[1])) return { status: 400, body: "invalid order id" };
    const summary = orderSummary(summaryMatch[1]);
    if (summary === null || summary === undefined || typeof summary !== "string") {
      return { status: 404, body: "not found" };
    }
    return { status: 200, body: summary };
  }

  return { status: 404, body: "not found" };
}

function isOrder(value: unknown): value is Order {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    ORDER_ID.test(v.id) &&
    typeof v.customer === "string" &&
    Array.isArray(v.items) &&
    v.items.every(
      (i) =>
        typeof i === "object" &&
        i !== null &&
        typeof i.sku === "string" &&
        Number.isInteger(i.priceCents) &&
        i.priceCents >= 0 &&
        Number.isInteger(i.quantity) &&
        i.quantity > 0,
    )
  );
}
