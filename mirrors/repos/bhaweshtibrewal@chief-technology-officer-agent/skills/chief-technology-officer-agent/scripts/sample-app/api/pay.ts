export async function pay(cents: number) {
  if (process.env.CHARGING_ON !== "true") return { charged: false };
  return charge(process.env.PAYMENT_KEY, cents);
}
