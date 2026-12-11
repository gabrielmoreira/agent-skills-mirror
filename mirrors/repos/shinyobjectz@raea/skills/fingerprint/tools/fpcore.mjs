// A fingerprint as one file: a brand's or a concept's taste that any project can be held to. Its components are all
// optional: a brand card and kit, references (good to match, bad to avoid), rules, skills, and its swipe graphs (the
// same objects `swipe` builds, kept inside). The same object raea cloud keeps per client, portable: an agent anywhere
// builds one headless and hands it over. Plain data, no network: tested by test.mjs.
import * as core from "./core.mjs"

export const FINGERPRINT_VERSION = 1
export const KINDS = ["brand", "concept"]
export const VERDICTS = ["good", "bad"]

export function newFingerprint(name, kind = "brand", now = Date.now()) {
  const n = String(name ?? "").trim().replace(/\s+/g, " ").slice(0, 120)
  if (!core.slug(n)) throw new Error('a fingerprint needs a name: the brand ("Ollie") or the concept ("Vet reacts")')
  if (!KINDS.includes(kind)) throw new Error(`a fingerprint is a ${KINDS.join(" or a ")}`)
  return { fingerprint: FINGERPRINT_VERSION, id: `fp-${core.slug(n)}`, name: n, kind, parent: null, card: null, kit: null, references: [], rules: [], skills: [], graphs: [], updated: now }
}

export const isFingerprint = (j) => !!j && typeof j === "object" && j.fingerprint !== undefined

export function parseFingerprint(text) {
  let f
  try {
    f = JSON.parse(text)
  } catch {
    throw new Error("that isn't JSON")
  }
  if (!isFingerprint(f) || f.fingerprint !== FINGERPRINT_VERSION || typeof f.name !== "string" || !Array.isArray(f.graphs)) throw new Error(`that isn't a fingerprint (fingerprint: ${FINGERPRINT_VERSION})`)
  for (const k of ["references", "rules", "skills"]) f[k] ??= []
  for (const g of f.graphs) core.parseGraph(JSON.stringify(g))
  return f
}

/** which of a fingerprint's graphs a command means: by id, by title or its slug; the only one when none is named */
export function graphAt(f, which) {
  if (!which) {
    if (f.graphs.length === 1) return 0
    if (!f.graphs.length) return -1
    throw new Error(`this fingerprint has ${f.graphs.length} swipe graphs: name one with --graph (${f.graphs.map((g) => `"${g.title}"`).join(", ")})`)
  }
  const s = core.slug(which)
  return f.graphs.findIndex((g) => g.id === which || g.title === which || core.slug(g.title) === s || g.id === `sg-${s}`)
}

export function addReference(f, r, now = Date.now()) {
  if (!VERDICTS.includes(r.verdict)) throw new Error("a reference is good (to match) or bad (to avoid)")
  const what = String(r.url ?? r.file ?? "").trim()
  if (!what) throw new Error("a reference needs a link or a file")
  if (f.references.some((x) => (x.url ?? x.file) === what)) throw new Error(`${what} is already a reference`)
  const ref = { id: `ref-${f.references.length + 1}-${core.slug(what).slice(-16)}`, ...(r.url ? { url: what } : { file: what }), verdict: r.verdict, note: String(r.note ?? "").slice(0, 400), at: now }
  f.references.push(ref)
  return ref
}

export function addRule(f, text, now = Date.now()) {
  const t = String(text ?? "").trim().replace(/\s+/g, " ").slice(0, 300)
  if (!t) throw new Error('a rule is one line of taste ("the logo in the last 2 seconds")')
  if (f.rules.some((r) => r.text.toLowerCase() === t.toLowerCase())) throw new Error("that rule is already here")
  const rule = { id: `rule-${f.rules.length + 1}`, text: t, at: now }
  f.rules.push(rule)
  return rule
}

/** a component taken out by its id: a reference or a rule */
export function remove(f, id) {
  for (const k of ["references", "rules"]) {
    const at = f[k].findIndex((x) => x.id === id)
    if (at >= 0) return f[k].splice(at, 1)[0]
  }
  throw new Error(`no reference or rule ${id}`)
}

/** a graph made elsewhere (swipe pull GRAPH.json) taken into the fingerprint; one of the same id is replaced */
export function takeGraph(f, g) {
  core.parseGraph(JSON.stringify(g))
  f.graphs = [...f.graphs.filter((x) => x.id !== g.id), g]
  return g
}

/** what each component holds, short */
export function overview(f, now = Date.now()) {
  return {
    fingerprint: f.name,
    kind: f.kind,
    ...(f.card ? { card: [f.card.site, f.card.industry].filter(Boolean).join(" · ") || "set" } : {}),
    ...(f.kit ? { kit: Object.keys(f.kit).join(", ") } : {}),
    references: { good: f.references.filter((r) => r.verdict === "good").length, bad: f.references.filter((r) => r.verdict === "bad").length },
    rules: f.rules.map((r) => `${r.id}: ${r.text}`),
    graphs: f.graphs.map((g) => {
      const h = g.health ?? core.health(g, now)
      return { graph: g.title, kind: g.kind, stage: h.stage, posts: core.measured(g).length, unread: core.unread(g).length, calls: core.callsOf(g.map).length, ...(g.items.some((i) => i.added) ? { added: core.addedLine(g) } : {}) }
    }),
  }
}

/** the fingerprint as a project's brief reads it (Markdown): the card and kit, the rules, the references, and each
 *  graph's calls with their counts and the posts to watch. Nothing a graph didn't call is called. */
export function brief(f, now = Date.now()) {
  const L = [`# ${f.name}${f.kind === "concept" ? " (a concept)" : ""}`]
  if (f.card) L.push("", [f.card.name ?? f.name, f.card.site, f.card.industry].filter(Boolean).join(" · "), ...(f.card.about ? [f.card.about] : []))
  if (f.kit) L.push("", "## Kit", ...Object.entries(f.kit).map(([k, v]) => `- ${k}: ${typeof v === "string" ? v : JSON.stringify(v)}`))
  if (f.rules.length) L.push("", "## Rules (every one is checked)", ...f.rules.map((r) => `- ${r.text}`))
  const good = f.references.filter((r) => r.verdict === "good")
  const bad = f.references.filter((r) => r.verdict === "bad")
  if (good.length) L.push("", "## Match these", ...good.map((r) => `- ${r.url ?? r.file}${r.note ? `: ${r.note}` : ""}`))
  if (bad.length) L.push("", "## Avoid these", ...bad.map((r) => `- ${r.url ?? r.file}${r.note ? `: ${r.note}` : ""}`))
  for (const g of f.graphs) {
    if (!g.map) continue
    const s = core.summary(g, now)
    const h = g.health ?? core.health(g, now)
    L.push("", `## What works in ${g.title} (swipe graph, ${h.stage}, pulled ${s.pulled.on})`, `Rests on ${s.rests_on}. ${s.read_it_as[0]}`)
    const said = (x) => [x.format, x.style].filter(Boolean).join(" · ")
    const counts = (x) => Object.entries(x).find(([k]) => k.startsWith("beat_") || k.startsWith("outran_"))?.[1]
    if (s.works.length) L.push(...s.works.slice(0, 6).map((x) => `- Works: ${said(x)}: ${counts(x)} from ${x.accounts} accounts (median ${x.median})${x.top ? `, e.g. ${x.top}` : ""}`))
    if (s.falls_short.length) L.push(...s.falls_short.slice(0, 4).map((x) => `- Falls short: ${said(x)}: ${counts(x)} from ${x.accounts} accounts`))
    if (!s.works.length && !s.falls_short.length) L.push("- Nothing called yet: use its posts as examples only.")
    for (const p of s.try_first) L.push(`- Try first: ${said(p)} (${p.kind}): ${p.why}${p.watch.length ? `; watch ${p.watch.join(" ")}` : ""}`)
    const ours = g.items.filter((i) => core.originOf(i) === "ours")
    if (ours.length) L.push(`- Ours already on its map (not counted): ${ours.map((i) => `${i.read?.summary || i.url}`).join("; ")}`)
  }
  return `${L.join("\n")}\n`
}

/** the brands across the fingerprint's graphs (core.brandIndex), its own one marked */
export function brands(f) {
  const own = core.slug(f.card?.name ?? (f.kind === "brand" ? f.name : ""))
  const site = (f.card?.site ?? "").replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0].toLowerCase()
  return core.brandIndex(f.graphs).map((b) => ({ ...b, ...((own && core.slug(b.name) === own) || (site && b.site === site) || b.graphs.some((x) => x.role === "own") ? { own: true } : {}) }))
}
