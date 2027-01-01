/* where-from.js: every form and every chat message says which post, ad or QR code brought it.
 *
 *   <script src="/where-from.js" data-consent="wait" defer></script>
 *
 * It reads the tags of the address the visitor came in on (utm_source, utm_medium, utm_campaign, utm_content, a short code "ac" and
 * the click id of an ad), then
 *   1. puts them into hidden fields wf_* of every form on the page,
 *   2. puts "Ref: <code>" at the end of the ready text of WhatsApp and mail links,
 *   3. gives them to your own code: whereFrom.data()
 *
 * It sends nothing anywhere, loads nothing and sets no cookie. Between two pages of one visit it can only remember through
 * sessionStorage. Whether you need a yes for that depends on the country and is a legal question, so data-consent="wait" is the
 * default: nothing is stored until your banner calls whereFrom.allow(). Without a yes it works on the first page and forgets.
 * data-consent="not-needed" stores at once: only when somebody who may decide that has decided it. whereFrom.forget() clears it.
 *
 * Everybody can write into an address, so treat wf_* as a hint and never as proof. Text that looks like a mail address or a phone number is dropped,
 * and so are invisible characters and a sign that would start a formula in a spreadsheet. Of the page only the first folder is kept (/blog),
 * because the rest of an address can hold a name or a secret code.
 */
(function (root) {
  "use strict";
  var KEY = "where-from";
  var CLICK = ["gclid", "gbraid", "wbraid", "fbclid", "msclkid", "ttclid", "li_fat_id", "twclid"];
  var FIELDS = ["code", "source", "medium", "campaign", "content", "click_type", "click_id", "from_site", "landing"];

  function clean(v, max) {
    v = String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u061c\u180e\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff<>"'`]|\udb40[\udc00-\udfff]/g, "")
      .replace(/^[\s=+\-@]+/, "").trim().slice(0, max || 80);
    var digits = v.replace(/\b(19|20)\d\d-\d\d-\d\d\b/g, "");
    return /[^\s@]+@[^\s@]+/.test(v) || /\+?\d(?:[\s().-]*\d){8,}/.test(digits) ? "" : v;
  }

  /* What one address says. null when it carries no tag and the visitor came from inside the site or from nowhere. */
  function read(address, referrer) {
    var u, q, d = {}, i, r;
    try { u = new URL(address); } catch (e) { return null; }
    q = u.searchParams;
    ["source", "medium", "campaign", "content"].forEach(function (k) { d[k] = clean(q.get("utm_" + k)); });
    d.code = (clean(q.get("ac") || q.get("utm_content"), 40).toLowerCase().match(/^[a-z0-9][a-z0-9_-]*$/) || [""])[0];
    d.click_type = d.click_id = "";
    for (i = 0; i < CLICK.length && !d.click_id; i++) {
      r = q.get(CLICK[i]);
      if (r && /^[\w.-]{6,300}$/.test(r) && /[a-z]/i.test(r)) { /* digits only could be a phone number */ d.click_type = CLICK[i]; d.click_id = r; }
    }
    d.from_site = "";
    try { r = new URL(referrer); if (r.hostname !== u.hostname) d.from_site = r.hostname.replace(/^www\./, ""); } catch (e) { /* no referrer */ }
    try { d.landing = clean("/" + decodeURIComponent(u.pathname.split("/")[1]), 120); } catch (e) { d.landing = ""; }
    return FIELDS.some(function (k) { return k !== "landing" && d[k]; }) ? d : null;
  }

  function word(v) { return v.toLowerCase().replace(/[^a-z0-9_-]+/g, "-").slice(0, 40); }
  /* No dots: a chat would turn the name of a foreign site into a link. */
  function ref(d) { return d ? d.code || word([d.source, d.campaign].filter(Boolean).join("-")) || word(d.from_site) : ""; }

  /* The same chat or mail link with the reference at the end of its ready text. Any other link comes back as it was. */
  function tag(href, r) {
    var u, key, old;
    try { u = new URL(href); } catch (e) { return href; }
    if (!r) return href;
    if (/^https?:$/.test(u.protocol) && /^(wa\.me|(api|web)\.whatsapp\.com)$/.test(u.hostname)) key = "text";
    else if (u.protocol === "mailto:") { key = "body"; u.search = u.search.replace(/\+/g, "%2B"); } /* a plus in a mail link is a plus */
    else return href;
    old = (u.searchParams.get(key) || "").replace(/\s*\(?Ref: [\w.-]+\)?\s*$/, "");
    u.searchParams.set(key, (old ? old + "\n\n" : "") + "Ref: " + r);
    u.search = u.search.replace(/\+/g, "%20"); /* only the text, never the number or the address before the ? */
    return u.href;
  }

  if (typeof module === "object" && module.exports) { module.exports = { read: read, ref: ref, tag: tag, clean: clean }; return; }

  var doc = root.document, me = doc.currentScript, now = null, may = !!me && me.getAttribute("data-consent") === "not-needed";
  function store(d) { try { d ? root.sessionStorage.setItem(KEY, JSON.stringify(d)) : root.sessionStorage.removeItem(KEY); } catch (e) { /* blocked: works for this page only */ } }
  function stored() { try { return JSON.parse(root.sessionStorage.getItem(KEY)); } catch (e) { return null; } }

  function fill(form) {
    if (!now || form.hasAttribute("data-no-where-from") || (form.getAttribute("method") || "").toLowerCase() === "dialog") return;
    /* A form that goes to another site gets the fields only when you say so. */
    try { if (new URL(form.getAttribute("action") || root.location.href, root.location.href).hostname !== root.location.hostname && !form.hasAttribute("data-where-from")) return; } catch (e) { return; }
    FIELDS.forEach(function (k) {
      var name = "wf_" + k, el = form.querySelector('input[name="' + name + '"]');
      if (!el) { el = doc.createElement("input"); el.type = "hidden"; el.name = name; form.appendChild(el); }
      el.value = now[k] || "";
    });
  }
  function all() {
    var r = ref(now);
    [].forEach.call(doc.forms, fill);
    [].forEach.call(doc.querySelectorAll('a[href*="wa.me/"],a[href*="whatsapp.com/"],a[href^="mailto:"]'), function (a) { var n = tag(a.href, r); if (n !== a.href) a.href = n; });
  }
  now = read(root.location.href, doc.referrer) || stored();
  if (may) store(now);
  root.whereFrom = {
    data: function () { return now ? JSON.parse(JSON.stringify(now)) : null; },
    ref: function () { return ref(now); },
    allow: function () { may = true; store(now); },
    forget: function () {
      may = false; now = null; store(null);
      [].forEach.call(doc.querySelectorAll('input[name^="wf_"]'), function (el) { if (FIELDS.indexOf(el.name.slice(3)) >= 0) el.value = ""; });
    },
    refresh: all
  };
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", all); else all();
  /* Forms and links that a framework draws later. */
  doc.addEventListener("submit", function (e) { if (e.target && e.target.tagName === "FORM") fill(e.target); }, true);
  doc.addEventListener("click", function (e) { if (e.target && e.target.closest && e.target.closest("a")) all(); }, true);
})(typeof window === "object" ? window : globalThis);
