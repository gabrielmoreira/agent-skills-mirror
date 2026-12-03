import { BadRequest, NotFound, errorResponse } from "./errors.mjs";
import { formatDelivery } from "./format.mjs";
import { findDelivery } from "./store.mjs";

export const DELIVERY_ID = /^dlv_[a-z0-9]{8}$/;

export async function getDelivery(req) {
  try {
    if (!DELIVERY_ID.test(req.params.id)) throw new BadRequest("invalid delivery id");
    const delivery = findDelivery(req.params.id);
    if (!delivery) throw new NotFound("no such delivery");
    return { status: 200, body: formatDelivery(delivery) };
  } catch (err) {
    return errorResponse(err);
  }
}
