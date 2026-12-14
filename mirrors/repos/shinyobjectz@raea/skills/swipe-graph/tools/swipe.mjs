#!/usr/bin/env node
// swipe: build a swipe graph headlessly. Node 18+, nothing to install.
//
//   swipe login                                        sign in to raea (prints a link; one press on raea.io)
//   swipe pull GRAPH.json --name "TITLE" ACCOUNT...    pull accounts' recent posts and measure each against its account
//        ACCOUNT is platform:handle[=role], e.g. tiktok:@talkfinch=leader instagram:@lexiwren=competitor
//        platforms: tiktok, instagram, youtube (Shorts), meta_ads (an Ad Library page id); one graph is posts or ads
//        roles: own, competitor, leader, adjacent, creator
//        again on an existing graph (no ACCOUNT): refreshes every account; new posts are added, readings kept
//   swipe words GRAPH.json [--max N]                   fetch what's said in unread posts (one call each)
//   swipe todo GRAPH.json [--n 20] [--covers DIR]      the next unread posts to label, with the axes (JSON)
//   swipe label GRAPH.json READINGS.json|-             put the agent's readings on posts
//   swipe map GRAPH.json                               the map, the calls and how usable it is (JSON summary)
//   swipe posts GRAPH.json [--format F] [--style S] [--account A] [--n 8]   the posts behind a line of the map
//   swipe add GRAPH.json URL --found|--ours [--maker M] [--format F --style S] [--hook H] [--summary S] [--note N]
//        a post added by hand: someone else's found in the wild, or one of ours; on the map, never counted
//   swipe remove GRAPH.json POST_ID                    take out a post added by hand
//   swipe near GRAPH.json --post ID | --text "IDEA" [--n 8]  the read posts nearest a post or an idea, in words
//   swipe artifact GRAPH.json [-o OUT] [--keep-covers]  OUT.jsx (React artifact) and OUT.html (a page to open)
//   GRAPH.json may be an old fingerprint file: --graph NAME picks its graph, kept from then on as a graph file of its own
import { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync } from "node:fs"
import { dirname, join, resolve, basename } from "node:path"
import { fileURLToPath } from "node:url"
import * as core from "./core.mjs"
import { pull, login, transcript } from "./sources.mjs"

const HERE = dirname(fileURLToPath(import.meta.url))
const args = process.argv.slice(2)
const cmd = args.shift()
const opt = (k, d) => { const i = args.indexOf(k); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v }
const flag = (k) => { const i = args.indexOf(k); if (i < 0) return false; args.splice(i, 1); return true }
const out = (x) => process.stdout.write(`${typeof x === "string" ? x : JSON.stringify(x, null, 2)}\n`)
const say = (s) => process.stderr.write(`${s}\n`)
const die = (s) => { say(`swipe: ${s}`); process.exit(1) }

// GRAPH.json is a graph. An old fingerprint file (fingerprints were deleted) is still read for its graphs: --graph
// picks one (the only one when it holds one), and the graph is kept from then on as a plain graph file beside it
// (OLD-TITLE.json), read in its place next time; the old file is never written.
const which = opt("--graph")
let from = null // { file, own }: the old fingerprint file a graph was read out of, and its brand's name
let target = null // where the graph is written: the file named, or the plain graph file beside an old fingerprint file
function pick(graphs, file) {
  if (!which) {
    if (graphs.length === 1) return graphs[0]
    die(graphs.length ? `${file} is an old fingerprint file with ${graphs.length} swipe graphs: name one with --graph (${graphs.map((g) => `"${g.title}"`).join(", ")})` : `${file} is an old fingerprint file with no swipe graph: swipe pull NEW.json --name "..." makes one of its own`)
  }
  const s = core.slug(which)
  return graphs.find((g) => g.id === which || g.title === which || core.slug(g.title) === s || g.id === `sg-${s}`) ?? die(`no swipe graph "${which}" in ${file}: ${graphs.map((g) => `"${g.title}"`).join(", ") || "it has none"}`)
}
function load(file) {
  target = file
  const text = readFileSync(file, "utf8")
  let j
  try { j = JSON.parse(text) } catch { die(`${file} isn't JSON`) }
  if (!j || typeof j !== "object" || j.fingerprint === undefined) return core.parseGraph(text)
  const g = pick(Array.isArray(j.graphs) ? j.graphs : [], file)
  from = { file, own: j.kind === "brand" ? (j.card?.name ?? j.name ?? null) : null }
  target = `${file.replace(/\.json$/, "")}-${core.slug(g.title)}.json`
  if (existsSync(target)) return core.parseGraph(readFileSync(target, "utf8"))
  return core.parseGraph(JSON.stringify(g))
}
function save(file, g) {
  g.updated = Date.now()
  const to = target ?? file
  const tmp = `${to}.tmp`
  writeFileSync(tmp, JSON.stringify(g))
  renameSync(tmp, to)
  if (from) say(`read out of the old fingerprint file ${from.file}; the graph is kept in ${to} from now on (the old file is unchanged)`)
}
const ownName = () => from?.own ?? null

async function main() {
  if (!cmd || cmd === "help" || cmd === "--help") { const ls = readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1); return out(ls.slice(0, ls.findIndex((l) => !l.startsWith("//"))).map((l) => l.replace(/^\/\/ ?/, "")).join("\n")) }

  if (cmd === "login") {
    const u = await login({ say })
    return say(`Signed in${u?.email ? ` as ${u.email}` : ""}.`)
  }

  const file = args.shift()
  if (!file) die(`${cmd} needs a graph file (GRAPH.json)`)

  if (cmd === "pull") {
    const title = opt("--name")
    const now = Date.now()
    const want = args.map((a) => {
      const m = /^(tiktok|instagram|youtube|meta_ads):@?([^=\s]+)(?:=(\w+))?$/.exec(a)
      if (!m) die(`"${a}" isn't platform:handle[=role] (tiktok:@talkfinch=leader)`)
      if (m[3] && !core.ROLES.includes(m[3])) die(`role "${m[3]}": one of ${core.ROLES.join(", ")}`)
      return { platform: m[1], handle: m[2], role: m[3] }
    })
    let g = existsSync(file) ? load(file) : null
    if (!g) {
      if (!want.length) die("name the accounts to map: platform:handle ...")
      if (!title) die('a new graph needs --name "what it maps"')
      const kinds = new Set(want.map((w) => core.kindOf(w.platform)))
      if (kinds.size > 1) die("one graph maps posts or ads, never both: they're measured differently")
      g = core.newGraph(title, [...kinds][0], now)
    }
    // with no accounts named, every account in the graph is pulled again (a refresh)
    const todo = want.length ? want : g.brands.map((b) => ({ platform: b.platform, handle: b.handle, role: b.role }))
    let calls = 0
    for (const w of todo) {
      try {
        const p = await pull(w.platform, w.handle)
        calls += p.calls
        const b = core.takeAccount(g, { ...p, platform: w.platform, handle: w.handle, role: w.role }, now)
        say(`${w.platform}:${w.handle}  ${b.flag ? `left out: ${b.flag}` : `${b.measured} of ${b.posts} posts measured`}  (${p.calls} call${p.calls === 1 ? "" : "s"})`)
      } catch (e) {
        if (e.status === 402 || e.code === "signed_out" || e.status === 401 || e.status === 503) { if (g.brands.length) save(file, g); die(e.message) }
        // a dead handle is left out with the reason; the graph builds from the rest
        core.takeAccount(g, { platform: w.platform, handle: w.handle, role: w.role, name: w.handle, followers: null, site: null, category: null, posts: [] }, now)
        say(`${w.platform}:${w.handle}  left out: ${e.message}`)
      }
    }
    core.chooseAxes(g)
    core.trim(g)
    g.map = core.buildMap(g)
    save(file, g)
    const left = core.unread(g).length
    return out({ graph: g.title, file: resolve(target ?? file), kind: g.kind, lens: g.lens, accounts: g.brands.filter((b) => !b.flag).length, left_out: g.brands.filter((b) => b.flag).length, posts: g.items.length, unread: left, calls, next: left ? "swipe words (optional), then swipe todo / swipe label until nothing is unread" : "swipe map" })
  }

  const g = load(file)

  if (cmd === "words") {
    const max = Number(opt("--max", "200"))
    // each post is asked once: a video with nothing said stays "" and is never asked again
    const todo = core.unread(g).filter((i) => !i.heard && i.platform !== "meta_ads").slice(0, max)
    let got = 0
    for (const [k, i] of todo.entries()) {
      try {
        i.words = await transcript(i)
        i.heard = true
        got += i.words ? 1 : 0
      } catch (e) {
        if (e.status === 402 || e.status === 401) { save(file, g); die(e.message) }
        i.words = ""
      }
      if (k % 10 === 9) save(file, g)
    }
    save(file, g)
    return out({ asked: todo.length, with_words: got })
  }

  if (cmd === "todo") {
    const n = Number(opt("--n", "20"))
    const dir = opt("--covers")
    const items = core.unread(g).slice(0, n)
    if (dir) mkdirSync(dir, { recursive: true })
    const rows = []
    for (const i of items) {
      let cover = i.cover
      if (dir && i.cover) {
        const to = join(dir, `${i.id.replace(/[^a-z0-9]+/gi, "_")}.jpg`)
        if (!existsSync(to)) {
          const res = await fetch(i.cover).catch(() => null)
          if (res?.ok) writeFileSync(to, Buffer.from(await res.arrayBuffer()))
        }
        if (existsSync(to)) cover = resolve(to)
      }
      rows.push({ id: i.id, by: i.by, platform: i.platform, seconds: i.seconds, caption: i.caption.slice(0, 500), words: (i.words ?? "").slice(0, 1200), cover, url: i.url })
    }
    return out({
      unread: core.unread(g).length,
      axes: g.axes.map((a) => ({ id: a.id, name: a.name, what: a.what, labels: a.labels.map((l) => `${l.id}: ${l.what}`) })),
      reading: "For each post give {format, style, hook, summary}: format and style by label id; hook = the first words or picture, what stops the scroll; summary = one line on what it is. Label what it IS, never how well it did. A post that fits no label may get a new short label name.",
      posts: rows,
    })
  }

  if (cmd === "label") {
    const src = args.shift()
    if (!src) die("label needs READINGS.json (or - for stdin): {\"<post id>\": {format, style, hook, summary}, ...}")
    const r = JSON.parse(src === "-" ? readFileSync(0, "utf8") : readFileSync(src, "utf8"))
    const list = Array.isArray(r) ? r : Object.entries(r).map(([id, x]) => ({ id, ...x }))
    let n = 0
    const bad = []
    for (const x of list) {
      try { core.applyReading(g, x.id, x); n++ } catch (e) { bad.push(e.message) }
    }
    g.map = core.buildMap(g)
    save(file, g)
    return out({ labelled: n, unread: core.unread(g).length, ...(bad.length ? { refused: bad } : {}) })
  }

  if (cmd === "map") {
    g.map = core.buildMap(g)
    core.snapshot(g)
    g.health = core.health(g)
    core.placeByWords(g)
    save(file, g)
    const left = core.unread(g).length
    return out({ ...core.summary(g), health: { stage: g.health.stage, next: g.health.next }, ...(left ? { unread: `${left} posts aren't labelled yet: the map is on the rest` } : {}) })
  }

  if (cmd === "posts") {
    const f = opt("--format"), s = opt("--style"), a = opt("--account"), n = Number(opt("--n", "8"))
    const label = (axis, v) => (v ? (axis.labels.find((l) => l.id === v || l.name.toLowerCase() === v.toLowerCase())?.id ?? die(`no ${axis.id} "${v}": ${axis.labels.map((l) => l.id).join(", ")}`)) : null)
    const F = label(g.axes[0], f), S = label(g.axes[1], s)
    const items = core.readItems(g)
      .filter((i) => (!F || i.read.labels[g.axes[0].id] === F) && (!S || i.read.labels[g.axes[1].id] === S) && (!a || i.by.toLowerCase().includes(a.toLowerCase()) || i.brand.includes(a.toLowerCase())))
      .sort((x, y) => (y.result.score ?? 0) - (x.result.score ?? 0))
      .slice(0, n)
    return out(items.map((i) => ({ url: i.url, by: i.by, ...(i.added ? { from: core.originOf(i) } : {}), result: i.result.label, ...(i.metrics.views ? { views: i.metrics.views } : {}), format: g.axes[0].labels.find((l) => l.id === i.read.labels[g.axes[0].id])?.name, style: g.axes[1].labels.find((l) => l.id === i.read.labels[g.axes[1].id])?.name, hook: i.read.hook, summary: i.read.summary })))
  }

  if (cmd === "add") {
    const url = args.shift()
    if (!url) die("add needs the post's link")
    const ours = flag("--ours"), found = flag("--found") || flag("--wild")
    if (ours === found) die("say where it came from: --found (someone else's, in the wild) or --ours (a concept we made)")
    const p = { url, source: ours ? "ours" : "wild", maker: opt("--maker"), hook: opt("--hook"), summary: opt("--summary"), note: opt("--note"), format: opt("--format"), style: opt("--style") }
    for (const a of g.axes) if (a.id !== "format" && a.id !== "style") p[a.id] = opt(`--${a.id}`)
    // a graph read on other axes (game ads: idea, play) takes --format/--style as its first and second
    if (g.axes[0].id !== "format") p[g.axes[0].id] ??= p.format
    if (g.axes[1].id !== "style") p[g.axes[1].id] ??= p.style
    let i
    try { i = core.addItem(g, p, Date.now(), ownName()) } catch (e) { die(e.message) }
    if (i.read) core.placeByWords(g)
    save(file, g)
    return out({ added: i.id, by: i.by, from: core.originOf(i), counted: false, ...(i.read ? { near: core.nearest(g, { post: i.id }, 3) } : { next: "unread: swipe todo / swipe label read it like any post, then swipe map places it" }) })
  }

  if (cmd === "remove") {
    const id = args.shift() ?? die("remove needs a post id (swipe posts shows them)")
    try { core.removeItem(g, id) } catch (e) { die(e.message) }
    core.placeByWords(g)
    save(file, g)
    return out({ removed: id })
  }

  if (cmd === "near") {
    const post = opt("--post"), text = opt("--text") ?? (args.length ? args.join(" ") : undefined), n = Number(opt("--n", "8"))
    if (!post && !text) die('near needs --post ID or --text "an idea in words"')
    try { return out({ near: post ?? text, posts: core.nearest(g, { post, text }, n), read_it_as: "near means alike in what it is (its labels, hook and summary in words), whoever made it and however it did: nothing about results" }) } catch (e) { die(e.message) }
  }

  if (cmd === "artifact") {
    const base = (opt("-o") ?? opt("--out") ?? (target ?? file).replace(/\.json$/, "")).replace(/\.(jsx|html)$/, "")
    const keep = flag("--keep-covers")
    g.map = core.buildMap(g)
    g.health = core.health(g)
    core.placeByWords(g)
    // only what the page draws: no transcripts, no video links that expire
    const slim = { ...g, items: g.items.filter((i) => i.read).map(({ words, video, ...i }) => ({ ...i, ...(i.platform === "meta_ads" && video ? { video } : {}) })) }
    if (keep) {
      // covers expire in days on most platforms: kept beside the page, the map keeps its pictures
      const dir = `${base}_covers`
      mkdirSync(dir, { recursive: true })
      for (const i of slim.items) {
        if (!i.cover || !/^https?:/.test(i.cover)) continue
        const name = `${i.id.replace(/[^a-z0-9]+/gi, "_")}.jpg`
        const to = join(dir, name)
        if (!existsSync(to)) {
          const res = await fetch(i.cover).catch(() => null)
          if (!res?.ok) continue
          writeFileSync(to, Buffer.from(await res.arrayBuffer()))
        }
        i.cover = `${basename(dir)}/${name}`
      }
    }
    const jsx = readFileSync(join(HERE, "SwipeGraph.jsx"), "utf8").replace("/*GRAPH*/ null", JSON.stringify(slim).replace(/<\/(script)/gi, "<\\/$1"))
    writeFileSync(`${base}.jsx`, jsx)
    const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${g.title.replace(/[<&]/g, "")}: swipe graph</title>
<script type="importmap">{"imports":{"react":"https://esm.sh/react@18.3.1","react-dom/client":"https://esm.sh/react-dom@18.3.1/client","react/jsx-runtime":"https://esm.sh/react@18.3.1/jsx-runtime"}}</script>
<script src="https://unpkg.com/@babel/standalone@7.26.4/babel.min.js"></script>
<style>html,body{margin:0}</style></head>
<body><div id="root"></div>
<script type="text/babel" data-type="module" data-presets="react">
${jsx.replace("export default function SwipeGraph", "function SwipeGraph")}
import { createRoot } from "react-dom/client"
createRoot(document.getElementById("root")).render(<SwipeGraph />)
</script></body></html>
`
    writeFileSync(`${base}.html`, html)
    return out({ jsx: resolve(`${base}.jsx`), html: resolve(`${base}.html`), posts: slim.items.length, ...(keep ? { covers: resolve(`${base}_covers`) } : { note: "covers are the platforms' own links, which expire in days: --keep-covers saves them beside the page" }) })
  }

  die(`unknown command "${cmd}": swipe help`)
}

main().catch((e) => die(e.message))
