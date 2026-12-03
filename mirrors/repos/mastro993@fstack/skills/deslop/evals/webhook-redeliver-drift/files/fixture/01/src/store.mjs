const deliveries = new Map();

export function saveDelivery(delivery) {
  deliveries.set(delivery.id, delivery);
}

export function findDelivery(id) {
  return deliveries.get(id);
}
