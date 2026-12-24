// Gives recognised AI agents a plain-HTML copy of a product page; everyone else gets the normal page.
// For sites that are not hosted on Shopify. The copy is built from the page's own Product markup,
// so price, currency and stock come from the same response a person would get.
//
// Cloudflare: deploy as a Worker on a Route (not a Custom Domain, where fetch(request) could call itself).
// Vercel, Netlify and others: call handle(request, { TRUSTED_IP_HEADER }, fetchOrigin) from the middleware.
// TRUSTED_IP_HEADER must be a header your host overwrites itself, or anyone can fake an address.

const SIGNERS = {
  "https://chatgpt.com": "chatgpt",
  "https://muse.ai": "muse",
};
const SAIL = "https://claude.com/.well-known/sail";
const IP_AGENTS = [
  { token: "Claude-Agent", list: SAIL, parse: (t) => sailPrefixes(t, "Claude-Agent") },
  { token: "Claude-User", list: SAIL, parse: (t) => sailPrefixes(t, "Claude-User") },
  { token: "ChatGPT-User", list: "https://openai.com/chatgpt-user.json", parse: jsonPrefixes },
  { token: "Perplexity-User", list: "https://www.perplexity.ai/perplexity-user.json", parse: jsonPrefixes },
];
const KEY_PATH = "/.well-known/http-message-signatures-directory";
const DAY = 86400, SKEW = 60, FRESH_MS = 3600_000, STALE_MS = 86400_000, TIMEOUT_MS = 2000;
export const FULL_PAGE = "agent-copy";
const cache = new Map();

async function cached(url, fetcher) {
  const hit = cache.get(url);
  const age = hit ? Date.now() - hit.at : Infinity;
  if (age < FRESH_MS) return hit.text;
  try {
    const res = await fetcher(url, { redirect: "manual", signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) throw new Error(`${url} returned ${res.status}`);
    const text = await res.text();
    cache.set(url, { text, at: Date.now() });
    return text;
  } catch (error) {
    // A short outage at the publisher must not lock out agents we already know.
    if (age < STALE_MS) return hit.text;
    throw error;
  }
}

export function jsonPrefixes(text) {
  return JSON.parse(text).prefixes.map((p) => p.ipv4Prefix).filter(Boolean);
}

export function sailPrefixes(text, service) {
  const blocks = text.split(/^\s*(?=\[\[)/m);
  const named = (kind, name) => blocks.find((b) => b.startsWith(`[[${kind}]]`) && b.match(/^\s*name\s*=\s*"([^"]+)"/m)?.[1] === name) || "";
  const list = (block, key) => [...(block.match(new RegExp(`^\\s*${key}\\s*=\\s*\\[([^\\]]*)\\]`, "m"))?.[1] || "").matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  return list(named("services", service), "prefix_sets").flatMap((set) => list(named("prefix_sets", set), "ipv4_prefixes"));
}

const ipv4 = (s) => {
  const p = String(s).split(".");
  if (p.length !== 4 || p.some((x) => !/^\d{1,3}$/.test(x) || +x > 255)) return null;
  return p.reduce((n, x) => n * 256 + +x, 0);
};

export function inPrefix(ip, prefix) {
  const [base, bits = "32"] = prefix.split("/");
  const a = ipv4(ip), b = ipv4(base), size = 2 ** (32 - +bits);
  return a !== null && b !== null && Math.floor(a / size) === Math.floor(b / size);
}

const bytes = (b64) => Uint8Array.from(atob(b64.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

// Splits a structured-field dictionary into { label: value }, ignoring commas inside quotes and brackets.
function dictionary(text) {
  const out = {};
  for (const m of text.matchAll(/([a-z*][a-z0-9_\-.*]*)=((?:"[^"]*"|\([^)]*\)|[^,"(])*)/g)) out[m[1]] = m[2].trim();
  return out;
}

const canonical = (text) => text.replace(/("[^"]*")|\s*;\s*/g, (m, quoted) => quoted || ";");

async function verifyOne(label, rawInput, request, headers, fetcher, now) {
  const params = canonical(rawInput);
  const parsed = params.match(/^\(([^)]*)\)((?:;[a-z]+=(?:"[^"]*"|\d+))*)$/);
  if (!parsed) return null;
  const p = Object.fromEntries([...parsed[2].matchAll(/;([a-z]+)=(?:"([^"]*)"|(\d+))/g)].map((m) => [m[1], m[2] ?? +m[3]]));
  if (p.tag !== "web-bot-auth" || !p.keyid || (p.alg && p.alg !== "ed25519")) return null;
  if (!p.created || !p.expires || p.created > now + SKEW || p.expires <= now || p.expires - p.created > DAY) return null;

  // Current form: sig1="https://a.com". Older form still in use: "https://a.com".
  const agent = headers.agent.match(/^\s*("[^"]+")\s*$/)?.[1] || dictionary(headers.agent)[label];
  if (!/^"[^"]+"$/.test(agent || "")) return null;
  let origin;
  try { origin = new URL(agent.slice(1, -1)).origin; } catch { return null; }
  // Only allow-listed origins are ever fetched, so a request cannot point us at its own keys.
  if (!Object.hasOwn(SIGNERS, origin)) return null;

  const url = new URL(request.url);
  const components = parsed[1].match(/"[^"]+"(?:;[a-z]+(?:="[^"]*")?)*/g) || [];
  if (new Set(components).size !== components.length) return null;
  const has = (name) => components.some((c) => c.startsWith(`"${name}"`));
  if (!has("signature-agent") || !(has("@authority") || has("@target-uri"))) return null;
  const derived = { "@authority": url.host.toLowerCase(), "@method": request.method, "@path": url.pathname, "@query": url.search || "?", "@target-uri": request.url };
  const lines = [];
  for (const c of components) {
    const name = c.match(/"([^"]+)"/)[1];
    const extra = c.slice(name.length + 2);
    let value;
    if (name === "signature-agent" && extra === `;key="${label}"`) value = agent;
    else if (extra) return null;
    else value = name.startsWith("@") ? derived[name] : request.headers.get(name)?.trim();
    if (value == null) return null;
    lines.push(`${c}: ${value}`);
  }
  lines.push(`"@signature-params": ${params}`);

  const sig = dictionary(headers.signature)[label]?.match(/^:([A-Za-z0-9+/=]+):$/);
  if (!sig) return null;
  const { keys } = JSON.parse(await cached(origin + KEY_PATH, fetcher));
  const jwk = keys.find((k) => k.kid === p.keyid && k.kty === "OKP" && k.crv === "Ed25519");
  if (!jwk || (jwk.exp && jwk.exp < now) || (jwk.nbf && jwk.nbf > now + SKEW)) return null;
  const key = await crypto.subtle.importKey("raw", bytes(jwk.x), { name: "Ed25519" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("Ed25519", key, bytes(sig[1]), new TextEncoder().encode(lines.join("\n")));
  return ok ? SIGNERS[origin] : null;
}

export async function verifySignature(request, fetcher = fetch, now = Date.now() / 1000) {
  const headers = { input: request.headers.get("signature-input"), signature: request.headers.get("signature"), agent: request.headers.get("signature-agent") };
  if (!headers.input || !headers.signature || !headers.agent) return null;
  for (const [label, value] of Object.entries(dictionary(headers.input)).slice(0, 3)) {
    try {
      const agent = await verifyOne(label, value, request, headers, fetcher, now);
      if (agent) return agent;
    } catch { /* malformed signature or keys unavailable: not verified */ }
  }
  return null;
}

export async function classify(request, env = {}, fetcher = fetch) {
  const signed = await verifySignature(request, fetcher);
  if (signed) return { kind: "signed", agent: signed };
  const ua = request.headers.get("user-agent") || "";
  const named = IP_AGENTS.find((a) => ua.includes(a.token));
  if (!named) return { kind: "other", agent: null };
  const header = request.cf ? "cf-connecting-ip" : env.TRUSTED_IP_HEADER;
  const ip = header ? request.headers.get(header) : null;
  try {
    if (ip && named.parse(await cached(named.list, fetcher)).some((p) => inPrefix(ip, p))) return { kind: "ip", agent: named.token };
  } catch { /* list unavailable: treat as claimed */ }
  return { kind: "claimed", agent: named.token };
}

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const decode = (s) => s.replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&(apos|rsquo);/g, "'").replace(/&amp;/g, "&");
const plain = (html) => decode(String(html ?? "").replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const label = (s) => decode(String(s ?? "")).replace(/\s+/g, " ").trim();
const words = (s) => ` ${s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
const types = (n) => [n?.["@type"]].flat();
const web = (href, base) => {
  if (!href) return null;
  try { const u = new URL(decode(String(href)), base); return /^https?:$/.test(u.protocol) ? u.href : null; } catch { return null; }
};

function mainProduct(html) {
  const nodes = [];
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { nodes.push(...[JSON.parse(m[1])].flat().flatMap((d) => d?.["@graph"] || d)); } catch { /* invalid block: skip */ }
  }
  if (nodes.some((n) => types(n).some((t) => /(Article|BlogPosting)$/.test(t)))) return null;
  const heading = words([...html.matchAll(/<(title|h1)[^>]*>([\s\S]*?)<\/\1>/gi)].map((m) => plain(m[2])).join(" "));
  // The product must be what the page is about, not a related item inside an article.
  const found = nodes.filter((n) => types(n).some((t) => t === "Product" || t === "ProductGroup") && n.name && heading.includes(words(label(n.name))));
  return found.find((n) => types(n).includes("ProductGroup")) || found[0] || null;
}

function offersOf(node) {
  return [node?.offers].flat().filter(Boolean).flatMap((o) => (types(o).includes("AggregateOffer") ? [o.offers].flat().filter(Boolean) : [o]))
    .map((o) => {
      const spec = [o.priceSpecification].flat()[0];
      return { name: o.name, sku: o.sku, url: o.url, stock: o.availability, price: o.price ?? spec?.price, currency: o.priceCurrency ?? spec?.priceCurrency };
    });
}

// Returns null when the markup does not state price, currency and stock for every option.
export function buildCopy(html, pageUrl) {
  const product = mainProduct(html);
  if (!product) return null;
  const variants = types(product).includes("ProductGroup") ? [product.hasVariant].flat().filter(Boolean) : [product];
  const rows = variants.flatMap((v) => {
    const offers = offersOf(v);
    return (offers.length ? offers : [{}]).map((o) => ({ ...o, name: o.name || v.name || product.name, sku: o.sku || v.sku, url: o.url || v.url }));
  });
  if (!rows.length || rows.some((r) => r.price == null || !r.currency || !r.stock)) return null;

  const full = (href) => {
    const u = new URL(web(href, pageUrl) || pageUrl);
    if (u.origin === new URL(pageUrl).origin) u.searchParams.set(FULL_PAGE, "off");
    return u.href;
  };
  const table = rows.map((r) => `<tr><td>${esc(label(r.name))}</td><td>${esc(r.sku)}</td><td>${esc(r.price)} ${esc(r.currency)}</td><td>${esc(String(r.stock).split("/").pop())}</td><td><a href="${esc(full(r.url))}">Open full page to buy</a></td></tr>`).join("");
  const image = web([product.image].flat()[0]?.url || [product.image].flat()[0], pageUrl);
  const rating = product.aggregateRating;
  const seen = new Set();
  const policies = [...html.matchAll(/<a\s[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)].flatMap((m) => {
    const href = web(m[1], pageUrl), text = plain(m[2]);
    if (!href || !text || text.split(" ").length > 4 || /\/products?\//.test(href) || seen.has(href) || !/shipping|delivery|return|refund|warranty/i.test(text)) return [];
    seen.add(href);
    return `<li><a href="${esc(href)}">${esc(text)}</a></li>`;
  }).slice(0, 6).join("");
  const name = esc(label(product.name));
  return `<!doctype html><html lang="${esc(html.match(/<html[^>]*\slang=["']?([\w-]+)/i)?.[1] || "en")}"><head><meta charset="utf-8"><title>${name}</title><link rel="canonical" href="${esc(pageUrl)}"></head><body><h1>${name}</h1>${image ? `<img src="${esc(image)}" alt="${name}">` : ""}<p>${esc(plain(product.description))}</p>${rating?.ratingValue ? `<p>Rated ${esc(rating.ratingValue)} (${esc(rating.reviewCount || rating.ratingCount)} reviews)</p>` : ""}<table><tr><th>Option</th><th>SKU</th><th>Price</th><th>Stock</th><th>Buy</th></tr>${table}</table>${policies ? `<h2>Policies</h2><ul>${policies}</ul>` : ""}</body></html>`;
}

export async function handle(request, env = {}, fetcher = fetch) {
  const url = new URL(request.url);
  if (request.method !== "GET" || url.searchParams.get(FULL_PAGE) === "off") return fetcher(request);
  const who = await classify(request, env, fetcher);
  const response = await fetcher(request);
  if (who.kind === "other") return response;
  console.log(JSON.stringify({ kind: who.kind, agent: who.agent, path: url.pathname, status: response.status }));
  if (response.status !== 200 || !/text\/html/i.test(response.headers.get("content-type") || "")) return response;
  let copy = null;
  try { copy = buildCopy(await response.clone().text(), request.url); } catch { /* unreadable page: send the original */ }
  if (!copy) return response;
  return new Response(copy, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "private, no-store", "x-agent-copy": who.kind } });
}

export default { fetch: (request, env) => handle(request, env) };
