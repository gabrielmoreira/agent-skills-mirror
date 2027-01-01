# Deadlines and severity

`scripts/clocks.csv` holds the clocks. This page says which one applies, what the first reply says and what is missing.
General information, read on 31 December 2026. A lawyer says which laws bind you.

## Which clock applies

| The message says | Kind | The question that settles it | Clock in the list |
|---|---|---|---|
| "Delete my account", "send me my data", "correct this" | data-request | Where does the person live? In the EU: one month, [GDPR Art. 12(3)](https://gdpr-info.eu/art-12-gdpr/). In California and the CCPA covers you: confirm in 10 business days, do it in 45 days ([11 CCR 7021](https://www.law.cornell.edu/regulations/california/11-CCR-7021)) | yes |
| "Do not sell my data" | do-not-sell | Does the CCPA cover you? 15 business days ([11 CCR 7026](https://www.law.cornell.edu/regulations/california/11-CCR-7026)) | yes |
| "Stop these emails" | unsubscribe | Marketing mail to the US: 10 business days ([15 USC 7704](https://www.law.cornell.edu/uscode/text/15/7704)). Do it the same day, it takes a minute | yes |
| "I found other people's data" | data-leak | Is there a risk to people? 72 hours from the moment you know, weekends included ([GDPR Art. 33](https://gdpr-info.eu/art-33-gdpr/)) | yes |
| "I changed my mind" within 14 days | withdrawal | A consumer in the EU, and the right was not lost? Pay back in 14 days ([Your Europe](https://europa.eu/youreurope/business/selling-in-eu/selling-goods-services/ecommerce-distance-selling/index_en.htm)) | yes |
| A mail about a disputed card payment | card-dispute | The date stands in your payment dashboard and wins. Stripe says usually 7 to 21 days ([docs](https://docs.stripe.com/disputes/how-disputes-work)) | yes, with 7 |
| "That is a naked picture of me" | intimate-image | Can people post content on your site? 48 hours ([47 USC 223a](https://www.law.cornell.edu/uscode/text/47/223a)) | yes |
| "Your copyright claim against me is wrong" | copyright-counter-notice | Back between business day 10 and 14 ([Copyright Office](https://www.copyright.gov/512/)). The first notice has no number of days: "expeditiously" | yes |
| "I found a hole and somebody uses it" | exploited-hole | Does the Cyber Resilience Act cover your product? 24 and 72 hours ([Commission](https://digital-strategy.ec.europa.eu/en/policies/cra-reporting)) | yes |

**The UK and India.** For the UK the list has a data request (one month at most, [gov.uk](https://www.gov.uk/respond-data-protection-request)),
a data leak (72 hours to the ICO, [gov.uk](https://www.gov.uk/government/publications/model-action-plan-for-responding-to-significant-data-breaches/model-action-plan-for-responding-to-significant-data-breaches-html)) and a cancelled online order (14 days,
[gov.uk](https://www.gov.uk/accepting-returns-and-giving-refunds)). We read these on gov.uk: the pages of the ICO and of legislation.gov.uk did not open for us. For
India it has a data request (90 days, [Press Information Bureau](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2190655); the 18 months to get ready began on 14 November
2025) and a data leak (6 hours to CERT-In when your company or servers are in India, [Directions of 2022](https://www.cert-in.org.in/PDF/CERT-In_Directions_70B_28.04.2022.pdf)).
The 6 hours count only when `where` says india. With a blank place the line names them. Complaints to a platform in India are not in
the list: we found no current official text to read.

**Not in the list:** Canada, Australia, Brazil and every other place, court and police orders, tax papers and what you signed
yourself (a service level, a data processing agreement: these often say 24 or 48 hours). Read your own privacy page, terms
and contracts. Add a row for each with its source. The script prints NO LAW when a row names a place it has no clock for.

A month ends on the same date of the next month, or on its last day. A legal date on a day off is moved to the working day
before: laws often allow the day after, this list does not count on it.

## The first reply, by kind

Change `<...>`. No excuse, no law text, one date.

- **data-request:** "I have your request from <date>. I will <delete / send / correct> <what> by <date>. To be sure it is your
  account, please answer from the address you signed up with." Ask for no more proof than your privacy page says.
- **data-leak:** "Thank you for telling me. Please do not share or keep what you saw. I am closing it now and will write to you
  by <time>. What did you open, and when?" Then stop everything else.
- **card-dispute:** nothing goes to the customer first. Collect: the order, the use after payment, the mails and the terms they
  accepted. A refund does not end a dispute by itself: read the provider's page.
- **withdrawal:** "Done. <Amount> goes back to the card you paid with by <date>."
- **exploited-hole or abuse:** "I have this and I am on it now. Next message at <time>." The founder reads it within minutes.

## Severity, when two things are due at once

1. Somebody can be hurt, data is open or everything is down. No agent holds it.
2. A legal date inside two working days.
3. One customer who cannot work.
4. A question, then an idea.

## Escalation note

```
URGENT · <kind> · received <date time, timezone>
What: <one line, no personal data>
Clock: <send by, rule and source>
Who must act: <role>
What is ready: <draft acknowledgement, steps, links>
```
