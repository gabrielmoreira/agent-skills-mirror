#!/usr/bin/env node
/* Open pages the way a stranger does and list what is broken, with a boxed picture of each.

  node page_check.mjs https://staging.your-app.example/ https://staging.your-app.example/pricing --shots shots-today
  node page_check.mjs http://localhost:3000/app --state test-user.json

Needs Playwright in your project (npm i -D playwright) and a browser. It never installs anything. It uses the network for the
addresses you name, their files and the links on them to the same site. It never clicks, types or sends a form.

Each page is opened seven ways: phone (390 px), narrow (320 px), laptop (1440 x 700), with no script at all, with the scripts
of other companies blocked (as an ad blocker does), with less motion asked for and with its data calls failing. For "covered" it
scrolls to each button, link and field and looks at what lies on its middle. A control that is out of sight inside a box with its own scroll bar is not tried.
FAIL is broken for somebody, LOOK needs your eye. --state is a Playwright sign-in file of a TEST account: it is not printed.
Exit codes: 0 no FAIL, 1 at least one FAIL, 2 nothing was checked. */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2), urls = [], opt = { links: 40, timeout: 20000 };
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--shots") opt.shots = args[++i];
  else if (args[i] === "--state") opt.state = args[++i];
  else if (args[i] === "--max-links") opt.links = Number(args[++i]);
  else if (args[i].startsWith("--")) stop(`unknown option ${args[i]}`);
  else urls.push(args[i]);
}
function stop(why) {
  console.log("NOT CHECKED: " + why);
  process.exit(2);
}
if (!urls.length) stop("give at least one address, such as http://localhost:3000/");
for (const u of urls) {
  let p;
  try { p = new URL(u); } catch { stop(`"${u}" is not an address. Start it with https:// or http://`); }
  if (!["http:", "https:"].includes(p.protocol)) stop(`"${u}": only http and https`);
  if (p.password) stop("no password in an address. Use --state with a test account");
}
if (!Number.isInteger(opt.links) || opt.links < 0) stop("--max-links wants a whole number");
if (opt.state && !fs.existsSync(opt.state)) stop(`no file ${opt.state}`);
if ("shots" in opt && (!opt.shots || fs.existsSync(opt.shots))) stop(`--shots wants a new folder, ${opt.shots || "none"} is there already or missing`);

let chromium;
for (const base of [process.cwd() + "/", path.dirname(fileURLToPath(import.meta.url)) + "/", (process.env.PLAYWRIGHT_DIR || process.cwd()) + "/"]) {
  for (const name of ["playwright", "@playwright/test", "playwright-core"]) {
    try { chromium ??= createRequire(base)(name).chromium; } catch { /* next place */ }
  }
}
if (!chromium) stop("Playwright is not in this project. Install it yourself with: npm i -D playwright && npx playwright install chromium");
let browser, last;
for (const how of [{}, { channel: "chrome" }, { channel: "msedge" }]) {
  try { browser ??= await chromium.launch(how); } catch (e) { last = e; }
}
if (!browser) stop("no browser starts. Run: npx playwright install chromium (" + String(last.message).split("\n")[0].slice(0, 120) + ")");

/* Runs inside the page. Returns what is visible and what is wrong with it. */
async function inspect({ touch }) {
  const W = document.documentElement.clientWidth, H = innerHeight, out = [];
  const name = (el) => {
    const tag = el.tagName.toLowerCase(), cls = typeof el.className === "string" && el.className.trim().split(/\s+/)[0];
    const text = (el.innerText || el.getAttribute("aria-label") || el.getAttribute("placeholder") || el.name || "").trim().replace(/\s+/g, " ").slice(0, 30);
    return tag + (el.id ? "#" + el.id : cls ? "." + cls : "") + (text ? ` "${text}"` : "");
  };
  const shown = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  };
  let n = 0;
  const add = (level, kind, el, more) => {
    el.setAttribute("data-page-check", ++n);
    out.push({ level, kind, what: name(el) + (more ? ` ${more}` : ""), id: n });
  };
  const all = [...document.body.querySelectorAll("*")].filter((e) => !["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE"].includes(e.tagName) && !e.closest("svg *"));
  const see = all.filter(shown);
  const wide = document.documentElement.scrollWidth - W;
  if (wide > 1) {
    const over = see.filter((e) => e.getBoundingClientRect().right > W + 1 && getComputedStyle(e).position !== "fixed");
    const inner = over.filter((e) => !over.some((o) => o !== e && e.contains(o)));
    const el = (inner[0] || document.body);
    add("FAIL", "page scrolls sideways", el, `(${Math.round(el.getBoundingClientRect().right)} px on a ${W} px screen)`);
  }
  for (const e of see) {
    const c = getComputedStyle(e), own = [...e.childNodes].some((x) => x.nodeType === 3 && x.data.trim());
    if (own && ["hidden", "clip"].includes(c.overflowX) && e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 2 && c.textOverflow !== "ellipsis") add("FAIL", "text is cut off", e);
    if (own && ["hidden", "clip"].includes(c.overflowY) && e.scrollHeight > e.clientHeight + 4 && e.clientHeight > 8 && (!c.webkitLineClamp || c.webkitLineClamp === "none")) add("LOOK", "text is cut off at the bottom", e);
  }
  const act = see.filter((e) => e.matches("a[href], button, [role=button], input:not([type=hidden]), select, textarea, summary"));
  const label = (e) => (e.getAttribute("aria-label") || (e.getAttribute("aria-labelledby") || "").split(/\s+/).map((i) => i && document.getElementById(i)?.innerText).join("") ||
    [...(e.labels || [])].map((l) => l.innerText).join("") || e.title || "").trim();
  for (const e of act) {
    const r = e.getBoundingClientRect(), field = e.matches("input, select, textarea");
    const button = e.matches("[type=submit], [type=button], [type=reset], [type=image]");
    if (field && !button && !label(e)) add("FAIL", "field without a label", e);
    if (!field && !(e.innerText || "").trim() && !label(e) && ![...e.querySelectorAll("img[alt], svg title, [aria-label]")].some((x) => (x.alt || x.textContent || x.getAttribute("aria-label") || "").trim())) add("FAIL", "button or link without a name", e);
    if (e.matches("a[href='#'], a[href=''], a[href^='javascript:']") && !e.matches("[role=button]")) add("LOOK", "link that goes nowhere", e);
    if (touch) {
      const inText = e.tagName === "A" && getComputedStyle(e).display === "inline" && e.parentElement.innerText.trim().length > (e.innerText || "").trim().length + 3;
      const box = e.closest("label")?.getBoundingClientRect() || r;
      const near = () => act.some((o) => { if (o === e) return false; const q = o.getBoundingClientRect(); return Math.hypot(q.x + q.width / 2 - r.x - r.width / 2, q.y + q.height / 2 - r.y - r.height / 2) < 24; });
      if (!inText && (box.width < 24 || box.height < 24) && near()) add("FAIL", "too small to tap and too close to the next", e, `(${Math.round(r.width)} x ${Math.round(r.height)} px)`);
      if (field && !e.matches("[type=checkbox], [type=radio], [type=range], [type=color], [type=file]") && !button && parseFloat(getComputedStyle(e).fontSize) < 16) add("LOOK", "iPhones zoom in on this field, its text is under 16 px", e);
    }
  }
  /* covered: what is on top at the middle of each control in the first screen */
  for (const e of act) {
    const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
    if (y < 0 || y > H || x < 0 || x > W || getComputedStyle(e).pointerEvents === "none") continue;
    const top = document.elementFromPoint(x, y);
    if (top && !e.contains(top) && !top.contains(e) && !(e.labels && [...e.labels].some((l) => l.contains(top)))) add("FAIL", "covered, cannot be pressed", e, `(under ${name(top)})`);
  }
  /* and further down: scroll each control to the middle, as far as the page goes, then look again */
  const clipped = (e, x, y) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const q = p.getBoundingClientRect(); if (getComputedStyle(p).overflow !== "visible" && (x < q.left || x > q.right || y < q.top || y > q.bottom)) return true; } return false; };
  const cover = (e) => {
    const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
    if (y < 0 || y > innerHeight || x < 0 || x > W || clipped(e, x, y)) return null;
    const top = document.elementFromPoint(x, y);
    return top && !e.contains(top) && !top.contains(e) && !(e.labels && [...e.labels].some((l) => l.contains(top))) ? top : null;
  };
  for (const e of act) {
    scrollTo({ top: 0, behavior: "instant" });
    const r = e.getBoundingClientRect(), y = r.y + r.height / 2;
    if (y <= H || getComputedStyle(e).pointerEvents === "none") continue;
    scrollTo({ top: y - H / 2, behavior: "instant" });
    if (!cover(e)) continue;
    await new Promise((done) => setTimeout(done, 400)); // a bar that slides away while you scroll gets its time
    const top = cover(e);
    if (top) add("FAIL", "covered, cannot be pressed", e, `(under ${name(top)}${scrollY + innerHeight >= document.documentElement.scrollHeight - 2 ? " at the end of the scroll" : " when you scroll to it"})`);
  }
  scrollTo({ top: 0, behavior: "instant" });
  for (const e of document.images) {
    if (e.complete && !e.naturalWidth && (e.currentSrc || e.getAttribute("src"))) add("FAIL", "picture does not load", e, `(${(e.getAttribute("src") || "").slice(0, 60)})`);
    else if (!e.hasAttribute("alt") && shown(e)) add("FAIL", "picture without alt text", e, `(${(e.getAttribute("src") || "").split("/").pop().slice(0, 40)})`);
  }
  return out;
}
/* Text a person can see, by block. */
function readable() {
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), out = [];
  while (walk.nextNode()) {
    const t = walk.currentNode, e = t.parentElement;
    if (!t.data.trim() || !e || e.closest("script, style, noscript, template") || e.closest("dialog:not([open]), details:not([open]), [hidden], [aria-hidden=true], [role=dialog], [role=menu]")) continue;
    const r = e.getBoundingClientRect(), seen = r.width > 1 && r.height > 1 && e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    const gone = !seen && getComputedStyle(e).display !== "none" && e.checkVisibility() && !/^(rect|inset)/.test(getComputedStyle(e).clipPath) && r.width > 1;
    out.push({ text: t.data.trim().replace(/\s+/g, " "), seen, gone });
  }
  return { chars: out.filter((o) => o.seen).reduce((a, o) => a + o.text.length, 0), gone: out.filter((o) => o.gone).map((o) => o.text) };
}

let fails = 0, looks = 0, opened = 0;
const clean = (text) => String(text).replace(/[\p{Cc}\p{Cf}]/gu, ""); // no control codes or invisible characters of a page on your screen
const say = (level, how, text) => { fails += level === "FAIL"; looks += level === "LOOK"; console.log(`  ${level}  ${how.padEnd(9)} ${clean(text)}`); };
/* A page with a script that never ends does not answer any more: wait for it only so long. */
const within = (work, ms = opt.timeout) => {
  let timer;
  return Promise.race([work, new Promise((_, no) => { timer = setTimeout(() => no(new Error(`the page stops answering, no answer in ${ms / 1000} seconds. Look for a script that never ends`)), ms); })]).finally(() => clearTimeout(timer));
};
/* Where a visitor ends, when that is not the page you named. http to https, www and a slash at the end do not count. */
const place = (u) => { const p = new URL(u); return p.host.replace(/^www\./, "").replace(/:(80|443)$/, "") + (p.pathname.replace(/\/+$/, "") || "/"); };
const SIGN_IN = /(?:^|[/_-])(?:log-?in|sign-?in|sso|auth|authorize|session)(?:[/_.-]|$)/i;
/* The answer of a link without its content: HEAD first, then one byte. Follows up to 5 redirects, only on this site. */
async function answer(request, link) {
  let at = link;
  for (let i = 0; i < 6; i++) {
    const o = { maxRedirects: 0, timeout: opt.timeout };
    let r = await request.fetch(at, { ...o, method: "HEAD" }).catch(() => null);
    if (!r || r.status() >= 400) r = await request.fetch(at, { ...o, headers: { Range: "bytes=0-0" } }).catch(() => null);
    if (!r) return 0;
    if (r.status() === 416) return 200; // an empty file
    const next = r.status() >= 300 && r.status() < 400 && r.headers().location;
    if (!next || new URL(next, at).origin !== new URL(link).origin) return r.status();
    at = new URL(next, at).href;
  }
  return 0;
}
const cut = (list, n = 5) => list.slice(0, n).join("; ") + (list.length > n ? ` and ${list.length - n} more` : "");
if (opt.shots) fs.mkdirSync(opt.shots, { recursive: true });

async function open(url, how, ctxOpt, setup) {
  const ctx = await browser.newContext({ storageState: opt.state, serviceWorkers: "block", ...ctxOpt });
  const page = await ctx.newPage(), log = { errors: [], bad: [], calls: 0, third: new Set() };
  page.on("pageerror", (e) => log.errors.push(String(e.message).split("\n")[0].slice(0, 110)));
  page.on("response", (r) => { if (r.status() >= 400 && r.request().resourceType() !== "document") log.bad.push(`${r.status()} ${new URL(r.url()).pathname.slice(0, 60)}`); });
  page.on("requestfailed", (r) => { if (!/ERR_(?:ABORTED|BLOCKED_BY_CLIENT|FAILED)/.test(r.failure()?.errorText || "")) log.bad.push(`no answer ${r.url().split("?")[0].slice(0, 70)}`); });
  page.on("request", (r) => {
    if (["fetch", "xhr"].includes(r.resourceType())) log.calls++;
    if (r.resourceType() === "script" && new URL(r.url()).host !== new URL(url).host) log.third.add(new URL(r.url()).host);
  });
  if (setup) await setup(page);
  let status = 0, error = "";
  try {
    status = (await page.goto(url, { waitUntil: "load", timeout: opt.timeout }))?.status() ?? 0;
    // Not "network idle": apps that poll never get there. Scroll through instead, so late parts get their chance.
    await page.waitForTimeout(700);
    if (ctxOpt.javaScriptEnabled !== false) {
      await within(page.evaluate(async () => { for (let y = 0; y < Math.min(document.body.scrollHeight, 30000); y += innerHeight / 2) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } scrollTo(0, 0); }));
      await page.waitForTimeout(900);
    }
  } catch (e) { error = String(e.message).split("\n")[0].slice(0, 140); }
  return { ctx, page, log, status, error, end: page.url() };
}
async function shot(page, url, how, found, no) {
  if (!opt.shots) return;
  await within(page.addStyleTag({ content: found.map((f) => `[data-page-check="${f.id}"]{outline:3px solid #e00000!important;outline-offset:2px}`).join("") })).catch(() => {});
  const file = (urls.length > 1 ? `${no + 1}-` : "") + (new URL(url).pathname.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "home") + `-${how}.png`;
  await page.screenshot({ path: path.join(opt.shots, file), fullPage: true, timeout: 15000 }).catch(() => {});
}

const seenLinks = new Map();
for (const [no, url] of urls.entries()) {
  console.log(url);
  const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
  let base = null, told = new Set();
  for (const [how, o] of [["phone", phone], ["narrow", { ...phone, viewport: { width: 320, height: 640 } }], ["laptop", { viewport: { width: 1440, height: 700 } }]]) {
    const { ctx, page, log, status, error, end } = await open(url, how, o);
    if (error || status >= 400 || !status) {
      say("FAIL", how, error ? `does not open: ${error}` : `answers ${status}`);
      await ctx.close();
      if (how === "phone") break;
      continue;
    }
    if (place(end) !== place(url)) {
      const to = place(end).slice(0, 100), signIn = SIGN_IN.test(new URL(end).pathname) && !SIGN_IN.test(new URL(url).pathname);
      if (signIn || new URL(end).host.replace(/^www\./, "") !== new URL(url).host.replace(/^www\./, "")) {
        say("FAIL", how, `NOT CHECKED, this address sends the visitor to ${to}.` + (signIn ? (opt.state ? " The sign-in file may be too old" : " It may want --state with a test account") : ""));
        await ctx.close();
        if (how === "phone") break;
        continue;
      }
      if (how === "phone") say("LOOK", how, `this address ends at ${to}. The lines below are about that page`);
    }
    let seen, text;
    try {
      seen = await within(page.evaluate(inspect, { touch: how !== "laptop" }), Math.max(opt.timeout, 60000)); // it waits at each covered button
      text = await within(page.evaluate(readable));
    } catch (e) {
      say("FAIL", how, `NOT CHECKED: ${String(e.message).split("\n")[0].slice(0, 140)}`);
      await ctx.close();
      if (how === "phone") break;
      continue;
    }
    opened++;
    const found = seen.filter((f) => !told.has(f.kind + f.what.split(" (")[0]) && !(how === "narrow" && f.kind === "page scrolls sideways" && told.has(f.kind)));
    const kinds = new Map();
    for (const f of found) kinds.set(f.level + f.kind, [...(kinds.get(f.level + f.kind) || []), f]);
    for (const g of kinds.values()) { say(g[0].level, how, `${g[0].kind}: ${cut(g.map((f) => f.what))}`); told.add(g[0].kind); g.forEach((f) => told.add(f.kind + f.what.split(" (")[0])); }
    if (how === "phone") {
      base = { ...text, end: place(end), calls: log.calls, third: log.third };
      if (log.errors.length) say("FAIL", how, `script error: ${cut([...new Set(log.errors)].map((e) => `"${e}"`), 3)}`);
      if (log.bad.length) say("FAIL", how, `files or calls that fail: ${cut([...new Set(log.bad)])}`);
      if (text.gone.length) say("FAIL", how, `text that never shows up: ${cut(text.gone.map((t) => `"${t.slice(0, 40)}"`), 3)}`);
      const links = await within(page.evaluate(() => [...new Set([...document.querySelectorAll("a[href]")].map((a) => a.href.split("#")[0]))])).catch(() => []).then((all) => all.filter((h) => h.startsWith(new URL(end).origin + "/")));
      const risky = links.filter((l) => /log-?out|sign-?out|delete|remove|unsubscribe|cancel/i.test(l)), safe = links.filter((l) => !risky.includes(l));
      for (const l of safe.slice(0, opt.links)) if (!seenLinks.has(l)) seenLinks.set(l, await answer(page.request, l));
      const dead = safe.filter((l) => seenLinks.has(l) && (seenLinks.get(l) >= 400 || !seenLinks.get(l)));
      if (dead.length) say("FAIL", how, `dead links: ${cut(dead.map((l) => `${new URL(l).pathname} (${seenLinks.get(l) || "no answer"})`))}`);
      if (safe.length > opt.links || risky.length) console.log(`        ${how.padEnd(9)} links not tried: ${Math.max(0, safe.length - opt.links)} over the limit, ${risky.length} that sound like sign-out or delete`);
    }
    if (found.length) await shot(page, url, how, found, no);
    await ctx.close();
  }
  if (!base) continue;
  const odd = [["no script", "no-script", { ...phone, javaScriptEnabled: false }, null, true],
    ["ad block", "ad-block", phone, (p) => p.route("**/*", (r) => r.request().resourceType() === "script" && new URL(r.request().url()).host !== new URL(url).host ? r.abort("blockedbyclient") : r.continue()), base.third.size > 0],
    ["less motion", "less-motion", { ...phone, reducedMotion: "reduce" }, null, true],
    ["data fails", "data-fails", phone, (p) => p.route("**/*", (r) => ["fetch", "xhr"].includes(r.request().resourceType()) ? r.abort("failed") : r.continue()), base.calls > 0]];
  for (const [how, file, o, setup, needed] of odd) {
    if (!needed) { console.log(`  --    ${how.padEnd(9)} not needed: the page has no ${how === "ad block" ? "scripts of other companies" : "data calls"}`); continue; }
    const { ctx, page, log, status, error, end } = await open(url, how, o, setup);
    if (error || !status || status >= 400) { say("FAIL", how, error || `answers ${status}`); await ctx.close(); continue; }
    if (place(end) !== base.end) { say("LOOK", how, `ends at ${place(end).slice(0, 100)} and not at ${base.end.slice(0, 100)}: not compared`); await ctx.close(); continue; }
    const t = await within(page.evaluate(readable)).catch(() => null);
    if (!t) { say("FAIL", how, "NOT CHECKED: the page stops answering"); await ctx.close(); continue; }
    const share = base.chars ? Math.round(100 * t.chars / base.chars) : 100;
    const lost = `${t.chars} of ${base.chars} characters of text can be read (${share}%)`;
    if (how === "no script" && share < 5) say("LOOK", how, `${lost}: normal for an app behind a sign-in, bad for a page that should be found and shared`);
    else if (share < 50) say(how === "data fails" ? "LOOK" : "FAIL", how, lost + (t.gone.length ? `. Hidden: "${t.gone[0].slice(0, 40)}"` : ""));
    else if (share < 90) say("LOOK", how, lost);
    else if (how === "data fails") say("LOOK", how, `the page reads the same (${share}%): does it tell the visitor that something is missing?`);
    else console.log(`  ok    ${how.padEnd(9)} ${lost}`);
    const fresh = how === "ad block" || how === "data fails" ? log.errors : [];
    if (fresh.length) say("FAIL", how, `script error: ${cut([...new Set(fresh)].map((e) => `"${e}"`), 2)}`);
    if (share < 90 || how === "data fails") await shot(page, url, file, [], no);
    await ctx.close();
  }
}
await browser.close();
if (!opened) stop("no page opened");
console.log(`\n${urls.length} page${urls.length === 1 ? "" : "s"}, ${fails} FAIL, ${looks} LOOK.` + (opt.shots ? ` Pictures in ${opt.shots}.` : " Add --shots <new folder> for pictures."));
console.log("Not seen: what happens after a click or a form, Safari and Firefox, colour contrast and whether the words are right.");
process.exit(fails ? 1 : 0);
