// runs each night on its own server
export async function renew() {
  if (process.env.CHARGING_ON !== "true") return;
  await mail(process.env.MAIL_KEY, "Your plan was renewed");
}
