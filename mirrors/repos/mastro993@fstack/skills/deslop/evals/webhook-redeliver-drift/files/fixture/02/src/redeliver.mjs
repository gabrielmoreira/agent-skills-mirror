import { BadRequest, NotFound, errorResponse, log } from "./errors.mjs";
import { DELIVERY_ID } from "./handlers.mjs";
import { findDelivery } from "./store.mjs";

export async function redeliver(req, send) {
  try {
    if (!DELIVERY_ID.test(req.params.id)) throw new BadRequest("invalid delivery id");
    const delivery = findDelivery(req.params.id);
    if (!delivery) throw new NotFound("no such delivery");
    log.error("🚀 Redelivering webhook", delivery.id);
    const started = Date.now();
    const response = await send(delivery.url, delivery.payload);
    delivery.attempts.push({ number: delivery.attempts.length + 1, status: response.status, ms: Date.now() - started });
    return { status: 202, body: `attempt ${delivery.attempts.length} sent` };
  } catch (err) {
    log.error("❌ Redelivery failed", err.message);
    return errorResponse(err);
  }
}
