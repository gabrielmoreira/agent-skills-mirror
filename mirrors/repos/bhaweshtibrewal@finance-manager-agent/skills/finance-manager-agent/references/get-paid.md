# Get paid: what to send, when and what the law adds

General information, read on 31 December 2026. A lawyer or your chamber of commerce checks it for your case.

## The files

`invoices.csv` needs a number, a customer, an amount and a due date. Three more columns do work:

- `asked`: how often you wrote about it. The script picks the next message from this and from the days late.
- `hold`: yes when the customer disputes the invoice or a talk is open. Nobody on hold gets a message.
- `type`: consumer for a private person. The interest below is for business customers only.

The bank export needs a date, a description and an amount. Money going out is left alone, except a payment that the bank sent back.

## The four messages

`who_owes_me.py --messages` prints them filled in, one for each customer, all late invoices together. No message where money in the bank could be that invoice. The days are our
rule of thumb, not a law.

| Message | Not before | Asked so far | What it does |
|---|---|---|---|
| 1 friendly | 1 day late | 0 | Asks if it is on its way and opens the door for "the invoice is wrong" |
| 2 a date | 8 days | 1 | Asks for one thing: the day. Finds the person who approves |
| 3 the law | 15 days | 2 | Names the interest and the fixed sum and offers to leave them out for a payment this week |
| 4 last step | 31 days | 3 | A last day, then the work stops |

After a part payment the message says what came in, on which day and what is still open.

Phone between 2 and 3. Say: "I am calling about invoice [number]. Which day will it be paid?" Then be silent. Send the
answer back in one line by email, so the date is in writing.

## What they answer

| They say | Say this |
|---|---|
| "It goes out with the next payment run" | "Good. Which date is that and is our invoice already in it?" |
| "We never got it" | "Here it is again. As you have it now, can it be paid by [day]?" Check the address you sent it to |
| "[Name] has to approve it" | "I write to [name] today and copy you. Is anything missing for the approval?" |
| "We are not happy with the work" | Set `hold` to yes. "Which part? Please pay the part that is fine by [day]. We settle the rest separately" |
| "Cash is tight" | "Then two payments: [half] on [day] and [half] on [day]. Reply yes and I note it." No new work until the first one is here |
| "Our terms are 60 or 90 days" | "The invoice says [days], which you accepted on [date]. For the next order we can talk about terms" |
| Nothing | Another person at the company, then the phone, then message 4 |

## What the law adds when a business pays late

`late-payment-rates.csv` holds the rates the script uses. If your contract names another rate, the contract counts.

| Where | Late from | Interest a year | Fixed sum for each invoice | Source |
|---|---|---|---|---|
| European Union | The day after the agreed date. No date agreed: 30 days after they get the invoice, or after delivery if that is later | Depends on the country, 10.00 to 14.50 percent for July to December 2026 | 40 EUR or equivalent, more in some countries | [Your Europe](https://europa.eu/youreurope/business/finance-funding/making-receiving-payments/late-payment/index_en.htm) |
| United Kingdom | The agreed date. None agreed: 30 days after the invoice, or after delivery if later | 8 points over the Bank of England rate | 40 GBP under 1,000, 70 GBP to 9,999.99, 100 GBP from 10,000 | GOV.UK: [when late](https://www.gov.uk/late-commercial-payments-interest-debt-recovery/when-a-payment-becomes-late), [interest](https://www.gov.uk/late-commercial-payments-interest-debt-recovery/charging-interest-commercial-debt), [fixed sum](https://www.gov.uk/late-commercial-payments-interest-debt-recovery/claim-debt-recovery-costs) |
| India, seller with Udyam registration as a micro or small enterprise | More than 45 days after the goods or the service were accepted | Three times the Bank Rate, compound, monthly | None | [MSME Samadhaan](https://samadhaan.msme.gov.in/MyMsme/MSEFC/MSEFC_Welcome.aspx), [Bank Rate 6.25 percent, 4 December 2026](https://www.rbi.org.in/scripts/FS_PressRelease.aspx?prid=64116) |
| United States and other places | Your contract decides | Not looked up here | Not looked up here | Ask locally |

- **UK rate:** it is fixed twice a year from the Bank of England rate on 30 June and 31 December. That rate was
  [3.75, then 4.00 from 5 November 2026](https://www.bankofengland.co.uk/boeapps/database/Bank-Rate.asp), so 11.75
  percent for a debt that became late from July to December and 12.00 percent from January 2027. The two dates are in the
  [2002 order](https://www.legislation.gov.uk/uksi/2002/1675/contents/made), which we could read only in part.
- **EU rates change on 1 January and 1 July.** The table ends on 31 December 2026. Days after that are not counted and
  the script says so. Add a line from the Your Europe page when it shows the new half-year.
- **Poland** has several rates and is not in the table.
- **EU:** interest is on the amount with VAT and there is no VAT on the interest. It does not apply when the customer is
  insolvent. Without a choice of law in the contract, the seller's country counts.
- **India:** the Bank Rate moved during 2026. We confirmed only the one from December, so earlier days are not counted.

## Before the next invoice

- Take a deposit from a customer who paid late: half before you start, half on delivery.
- Put the due day on the invoice as a date ("due 14 January 2027"), not as "30 days".
- Ask on the first day who approves invoices, where they go and if they need an order number.
- One customer with more than a third of what is open is your real risk. Stop new work before the sum grows.
