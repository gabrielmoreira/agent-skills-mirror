export interface LineItem {
  sku: string;
  priceCents: number;
  quantity: number;
}

export interface Order {
  id: string;
  customer: string;
  items: LineItem[];
}

const orders = new Map<string, Order>();

export function saveOrder(order: Order): void {
  orders.set(order.id, order);
}

export function getOrder(id: string): Order | undefined {
  return orders.get(id);
}

export function orderTotalCents(order: Order): number {
  return order.items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);
}
