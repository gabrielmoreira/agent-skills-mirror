#!/usr/bin/env python3
"""Match your invoices to your bank export: who has not paid, who paid short, what late payment law adds.
Reads only, standard library, no network.

usage: who_owes_me.py invoices.csv bank.csv [more-bank.csv] [--country uk] [--today 2026-12-31]
                      [--dates dmy|mdy] [--messages] [--withheld 10] [--checked 101,102]

invoices.csv  number, customer, amount, due (or date and "pay within days", without it 30 days are added). The header
              may be in another language: nr, kunde, to, betrag brutto, montant ttc, chf, faktura. Optional: currency,
              country, type (business, public, consumer), po, status, asked (how many times you already wrote) and hold
              (yes = the customer disputes it, so it is not chased). With two sum columns the one with tax is taken
bank.csv      any export with a date, a description and an amount or a money-in column. Give the list of your card
              service (Stripe, PayPal and others) as one more file: only that list says who paid by card
--country     your law, for invoices with no country column: an EU country, uk or india
--today       the day to count from. Without it the last day in the bank export counts, never the clock of this computer
--messages    print the message to send to each customer, all overdue invoices in one
--withheld    percent your customers keep back for the tax office. Such a gap is not a debt
--checked     invoice numbers you have looked up yourself and found unpaid, so they get their message. The word payouts
              stands for the list of the card service

A payment counts as PAID when the invoice number or the customer's name is in the bank line and the amount fits. A short
number ("RE 045" for 2026-045) counts when the name or the amount fits too. A cut or short name ("MUELLER BAU") counts
only with the right sum or number. One payment can settle several invoices.
The same amount with no name is only LOOK: you decide. So is the sum of two to four open invoices of one customer or a line with numbers whose sum does not fit.
Such an invoice is not in the LATE sum. When several fit, the one dated nearer is named first. Without a clear one all are named. The same sum from the same
payer for an invoice that is paid is PAID TWICE? Bank lines are named by file and line, their text is never printed.
A cheque or debit that the bank sent back does not count as a payment: its invoice is open again.
NOT SURE: money with no owner could be this invoice (alone, with others, less a fee or a tax), the names cannot be compared or your own list says paid. It gets
no message, only the line to look at first. When more than a third of the late invoices are NOT SURE or a third of the money in has no owner, nobody gets one.
It does NOT see cash, payments to another account, credit notes or what was agreed in a mail. A payer whose name differs from your invoice is only a question, never counted as paid.
Interest is counted on what is still open today, so after a part payment the real figure is a little higher.
Exit code: 0 nothing overdue, 1 something is overdue or needs a look, 2 the files could not be read.
"""
import argparse
import bisect
import csv
import datetime as dt
import functools
import io
import itertools
import os
import re
import sys
import unicodedata

BANK = {"date": ("date", "transaction date", "trans date", "posting date", "posted date", "booking date", "completed date",
                 "date completed (utc)", "value date", "started date", "created (utc)", "txn date", "tran date", "date posted", "created at"),
        "text": ("description", "payee", "payer", "name", "narrative", "narration", "details", "transaction details", "counterparty",
                 "reference", "memo", "particulars", "merchant", "counter party", "payment reference", "transaction description", "transaction remarks", "remarks", "original description",
                 "sender", "sender name", "payer name", "partner name", "remittance information", "notes", "invoice number"),
        "amount": ("amount", "transaction amount", "amount (gbp)", "amount (usd)", "amount (eur)", "amount (inr)", "value", "gross", "brutto"),
        "in": ("credit", "credit amount", "money in", "paid in", "deposit", "deposits", "deposit amt.", "deposit amount", "in", "incoming", "cr"),
        "out": ("debit", "debit amount", "money out", "paid out", "withdrawal", "withdrawals", "withdrawal amt.", "withdrawal amount", "out", "outgoing", "dr"),
        "currency": ("currency", "ccy", "payment currency"), "state": ("state", "status", "payment status")}
INVOICE = {"number": ("number", "invoice", "invoice number", "invoice no", "invoice no.", "invoice id", "id", "no", "no."),
           "customer": ("customer", "client", "customer name", "company", "bill to", "name"),
           "amount": ("amount", "total", "amount due", "invoice total", "gross", "balance"),
           "due": ("due", "due date", "date due", "payment due"), "date": ("date", "invoice date", "issued", "issue date", "sent", "date sent", "sent on", "invoiced", "invoiced on"),
           "currency": ("currency", "ccy"), "country": ("country", "law"), "type": ("type", "customer type"),
           "hold": ("hold", "disputed", "dispute"), "asked": ("asked", "reminders", "reminders sent", "times asked"),
           "po": ("po", "po number", "po no", "po no.", "purchase order", "order", "order number", "order no", "customer reference", "your reference", "bestellnummer", "bestellnr"),
           "said": ("status", "my status", "state", "payment status", "paid", "paid so far", "received", "amount received", "amount paid", "bezahlt", "erhalten", "zahlstatus", "statut", "paye",
                    "recu", "estado", "pagado", "cobrado", "stato", "pagato", "incassato", "betaald", "betald", "betalt", "zaplacono")}
# The same columns in German, French, Spanish, Italian, Dutch, Portuguese, Swedish, Danish, Norwegian, Polish and Finnish. No accents: headers are folded.
MORE = {
    "bank": {
        "date": "boekingsdatum|abschlussdatum|date d'operation|fecha contable|fecha de operacion|datum|buchungstag|buchungsdatum|buchung|valutadatum|wertstellung|date operation|date de l'operation|date de valeur|date comptable|fecha|fecha operacion|"
                "fecha valor|data|data operazione|data contabile|data valuta|boekdatum|transactiedatum|data movimento|bokforingsdag|bokforingsdatum|dato|bogforingsdato|data ksiegowania|data operacji|kirjauspaiva|paivays",
        "text": "beguenstigter|empfanger/auftraggeber|auftraggeber/empfanger|partnername|zahlungsreferenz|buchungsdetails|avisierungstext|mitteilung|zahlungszweck|motif|nom de la contrepartie|observaciones|"
                "movimiento|descrizione operazione|descrizione estesa|tegenpartij|omschrijving-1|text|buchungstext|verwendungszweck|auftraggeber|empfanger|zahlungspflichtiger|beguenstigter/zahlungspflichtiger|name zahlungsbeteiligter|libelle|libelle operation|"
                "communication|contrepartie|concepto|descripcion|beneficiario|ordenante|descrizione|causale|omschrijving|naam|naam tegenpartij|naam / omschrijving|mededelingen|descricao|"
                "meddelande|beskrivning|tekst|beskrivelse|tytul|opis|opis operacji|nadawca|kontrahent|selite|viesti|saaja/maksaja",
        "amount": "betrag|umsatz|montant|importe|importo|bedrag|valor|belopp|belob|kwota|maara|summa",
        "in": "eingang|einzahlung|einzahlungen|zahlungseingang|recettes|gutschrift|haben|abono|abonos|haber|ingreso|ingresos|entrate|accrediti|avere|bij|bijschrijving|credito|insattning|insattningar|ind|inn|uznania|wplywy",
        "out": "ausgang|auszahlung|auszahlungen|zahlungsausgang|depenses|belastung|lastschrift|soll|cargo|cargos|debe|gasto|gastos|uscite|addebiti|dare|af|afschrijving|debito|uttag|ud|ut|obciazenia",
        "currency": "wahrung|waehrung|devise|moneda|divisa|moeda|valutakod|munt|waluta"},
    "invoice": {
        "number": "nr|nr.|n|nummer|num|numero|invoice nr|invoice nr.|rechnung|rechnungsnummer|rechnungsnr|rechnungsnr.|rechnung nr|rechnung nr.|rechnungs nr|facture|numero facture|numero de facture|"
                  "n facture|factura|numero factura|numero de factura|n factura|fattura|numero fattura|n fattura|factuur|factuurnummer|factuurnr|fatura|numero fatura|faktura|fakturanummer|fakturanr|"
                  "faktura nr|numer|numer faktury|nr faktury|lasku|laskunumero",
        "customer": "to|billed to|kunde|kundin|kundenname|auftraggeber|empfanger|firma|an|nom|nom du client|destinataire|a|societe|cliente|destinatario|nombre|ragione sociale|klant|klantnaam|kund|"
                    "kundnamn|kundenavn|klient|nabywca|kontrahent|odbiorca|asiakas",
        "amount": "betrag|summe|gesamt|gesamtbetrag|rechnungsbetrag|endbetrag|brutto|bruttobetrag|montant|montant ttc|total ttc|importe|importe total|importo|totale|bedrag|totaal|totaalbedrag|valor|"
                  "valor total|belopp|belob|summa|kwota|kwota brutto|razem|yhteensa",
        "due": "fallig|faellig|fallig am|faellig am|falligkeit|falligkeitsdatum|zahlbar bis|echeance|date d'echeance|date echeance|vencimiento|fecha de vencimiento|scadenza|data scadenza|vervaldatum|"
               "vervaldag|vencimento|data de vencimento|forfallodatum|forfallodag|forfaldsdato|forfallsdato|termin platnosci|erapaiva",
        "date": "datum|rechnungsdatum|vom|date de facture|date facture|fecha|fecha factura|fecha de factura|data|data fattura|factuurdatum|data da fatura|fakturadatum|dato|fakturadato|data wystawienia|paivays|laskupaiva",
        "terms": "pay within days|within days|days to pay|payment terms|payment days|terms|days|net days|zahlungsziel|zahlungsfrist|tage|frist|delai|delai de paiement|jours|plazo|dias|termini|giorni|"
                 "betalingstermijn|betaaltermijn|dagen|prazo|betalningsvillkor|dagar|dage|dni",
        "currency": "wahrung|waehrung|devise|moneda|divisa|moeda|munt|waluta", "country": "land|pays|pais|paese|kraj|maa"}}
for _have, _more in ((BANK, MORE["bank"]), (INVOICE, MORE["invoice"])):
    for _f, _w in _more.items():
        _have[_f] = _have.get(_f, ()) + tuple(_w.split("|"))
NOISE = set("ltd limited inc llc llp lp gmbh mbh bv nv ag sa sas sarl eurl sasu srl spa snc oy oyj ab hb kb aps as asa pvt private plc corp co company the and und et og och of group ug kg kgaa ohg gbr ev eg se "
            "sl slu lda ltda sdn bhd pte pty sro doo zoo mr mrs ms mme herr frau messrs".split())  # legal forms and small words: a bank writes them or not
GENERIC = set("studio hotel cafe restaurant school schule club shop store media agency agentur event events design consulting services service solutions bau praxis kanzlei verein foundation stiftung trust "
              "wedding weddings family familie house haus center centre group holding international digital creative works werk werkstatt partner partners music film films bank market church city private "
              "dental yoga garden online project team trading industries systems software tech company office community society association public".split())  # not enough to know somebody by
FEE = 0.05  # a payment up to 5% short is read as "maybe a bank or card fee". A rule of thumb
COINS = "usd|eur|gbp|inr|zar|aud|cad|nzd|chf|sek|nok|dkk|pln|czk|huf|ron|sgd|hkd|jpy|aed|kes|ngn|ghs|mxn|brl|clp|cop|php|idr|myr|thb|vnd|try|ils"
BACK = re.compile(r"return|bounce|unpaid|not paid|dishono|reject|revers|refused|insufficient|\bnsf\b|\brtn\b|\brtd\b|\bret\b|refer to drawer|recalled|indemnity claim|\br0[1-9]\b|chargeback|charge back|"
                  r"r.?lastschrift|r(?:u|ue)ck(?:last|gabe|buch|belast|ruf|uberw|ueberw)|rueckl|nicht eingelost|mangels deckung|retour|rejet|impay|sans provision|devuelt|devoluc|devolvid|impagad|"
                  r"insolut|impagat|respint|protestat|storn|geweigerd|teruggeboekt|terugboek|onvoldoende saldo|avvisad|afvist|zwrot|odrzuc|palautettu")  # the bank took a payment back
NOT_BACK = re.compile(r"\b(?:tax|vat|gst|income) returns?\b|\breturn (?:flight|ticket|train|trip|fare)")
BACK_FEE = 30  # the bank's own fee can sit in the same line as the sum that went back: up to this much or 3%. A rule of thumb
SERVICE = re.compile(r"stripe|pay ?pal|sum ?up|\bsquare\b|squareup|razorpay|adyen|mollie|klarna|worldpay|zettle|gocardless|payoneer|paytm|phonepe|cashfree|payu\b|instamojo|ccavenue|billdesk|elavon|braintree|"
                     r"\bnexi\b|payone|concardis|viva ?wallet|paystack|flutterwave|\byoco\b|redsys|shopify|opayo|sage ?pay|"
                     r"pay ?outs?\b|settlement|card (?:reader|takings|sales|terminal)|merchant (?:serv|dep|settl|acq)|acquir|kartenums|kartenabrech|ec-?cash|telecollecte|remise (?:cb|carte)|\btpv\b|incasso pos|"
                     r"pos (?:settl|incass|batch|credit)|disbursement")  # money of many sales, less the fee
NO_NAME = re.compile(r"(?:remote|mobile|counter|branch|atm|cash|cheque|check|chq|chk)[\w #]*\bdep(?:osit|ot)?|\bdeposit\b[ #]*\d*$|\bche?que?s?\b|\bchq\b|\bclg\b|einzahlung|scheck|remise de? cheque|ingreso (?:en )?efectivo|"
                     r"versamento|\bstorting\b")  # cheques and cash: the line cannot name who it is from
OWN = re.compile(r"\binterest\b|\bzins|\binterets?\b|\bintereses\b|\binteressi\b|umbuchung|eigenubertrag|(?:from|to|zu|von) (?:sav|pot|own)|own account|internal transfer|virement interne|traspaso|giroconto|"
                 r"refund|erstattung|remboursement|reembolso|rimborso|cashback|loan|darlehen|finanzamt|\bhmrc\b")  # not from a customer
TAXED = re.compile(r"\btds\b|withh|\bwht\b|\bewt\b|\bcwt\b|quellenst|ritenuta|\brda\b|retencion|\birpf\b|retenue a la source|bronbelasting")
LESS = re.compile(r"\bless\b|\babz(?:gl|ugl|uglich)?\b|skonto|ruckbehalt|einbehalt|retenue|escompte|descuento|sconto|korting|credit note|\bcn[- ]?\d|\bcm[- ]?\d|discount|deduct|retention")  # the payer took something off
PART = re.compile(r"\bpart\b|partial|on account|teilz|\bteil\b|akonto|a conto|anzahlung|abschlag|acompte|a cuenta|acconto|aanbetaling|deelbetaling|delbetal|\bdeposit\b|instal")
TAXES = (1, 2, 5, 7.5, 10, 15, 20)  # percent a customer often has to keep back for the tax office
OFF = (1, 2, 3, 4, 5, 7.5, 10, 15, 20)  # those and the usual cash discounts
VATS = (5, 7, 7.5, 10, 12, 13, 15, 16, 18, 19, 20, 21, 22, 23, 24, 25)  # the tax is often counted on the sum before VAT
CARD_FEE = 0.06  # a card service keeps up to about this much
PAID_WORD = re.compile(r"(?:fully |voll |vollst\w* )?(?:paid|bezahlt|beglichen|paye|payee|regle|pagad[oa]|cobrad[oa]|pagat[oa]|saldat[oa]|betaald|betald|betalt|zaplacon\w*|maksettu|settled|done|yes|ja|oui|si)\b")
DROP_WORD = re.compile(r"cancel|void|storn|annul|anulad|written off|credited|gutgeschrieben|geannuleerd|makulerad")
OTHER = re.compile(r"(?<![a-z])(?:invoices?|inv|rechnung(?:en)?|rech|rg|factures?|facturas?|fattura|factuur|faktura|bill)[\W_]*[a-z]{0,4}[-/ ]?\d")
TWIN = 10  # days: two invoices of the same sum to one customer this close together may be one sent twice
THIRD = 1 / 3  # more doubt than this and nobody gets a message
FEE_MANY = 0.01  # the same for one payment that settles several invoices: closer, because many sums are possible
WORD = r"(?:invoices?|inv|rechnung(?:en)?|rech|re|rg|rn|factures?|facturas?|fact|fatt(?:ura)?|factu(?:ur|ren)|faktura|bill|nr|no|num)"
MANY = 4  # a sum that fits the open invoices in more ways than this proves nothing
NEARER = 10  # days: an invoice is dated clearly nearer to a payment than another one from here on. Both are rules of thumb
BILLS = set("bill|bill no|bill number|supplier|suppliers|supplier name|vendor|vendor name|from|paid|paid to|paid on|pay to|lieferant|kreditor|von|fournisseur|proveedor|fornitore|leverancier|leverandor|leverantor|dostawca|fornecedor|toimittaja".split("|"))
SIGNS = {**dict.fromkeys("af debit dr d debet soll s debito".split(), -1), **dict.fromkeys("bij credit cr c haben h credito kredit".split(), 1)}  # columns such as Af Bij or Dr/Cr
YES, NO = ("yes", "y", "x", "true", "1"), ("", "no", "n", "false", "0")


def fail(message):
    print(f"who_owes_me: {message}", file=sys.stderr)
    raise SystemExit(2)


def guess_columns(names, rows, missing, taken):
    """What the columns with no known name may be, from what stands in them: "whom = customer"."""
    date = re.compile(r"\d{4}-\d\d-\d\d.*|\d{1,2}[/. -]\w{2,9}[/. -]\d{2,4}")
    fits = {"number": lambda v: re.search(r"\d", v) and not date.fullmatch(v), "amount": lambda v: money(v) is not None, "due": date.fullmatch, "date": date.fullmatch,
            "customer": lambda v: re.search(r"[^\W\d_]{3}", v) and not date.fullmatch(v), "text": lambda v: re.search(r"[^\W\d_]{3}", v) and not date.fullmatch(v)}
    out, free = [], [i for i in range(len(names)) if i not in taken]
    for f in missing:
        i = next((i for i in free if (cells := [r[i].strip() for r in rows if i < len(r) and r[i].strip()]) and all(fits[f](c) for c in cells)), None)
        if i is not None:
            free.remove(i)
            out.append(f"{names[i]} = {f}")
    return ", ".join(out)


def sum_kind(name):
    """What a column of the invoice list holds: gross, total or plain sum, net or tax. Empty when it is no sum of the invoice."""
    if re.search(r"\bdate\b|datum|\bdays?\b|tage|jours|dias|paid|receiv|short|\bopen\b|outstanding|fee|rate|hour|qty|quantity|unit|(?<!total )price|bezahlt|offen|\brest|recu|paye|pagad|cobrad|pagat|betaal[dt]|betal[dt]|currency|discount|skonto|terms|number|\bno\b", name):
        return ""
    if re.search(r"netto|\bnett?\b|\bht\b|\bhtva\b|\bexcl|\bexkl|\bex\b|before tax|taxable|sub ?total|zwischensumme|imponibile|base imponible|without|hors tax|sin iva|zonder", name):
        return "net"
    if re.search(r"gross|brutto|\bttc\b|\btvac\b|\binc[l.]?\b|\binkl|includ|inclus|incluid|grand total|con iva|invoice total|endbetrag|zahlbetrag", name):
        return "gross"
    if re.search(r"\b(?:vat|gst|hst|tax|taxes|mwst|ust|tva|iva|btw|moms|mva|podatek|umsatzsteuer|mehrwertsteuer)\b", name):
        return "tax"
    if re.search(r"total|totaal|gesamt|\bdue\b|payable|razem|yhteensa|a payer|a pagar", name):
        return "total" if re.search(r"total|totaal|gesamt|amount|amt|sum|razem|yhteensa|montant|importe|payable|a payer|a pagar", name) else ""
    return "plain" if re.search(r"amount|\bamt\b|betrag|summe|\bsum\b|montant|import[eo]\b|bedrag|belopp|belob|summa|kwota|\bvalor\b|\bvalue\b", name) else ""


def columns(row, wanted):
    """The names of a header row and which column is what."""
    signs = str.maketrans({"\u20ac": "eur", "\u00a3": "gbp", "\u20b9": "inr", "$": "usd"})
    names = [" ".join(re.sub(r"[_\u00ba\u00b0#:]", " ", fold(c.translate(signs))).replace("( ", "(").replace(" )", ")").split()) for c in row]
    plain = [re.sub(rf"^(.+?)(?: in)? ?\(?(?<![a-z])(?:{COINS}|euros?|francs|pounds|dollars|rupees)\)?$", r"\1", n).strip() for n in names]  # "amount eur"
    coins = [i for i, n in enumerate(names) if re.fullmatch(COINS, n)]  # a column that is only called "chf"
    if coins and "amount" in wanted and not any(n in wanted["amount"] + wanted.get("in", ()) for n in plain) and not (wanted is INVOICE and any(map(sum_kind, plain))):
        plain[coins[0]] = "amount"
    else:
        coins = []
    cols = {f: next((names if o in names else plain).index(o) for o in opts if o in names + plain) for f, opts in wanted.items() if any(o in names + plain for o in opts)}
    note = ""
    if wanted is INVOICE and not coins:  # the sum the customer pays has the tax in it. Two sum columns: take that one and say it
        kinds = {}
        for i, n in enumerate(plain):
            if (kind := sum_kind(n)) and i not in [c for f, c in cols.items() if f != "amount"]:
                kinds.setdefault(kind, i)
        best = next((kinds[k] for k in ("gross", "total", "plain") if k in kinds), None)
        others = [names[i] for k, i in kinds.items() if i != best and k != "tax"]
        if best is not None:
            cols["amount"] = best
            if others:
                note = f"The sum is taken from the column '{names[best]}', not from '{', '.join(others)}'."
        elif "net" in kinds and "tax" in kinds:
            cols["amount"], cols["add"] = kinds["net"], kinds["tax"]
            note = f"No column has the sum with tax, so '{names[kinds['net']]}' and '{names[kinds['tax']]}' are added."
        elif "net" in kinds:
            cols["amount"] = kinds["net"]
            note = f"CAREFUL: the sum is taken from '{names[kinds['net']]}', the only one. If your customers pay tax on top, payments will not fit. Add a column with the sum they pay."
        if "net" in kinds:
            cols["net"] = kinds["net"]
    return names, plain, coins, cols, note


def read_table(path, wanted, required, notes=None):
    try:
        with open(path, "rb") as fh:
            raw = fh.read()
    except OSError as err:
        fail(f"cannot open {path}: {err.strerror}")
    text = None
    for enc in ["utf-16"] if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else ["utf-8-sig", "cp1252"]:
        try:
            text = raw.decode(enc)
            break
        except UnicodeDecodeError:
            continue
    if text is None:
        fail(f"{path} is not a text file. Save it as CSV first")
    text = "".join(c if c in "\t\n\r" or unicodedata.category(c) not in ("Cc", "Cf") else " " for c in text)  # nothing in a file may steer the terminal
    lines = [x for x in text.splitlines() if x.strip()]
    if not lines:
        fail(f"{path} is empty")

    def lacks(cols):
        return [r for r in required if not any(f in cols for f in r)]
    table = start = None
    for cut in sorted(",;\t|", key=lines[0].count, reverse=True):  # many banks write some lines about the account above the header
        reader = csv.reader(io.StringIO(text, newline=""), delimiter=cut)
        read = [(reader.line_num, row) for row in reader if any(c.strip() for c in row)]
        table = table or read
        start = next((n for n, (_, row) in enumerate(read[:40]) if len(row) > 2 and not lacks(columns(row, wanted)[3])), None)
        if start is not None:
            table = read
            break
    names, plain, coins, cols, note = columns(table[start or 0][1], wanted)
    if len(coins) > 1:
        fail(f"{path} has a column for {' and '.join(names[i].upper() for i in coins)}. Put one sum and its currency in each row: amount, currency")
    body = table[(start or 0) + 1:]
    missing = lacks(cols)
    if missing:
        read = f"The header read was: {', '.join(names)[:120]}"
        if wanted is INVOICE and "customer" not in cols and BILLS & set(names):
            fail(f"{path} looks like a list of bills to pay, not of invoices you sent. Nobody on it owes you money. {read}. Give the list of the invoices you sent: number, customer, amount, due")
        guess = guess_columns(names, [row for _, row in body[:20]], [r[0] for r in missing], set(cols.values()))
        fail(f"{path} has no column for: {', '.join(' or '.join(r) for r in missing)}. {read}. " + (f"My guess: {guess}. " if guess else "") + "Rename the column in a copy of the file and run it again")
    if not body:
        fail(f"{path} has a header but no rows, so nothing was checked")
    if note and notes is not None:
        notes.append(note)
    sums = cols.get("amount", cols.get("in"))
    coin = re.search(rf"(?:^|[ (])({COINS})\)?$", names[sums]) if sums is not None and names[sums] != plain[sums] else None
    coin = coin[1].upper() if coin else ""
    cells = [[c.strip() for c in row] for _, row in body]
    texts, sign = [i for i, n in enumerate(names) if n in wanted.get("text", ()) or plain[i] in wanted.get("text", ())], None
    if "text" in wanted:  # the name can stand in a column with any title. One that says the same in each row is about the account
        for i in range(len(names)):
            have = [r[i] for r in cells if i < len(r) and r[i]]
            if have and all(fold(v) in SIGNS for v in have) and len(have) == len(cells):
                sign = i
            elif i not in texts and i not in cols.values() and len(set(have)) > 1 and any(re.search(r"[^\W\d_]{3}", v) for v in have) and not re.search(r"balance|saldo|\biban\b|\bbic\b|account|konto", names[i]):
                texts.append(i)
    rows = []
    for (line, _), row in zip(body, cells):
        out = {f: (row[i] if i < len(row) else "") for f, i in cols.items()}
        if texts:  # the name and the reference often stand in two columns
            out["text"] = " | ".join(row[i] for i in texts if i < len(row) and row[i])
        if coin and not out.get("currency"):
            out["currency"] = coin
        if sign is not None and "in" not in cols and SIGNS[fold(row[sign])] < 0 and out["amount"][:1] not in ("-", "("):
            out["amount"] = "-" + out["amount"]  # all sums without a sign and a column that says debit or credit
        out["at"] = f"{os.path.basename(path)} line {line}"
        rows.append(out)
    return rows


def money(value):
    """A number from 1,234.50, 1.234,50, (12.00) or -$5. None when it is not one. 1,5 and 1.234,5 have a decimal comma."""
    value = re.sub(r"(?i)(?<=\d)\s*cr\.?$", "", (value or "").strip())
    value = re.sub(r"(?i)^(.*\d)\s*dr\.?$", r"-\1", value)
    text = re.sub(r"(?i)(?<![a-z])(?:" + COINS + r"|rs|kr|fr|zl)(?![a-z])\.?|[\s$€£₹'’]", "", value or "")
    minus = text.startswith(("(", "-")) or text.endswith("-")
    text = text.strip("()+-")
    if re.fullmatch(r"\d{1,3}(\.\d{3})+,\d{1,2}|\d+,\d{1,2}", text):
        text = text.replace(".", "").replace(",", ".")
    elif re.fullmatch(r"\d{1,3}(,\d{2,3})*(\.\d+)?|\d+(\.\d+)?|\.\d+", text):
        text = text.replace(",", "")
    else:
        return None
    return -float(text) if minus else float(text)


def read_dates(rows, fields, order, where, usual=None):
    """Fill row[field + '_day']. A file of dates that can be read two ways stops the run, unless one date in it, a dot or the country settles it."""
    parts = []
    for row, field in ((row, field) for row in rows for field in fields):
        text = re.split(r"[ T]\d{1,2}:", row.get(field, ""))[0].strip().rstrip(",")
        day = None
        m = re.fullmatch(r"(\d{1,2})([/.\-])(\d{1,2})[/.\-](\d{4}|\d{2})", text)
        if m:
            parts.append((row, field, int(m[1]), int(m[3]), int(m[4]) + (2000 if len(m[4]) == 2 else 0), m[2]))
        for style in () if m else ("%Y-%m-%d", "%Y/%m/%d", "%d %b %Y", "%d %B %Y", "%b %d, %Y", "%B %d, %Y", "%d-%b-%Y", "%d-%b-%y", "%d %b %y", "%d/%b/%Y", "%Y%m%d", "%Y.%m.%d"):
            try:
                day = dt.datetime.strptime(text, style).date()
                break
            except ValueError:
                pass
        row[field + "_day"] = day
    if parts and order is None:
        first, second = max(p[2] for p in parts), max(p[3] for p in parts)
        order = "dmy" if first > 12 >= second else "mdy" if second > 12 >= first else "dmy" if all(p[5] == "." for p in parts) else usual if max(first, second) <= 12 else None
        if order is None:
            fail(f"dates like 03/04/2026 in {where} can be read two ways. Run again with --dates dmy (3 April) or --dates mdy (March 4)")
    for row, field, one, two, year, _ in parts:
        try:
            row[field + "_day"] = dt.date(year, two, one) if order == "dmy" else dt.date(year, one, two)
        except ValueError:
            pass


@functools.lru_cache(maxsize=None)
def fold(text):
    """Lower case and no accents: a bank writes Cafe for Café."""
    text = text.strip().lower().translate(str.maketrans({"\u00f8": "o", "\u0142": "l", "\u00df": "ss", "\u00e6": "ae"}))
    return "".join(c for c in unicodedata.normalize("NFKD", text.replace("\u00ba", " ").replace("\u00b0", " ")) if not unicodedata.combining(c))


def squash(text):
    return re.sub(r"[^a-z0-9]", "", text.lower())


@functools.lru_cache(maxsize=None)
def words(text, line=False):
    """The words of a name as a bank could write it: no accents, ue = u, no Ltd or GmbH, no initials next to longer words."""
    text = re.sub(r"['\u2019`\u00b4]", "", fold(text))
    text = re.sub(r"aa", "a", re.sub(r"(?<=[aou])e", "", text))
    found = [w for w in re.findall(r"[^\W_]+", text)]
    own = [w for w in found if w not in NOISE] or found
    return tuple([w for w in own if len(w) > 1] if not line and any(len(w) > 3 for w in own) else own)  # "M. and L. Tanner" is Tanner in the bank


@functools.lru_cache(maxsize=None)
def name_level(customer, text):
    """3: the whole name stands there, in any order. 2 to 3: a cut or short form. 1: one word of it. 0: nothing."""
    mine, line = words(customer), words(text, True)
    if not mine or not line:
        return 0
    n = len(mine)
    if any(sorted(line[k:k + n]) == sorted(mine) for k in range(len(line) - n + 1)):
        return 3
    whole = "".join(mine)
    if len(whole) >= 8 and whole in "".join(line) or len(whole) > 12 and whole[:12] in "".join(line):
        return 2.9
    free, hit = list(line), []
    for w in mine:
        same = next((x for x in free if x == w), None) or next((x for x in free if min(len(x), len(w)) >= 3 and (x.startswith(w) or w.startswith(x))), None)
        if same:
            free.remove(same)
            hit.append((w, same))
    good = [w for w, x in hit if w not in GENERIC and min(len(w), len(x)) >= 4]
    if not good:
        return 0
    share = sum(len(w) for w, _ in hit) / len(whole)
    lead = hit[0][0] == next((w for w in mine if w not in GENERIC), mine[0]) or hit[0][0] == mine[0]
    return 2 + share * 0.8 if share >= 0.6 or len(hit) > 1 and lead else 1


def level(i, p):
    """How well the bank line names the customer of this invoice. Their order number is as good as the name."""
    if i.get("po") and number_in(i["po"], p["text"]):
        return 3
    return p["names"].get(i["who"], 0)


def know(rows, invoices):
    """Compare each bank line with each customer once. The best fit wins: "Al Noor Events" is not "Al Noor Trading"."""
    names, start = {i["who"]: i["customer"] for i in invoices}, {}
    for who, name in names.items():
        for w in words(name):
            start.setdefault(w[:3], set()).add(who)
    for p in rows:
        near = set().union(*(start.get(w[:3], ()) for w in words(p["text"], True)))
        got = {who: v for who in sorted(near) if (v := name_level(names[who], p["text"]))}
        best = max(got.values(), default=0)
        p["names"] = {who: v for who, v in got.items() if v == 3 or best < 3 and v >= min(best, 2.9)} if best >= 2 else got
        p["tie"] = 2 <= best < 3 and len(p["names"]) > 1  # a cut name that two customers share says nothing


@functools.lru_cache(maxsize=None)
def number_form(number):
    """The search for an invoice number, or None when it is so short that it would match by accident ("7", "A1")."""
    bits = re.findall(r"[a-z]+|\d+", number.lower())
    if not any(len(b) >= 3 and b.isdigit() for b in bits) and len(squash(number)) < 5:
        return None
    front = r"(?:(?<![a-z0-9])|(?<![a-z])" + WORD + ")" if number.strip().isdigit() else r"(?<![a-z0-9])"  # INV2290 is number 2290
    return max(bits, key=len), re.compile(front + r"[^a-z0-9]*".join(map(re.escape, bits)) + r"(?!\d)")


def number_in(number, text):
    """INV-0042 is found in 'inv 0042' and 'INV0042', never inside a longer number such as 90042 or 00421."""
    form, text = number_form(number), text.lower()
    return form is not None and form[0] in text and form[1].search(text) is not None


def short_numbers(text):
    """The numbers after "RE", "Rechnung" or "INV", also a list: "RE 045, 046 and 047" gives 45, 46, 47."""
    found = set()
    for m in re.finditer(r"(?<![a-z])" + WORD + r"[\W_]*(\d{2,4}(?!\d)(?:\s*(?:,|/|\+|&|and|und|et|y|e|en)\s*(?:" + WORD + r"[\W_]*)?\d{2,4}(?!\d))*)", text.lower()):
        found |= {int(n) for n in re.findall(r"\d+", m[1])}
    return found


@functools.lru_cache(maxsize=None)
def own_number(head, tail):
    """Built once for each invoice: thousands of them are too many for the memory that re has of its own."""
    return re.compile(rf"(?<![a-z]){head}[\W_]*{tail}(?!\d)")


def short_hits(invoices, p):
    """Invoices whose last digits stand in the bank line on their own. Only when no other invoice ends the same."""
    tails = {}
    for i in invoices:
        m = re.search(r"(?:^|\D)(\d{2,4})$", i["number"].strip())
        if m:
            tails.setdefault(int(m[1]), []).append((i, m[1]))
    said, line = short_numbers(p["text"]), fold(p["text"])
    alone = set(re.findall(r"(?<![\d.,])(?<!\d[/-])(?<![^\W\d_])\d{3,4}(?![\w.,/-])", p["text"]))  # without a word before it the name must fit

    def own(i, tail):  # "RP018" for RP/26/018
        head = re.match(r"[a-z]+", fold(i["number"]))
        return head and own_number(head[0], tail).search(line)
    return [i for n, same in tails.items() if len(same) == 1 for i, tail in same
            if i["from"] <= p["date_day"] and (n in said or own(i, tail) or tail in alone and level(i, p) >= 2)]


def took_back(outs, credits, invoices):
    """Take payments away that the bank sent back later. The rest: said in the bank text, but no such payment came in before."""
    gone, unclear = [], []
    for o in sorted(outs, key=lambda o: o["date_day"]):
        text = fold(o["text"])
        said = BACK.search(text) and not NOT_BACK.search(text)
        fee = max(BACK_FEE, 0.03 * o["sum"]) if said else 0  # the bank's own fee may sit in the same line
        same = [p for p in credits if -0.01 < o["sum"] - p["sum"] <= fee + 0.01 and p["date_day"] <= o["date_day"]]
        about = [i for i in invoices if number_in(i["number"], o["text"]) or level(i, o) >= 2]
        near = [p for p in same if any(number_in(i["number"], p["text"]) or level(i, p) >= 2 for i in about)]
        exact = [p for p in same if abs(p["sum"] - o["sum"]) < 0.01]
        pick = [p for p in near if p in exact] or near or (exact if len(exact) == 1 and not about else same if len(same) == 1 and not about else [])
        if said and pick:
            p = max(pick, key=lambda p: p["date_day"])
            credits.remove(p)
            gone.append((p, o))
            continue
        hit = [i for i in invoices if abs(i["sum"] - o["sum"]) < 0.01 and i["from"] <= o["date_day"] and (not about or i in about)] if said else []
        if len(hit) == 1:  # one cheque of a larger deposit came back
            hit[0]["part_back"] = o
        elif near or said and about:  # the same sum went back out without a word, or a word without a payment
            unclear.append(o)
    moved = []
    for p in list(credits):  # our own payment came back to us, or money moved between two accounts in the files
        if any(abs(i["sum"] - p["sum"]) < 0.01 for i in invoices):
            continue
        mine = [o for o in outs if abs(o["sum"] - p["sum"]) < 0.01 and not any(level(i, p) >= 2 or number_in(i["number"], p["text"]) for i in invoices)]
        if BACK.search(fold(p["text"])) and any(0 <= (p["date_day"] - o["date_day"]).days <= 60 for o in mine) or \
                any(o["file"] != p["file"] and abs((p["date_day"] - o["date_day"]).days) <= 5 for o in mine):
            credits.remove(p)
            moved.append(p)
    return gone, unclear, moved


def off(total, got, rates=OFF):
    """Which round percent is missing? None when it is not one of them."""
    return next((r for r in rates if total > got and abs(total * (1 - r / 100) - got) <= (0.51 if got == int(got) and total >= 1000 else 0.02)), None)


def withheld(i, got, rates, wide=False):
    """(percent, of which sum): 10% of the sum before VAT is missing, or of the whole sum."""
    bases = [i["net"]] if i.get("net") else []
    for base in bases + [i["sum"]]:
        lost = i["sum"] - got
        r = next((r for r in rates if lost > 0 and abs(base * r / 100 - lost) <= (0.51 if got == int(got) and lost >= 100 else 0.02)), None)
        if r:
            return r, "net" if bases and base == bases[0] else "all"
    for v in VATS if wide and not bases else ():
        r = next((r for r in rates if abs(i["sum"] / (1 + v / 100) * r / 100 - lost) <= 0.02), None)
        if r:
            return r, f"vat {v}"
    return None


def other_number(number, text):
    """The bank line names an invoice, but not this one."""
    said = re.findall(r"(?<![a-z])" + WORD + r"[\W_]*((?:[a-z]{1,4}[-/ ]?)?\d[\d/-]*\d)", fold(text))
    head = re.match(r"[a-z]+", fold(number))
    said += re.findall(rf"(?<![a-z]){head[0]}[-/ ]?\d[\d/-]*\d", fold(text)) if head else []
    return bool(said) and not number_in(number, text)


def only_the_sum(payments, open_, left, ok):
    """No name and no number: which open invoices have this sum? One invoice, or two to four of one customer. Sets p["fits"], a question and never a payment."""
    def late(i, p):
        return max(0, (p["date_day"] - i["due_day"]).days)  # 0 from the day of the invoice to its due day
    known = {}

    def sums_of(rows):
        """All sums of one to four open invoices of one customer, in order."""
        rows = sorted(rows, key=lambda i: i["due_day"])[:12]
        key = tuple(i["number"] for i in rows)
        if key not in known:
            all_ = sorted(((round(sum(map(left, g)), 2), n, g) for n in (1, 2, 3, 4) for g in itertools.combinations(rows, n)), key=lambda x: x[:2])
            known[key] = [x[0] for x in all_], [x[2] for x in all_]
        return known[key]
    for p in payments:
        mine = [i for i in open_ if ok(i, p) and i["from"] <= p["date_day"]]
        p["fits"] = sorted(([i] for i in mine if abs(left(i) - p["sum"]) < 0.01), key=lambda g: late(g[0], p))
        p["gap"], p["less"], near, sure = 0, [], [], {g[0]["who"] for g in p["fits"]}
        groups = {}
        for i in mine:
            groups.setdefault(i["who"], []).append(i)
        for who, rows in groups.items():
            if who in sure:
                continue
            totals, sets = sums_of(rows)

            def between(low, high):
                return [(round(totals[k] - p["sum"], 2), list(sets[k])) for k in range(bisect.bisect_left(totals, low), bisect.bisect_right(totals, high))]
            same = [g for _, g in between(p["sum"] - 0.009, p["sum"] + 0.009) if len(g) > 1]
            p["fits"] += [g for g in same if len(g) == min(map(len, same))]
            near += [x for x in between(p["sum"] + 0.01, p["sum"] * (1 + FEE_MANY)) if len(x[1]) > 1]
            for r in (1, 2, 3, 4, 5):  # a cash discount on one invoice or on several
                full = p["sum"] / (1 - r / 100)
                near += [x for x in between(full - 0.6, full + 0.6) if off(p["sum"] + x[0], p["sum"], (r,)) and x not in near]
        if not p["fits"] and len(near) == 1:  # a bank fee is possible, but only when there is one way to read it
            p["gap"], p["fits"] = near[0][0], [near[0][1]]
        if len(p["fits"]) > MANY:
            p["ways"], p["fits"] = len(p["fits"]), []
    waiting = [p for p in payments if p["fits"]]
    while waiting:
        sure = [p for p in waiting if len(p["fits"]) == 1]
        if sure:  # a payment that can only be one thing takes that away from the others: single invoices first
            p = min(sure, key=lambda p: (len(p["fits"][0]), p["gap"] > 0))
            for o in waiting:
                rest = [g for g in o["fits"] if not any(i is j for i in g for j in p["fits"][0])]
                if o is not p:
                    o["fits"] = rest or (o["fits"] if len(o["fits"][0]) > 1 else [])
            waiting = [o for o in waiting if o is not p and o["fits"]]
            continue
        clear = [p for p in waiting if all(len(g) == 1 for g in p["fits"]) and late(p["fits"][1][0], p) - late(p["fits"][0][0], p) >= NEARER]
        if not clear:
            break
        clear[0]["less"] = [g[0] for g in clear[0]["fits"][1:]]
        del clear[0]["fits"][1:]
    for p in payments:
        for i in (i for g in p["fits"] for i in g):
            i["maybe"] = i["maybe"] or p


def match(invoices, credits, rates=TAXES):
    """Give each invoice its payments. Strongest proof first, each payment is used once."""
    for i in invoices:
        i["paid"], i["how"], i["maybe"] = [], "", None
    free = list(credits)

    def left(i):
        return round(i["sum"] - sum(p["sum"] for p in i["paid"]), 2)

    def ok(i, p):
        return not (i.get("currency") and p.get("currency")) or i["currency"].upper() == p["currency"].upper()

    def take(i, p, how):
        i["paid"].append(p)
        i["how"] = how
        free.remove(p)

    def share(rows, p, how):
        """One payment for several: each gets its sum, the newest carries what a fee took off. A discount is spread."""
        free.remove(p)
        rest, all_ = p["sum"], round(sum(map(left, rows)), 2)
        cut = p["sum"] / all_ if off(all_, p["sum"]) or p["service"] and all_ > p["sum"] else 1
        for n, i in enumerate(sorted(rows, key=lambda i: i["due_day"]), 1):
            part = round(rest if n == len(rows) else left(i) * cut, 2)
            rest = round(rest - part, 2)
            i["paid"].append({**p, "sum": part})
            i["how"] = how
    for p in list(free):  # the number is in the bank line, whole or short
        whole = [i for i in invoices if ok(i, p) and number_in(i["number"], p["text"])]
        hits = whole + [i for i in short_hits(invoices, p) if ok(i, p) and i not in whole]
        gap = round(sum(map(left, hits)) - p["sum"], 2)
        if len(hits) == 1:
            if whole or abs(gap) < 0.01 or level(hits[0], p) >= 2 or p["service"] and 0 < gap <= CARD_FEE * hits[0]["sum"]:
                take(hits[0], p, "number")
        elif hits and all(left(i) > 0 for i in hits) and (-0.01 < gap <= (CARD_FEE if p["service"] else FEE_MANY) * p["sum"] or off(sum(map(left, hits)), p["sum"])):
            share(hits, p, "number")
        elif hits:
            p["listed"] = hits
    for p in [p for p in free if not p.get("listed") and not p["tie"]]:  # the name is in the bank line and the amount is one invoice, or two to four together
        mine = sorted((i for i in invoices if ok(i, p) and left(i) > 0 and level(i, p) >= 2 and i["from"] <= p["date_day"]),
                      key=lambda i: i["due_day"])
        exact = [i for i in mine if abs(left(i) - p["sum"]) < 0.01]
        cut = mine and level(mine[0], p) < 3  # a cut or short name counts with the right sum only
        if exact and not other_number(exact[0]["number"], p["text"]) or exact and not cut:
            take(exact[0], p, "cut name and amount" if cut else "name and amount")
            continue
        groups = [g for n in (2, 3, 4) for g in itertools.combinations(mine[:12], n) if abs(sum(map(left, g)) - p["sum"]) < 0.01]
        if len(groups) == 1:
            share(groups[0], p, "cut name and amount" if cut else "name, several in one payment")
            continue
        if cut:
            less = [i for i in mine if 0 < left(i) - p["sum"] <= FEE * i["sum"] or withheld(i, p["sum"], rates) and not i["paid"]]
            if len(less) == 1 and not less[0]["maybe"]:
                less[0]["maybe"], less[0]["why"] = p, f"the name is cut or short and {cash(left(less[0]) - p['sum'])} is missing"
            p["who"] = mine[0]["customer"]
            continue
        near = [i for i in mine if 0 < left(i) - p["sum"] <= FEE * i["sum"]]
        close = [g for n in (2, 3, 4) for g in itertools.combinations(mine[:12], n) if 0 < sum(map(left, g)) - p["sum"] <= FEE_MANY * p["sum"]]
        if len(near) == 1:
            take(near[0], p, "name")
        elif not near and not groups and len(close) == 1:
            share(close[0], p, "name, several in one payment")
        elif len(tax := [i for i in mine if not i["paid"] and withheld(i, p["sum"], rates, wide=rates is not TAXES or TAXED.search(fold(p["text"])))]) == 1:
            take(tax[0], p, "name, tax")
        elif len(big := [g for n in (2, 3, 4) for g in itertools.combinations(mine[:12], n) if off(sum(map(left, g)), p["sum"])]) == 1 and not groups:
            share(big[0], p, "name, several in one payment")
        elif len(mine) == 1 and PART.search(fold(p["text"])) and p["sum"] < left(mine[0]) and not other_number(mine[0]["number"], p["text"]):
            take(mine[0], p, "name, a part")
        elif mine:
            p["who"] = mine[0]["customer"]
    for p in free:
        for i in p.get("listed", ()):
            if left(i) > 0 and not i["maybe"]:
                i["maybe"], i["why"] = p, "its number is in this line, but the sum of the numbers named there does not fit"
    nameless = []
    for p in free:  # from somebody you know: paid once more? It is never set against the invoice of somebody else
        known = [i for i in invoices if level(i, p) >= 2] if not p["tie"] else []
        if known and not p.get("listed"):
            p["who"] = p.get("who") or known[0]["customer"]
            again = [i for i in known if ok(i, p) and i["paid"] and left(i) <= 0 and i["from"] <= p["date_day"] and abs(i["paid"][0]["sum"] - p["sum"]) < 0.01
                     and i["paid"][0]["date_day"] <= p["date_day"] and not other_number(i["number"], p["text"])]
            if again:
                p["twice"] = max(again, key=lambda i: i["due_day"])
        elif not known and not p.get("listed") and not p["service"]:
            nameless.append(p)
    only_the_sum(nameless, [i for i in invoices if left(i) > 0 and not i["maybe"]], left, ok)
    return free


def doubts(late, everybody, free, credits, files_start):
    """What in the bank file speaks for a payment of an invoice that looks late? One sentence each in i["doubt"]. A reminder goes out only without one."""
    def came(p):
        return f"{cash(p['sum'])} came in on {p['date_day']} ({p['at']})"

    def ok(i, p, early=0):
        return i["from"] <= p["date_day"] + dt.timedelta(days=early) and (not (i.get("currency") and p.get("currency")) or i["currency"].upper() == p["currency"].upper())
    loose = [p for p in free if not p.get("twice") and not p.get("other")]
    bare = [p for p in loose if not p.get("who") and not p["service"]]  # money that nobody is known for. A LOOK line is a guess, so it stays in
    guess = {id(p) for p in bare if p.get("fits") or p.get("pair")}  # but it counts for another invoice only when the sum fits that one too
    latin = any(re.search("[a-z]", fold(p["text"])) for p in credits)
    blind = len(credits) > 2 and not any(v >= 2 for p in credits for v in p["names"].values()) and not any(i["paid"] for i in everybody)
    direct = {i["who"] for i in everybody for p in i["paid"] if not p["service"]}  # pays by transfer, as far as this file goes
    sums = {}
    small = [p for p in bare if id(p) not in guess][:60]
    for n in (2, 3) if len(small) <= 12 else (2,):
        for g in itertools.combinations(small, n):
            sums.setdefault(round(sum(p["sum"] for p in g), 2), []).append(g)
    def fits(i, owed, p, fresh):
        """The sum of the payment in words, when it can be this invoice: the same, less a tax or less a fee."""
        gap = owed - p["sum"]
        if abs(gap) < 0.01:
            return "the same sum"
        t = withheld(i, p["sum"], TAXES, wide=TAXED.search(fold(p["text"]))) if fresh else None
        if t:
            return f"this sum less {t[0]:g}%: tax held back or a discount?"
        return f"this sum less {cash(gap)}: a fee?" if 0 < gap <= max(FEE * owed, min(BACK_FEE, 0.15 * owed)) else None

    def swapped(i, owed):
        """A payment that went to another invoice of the same customer by its name only and could be this one as well."""
        for j in everybody:
            for p in j["paid"] if j["who"] == i["who"] and j is not i and "name" in j["how"] else ():
                if ok(i, p) and fits(i, owed, p, not i["paid"]) and (abs(j["sum"] - p["sum"]) > 0.01 or any(ok(j, q) and fits(j, j["sum"], q, True) for q in bare)):
                    return f"{came(p)} from them. It was counted for {j['number']}, but it can be this one"
        return None
    for i in late:
        owed, why = i["left"], swapped(i, i["left"])

        def less(p):
            word = fits(i, owed, p, not i["paid"])
            return word if word == "the same sum" or not (p.get("fits") and not p["gap"]) else None  # its sum is another invoice to the cent
        if i.get("part_back"):
            o = i["part_back"]
            why = f"the bank sent {cash(o['sum'])} back on {o['date_day']} ({o['at']}), the sum of this invoice. A cheque that bounced? Call first"
        if not why and i.get("twin"):
            why = f"{i['twin']['number']} is the same sum for the same customer a few days apart. That one is paid. Did you send it twice?"
        if not why and (i.get("extra") or i.get("credit")):
            why = f"they paid {i['extra']}. Settle that first" if i.get("extra") else f"your list has a credit note for them ({i['credit']}). Take it off first"
        if not why and i["listed_as"] and not i.get("back"):
            why = i["listed_as"]
        if not why and i["paid"] and any(LESS.search(fold(p["text"])) for p in i["paid"]):
            why = f"their payment says that something was taken off ({i['paid'][-1]['at']}). Read that line and find out what was agreed"
        if not why and i["paid"] and (t := withheld(i, i["sum"] - owed, TAXES)):
            why = f"exactly {t[0]:g}% is missing: tax held back, a discount or a part you agreed to wait for?"
        if not why:
            p = next((p for p in loose if level(i, p) >= 1 and ok(i, p, 60) and id(p) not in guess), None)
            why = p and f"{came(p)}" + (", the name is cut and fits more than one customer" if p["tie"] else " from them" if level(i, p) >= 2 else " and names a part of theirs") + ". It has no invoice yet"
        if not why:  # 21,700 crowns for an invoice of 1,950 euro
            p = next((p for p in loose if (level(i, p) >= 1 or p in bare) and i["from"] <= p["date_day"] and not ok(i, p)), None)
            why = p and f"{came(p)} in another currency{' from them' if level(i, p) >= 1 else ', with no name you know'}. The sums cannot be compared here"
        if not why:
            p = next((p for p in bare if ok(i, p) and less(p)), None)
            why = p and f"{came(p)} with no name you know. That is {less(p)}"
        why = why or i.get("pair")
        if not why:
            p = next((p for p in free if p.get("ways") and p["sum"] >= owed and ok(i, p)), None)
            why = p and f"{came(p)} with no name you know. It can be this invoice with others"
        if not why:
            g = next((g for x in (owed, round(owed - 0.01, 2), round(owed + 0.01, 2)) for g in sums.get(x, ()) if all(ok(i, p) for p in g)), None)
            why = g and f"{' and '.join(cash(p['sum']) for p in g)} came in with no name you know ({', '.join(p['at'] for p in g)}). Together that is this sum"
        if not why:
            p = next((p for p in bare if ok(i, p) and (p["sum"] >= owed * (1 - FEE) and id(p) not in guess and NO_NAME.search(fold(p["text"])) or abs(p["sum"] * 2 - owed) < 0.02)), None)
            why = p and f"{came(p)}" + (". Half of this sum, with no name you know" if abs(p["sum"] * 2 - owed) < 0.02 else ", a cheque or cash with no name. Look whose it was")
        if not why:
            pays = [p for p in loose if p["service"] and ok(i, p)]
            fit = next((p for p in pays if any(o is i for o in p.get("sales", ()))), None)
            big = next((p for p in pays if p["sum"] >= owed * (1 - CARD_FEE) and (i["who"] not in direct or p["sum"] <= owed)), None)
            if fit or big:
                why = f"{came(fit or big)} from a card or payout service" + (f". That is {' + '.join(o['number'] for o in fit['sales'])} less a fee" if fit else "") + ". Look in the list of the service who paid"
        if not why and not re.search("[a-z]", fold(i["customer"])) and latin and bare:
            why = "the bank writes in other letters than your list, so the names cannot be compared. Look for the sum yourself"
        if not why and blind and any(p["sum"] >= owed * (1 - FEE) for p in bare):
            why = "no line of the bank names any of your customers, so the names cannot be compared. Look for the sum yourself"
        i["old"] = ""
        if i["due_day"] < files_start and not i["paid"]:
            i["old"] = f"it was due before the bank export starts ({files_start}). Look in an older export"
        i["doubt"] = why


def load_rates():
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "references", "late-payment-rates.csv")
    with open(path, encoding="utf-8-sig", newline="") as fh:
        return list(csv.DictReader(fh))


def law_adds(owed, due, today, place, rates):
    """(interest, fixed sum text, days counted, days with no rate in the table, rate text). None: no table for the place."""
    mine = [r for r in rates if r["place"] == place]
    if not mine:
        return None
    late_from, days, total, used = due + dt.timedelta(days=1), 0, owed, []
    if place == "uk":  # one rate for the whole time: the one of the half-year in which the debt became late
        r = next((r for r in mine if r["from"] <= late_from.isoformat() <= r["to"]), None)
        spans = [(r, late_from, today)] if r else []
    else:
        spans = [(r, max(late_from, dt.date.fromisoformat(r["from"])), min(today, dt.date.fromisoformat(r["to"]))) for r in mine]
    for r, a, b in spans:
        n = (b - a).days + 1
        if n > 0:
            rate = float(r["rate"]) / 100
            total = total * (1 + rate / 12) ** (n / 30.4375) if place == "india" else total + owed * rate / 365 * n
            days += n
            used.append(r["rate"] + "%")
    fixed = mine[0]["fixed"]
    if fixed == "uk":
        fixed = f"{40 if owed < 1000 else 70 if owed < 10000 else 100} GBP"
    return total - owed, fixed, days, (today - due).days - days, " then ".join(used)


def cash(x):
    return f"{x:,.2f}"


MESSAGES = (  # days late, name, text
    (1, "1 friendly", "Subject: {numbers}\n\nHi [first name],\n\n{list}\n\n{was} due and I cannot see {rest} yet. Is it on its way? If something on the "
     "invoice is wrong, tell me and I fix it today.\n\nBank details are on the invoice. Please put {ref} in the reference."),
    (8, "2 a date", "Subject: {numbers}: which day will it be paid?\n\nHi [first name],\n\n{list}\n\nThis is still open. Which day will it be paid? One line with the "
     "date is enough. If somebody else approves payments, who is it? I write to them directly."),
    (15, "3 the law", "Subject: {numbers}: {days} days late\n\nHi [first name],\n\n{list}\n\n{law}I would rather have the invoice paid than add to it. If it arrives by "
     "[day, 5 working days from now], I leave the extra out.\n\nIf cash is tight, offer me two dates and two amounts today."),
    (31, "4 last step", "Subject: Final reminder: {numbers}\n\nHi [first name],\n\n{list}\n\nI have written several times and have no date from you. If {full} "
     "is not here by [day, 7 days from now], I [pause the work / close the access] and take the next formal step.{law2}\n\nYou can still stop this with one "
     "payment, or with two dates in writing."))


def line_for(i, currency):
    """The invoice in a message. After a part payment it says what came in, or the customer thinks you missed it."""
    due = f"due {i['due_day'].day} {i['due_day']:%B %Y}"
    if i.get("back") and not i["paid"]:
        p, o = i["back"]
        return (f"{i['number']}: {cash(i['left'])}{currency}, {due}. Your payment of {p['date_day'].day} {p['date_day']:%B %Y} came back from the bank "
                f"on {o['date_day'].day} {o['date_day']:%B %Y}")
    if not i["paid"]:
        return f"{i['number']}: {cash(i['left'])}{currency}, {due}"
    day = max(p["date_day"] for p in i["paid"])
    when = f"on {day.day} {day:%B %Y}"
    return (f"{i['number']}: {cash(i['left'])}{currency} of {cash(i['sum'])} is still open, {due}. {cash(sum(p['sum'] for p in i['paid']))} came in"
            + (f" {when}" if len(i["paid"]) == 1 else f", the last of it {when}") + ", thank you.")


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("invoices")
    ap.add_argument("bank", nargs="+")
    ap.add_argument("--country", default="")
    ap.add_argument("--today", default="")
    ap.add_argument("--dates", choices=("dmy", "mdy"))
    ap.add_argument("--messages", action="store_true")
    ap.add_argument("--withheld", type=float, default=0)
    ap.add_argument("--checked", default="")
    a = ap.parse_args(argv)
    try:
        today = dt.date.fromisoformat(a.today) if a.today else None
    except ValueError:
        fail(f"--today {a.today!r} is not a date like 2026-12-31")
    if a.withheld and not 0 < a.withheld < 50:
        fail(f"--withheld {a.withheld:g} is not a percent like 10")
    rates = load_rates()
    places = {r["place"] for r in rates}
    usual = "dmy" if a.country else None  # each country in the table writes the day first
    invoices = read_table(a.invoices, INVOICE, (("number",), ("customer",), ("amount",), ("due", "date")), notes := [])
    credits, unread, outs, days, waiting = [], [], [], [], []
    for path in a.bank:
        rows = read_table(path, BANK, (("date",), ("text",), ("amount", "in")))
        read_dates(rows, ("date",), a.dates, path, usual)
        days += [r["date_day"] for r in rows if r["date_day"]]
        for r in rows:
            r["file"] = path
            state = fold(r.get("state", ""))
            v = money(r.get("in") or r.get("amount") or "")
            if "in" in r and not r["in"]:
                v = 0.0
            if v is None or r["date_day"] is None:
                unread.append(f"{r['at']}: the {'amount' if v is None else 'date'} could not be read")
            elif re.search(r"declin|fail|revert|cancel|denied|expired|abgelehnt|refuse|rechaz", state):
                unread.append(f"{r['at']}: the bank says {state!r}, so it is not counted")
            elif v > 0:
                (waiting if re.search(r"pending|vorgemerkt|en attente|pendiente|in attesa", state) else credits).append({**r, "sum": v})
            else:
                outs.append({**r, "sum": abs(money(r.get("out") or "") or v)})
    if not credits:
        fail("no money coming in was found in the bank export. Is it the right account, and are payments in shown as positive numbers?")
    read_dates(invoices, ("due", "date"), a.dates, a.invoices, usual)
    good, seen, minus = [], {}, {}
    for i in invoices:
        i["sum"], i["net"] = money(i["amount"]), money(i.get("net", ""))
        if i["sum"] is not None and "add" in i:
            i["sum"] = round(i["sum"] + (money(i["add"]) or 0), 2)
        i["who"] = "".join(words(i["customer"])) or fold(i["customer"])
        if (i["sum"] or 0) < 0:
            minus[i["who"]] = i["number"] or i["at"]
        i["place"] = (i.get("country") or a.country).strip().lower()
        i["place"] = {"gb": "uk", "united kingdom": "uk", "the netherlands": "netherlands", "czech republic": "czechia"}.get(i["place"], i["place"])
        guess = i["due_day"] is None and not i.get("due") and i["date_day"] is not None
        terms = re.search(r"\d{1,3}", i.get("terms", ""))
        if guess and terms:  # "pay within 30 days"
            i["due_day"], guess = i["date_day"] + dt.timedelta(days=int(terms[0])), False
        if guess:
            i["due_day"] = i["date_day"] + dt.timedelta(days=45 if i["place"] == "india" else 30)
        if i["sum"] is None or i["sum"] <= 0 or i["due_day"] is None or not i["number"]:
            unread.append(f"{i['at']}: invoice {i['number'] or 'with no number'} has no readable " +
                          ("amount above 0" if i["sum"] is None or i["sum"] <= 0 else "due date" if i["due_day"] is None else "number"))
            continue
        if squash(i["number"]) in seen:
            unread.append(f"{i['at']}: invoice number {i['number']} is there twice (first on {seen[squash(i['number'])]}), second one not counted")
            continue
        seen[squash(i["number"])] = i["at"]
        hold = i.get("hold", "").lower()
        if hold not in YES + NO:
            unread.append(f"{i['at']}: hold says {hold!r}, read as yes so nobody is chased by mistake")
        asked = i.get("asked", "")
        if asked and not asked.isdigit():
            unread.append(f"{i['at']}: asked says {asked!r}, not a number. Read as 0")
        i["asked"] = int(asked) if asked.isdigit() else 0
        i["held"], i["guess"] = hold not in NO, guess
        i["from"] = i["date_day"] or dt.date.min
        good.append(i)
    if not good:
        fail("no invoice could be read:\n  " + "\n  ".join(unread))
    today = today or max(days)
    received = len(credits)
    checked = {squash(x) for x in a.checked.split(",") if x.strip()}
    if strange := checked - {squash(i["number"]) for i in good} - {"payouts"}:
        fail(f"--checked: {', '.join(sorted(strange))} is not in the invoice list. Give invoice numbers with a comma between them, or the word payouts")
    know(credits + waiting + outs, good)
    gone, unclear, moved = took_back(outs, credits, good)
    for p in credits + waiting:
        p["service"] = bool(SERVICE.search(fold(p["text"]))) and 3 not in p["names"].values()
    taxes = (a.withheld, *TAXES) if a.withheld else TAXES
    free = match(good, credits, taxes)
    for p, o in gone:
        mine = [i for i in good if number_in(i["number"], p["text"] + " " + o["text"])] or [
            i for i in good if max(level(i, p), level(i, o)) >= 2 and abs(i["sum"] - p["sum"]) < 0.01]
        for i in mine:
            i["back"] = (p, o)
    twice = [p for p in free if p.get("twice")]
    late, soon, short, over, paid, look, tax = [], [], [], [], [], [], []
    same = {}
    for i in good:  # the same percent missing again and again is no debt
        got = round(sum(p["sum"] for p in i["paid"]), 2)
        i["tax"] = withheld(i, got, taxes, wide=True) if 0 < got < i["sum"] and not (any(LESS.search(fold(p["text"])) for p in i["paid"]) and not any(TAXED.search(fold(p["text"])) for p in i["paid"])) else None
        i["rate"] = i["tax"] and (i["tax"][0], i["tax"][1] if i["tax"][1].startswith("vat") else "")
        for key in ((i["who"], i["rate"]), (None, i["rate"])) if i["tax"] else ():
            same[key] = same.get(key, 0) + 1
    for i in good:
        got = round(sum(p["sum"] for p in i["paid"]), 2)
        i["left"], i["late"] = round(i["sum"] - got, 2), (today - i["due_day"]).days
        if i["left"] < 0:
            over.append(i)
        elif i["left"] == 0:
            paid.append(i)
        elif i["maybe"] and squash(i["number"]) not in checked:
            look.append(i)
        elif i["tax"] and (i["tax"][0] == a.withheld or any(TAXED.search(fold(p["text"])) for p in i["paid"]) or same[i["who"], i["rate"]] > 1 or same[None, i["rate"]] > 2):
            tax.append(i)
        elif i["paid"] and i["left"] <= FEE * i["sum"]:
            short.append(i)
        elif i["late"] > 0:
            late.append(i)
        else:
            soon.append(i)

    def cur(i):
        return (" " + i["currency"].upper()) if i.get("currency") else ""

    def total(rows):
        sums = {}
        for i in rows:
            sums[cur(i)] = sums.get(cur(i), 0) + i["left"]
        return " + ".join(cash(v) + c for c, v in sorted(sums.items())) or "0"
    last = max(days)
    def n(count, word):
        return f"{count} {word}{'' if count == 1 else 's'}"
    print(f"{n(len(good), 'invoice')}, {n(received, 'payment')} in, {n(len(outs) - len(gone), 'line')} of money out left alone. Last payment in: {max((p['date_day'] for p in credits), default='none')}.")
    print(f"Counted to {today}" + ("." if a.today else ", the last day of the bank export. Another day: --today 2026-12-31."))
    for note in notes:
        print(note)
    if (today - last).days > 7:
        print(f"CAREFUL: the bank export ends {(today - last).days} days ago. Get a fresh one before you write to anybody.")
    before = [i["number"] for i in late + look if squash(i["number"]) not in checked and i["date_day"] and i["date_day"] < min(days)]
    if before:
        print(f"CAREFUL: the bank export starts on {min(days)}. {', '.join(before)} {'is' if len(before) == 1 else 'are'} older: a payment before that day is not in it. Look there first.")
    taken = {id(i["maybe"]) for i in good if i["maybe"]}
    rest = [p for p in free if id(p) not in taken and not p.get("fits") and not p.get("twice") and not p["service"]]
    payouts = [p for p in free if p["service"] and id(p) not in taken]
    for p in (p for p in rest if not p.get("who") and not p.get("ways")):  # one owner of two firms may pay for both. A question only
        two = [g for g in itertools.combinations(late[:40], 2) if abs(g[0]["left"] + g[1]["left"] - p["sum"]) < 0.01 and squash(g[0]["customer"]) != squash(g[1]["customer"])
               and all(i["from"] <= p["date_day"] and (not p.get("currency") or not i.get("currency") or p["currency"].upper() == i["currency"].upper()) for i in g)]
        if len(two) == 1:
            p["pair"] = two[0]
            for i in two[0]:
                i["pair"] = f"LOOK FIRST: {cash(p['sum'])} came in on {p['date_day']} ({p['at']}). That is {' + '.join(o['number'] for o in two[0])}"
    extra = {}
    for i in over:
        extra.setdefault((i["who"], cur(i)), []).append(f"{cash(-i['left'])}{cur(i)} too much on {i['number']}")
    for p in twice:
        i = p["twice"]
        extra.setdefault((i["who"], cur(i)), []).append(f"{cash(p['sum'])}{cur(i)} perhaps twice for {i['number']}")
    for i in late:
        i["extra"], i["credit"] = " and ".join(extra.get((i["who"], cur(i)), [])), minus.get(i["who"])
        said, got = fold(i.get("said", "")), round(i["sum"] - i["left"], 2)
        listed = money(said) if re.search(r"\d", said) else None
        i["listed_as"] = (f"your own list says that {cash(listed)} came in, the bank file shows {cash(got)}" if listed and listed > got + 0.01 else
                          f"your own list says {i['said']!r}, the bank file does not show it" if not listed and (PAID_WORD.match(said) or DROP_WORD.search(said)) else "")
        i["twin"] = next((o for o in paid if o["who"] == i["who"] and o["sum"] == i["sum"] and o["date_day"] and i["date_day"] and abs((o["date_day"] - i["date_day"]).days) <= TWIN), None)
    for p in payouts:  # is it one invoice or two or three less the fee?
        for k in (1, 2, 3):
            hit = [g for g in itertools.combinations([i for i in late if i["from"] <= p["date_day"]][:40], k) if -0.01 < sum(i["left"] for i in g) - p["sum"] <= CARD_FEE * p["sum"]]
            if hit:
                p["sales"] = list(min(hit, key=lambda g: sum(i["left"] for i in g)))
                break
    for p in free:  # it names an invoice that is not in the list, and no open sum fits
        p["other"] = OTHER.search(fold(p["text"])) and all(other_number(i["number"], p["text"]) for i in good) and not any(abs(i["left"] - p["sum"]) < 0.01 for i in late)
        p["own"] = OWN.search(fold(p["text"])) and max(p["names"].values(), default=0) < 2 and not any(abs(i["left"] - p["sum"]) < 0.01 for i in late)
    see = [p for p in free + waiting if not p.get("own") and not ("payouts" in checked and p["service"])]
    doubts(late, good, see, credits, min(days))
    for i in late:
        i["doubt"] = None if squash(i["number"]) in checked else i["doubt"]
    clear, unsure = [i for i in late if not i["doubt"]], [i for i in late if i["doubt"]]
    nobody = sum(p["sum"] for p in see if not p.get("who") and not p.get("twice") and not p.get("other") and (not p["service"] or p.get("sales")) and not p.get("fits"))
    share = nobody / (sum(p["sum"] for p in credits) or 1)
    stop = (f"{len(unsure)} of {n(len(late), 'late invoice')} may be paid" if len(unsure) > THIRD * len(late) else
            f"{share:.0%} of the money in has no owner yet" if clear and share > THIRD and nobody >= min(i["left"] for i in clear) * (1 - FEE) else "")

    def show(i):
        part = f" ({cash(sum(p['sum'] for p in i['paid']))} of {cash(i['sum'])} came in)" if i["paid"] else ""
        print(f"  {i['number']}  {i['customer']}  {cash(i['left'])}{cur(i)}  {i['late']} days late{part}" + ("  ON HOLD, do not chase" if i["held"] else "") +
              ("  due date assumed: none on the invoice" if i["guess"] else ""))
        i["law"] = ""
        if i["doubt"]:
            print(f"      LOOK FIRST: {i['doubt'].replace('LOOK FIRST: ', '')}")
            return
        kind = i.get("type", "").strip().lower()
        if kind in ("consumer", "private", "person"):
            print("      law: a private person, so no statutory interest between businesses. Your contract decides")
        elif i["place"]:
            r = law_adds(i["left"], i["due_day"], today, i["place"], rates)
            if r is None:
                print(f"      law: no rate for {i['place']!r} in the table. Your contract decides, ask locally")
            elif not r[2]:
                print(f"      law: no rate in the table for these days ({i['late']} days). Look it up before you name a sum")
            else:
                gap = f", {r[3]} earlier or later days not counted: no rate in the table" if r[3] else ""
                i["law"] = f"{cash(r[0])}{cur(i)} interest" + (f" and a fixed {r[1]}" if r[1] else "")
                print(f"      law adds: {i['law']} ({r[4]} a year, {r[2]} days{gap})" +
                      (". Only with a Udyam registration" if i["place"] == "india" else ""))
    if stop:
        print(f"\nNOT SURE: {total(late)} on {n(len(late), 'invoice')} look late, but {stop}. Write to nobody before you have looked. Largest first:")
    else:
        print(f"\nLATE: {total(clear)} on {n(len(clear), 'invoice')}" + (". Largest first:" if clear else ""))
    for i in sorted(late if stop else clear, key=lambda i: -i["left"]):
        show(i)
    if unsure and not stop:
        print(f"\nNOT SURE, not in the LATE sum: {total(unsure)} on {n(len(unsure), 'invoice')}. Something speaks for a payment:")
        for i in sorted(unsure, key=lambda i: -i["left"]):
            show(i)
    if not a.country and not any(i["place"] for i in late) and clear:
        print("  Add --country (uk, india or an EU country) to see what the law lets you add.")
    if gone:
        print("\nCAME BACK from the bank, so it is not paid. Call first, a cheque can also come back by mistake:")
        for p, o in gone:
            whose = [i for i in good if i.get("back") == (p, o)]
            print(f"  {', '.join(i['number'] + '  ' + i['customer'] for i in whose) or 'no invoice fits'}  {cash(p['sum'])} in on {p['date_day']} ({p['at']}), back on {o['date_day']} ({o['at']})")
    if tax:
        print("\nSHORT BY A ROUND PERCENT: looks like tax withheld at source, not a debt. Ask for the certificate. (A discount you agreed looks the same.)")
        for i in tax:
            print(f"  {i['number']}  {i['customer']}  {cash(i['left'])}{cur(i)} missing of {cash(i['sum'])} = {i['tax'][0]:g}%" + ("" if i["tax"][1] == "all" else " of the sum before tax"))
    cut = [i for i in paid if i["how"] == "cut name and amount"]
    if cut:
        print("\nPAID, by a cut or short name and the right sum. A quick look is enough: " + ", ".join(f"{i['number']} ({i['paid'][0]['at']})" for i in cut) + ".")
    if short:
        print("\nPAID SHORT, maybe a bank or card fee. Ask once, or book it as a fee:")
        for i in short:
            print(f"  {i['number']}  {i['customer']}  {cash(i['left'])}{cur(i)} missing of {cash(i['sum'])}")
    if over:
        print("\nPAID TOO MUCH or twice. Tell them before they find out:")
        for i in over:
            print(f"  {i['number']}  {i['customer']}  {cash(-i['left'])}{cur(i)} too much, {len(i['paid'])} payments ({', '.join(p['at'] for p in i['paid'])})")
    if twice:
        print("\nTHE SAME SUM AGAIN. Ask, or find the invoice that is not in your list:")
        for p in twice:
            i, first = p["twice"], p["twice"]["paid"][0]
            print(f"  PAID TWICE? You may owe {i['customer']} the sum back: {cash(p['sum'])}{cur(i)} for {i['number']} came in on {first['date_day']} ({first['at']}) and again on {p['date_day']} ({p['at']})")
    if look:
        plain = not any(i.get("why") or i["maybe"].get("gap") for i in look)
        print("\nLOOK before you chase: " + ("the same amount came in, but no name or number fits:" if plain else "money came in that fits, but the name, the number or a small part of the sum does not:"))
        for i in look:
            p = i["maybe"]
            if not p.get("fits") or len(p["fits"]) == len(p["fits"][0]) == 1 and not p["gap"]:
                why = i.get("why") or "; ".join(f"{o['number']} of {o['customer']} fits too, but is dated further away" for o in p.get("less", ()))
                print(f"  {i['number']}  {i['customer']}  {cash(i['left'])}{cur(i)}  = {p['at']}, {p['date_day']}" + (f" ({why})" if why else ""))
        for p in (p for p in free if p.get("fits") and not (len(p["fits"]) == len(p["fits"][0]) == 1 and not p["gap"])):
            ways = " or ".join(" + ".join(i["number"] for i in g) + f" of {g[0]['customer']}" for g in p["fits"])
            print(f"  {cash(p['sum'])}{cur(p['fits'][0][0])} = {ways}" + (f", {cash(p['gap'])} short" + (f" ({r:g}% off)" if (r := off(p["sum"] + p["gap"], p["sum"])) else "") if p["gap"] else "") + (". More than one fits, so nothing is decided" if len(p["fits"]) > 1 else "") +
                  f". Paid under another name? Ask before you chase. ({p['at']}, {p['date_day']})")
        print(f"  Not in the LATE sum: {total(look)} on {n(len(look), 'invoice')}, until you know.")
    if unclear:
        print("\nLOOK, money may have gone back to a customer. Read these lines yourself:")
        for o in unclear[:20]:
            print(f"  {o['date_day']}  {cash(o['sum'])} out  {o['at']}")
    if rest:
        print(f"\nMONEY IN WITH NO INVOICE: {cash(sum(p['sum'] for p in rest))} in {n(len(rest), 'payment')}. Your accountant will ask what each one is:")
        for p in rest[:20]:
            print(f"  {p['date_day']}  {cash(p['sum'])}  {p['at']}" + (f"  (from {p['who']}, fits none of their open invoices)" if p.get("who") else "  = " + " + ".join(f"{i['number']} of {i['customer']}" for i in p["pair"]) + "? One owner for both? Ask before you chase" if p.get("pair") else f"  (fits your open invoices in {p['ways']} ways, so it proves nothing)" if p.get("ways") else "  (interest, a refund or your own transfer?)" if p.get("own") else ""))
        if len(rest) > 20:
            print(f"  and {len(rest) - 20} more")
    if payouts:
        print(f"\nCARD AND PAYOUT SERVICES: {cash(sum(p['sum'] for p in payouts))} in {n(len(payouts), 'payment')}. Each is money of many sales less the fee, so none is matched to one invoice. "
              "Export the list of the service and give it as one more bank file: it says who paid.")
    if moved:
        print(f"\nLEFT OUT, money of your own that moved between two accounts or came back to you: {n(len(moved), 'line')} ({', '.join(p['at'] for p in moved[:4])}{' and more' if len(moved) > 4 else ''}).")
    if waiting:
        print(f"\nSTILL PENDING at the bank, not counted: {', '.join(cash(p['sum']) + ' (' + p['at'] + ')' for p in waiting[:20])}")
    tails = sorted({int(m[1]) for i in good if (m := re.search(r"(\d{2,})$", i["number"].strip()))})
    gaps = [n for a, b in zip(tails, tails[1:]) if b - a <= 3 for n in range(a + 1, b)]
    if gaps and len(gaps) <= 5:
        print(f"\nNUMBERS MISSING in the invoice list: {', '.join(map(str, gaps))}. Never sent, cancelled or forgotten?")
    print(f"\nNot due yet: {total(soon)} on {n(len(soon), 'invoice')}. Paid in full: {len(paid)}.")
    if unread:
        print(f"\nNOT CHECKED ({len(unread)}):\n  " + "\n  ".join(unread))
    if a.messages:
        send = [i for i in clear if not i["held"] and (not i["old"] and not stop or squash(i["number"]) in checked)]
        wait = [i for i in late if (i["doubt"] or i["old"]) and squash(i["number"]) not in checked and not i["held"]]
        if stop and late:
            print(f"\nNO MESSAGES: {stop}. A reminder could reach somebody who has paid. Look at the lines above, then run it again with --checked and the numbers "
                  "you have looked up and found unpaid (--checked 101,102)" + (". The word payouts stands for the list of the card service" if payouts else "") + ".")
        elif wait:
            print("\nNO MESSAGE YET. Look first, then run it again with --checked and the number:")
            for i in wait:
                print(f"  {i['number']}  {i['customer']}: {(i['doubt'] or i['old']).replace('LOOK FIRST: ', '')}")
        if send and not any(i["asked"] for i in late):
            print("\nNo invoice says how often you asked, so everybody gets the first message. Keep the count in a column called asked.")
        groups = {}
        for i in send:
            groups.setdefault(i["customer"].lower(), []).append(i)
        for rows in sorted(groups.values(), key=lambda g: -max(i["late"] for i in g)):
            rows.sort(key=lambda i: i["due_day"])
            days = rows[0]["late"]
            step = [m for n, m in enumerate(MESSAGES) if n == 0 or (days >= m[0] and n <= max(i["asked"] for i in rows))][-1]
            laws = "; ".join(f"{i['number']}: {i['law']}" for i in rows if i["law"])
            law = f"The law lets me add this for late payment ({laws}). " if laws else ""
            print(f"\n--- {rows[0]['customer']}, message {step[1]} ---")
            print(step[2].format(numbers=", ".join(i["number"] for i in rows) if len(rows) < 4 else f"{len(rows)} open invoices", days=days,
                                 ref="the invoice number" if len(rows) == 1 else "the invoice numbers",
                                 was="It was" if len(rows) == 1 else "They were", law=law, law2=" " + law.strip() if law else "",
                                 rest="the rest" if any(i["paid"] for i in rows) else "the payment", full="the rest" if any(i["paid"] for i in rows) else "the full amount",
                                 list="\n".join(line_for(i, cur(i)) for i in rows)))
    return 1 if late or look or short or tax or over or twice or unread or gone or unclear else 0


if __name__ == "__main__":
    sys.exit(main())
