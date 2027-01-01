# What happens when you send it twice

A lost answer is not a failure: the other side may have done the work. So before you retry a write, know what that
service does with a repeat. Read on 31 December 2026 from each service's own page. Check the page again before you rely
on it for money.

## Services that take a key

| Service | Where the key goes | How long it is remembered | The trap |
|---|---|---|---|
| [Stripe](https://docs.stripe.com/api/idempotent_requests) | header `Idempotency-Key`, up to 255 characters | API v1: removed once at least 24 hours old | A later repeat counts as new. v1 also gives back a saved 500, so a new key is needed after you have checked that nothing was charged |
| [PayPal](https://developer.paypal.com/api/rest/reference/idempotency/) | header `PayPal-Request-Id` | "a period of time", differs by call | Without the header the request is done twice. One key per call type: authorise and capture need two |
| [Adyen](https://docs.adyen.com/development-resources/api-idempotency) | header `idempotency-key` | 7 to 14 days | Unique for each company account, not for each merchant |
| [Resend](https://resend.com/docs/dashboard/emails/idempotency-keys) (email) | header `Idempotency-Key`, up to 256 characters. SMTP: `Resend-Idempotency-Key` | 24 hours | Same key with a changed body gives 409: do not put a time or a random id in the body |
| [Trigger.dev](https://trigger.dev/docs/idempotency) (jobs) | option `idempotencyKey` | see its page | You get the first run back, also when you wanted a second |
| [Inngest](https://www.inngest.com/docs/durable-execution/guides-and-advanced/idempotency) (jobs) | the event id | 24 hours | The event still shows in the history. It just starts nothing |

## Services where we found no key

On the page linked, on that day, no repeat key is described. Treat a repeat as a second message and look before you send.

| Service | What to do instead |
|---|---|
| [Slack `chat.postMessage`](https://docs.slack.dev/reference/methods/chat.postMessage/) | Put your run id in the message metadata, read the channel's latest messages, send only if it is not there |
| [GitHub REST](https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api) | Put the run id in a hidden comment in the text, list the comments first |
| [Twilio](https://www.twilio.com/docs/usage/requests-to-twilio) (text messages) | Save "sending" first. After a cut, list messages to that number since then. Unclear: a person decides |
| [Postmark](https://postmarkapp.com/developer/api/overview), [SendGrid](https://www.twilio.com/docs/sendgrid/api-reference/mail-send/mail-send) (email) | Put the run id in the metadata. If your plan can search sent mail, search first. If not, an unclear send waits for a person |

Not confirmed: Square and Razorpay (their pages did not load as text), Paddle (no mention on its overview page). Look on the
page of the exact call.

## Things that start your job twice by design

| Source | Their words |
|---|---|
| [Amazon SQS, standard queue](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/standard-queues-at-least-once-delivery.html) | "at-least-once delivery" |
| [Cloudflare Queues](https://developers.cloudflare.com/queues/reference/delivery-guarantees/) | "in rare occasions, may be delivered more than once" |
| [Vercel cron](https://vercel.com/docs/cron-jobs/manage-cron-jobs) | "can also occasionally invoke the same scheduled run more than once". It also does not retry a run that failed |

## Three rules for a key

1. It comes from the event: `<event id>:<step>`. A key made fresh for each attempt protects nothing.
2. Your own row lives longer than their memory. After their 24 hours only your row stops a double.
3. The body is the same each time. A new timestamp inside turns a safe repeat into a 409.
