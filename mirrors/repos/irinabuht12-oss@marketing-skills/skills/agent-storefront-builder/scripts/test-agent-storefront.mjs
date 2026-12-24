// Offline checks with freshly made keys: node test-agent-storefront.mjs
import { handle, buildCopy, inPrefix, sailPrefixes } from "./agent-storefront.mjs";

const enc = new TextEncoder();
const pair = await crypto.subtle.generateKey("Ed25519", true, ["sign", "verify"]);
const rogue = await crypto.subtle.generateKey("Ed25519", true, ["sign", "verify"]);
const jwk = { ...(await crypto.subtle.exportKey("jwk", pair.publicKey)), kid: "k1" };
const now = Math.floor(Date.now() / 1000);
const SAIL = `[[prefix_sets]]\nname = "agentic-browser-use"\nipv4_prefixes = [\n "34.1.1.1",\n]\nipv6_prefixes = []\n\n[[prefix_sets]]\nname = "crawling"\nipv4_prefixes = ["9.9.9.9"]\n\n[[services]]\nname = "Claude-Agent"\nprefix_sets = ["agentic-browser-use"]\n\n[[services]]\nname = "Claude-User"\nprefix_sets = ["crawling"]\n`;
const ld = (d) => `<script type="application/ld+json">${JSON.stringify(d)}</script>`;
const offer = (o = {}) => ({ "@type": "Offer", price: "18.50", priceCurrency: "GBP", availability: "https://schema.org/InStock", ...o });
const socks = (o = {}) => ({ "@type": "Product", name: "Wool <Socks>", description: "<p>Warm &amp; soft</p>", offers: offer(), ...o });
const PAGES = {
  "/socks": `<html lang="en-GB"><title>Wool &lt;Socks&gt; | Shop</title>${ld(socks())}<a href="/help/returns">Returns</a>`,
  "/group": `<title>Tee</title>${ld({ "@type": "ProductGroup", name: "Tee", hasVariant: [{ "@type": "Product", name: "Tee M", offers: offer() }, { "@type": "Product", name: "Tee L", offers: offer({ price: "20.00", availability: "https://schema.org/OutOfStock" }) }] })}`,
  "/article": `<title>How to wash wool</title><h1>How to wash wool</h1>${ld(socks())}`,
  "/news": `<title>We love Wool &lt;Socks&gt;</title>${ld({ "@type": "BlogPosting" })}${ld(socks())}`,
  "/guarantee": `<title>Our guarantee</title>${ld(socks({ name: "Tee" }))}`,
  "/no-stock": `<title>Wool &lt;Socks&gt;</title>${ld(socks({ offers: offer({ availability: undefined }) }))}`,
  "/bad-link": `<title>Wool &lt;Socks&gt;</title>${ld(socks({ offers: offer({ url: "javascript:alert(1)" }) }))}`,
  "/about": "<title>About</title>",
};
let down = false, originCalls = 0;
async function world(input) {
  const u = new URL(typeof input === "string" ? input : input.url);
  if (u.host !== "shop.test") {
    if (down) throw new Error("down");
    if (u.pathname.startsWith("/.well-known/http-message")) return new Response(JSON.stringify({ keys: [jwk] }));
    if (u.pathname === "/.well-known/sail") return new Response(SAIL);
    return new Response(JSON.stringify({ prefixes: [{ ipv4Prefix: "13.65.138.112/28" }] }));
  }
  originCalls++;
  return new Response(PAGES[u.pathname] || "missing", { status: PAGES[u.pathname] ? 200 : 404, headers: { "content-type": "text/html" } });
}

async function signed(o = {}) {
  const { path = "/socks", signer = "https://muse.ai", key = pair.privateKey, created = now - 5, expires = now + 300, tag = "web-bot-auth", legacy, signedHost = "shop.test", method = "GET", extra = "", extraLine = "", space = "", second, agentParam = "" } = o;
  const url = `https://shop.test${path}`;
  const comp = legacy ? '"signature-agent"' : '"signature-agent";key="sig1"';
  const params = `("@authority" ${comp}${extra});created=${created};expires=${expires};keyid="k1";alg="ed25519";tag="${tag}"`;
  const base = `"@authority": ${signedHost}\n${comp}: "${signer}"\n${extraLine}"@signature-params": ${params}`;
  const sig = Buffer.from(await crypto.subtle.sign("Ed25519", key, enc.encode(base))).toString("base64");
  const sent = params.replace(";created", `;${space}created`);
  return new Request(url, { method, headers: { "user-agent": "Mozilla/5.0 Chrome/154", "signature-agent": legacy ? `"${signer}"` : `sig1="${signer}"${agentParam}`, "signature-input": (second ? 'other=("@method");created=1;tag="x", ' : "") + `sig1=${sent}`, signature: (second ? "other=:AAAA:, " : "") + `sig1=:${sig}:` } });
}
const plain = (ua, ip = "8.8.8.8", path = "/socks") => new Request(`https://shop.test${path}`, { headers: { "user-agent": ua, "x-real-ip": ip, "cf-connecting-ip": ip } });
const TRUST = { TRUSTED_IP_HEADER: "x-real-ip" };

const log = console.log;
let failed = 0, total = 0;
function is(name, ok, got = "") { total++; if (!ok) failed++; log(`${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : ` (got ${got})`}`); }
async function check(name, request, want, env = TRUST) {
  console.log = () => {};
  const res = await handle(await request, env, world);
  console.log = log;
  const got = res.headers.get("x-agent-copy") || "normal";
  is(`${name}: ${want}`, got === want, got);
  return res.text();
}

const html = await check("signed Muse request", signed(), "signed");
is("copy keeps price, currency, stock, policy link and language", /18\.50 GBP/.test(html) && /InStock/.test(html) && /help\/returns/.test(html) && /lang="en-GB"/.test(html));
is("copy is escaped and has no script", /Wool &#60;Socks&#62;/.test(html) && /Warm &#38; soft/.test(html) && !/<script/.test(html));
is("buy link leads to the full page", /socks\?agent-copy=off/.test(html));
await check("full page link", signed({ path: "/socks?agent-copy=off" }), "normal");
await check("older header form", signed({ signer: "https://chatgpt.com", legacy: true }), "signed");
await check("two signatures in one header", signed({ second: true }), "signed");
await check("space after semicolon", signed({ space: " " }), "signed");
await check("query covered", signed({ path: "/socks?a=1", extra: ' "@query"', extraLine: '"@query": ?a=1\n' }), "signed");
await check("duplicate component", signed({ extra: ' "@authority"', extraLine: '"@authority": shop.test\n' }), "normal");
await check("signer with parameters", signed({ agentParam: ";x=1" }), "normal");
await check("forged signature", signed({ key: rogue.privateKey }), "normal");
await check("signature copied from another site", signed({ signedHost: "evil.test" }), "normal");
await check("signer not on the allow list", signed({ signer: "https://evil.test" }), "normal");
await check("expired signature", signed({ created: now - 900, expires: now - 600 }), "normal");
await check("signature valid for over 24 hours", signed({ expires: now + 90000 }), "normal");
await check("wrong tag", signed({ tag: "other" }), "normal");
await check("POST is never replaced", signed({ method: "POST" }), "normal");
await check("Claude-Agent from its own IP", plain("Claude-Agent/1.0", "34.1.1.1"), "ip");
await check("Claude-Agent from a crawler IP", plain("Claude-Agent/1.0", "9.9.9.9"), "claimed");
await check("Claude-User from its own IP", plain("Claude-User/1.0", "9.9.9.9"), "ip");
await check("ChatGPT-User from its own IP", plain("ChatGPT-User/1.0", "13.65.138.120"), "ip");
await check("faked address header, no trusted header set", plain("ChatGPT-User/1.0", "13.65.138.120"), "claimed", {});
await check("person in Chrome", plain("Mozilla/5.0 Chrome/154"), "normal");
await check("Googlebot", plain("Mozilla/5.0 (compatible; Googlebot/2.1)"), "normal");
const group = await check("product with variants", signed({ path: "/group" }), "signed");
is("each variant keeps its own price and stock", /Tee M<.*?18\.50 GBP.*?InStock.*?Tee L<.*?20\.00 GBP.*?OutOfStock/.test(group));
await check("article with a related product", signed({ path: "/article" }), "normal");
await check("blog post that names the product", signed({ path: "/news" }), "normal");
await check("product name inside another word", signed({ path: "/guarantee" }), "normal");
await check("markup without stock", signed({ path: "/no-stock" }), "normal");
await check("page that is not a product", signed({ path: "/about" }), "normal");
await check("missing page", signed({ path: "/gone" }), "normal");
is("javascript: link is dropped", !/javascript:/.test(await check("unsafe offer link", signed({ path: "/bad-link" }), "signed")));
const realNow = Date.now;
down = true;
Date.now = () => realNow() + 2 * 3600_000;
await check("key list down for 2 hours", signed({ created: now + 7100, expires: now + 7500 }), "signed");
Date.now = realNow;
originCalls = 0;
await check("one origin request per visit", signed(), "signed");
is("origin asked once", originCalls === 1, originCalls);
is("IP range edges", inPrefix("13.65.138.127", "13.65.138.112/28") && !inPrefix("13.65.138.128", "13.65.138.112/28"));
is("IP list is read per service", sailPrefixes(SAIL, "Claude-Agent").join() === "34.1.1.1" && sailPrefixes(SAIL, "Claude-User").join() === "9.9.9.9");
is("no copy without markup", buildCopy("<h1>x</h1>", "https://shop.test/") === null);
log(`${total} checks, ${failed} failed`);
process.exit(failed ? 1 : 0);
