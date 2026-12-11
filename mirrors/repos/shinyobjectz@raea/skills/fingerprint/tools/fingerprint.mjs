#!/usr/bin/env node
// fingerprint: a brand's or a concept's taste kept as one file. Node 18+, nothing to install, no network.
//
//   fingerprint new FP.json --name "NAME" [--kind brand|concept] [--site example.com]
//   fingerprint show FP.json                      what each component holds (JSON)
//   fingerprint card FP.json CARD.json|-          set the brand card and kit: {card: {name, site, industry, about,
//                                                 colors}, kit: {colors, type, voice, files}} (either or both)
//   fingerprint ref FP.json LINK|FILE --good|--bad [--note "why"]   a reference: to match, or to avoid
//   fingerprint rule FP.json "ONE LINE OF TASTE"  a rule every piece is checked against
//   fingerprint remove FP.json ID                 take out a reference or a rule (show lists their ids)
//   fingerprint take FP.json GRAPH.json           a swipe graph made on its own, taken in
//   fingerprint brief FP.json                     the fingerprint as a project's brief reads it (Markdown)
//   fingerprint brands FP.json|GRAPH.json         every maker across its graphs, one entry a company
//   Its swipe graphs: swipe pull|words|todo|label|map|posts|add|near|artifact FP.json [--graph NAME] ...
import { readFileSync, writeFileSync, existsSync, renameSync } from "node:fs"
import { fileURLToPath } from "node:url"
import * as core from "./core.mjs"
import * as fp from "./fpcore.mjs"

const args = process.argv.slice(2)
const cmd = args.shift()
const opt = (k, d) => { const i = args.indexOf(k); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v }
const flag = (k) => { const i = args.indexOf(k); if (i < 0) return false; args.splice(i, 1); return true }
const out = (x) => process.stdout.write(`${typeof x === "string" ? x : JSON.stringify(x, null, 2)}\n`)
const die = (s) => { process.stderr.write(`fingerprint: ${s}\n`); process.exit(1) }
const tryTo = (fn) => { try { return fn() } catch (e) { die(e.message) } }

const load = (file) => tryTo(() => fp.parseFingerprint(readFileSync(file, "utf8")))
function save(file, f) {
  f.updated = Date.now()
  const tmp = `${file}.tmp`
  writeFileSync(tmp, JSON.stringify(f))
  renameSync(tmp, file)
}

function main() {
  if (!cmd || cmd === "help" || cmd === "--help") {
    const ls = readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1)
    return out(ls.slice(0, ls.findIndex((l) => !l.startsWith("//"))).map((l) => l.replace(/^\/\/ ?/, "")).join("\n"))
  }
  const file = args.shift() ?? die(`${cmd} needs a fingerprint file (FP.json)`)

  if (cmd === "new") {
    if (existsSync(file)) die(`${file} is already there`)
    const f = tryTo(() => fp.newFingerprint(opt("--name") ?? die('new needs --name "the brand or the concept"'), opt("--kind", "brand")))
    const site = opt("--site")
    if (site) f.card = { name: f.name, site: site.replace(/^https?:\/\//, "").replace(/\/+$/, "") }
    save(file, f)
    return out({ fingerprint: f.name, kind: f.kind, file, next: f.kind === "brand" ? "fingerprint card (its kit), then: swipe pull FP.json --name \"its category\" its own account=own and the competition's" : "fingerprint ref / rule, and a graph of the accounts that make it: swipe pull FP.json --name ..." })
  }

  if (cmd === "brands") {
    const j = tryTo(() => JSON.parse(readFileSync(file, "utf8")))
    if (fp.isFingerprint(j)) return out(fp.brands(load(file)))
    return out(core.brandIndex([tryTo(() => core.parseGraph(JSON.stringify(j)))]))
  }

  const f = load(file)
  if (cmd === "show") return out(fp.overview(f))
  if (cmd === "brief") return out(fp.brief(f))

  if (cmd === "card") {
    const src = args.shift() ?? die("card needs CARD.json (or - for stdin)")
    const c = tryTo(() => JSON.parse(src === "-" ? readFileSync(0, "utf8") : readFileSync(src, "utf8")))
    if (!c.card && !c.kit) die("give {card: {...}} or {kit: {...}} or both")
    if (c.card) f.card = { ...(f.card ?? {}), ...c.card }
    if (c.kit) f.kit = { ...(f.kit ?? {}), ...c.kit }
    save(file, f)
    return out({ card: f.card, kit: f.kit })
  }

  if (cmd === "ref") {
    const what = args.shift() ?? die("ref needs a link or a file")
    const good = flag("--good"), bad = flag("--bad")
    if (good === bad) die("say --good (to match) or --bad (to avoid)")
    const r = tryTo(() => fp.addReference(f, { ...(/^https?:/.test(what) ? { url: what } : { file: what }), verdict: good ? "good" : "bad", note: opt("--note") }))
    save(file, f)
    return out(r)
  }

  if (cmd === "rule") {
    const r = tryTo(() => fp.addRule(f, args.join(" ")))
    save(file, f)
    return out(r)
  }

  if (cmd === "remove") {
    const r = tryTo(() => fp.remove(f, args.shift() ?? die("remove needs an id (fingerprint show lists them)")))
    save(file, f)
    return out({ removed: r.id })
  }

  if (cmd === "take") {
    const src = args.shift() ?? die("take needs GRAPH.json")
    const g = tryTo(() => fp.takeGraph(f, core.parseGraph(readFileSync(src, "utf8"))))
    save(file, f)
    return out({ took: g.title, graphs: f.graphs.map((x) => x.title), next: `swipe map ${file} --graph "${g.title}"` })
  }

  die(`unknown command "${cmd}": fingerprint help`)
}

main()
