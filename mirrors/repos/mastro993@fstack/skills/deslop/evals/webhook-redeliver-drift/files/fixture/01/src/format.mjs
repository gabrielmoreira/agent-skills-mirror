export function formatAttempt(attempt) {
  return `#${attempt.number} ${attempt.status} after ${attempt.ms}ms`;
}

export function formatDelivery(delivery) {
  const attempts = delivery.attempts.map(formatAttempt).join(", ");
  return `${delivery.id} -> ${delivery.url} [${attempts}]`;
}
