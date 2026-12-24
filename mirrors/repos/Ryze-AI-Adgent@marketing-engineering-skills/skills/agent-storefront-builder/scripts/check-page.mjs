// What a program without JavaScript finds on a page: node check-page.mjs URL [URL ...]
import { buildCopy } from "./agent-storefront.mjs";

const FACTS = {
  product: {
    price: /"price"\s*:\s*"?\d|itemprop=["']price["']|[$€£]\s?\d/i,
    currency: /"priceCurrency"\s*:\s*"[A-Z]{3}"|itemprop=["']priceCurrency["']/,
    stock: /schema\.org\/(InStock|OutOfStock|PreOrder|BackOrder|SoldOut|LimitedAvailability)|in stock|sold out|out of stock/i,
    "buy path": /<form[^>]+action=["'][^"']*(cart|basket|checkout)|href=["'][^"']*(add-to-cart|\/cart\/|checkout)/i,
    "shipping link": /<a\s[^>]*>[^<]*(shipping|delivery)[^<]*</i,
    "returns link": /<a\s[^>]*>[^<]*(returns?|refund)[^<]*</i,
  },
  list: { "product links": /href=["'][^"']*\/(products?|p|shop|item)\/[^"']+/i, prices: /[$€£]\s?\d|"price"\s*:/i },
  policy: { "days or cost in text": /\b\d+\s*(business\s*)?days?\b|[$€£]\s?\d/i },
};

for (const url of process.argv.slice(2)) {
  const res = await fetch(url, { headers: { "user-agent": "page-check/1.0" }, signal: AbortSignal.timeout(15000) }).catch((e) => ({ status: e.name }));
  if (res.status !== 200) { console.log(`${url}\tHTTP ${res.status}\tblocked or broken: agents may get the same`); continue; }
  const html = await res.text();
  const visible = html.replace(/<script(?![^>]*ld\+json)[\s\S]*?<\/script>/gi, "");
  const type = /shipping|return|refund|policy|policies/i.test(new URL(url).pathname) ? "policy" : /"@type"\s*:\s*\[?\s*"Product(Group)?"/.test(html) || /\/products?\/|\/p\//.test(url) ? "product" : "list";
  const missing = Object.entries(FACTS[type]).filter(([, re]) => !re.test(visible)).map(([name]) => name);
  const verdict = missing.length ? "fix source" : "pass";
  const copy = type === "product" ? (buildCopy(html, url) ? "yes" : "no: markup incomplete") : "not needed";
  console.log(`${url}\tHTTP 200\t${type}\tmissing: ${missing.join(", ") || "none"}\t${verdict}\tcopy possible: ${copy}`);
}
