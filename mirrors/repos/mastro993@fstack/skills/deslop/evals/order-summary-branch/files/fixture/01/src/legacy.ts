import { getOrder } from "./orders.ts";

export function legacyCustomerName(id: string): string {
  try {
    const order = getOrder(id) as any;
    if (order && order.customer) {
      return String(order.customer);
    }
    return "";
  } catch (e) {
    return "";
  }
}
