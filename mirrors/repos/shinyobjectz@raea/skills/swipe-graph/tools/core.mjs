// The swipe graph's format and arithmetic, with nothing fetched: the same rules raea cloud's swipe graphs use.
//
// A swipe graph maps what a set of accounts post and what works for them. Each post is measured against its own
// account (never against another account's size), every post is labelled on two axes (format: what it does; style:
// how it's shot), and a group of posts is said to WORK only when its posts beat their own account's middle post more
// often than luck explains: a one-sided sign test at ALPHA, from MIN_ACCOUNTS makers or more, each of them backing it.
// The same test the other way says what FALLS SHORT. Everything else is no evidence either way, and is said so.
//
// Why these numbers (measured on real graphs, 11-30 and 12-02):
//   ALPHA 0.02   a graph tests about 25 groups. Shuffling results among each account's own posts (3,000 times on three
//                real graphs) gave luck a call in 9-23% of graphs at 0.05, and in 3-7% at 0.02.
//   middle post  each post is "up" when it beat its own account's middle post IN THIS GRAPH. Against the account's
//                all-time usual instead, luck called something "short" in up to 61% of shuffled graphs.
//   no fixed bar a "median 1.5x usual" bar called cells that didn't hold when their posts were watched.

export const SWIPE_VERSION = 2
export const MIN_CELL = 3
export const MIN_ACCOUNTS = 2
export const ALPHA = 0.02
export const CROWDED = 0.15
export const MAX_LABELS = 16
export const MAX_ITEMS = 600
export const PER_MAKER = 40
export const KEEP_DAYS = 180
export const QUIET_DAYS = 90
export const TINY = 500
const DAY = 86_400_000
/** a post is judged once it's a week old: before that its numbers are still climbing */
export const SETTLED = 7 * DAY

const L = (id, name, what) => ({ id, name, what })
/** the two axes every graph is read on: few labels, each one a thing a person can tell apart at a glance (tuned on
 *  60 hand-labelled posts: finance creators, pet brands, mobile game ads) */
export const START_AXES = [
  {
    id: "format",
    name: "Format",
    what: "what the video as a whole does for its viewer, from its first line to its last",
    labels: [
      L("list", "List", "a counted or ticked-off run of points, tips or items"),
      L("how-to", "How-to", "shows how to do or make one thing, step by step"),
      L("explainer", "Explainer", "explains one thing: how or why it works, a fact, a piece of news, an answer to a question"),
      L("take", "Take", "one opinion, piece of advice or personal lesson argued to the viewer"),
      L("story", "Story", "a told or shown story with characters, a beginning and a turn"),
      L("skit", "Skit", "people (or pets) acting parts in a staged joke or bit, a trend or sound played out"),
      L("reaction", "Reaction", "someone responding to another person's video or to footage as it plays"),
      L("comparison", "A vs B", "two or more options set against each other to pick one"),
      L("review", "Review", "a product, place or result tried and judged by someone who isn't selling it"),
      L("pitch", "Pitch", "the brand selling its own product or place outright: what it is, why, the offer, a customer's praise included"),
      L("recap", "Recap", "an event or a day shown as it went: a vlog, a behind-the-scenes"),
      L("moment", "Moment", "one small moment, mood or joke: a clip under a caption, a meme, a greeting"),
      L("game", "Game", "the viewer plays along: a quiz, a guess, a pick-one, a challenge"),
      L("demo", "Demo", "the product itself in use with nobody presenting it: gameplay, an app, a thing working"),
    ],
  },
  {
    id: "style",
    name: "Style",
    what: "how it's shot and laid out: what's on screen for most of its running time",
    labels: [
      L("talking-head", "Talking head", "one person talking to the camera, the frame mostly them"),
      L("split", "Over a screen", "the speaker in front of, beside or under a screenshot, article, chart or picture they talk about"),
      L("screen", "Screen", "a phone, app or game's screen filling the frame, real or made to look like play (an ad's gameplay counts)"),
      L("notes", "Pen and paper", "a hand writing or pointing on paper, a whiteboard or a tablet"),
      L("scene", "Staged scene", "people acting or performing for the camera, not talking to it as themselves"),
      L("podcast", "Podcast clip", "a recorded conversation, microphones in shot"),
      L("on-location", "On location", "a presenter out in the world, a shop or an event, talking to the camera as themselves"),
      L("voiceover", "Voiceover", "real footage under a voice, the speaker not seen (or barely)"),
      L("captioned", "Captioned footage", "real footage with words on screen and music, nobody speaking to the viewer"),
      L("animation", "Animation", "drawn, CG or motion-graphic pictures that tell or explain something, with no game or app screen shown"),
    ],
  },
]

/** game ads' own axes: under the general ones 100 of 120 real game ads were "a demo, on a screen" */
export const GAME_AXES = [
  {
    id: "format",
    name: "Idea",
    what: "what the ad is built on: how it makes someone want to play",
    labels: [
      L("gameplay", "Play going well", "play shown working: a level cleared, an army growing, a base built, with nothing else"),
      L("fail", "Fail", "play shown going wrong on purpose: a bad choice, a near miss, a defeat screen, so the viewer wants to do it right"),
      L("challenge", "Challenge", "the viewer is dared in words: \"only 1% pass\", \"can you beat level 5?\", \"choose the next level\""),
      L("story", "Story", "characters and a drama before or around the play: a rescue, a betrayal, a rivalry"),
      L("creator", "Creator", "a real person on camera or in voice: reacting, playing along, vouching for it"),
      L("pitch", "Pitch", "features, rewards or an offer told in text or voice: free pulls, no ads, a new season"),
    ],
  },
  {
    id: "style",
    name: "Play shown",
    what: "the kind of play on screen for most of the ad",
    labels: [
      L("gates", "Multiplier gates", "a crowd, a shot or a runner sent through gates that multiply it (×2, +10) before a fight"),
      L("tower-defense", "Tower defence", "towers or units placed, or merged, to stop waves coming down a path or a board"),
      L("build", "Base building", "a base, a town or a farm built up, resources gathered, land cleared"),
      L("puzzle", "Puzzle", "a puzzle solved: pull the pin, match, sort, pick the fight the numbers say you can win"),
      L("rescue", "Rescue", "a character in danger that the play has to save in time: water rising, spikes closing, a fire"),
      L("battle", "Battle", "heroes, cards or armies fighting it out: an arena, an RPG fight, a siege"),
      L("idle", "Idle machine", "machines or workers earning on their own: a factory line, a mine, a shop that grows"),
      L("film", "No play", "no play at all: an animated or filmed piece only"),
    ],
  },
]

export const ROLES = ["own", "competitor", "leader", "adjacent", "creator"]
export const PLATFORMS = ["tiktok", "instagram", "youtube", "meta_ads"]

export const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48)
export const brandId = (platform, handle) => `${platform}:${handle.trim().replace(/^@/, "").toLowerCase()}`
export const kindOf = (platform) => (platform === "meta_ads" ? "ads" : "organic")
const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

export function median(xs) {
  const s = xs.filter((x) => Number.isFinite(x)).sort((a, b) => a - b)
  if (!s.length) return null
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

export function newGraph(title, kind, now = Date.now()) {
  const t = String(title).trim().replace(/\s+/g, " ").slice(0, 120)
  if (!slug(t)) throw new Error('a swipe graph needs a name: what it maps ("pet food competitors")')
  return { swipe: SWIPE_VERSION, id: `sg-${slug(t)}`, client: null, title: t, kind, lens: "general", axes: structuredClone(START_AXES), brands: [], items: [], spent_usd: 0, updated: now }
}

export function parseGraph(text) {
  let g
  try {
    g = JSON.parse(text)
  } catch {
    throw new Error("that isn't JSON")
  }
  if (!g || g.swipe !== SWIPE_VERSION || typeof g.id !== "string" || !Array.isArray(g.items) || !Array.isArray(g.axes) || !Array.isArray(g.brands)) throw new Error(`that isn't a swipe graph (swipe: ${SWIPE_VERSION})`)
  return g
}

/** the axes a graph is read with, settled before anything is read: game ads' own when most advertisers are games */
export function chooseAxes(g) {
  if (g.items.some((i) => i.read)) return
  const used = g.brands.filter((b) => !b.flag)
  const games = g.kind === "ads" && used.length > 0 && used.filter((b) => b.game).length * 2 >= used.length
  g.lens = games ? "game ads" : "general"
  g.axes = structuredClone(games ? GAME_AXES : START_AXES)
}

// ---- measuring: each post against its own account, a week old or more

const interactions = (x) => (x.likes ?? 0) + (x.comments ?? 0) + (x.shares ?? 0) + (x.saves ?? 0)
const times = (r) => (r >= 10 ? `${Math.round(r)}×` : r >= 0.1 ? `${r.toFixed(1)}×` : `${r.toFixed(2)}×`)
/** the usual: the median of five or more known values */
const usual = (xs) => {
  const k = xs.filter((x) => typeof x === "number" && x > 0)
  return k.length >= 5 ? median(k) : null
}

/** organic posts: reach (views against the account's usual views) and engagement (interactions per view against its
 *  usual rate), ranked by the two together (their geometric mean) */
export function organicResults(posts, now) {
  const out = new Map()
  const by = new Map()
  for (const p of posts) if (p.kind === "organic") by.set(p.platform, [...(by.get(p.platform) ?? []), p])
  for (const [, ps] of by) {
    const settled = ps.filter((p) => p.posted_at && now - p.posted_at >= SETTLED)
    const views = (p) => (p.metrics.views && p.metrics.views > 0 ? p.metrics.views : null)
    const known = (p) => p.metrics.likes !== null || p.metrics.comments !== null
    const rate = (p) => (known(p) && views(p) ? interactions(p.metrics) / views(p) : null)
    const usualViews = usual(settled.map(views))
    const usualRate = usual(settled.map(rate))
    const usualCount = usual(settled.filter(known).map((p) => interactions(p.metrics)))
    for (const p of ps) {
      if (!p.posted_at || now - p.posted_at < SETTLED) {
        out.set(p.id, { score: null, label: "Under a week old", pending: "new" })
        continue
      }
      const reach = views(p) && usualViews ? views(p) / usualViews : null
      const eng = rate(p) !== null && usualRate ? rate(p) / usualRate : !views(p) && known(p) && usualCount ? interactions(p.metrics) / usualCount : null
      if (reach === null && eng === null) {
        out.set(p.id, { score: null, label: usualViews || usualRate || usualCount ? "No numbers shown" : "Too few posts to know the usual", pending: usualViews || usualRate || usualCount ? "hidden" : "few" })
        continue
      }
      const score = reach !== null && eng !== null ? Math.sqrt(reach * eng) : (reach ?? eng)
      const near = (x) => x === null || (x > 0.85 && x < 1.15)
      const label = near(reach) && near(eng)
        ? "About their usual"
        : [reach !== null && !near(reach) ? `${times(reach)} their usual views` : "", eng !== null && !near(eng) ? `${times(eng)} their usual ${views(p) ? "engagement" : "likes and comments"}` : ""].filter(Boolean).join(" · ") || "About their usual"
      out.set(p.id, { score: round(score), label, reach: reach === null ? null : round(reach), engagement: eng === null ? null : round(eng) })
    }
  }
  return out
}

/** ads: staying power, the share of the brand's ended ads each one outlasted (a running ad counts "at least") */
export function paidResults(ads, now) {
  const out = new Map()
  const run = (a) => (a.posted_at ? Math.max(0, ((a.active ? now : (a.ended_at ?? now)) - a.posted_at) / DAY) : null)
  const known = ads.filter((a) => a.kind === "ad" && run(a) !== null)
  for (const a of ads) {
    if (a.kind !== "ad") continue
    const d = run(a)
    if (d === null) {
      out.set(a.id, { score: null, label: "No dates shown", pending: "hidden" })
      continue
    }
    const ended = known.filter((o) => o.id !== a.id && !o.active)
    const share = ended.length >= 4 ? ended.filter((o) => run(o) < d).length / ended.length : null
    const days = Math.round(d)
    out.set(a.id, {
      score: share === null ? null : round(share),
      days,
      at_least: !!a.active,
      label: `${a.active ? "Running" : "Ran"} ${a.active ? "for " : ""}${days} day${days === 1 ? "" : "s"}${a.active ? " so far" : ""}${share !== null && (share >= 0.5 || !a.active) ? ` · outlasted ${Math.round(share * 100)}% of their ended ads` : ""}`,
      ...(share === null ? { pending: "few" } : {}),
    })
  }
  return out
}

const STORE = /game/i
const hostOf = (link) => {
  try {
    return new URL(link ?? "").hostname.toLowerCase()
  } catch {
    return ""
  }
}

/** one account's pull taken into the graph: the account as a brand (its scale, its usual, a flag when it can't be
 *  trusted) and its measured posts as items. What can't be measured is counted on the brand and left out, so nothing in
 *  the graph is a number that isn't one. An account already in the graph is replaced, its readings kept, and its older
 *  posts kept while they're under KEEP_DAYS old (a refresh adds to the corpus). */
export function takeAccount(g, a, now) {
  if (kindOf(a.platform) !== g.kind) throw new Error(g.kind === "ads" ? "this graph maps ads: posts go in a graph of their own (the two are measured differently)" : "this graph maps posts: ads go in a graph of their own (the two are measured differently)")
  const id = brandId(a.platform, a.handle)
  const results = g.kind === "ads" ? paidResults(a.posts, now) : organicResults(a.posts, now)
  const scored = a.posts.filter((p) => results.get(p.id)?.score != null).sort((x, y) => (y.posted_at ?? 0) - (x.posted_at ?? 0))
  const newest = Math.max(0, ...a.posts.map((p) => p.posted_at ?? 0))
  const quiet = newest ? Math.floor((now - newest) / DAY) : null
  const flag =
    !a.posts.length ? "no videos found: the handle may be wrong, private or gone"
    : g.kind === "organic" && a.followers !== null && a.followers < TINY ? `${plural(a.followers, "follower")}: probably not the brand's own account`
    : g.kind === "organic" && quiet !== null && quiet > QUIET_DAYS ? `last posted ${quiet} days ago: gone quiet, left out`
    : !scored.length ? (g.kind === "ads" ? "too few ended ads to know how long its ads usually run" : "too few posts a week old to know its usual")
    : undefined
  const was = g.brands.find((b) => b.id === id)
  const role = a.role ?? was?.role
  const brand = {
    ...(role ? { role } : {}),
    id, platform: a.platform, handle: a.handle.trim().replace(/^@/, ""), name: a.name || a.handle, followers: a.followers, site: a.site ?? was?.site ?? null, industry: was?.industry ?? a.category ?? null, about: was?.about ?? "",
    posts: a.posts.length, measured: scored.length,
    usual_views: g.kind === "organic" ? median(scored.flatMap((p) => (p.metrics.views ? [p.metrics.views] : []))) : null,
    usual_days: g.kind === "ads" ? median(a.posts.filter((p) => !p.active).flatMap((p) => { const d = results.get(p.id)?.days; return typeof d === "number" ? [d] : [] })) : null,
    ...(g.kind === "ads" && (STORE.test(a.category ?? "") || a.posts.some((p) => /\bplay\b/i.test(p.cta ?? ""))) && a.posts.filter((p) => /(^|\.)(apple\.com|google\.com)$/.test(hostOf(p.link))).length * 2 >= a.posts.length ? { game: true } : {}),
    ...(flag ? { flag } : {}), pulled_at: now,
  }
  g.brands = [...g.brands.filter((b) => b.id !== id), brand]
  const keep = flag ? [] : scored
  const fresh = new Set(keep.map((p) => `${p.platform}:${p.id}`))
  // a post added by hand that this pull brings is measured from now on, its reading kept
  const had = new Map(g.items.filter((i) => (i.brand === id && !i.added) || (i.added && fresh.has(i.id))).map((i) => [i.id, i]))
  const older = flag ? [] : [...had.values()].filter((i) => !i.added && !fresh.has(i.id) && (i.posted_at ?? 0) > now - KEEP_DAYS * DAY)
  g.items = [
    ...g.items.filter((i) => (i.added ? !fresh.has(i.id) : i.brand !== id)),
    ...older,
    ...keep.map((p) => {
      const old = had.get(`${p.platform}:${p.id}`)
      return {
        id: `${p.platform}:${p.id}`, url: p.url, platform: p.platform, brand: id, by: brand.name, caption: p.caption.slice(0, 1200), posted_at: p.posted_at, seconds: p.duration ? Math.round(p.duration) : (old?.seconds ?? null), metrics: p.metrics, result: results.get(p.id),
        cover: old?.kept ? old.cover : p.cover, ...(old?.kept ? { kept: true } : {}), video: p.video, words: old?.words ?? "", ...(old?.heard ? { heard: true } : {}), ...(old?.read ? { read: old.read } : {}),
      }
    }),
  ]
  return brand
}

/** the graph cut to MAX_ITEMS, each account an even share: posts, its newest; ads, spread from longest-running to shortest */
export function trim(g, max = MAX_ITEMS) {
  const all = measured(g)
  const brands = [...new Set(all.map((i) => i.brand))]
  if (!brands.length) return
  if (all.length <= max && brands.every((b) => all.filter((i) => i.brand === b).length <= PER_MAKER)) return
  const per = Math.max(1, Math.min(PER_MAKER, Math.floor(max / brands.length)))
  const keep = new Set()
  for (const b of brands) {
    const mine = all.filter((i) => i.brand === b)
    const order = g.kind === "ads" ? [...mine].sort((x, y) => (y.result.score ?? 0) - (x.result.score ?? 0) || (y.result.days ?? 0) - (x.result.days ?? 0)) : [...mine].sort((x, y) => (y.posted_at ?? 0) - (x.posted_at ?? 0))
    const n = Math.min(per, order.length)
    for (let k = 0; k < n; k++) keep.add(order[g.kind === "ads" && n > 1 ? Math.round((k * (order.length - 1)) / (n - 1)) : k].id)
  }
  g.items = g.items.filter((i) => i.added || keep.has(i.id))
}

/** a label a reading named that the axis doesn't have, added (up to MAX_LABELS); the id it goes by, or "other" */
export function addLabel(axis, name, what = "") {
  const id = slug(name)
  if (!id) return "other"
  const have = axis.labels.find((l) => l.id === id || slug(l.name) === id)
  if (have) return have.id
  if (axis.labels.length >= MAX_LABELS) {
    if (!axis.labels.some((l) => l.id === "other")) axis.labels.push(L("other", "Other", "fits none of the labels"))
    return "other"
  }
  axis.labels.push(L(id, name.trim().replace(/\s+/g, " ").slice(0, 40).replace(/^./, (c) => c.toUpperCase()), String(what).trim().slice(0, 160)))
  return id
}

/** an agent's reading of one post put on it: { format, style, hook, summary, why?: {format, style}, looked? } with
 *  labels by id or by name. A name the axis doesn't have becomes a new label (addLabel). */
export function applyReading(g, id, r) {
  const i = g.items.find((x) => x.id === id)
  if (!i) throw new Error(`no post ${id} in this graph`)
  const labels = {}
  for (const a of g.axes) {
    const v = r[a.id]
    if (typeof v !== "string" || !v.trim()) throw new Error(`${id}: a reading needs a ${a.id} (one of: ${a.labels.map((l) => l.id).join(", ")})`)
    labels[a.id] = a.labels.find((l) => l.id === v || l.name.toLowerCase() === v.toLowerCase())?.id ?? addLabel(a, v, r.why?.[a.id] ?? "")
  }
  i.read = { summary: String(r.summary ?? "").slice(0, 400), hook: String(r.hook ?? "").slice(0, 200), labels, why: { ...(r.why ?? {}) }, looked: r.looked ?? "cover" }
  return i
}

const scoreOf = (i) => i.result.score ?? 0
export const saidScore = (kind, s) => (s === null ? "" : kind === "ads" ? `outlasting ${Math.round(s * 100)}% of their brands' ended ads` : `${s.toFixed(1)}× their accounts' usual`)
export const saidUp = (kind) => (kind === "ads" ? "outran their own brand's middle ad here" : "beat their own account's middle post here")

/** the chance that k or more of n coin flips land heads: how often luck alone would do this well */
export function atLeast(k, n) {
  let p = 0
  let c = 1
  for (let i = 0; i <= n; i++) {
    if (i >= k) p += c
    c = (c * (n - i)) / (i + 1)
  }
  return p / 2 ** n
}

/** format crossed with style: every cell, every format and every style with what its posts say, and what to try first */
export function buildMap(g, rows = g.axes[0]?.id, cols = g.axes[1]?.id) {
  const R = g.axes.find((a) => a.id === rows)
  const C = g.axes.find((a) => a.id === cols)
  if (!R || !C || R.id === C.id) throw new Error(`a map crosses two of this graph's axes: ${g.axes.map((a) => a.id).join(", ")}`)
  const mapped = measured(g).filter((i) => i.read?.labels[R.id] && i.read.labels[C.id])
  const bars = new Map()
  for (const b of new Set(mapped.map((i) => i.brand))) bars.set(b, median(mapped.filter((i) => i.brand === b).map(scoreOf)) ?? 0)
  const bar = (i) => bars.get(i.brand) ?? 0
  const accounts = (items) => new Set(items.map((i) => slug(i.by) || i.brand)).size
  const group = (items, crowd) => {
    const sorted = [...items].sort((a, b) => scoreOf(b) - scoreOf(a))
    const n = sorted.length
    const up = sorted.filter((i) => scoreOf(i) > bar(i)).length
    const down = sorted.filter((i) => scoreOf(i) < bar(i)).length
    const enough = n >= MIN_CELL && accounts(sorted) >= MIN_ACCOUNTS
    const makers = new Map()
    for (const i of sorted) makers.set(slug(i.by) || i.brand, (makers.get(slug(i.by) || i.brand) ?? 0) + Math.sign(scoreOf(i) - bar(i)))
    const backed = (way) => [...makers.values()].filter((v) => v * way > 0).length >= MIN_ACCOUNTS
    const state = n === 0 ? "open" : !enough ? "thin" : atLeast(up, n) <= ALPHA && backed(1) ? "working" : atLeast(down, n) <= ALPHA && backed(-1) ? "weak" : crowd && n / Math.max(1, mapped.length) >= CROWDED ? "crowded" : "steady"
    return { n, accounts: accounts(sorted), up, score: n ? round(median(sorted.map(scoreOf))) : null, state, items: sorted.map((i) => i.id) }
  }
  const along = (axis) => axis.labels.map((l) => ({ id: l.id, ...group(mapped.filter((i) => i.read.labels[axis.id] === l.id), false) })).filter((l) => l.n > 0)
  const by_row = along(R)
  const by_col = along(C)
  const cells = by_row.flatMap((r) => by_col.map((c) => ({ row: r.id, col: c.id, ...group(mapped.filter((i) => i.read.labels[R.id] === r.id && i.read.labels[C.id] === c.id), true) })))
  const name = (a, id) => a.labels.find((l) => l.id === id)?.name ?? id
  const rests = (x) => `${x.up} of ${plural(x.n, g.kind === "ads" ? "ad" : "post")} from ${plural(x.accounts, "account")} ${saidUp(g.kind)} (median ${saidScore(g.kind, x.score)})`
  const strength = (x) => x.up / x.n + x.n / 1000
  const picks = []
  for (const c of cells.filter((c) => c.state === "working").sort((a, b) => strength(b) - strength(a))) picks.push({ row: c.row, col: c.col, kind: "working", why: `${name(R, c.row)} in ${name(C, c.col)}: ${rests(c)}`, see: c.items.slice(0, 3) })
  const lines = [...by_row.map((l) => ({ l, row: true })), ...by_col.map((l) => ({ l, row: false }))].filter((x) => x.l.state === "working").sort((a, b) => strength(b.l) - strength(a.l))
  for (const { l, row } of lines)
    if (!picks.some((p) => (row ? p.row : p.col) === l.id)) picks.push({ row: row ? l.id : null, col: row ? null : l.id, kind: "working", why: `${name(row ? R : C, l.id)}, whatever the ${(row ? C : R).name.toLowerCase()}: ${rests(l)}`, see: l.items.slice(0, 3) })
  for (const r of by_row.filter((l) => l.state === "working"))
    for (const c of by_col.filter((l) => l.state === "working")) {
      const cell = cells.find((x) => x.row === r.id && x.col === c.id)
      if (cell.state === "open" || cell.state === "thin") picks.push({ row: r.id, col: c.id, kind: "open", why: `${cell.n ? `only ${plural(cell.n, "post")} here pair` : "nobody here pairs"} ${name(R, r.id)} with ${name(C, c.id)}, and each works apart`, see: [r.items[0], c.items[0]].filter((x, k, a) => x && a.indexOf(x) === k) })
    }
  return { rows: R.id, cols: C.id, n: mapped.length, cells, by_row, by_col, picks: picks.slice(0, 3) }
}

export const readItems = (g) => g.items.filter((i) => i.read)
export const unread = (g) => g.items.filter((i) => !i.read)

/** when what a graph rests on was pulled: its oldest account's pull */
export function pulledAt(g) {
  const used = g.brands.filter((b) => !b.flag)
  const at = (used.length ? used : g.brands).map((b) => b.pulled_at).filter((t) => Number.isFinite(t) && t > 0)
  return at.length ? Math.min(...at) : g.updated
}

/** a graph as an agent reads it: short on purpose, every line with its count, and what isn't known said, never filled in */
export function summary(g, now = Date.now()) {
  const m = g.map ?? buildMap(g)
  const R = g.axes.find((a) => a.id === m.rows)
  const C = g.axes.find((a) => a.id === m.cols)
  const name = (a, id) => (id === null ? undefined : (a.labels.find((l) => l.id === id)?.name ?? id))
  const item = (id) => g.items.find((i) => i.id === id)
  const noun = g.kind === "ads" ? "ad" : "post"
  const line = (x, row, col) => ({ ...(row ? { format: name(R, row) } : {}), ...(col ? { style: name(C, col) } : {}), [`${noun}s`]: x.n, accounts: x.accounts, [g.kind === "ads" ? "outran_their_brands_middle_ad" : "beat_their_accounts_middle_post"]: `${x.up} of ${x.n}`, median: saidScore(g.kind, x.score), top: item(x.items[0])?.url })
  const all = [...m.by_row.map((l) => ({ x: l, row: l.id, col: null })), ...m.by_col.map((l) => ({ x: l, row: null, col: l.id })), ...m.cells.map((c) => ({ x: c, row: c.row, col: c.col }))]
  const of = (s) => all.filter((a) => a.x.state === s).sort((a, b) => b.x.n - a.x.n).map((a) => line(a.x, a.row, a.col))
  const used = g.brands.filter((b) => !b.flag)
  const makers = new Set(used.map((b) => slug(b.name) || b.id)).size
  const pulled = pulledAt(g)
  return {
    graph: g.title,
    pulled: { on: new Date(pulled).toISOString().slice(0, 10), days_ago: Math.max(0, Math.floor((now - pulled) / DAY)) },
    maps: g.kind === "ads" ? "video ads, each by how long it ran against its own brand's other ads" : "short videos, each against its own account's usual views and engagement, a week old or more",
    sorted_by: { format: `${R.name}: ${R.what}`, style: `${C.name}: ${C.what}` },
    rests_on: `${plural(m.n, noun)} from ${plural(used.length, "account")}${makers < used.length ? ` (${plural(makers, "maker")}: one on two platforms counts once)` : ""}`,
    accounts: used.map((b) => ({ name: b.name, on: b.platform, ...(b.followers !== null ? { followers: b.followers } : {}), ...(b.role ? { role: b.role } : {}), [`${noun}s`]: measured(g).filter((i) => i.brand === b.id).length })),
    ...(g.items.some((i) => i.added) ? { added_by_hand: addedLine(g) } : {}),
    ...(g.brands.some((b) => b.flag) ? { left_out: g.brands.filter((b) => b.flag).map((b) => `${b.handle} (${b.platform}): ${b.flag}`) } : {}),
    try_first: m.picks.map((p) => ({ ...(p.row ? { format: name(R, p.row) } : {}), ...(p.col ? { style: name(C, p.col) } : {}), kind: p.kind === "open" ? "open: hardly anyone does it yet" : "working", why: p.why, watch: p.see.map((id) => item(id)?.url).filter(Boolean) })),
    works: of("working"),
    falls_short: of("weak"),
    most_made: [...m.cells].sort((a, b) => b.n - a.n).slice(0, 5).filter((c) => c.n >= MIN_CELL).map((c) => line(c, c.row, c.col)),
    read_it_as: [
      `"Works" and "falls short" mean the ${noun}s ${g.kind === "ads" ? "outran (or fell behind) their own brand's middle ad in this graph" : "beat (or missed) their own account's middle post in this graph"} more often than luck explains, from ${MIN_ACCOUNTS} or more accounts: luck alone gets a call in about 1 graph in 20. Anything not listed is no evidence either way: don't call it good or bad.`,
      g.kind === "ads" ? "An ad's result is how long it ran, which says its brand kept paying for it, not what it earned." : "A result compares a post with its own account, so a small account's hit counts as much as a big one's. It says what travelled for them, not that it will for someone else.",
      ...(m.picks.length ? [] : [`Nothing here is strong enough to recommend: say so, and use the ${noun}s as examples only.`]),
    ],
  }
}

// ---- what makes a graph good: seeding -> usable -> proven, and what's missing

const DEPTH = { organic: 15, ads: 10 }
const USABLE = { makers: 8, size: 240, makerShare: 0.2, formatTop: 0.35, formatPosts: 20, formatMakers: 3, other: 0.15, freshDays: 14 }
const TIERS = [[100_000, "under 100K"], [1_000_000, "100K to 1M"], [Infinity, "over 1M"]]
const tierOf = (n) => (n === null || n === undefined ? null : TIERS.find(([top]) => n < top)[1])

export function callsOf(m) {
  if (!m) return []
  const on = (x) => x.state === "working" || x.state === "weak"
  return [...m.by_row.filter(on).map((l) => `row:${l.id}:${l.state}`), ...m.by_col.filter(on).map((l) => `col:${l.id}:${l.state}`), ...m.cells.filter(on).map((c) => `cell:${c.row}:${c.col}:${c.state}`)]
}
/** the calls recorded after a refresh that brought something new, so the next one says which held */
export function snapshot(g, now = Date.now()) {
  const s = { at: now, posts: readItems(g).filter((i) => !i.added).length, makers: new Set(g.brands.filter((b) => !b.flag).map((b) => slug(b.name) || b.id)).size, calls: callsOf(g.map) }
  const last = g.history?.at(-1)
  if (last && last.posts === s.posts && last.makers === s.makers && last.calls.join() === s.calls.join()) return
  g.history = [...(g.history ?? []), s].slice(-24)
}

export function health(g, now = Date.now()) {
  const noun = g.kind === "ads" ? "ad" : "post"
  const used = g.brands.filter((b) => !b.flag)
  const makers = new Set(used.map((b) => slug(b.name) || b.id))
  const read = readItems(g).filter((i) => !i.added)
  const n = read.length
  const per = new Map()
  for (const i of measured(g)) per.set(i.brand, (per.get(i.brand) ?? 0) + 1)
  const depth = DEPTH[g.kind]
  const shallow = used.filter((b) => (per.get(b.id) ?? 0) < depth)
  const share = new Map()
  for (const i of read) { const b = used.find((x) => x.id === i.brand); if (b) share.set(b.name, (share.get(b.name) ?? 0) + 1) }
  const [topMaker, topN] = [...share.entries()].sort((a, b) => b[1] - a[1])[0] ?? ["", 0]
  const roles = new Set(used.map((b) => b.role).filter(Boolean))
  const tiers = new Set(used.map((b) => tierOf(b.followers)).filter(Boolean))
  const F = g.axes[0]
  const fmt = new Map()
  for (const i of read) { const f = i.read.labels[F.id] ?? "other"; const x = fmt.get(f) ?? { n: 0, makers: new Set() }; x.n++; x.makers.add(slug(i.by) || i.brand); fmt.set(f, x) }
  const fname = (id) => F.labels.find((l) => l.id === id)?.name ?? id
  const byN = [...fmt.entries()].sort((a, b) => b[1].n - a[1].n)
  const [topF, topFx] = byN[0] ?? ["", { n: 0, makers: new Set() }]
  const core = []
  for (let c = 0, k = 0; k < byN.length && c < 0.8 * n; k++) { core.push(byN[k]); c += byN[k][1].n }
  const weakF = core.filter(([id, x]) => id !== "other" && (x.n < USABLE.formatPosts || x.makers.size < USABLE.formatMakers))
  const other = fmt.get("other")?.n ?? 0
  const stale = used.filter((b) => now - b.pulled_at > USABLE.freshDays * DAY)
  const out = g.brands.filter((b) => b.flag)
  const pct = (x) => `${Math.round(x * 100)}%`
  const Noun = noun[0].toUpperCase() + noun.slice(1)
  const checks = [
    { id: "makers", label: "Makers", ok: makers.size >= USABLE.makers, have: `${makers.size}`, want: `${USABLE.makers} or more`,
      fix: `Widen: add ${USABLE.makers - makers.size} more account${USABLE.makers - makers.size === 1 ? "" : "s"}${out.length ? `, starting with replacements for the ones left out (${out.map((b) => `${b.handle}: ${b.flag}`).join("; ")})` : ""}` },
    { id: "depth", label: `${Noun}s per maker`, ok: !shallow.length && used.length > 0, have: shallow.length ? `${shallow.length} under ${depth}: ${shallow.map((b) => `${b.name} ${per.get(b.id) ?? 0}`).join(", ")}` : `${depth} or more each`, want: `${depth} each`,
      fix: `Deepen: ${shallow.map((b) => b.name).join(", ")} have under ${depth} measured ${noun}s. Each refresh adds their new ones; one that posts too little to get there should be swapped for a maker of the same kind` },
    { id: "size", label: `${Noun}s read`, ok: n >= USABLE.size, have: `${n}`, want: `${USABLE.size} or more`, fix: `Grow: ${USABLE.size - n} more ${noun}s read, from more makers and from each one's newer ${noun}s` },
    { id: "brand", label: "No maker dominates", ok: n > 0 && topN / Math.max(1, n) <= USABLE.makerShare, have: n ? `${topMaker} ${pct(topN / n)}` : "none", want: `none over ${pct(USABLE.makerShare)}`,
      fix: `Balance: ${topMaker} is ${pct(topN / Math.max(1, n))} of the ${noun}s. Add makers rather than cut it: trim evens shares as the graph grows` },
    { id: "type", label: "Kinds of account", ok: roles.size >= 2 && tiers.size >= 2, have: `${roles.size ? [...roles].join(", ") : "roles not said"}; ${[...tiers].join(", ") || "sizes unknown"}`, want: "2 or more roles and 2 or more sizes",
      fix: roles.size < 2 ? `Say what each account is to the client (--role ${ROLES.join("|")}) and add the role that's missing: a graph of competitors alone says what the niche does, not what travels` : `Add makers of another size: they're all ${[...tiers][0] ?? "of one size"}` },
    { id: "format", label: "Formats spread", ok: n > 0 && topFx.n / Math.max(1, n) <= USABLE.formatTop && !weakF.length && other / Math.max(1, n) <= USABLE.other,
      have: n ? `${fname(topF)} ${pct(topFx.n / n)}${weakF.length ? `; short: ${weakF.map(([id, x]) => `${fname(id)} ${x.n} from ${x.makers.size}`).join(", ")}` : ""}${other ? `; Other ${pct(other / n)}` : ""}` : "nothing read",
      want: `no format over ${pct(USABLE.formatTop)}; each main one ${USABLE.formatPosts} ${noun}s from ${USABLE.formatMakers} makers`,
      fix: topFx.n / Math.max(1, n) > USABLE.formatTop ? `${fname(topF)} holds ${pct(topFx.n / n)} of the ${noun}s: add makers known for other formats` : weakF.length ? `Formats short of evidence: ${weakF.map(([id, x]) => `${fname(id)} (${x.n} from ${x.makers.size})`).join(", ")}: add makers who make them` : `Too many ${noun}s read as Other: the labels don't fit this niche` },
    { id: "fresh", label: "Pulled lately", ok: !stale.length && used.length > 0, have: stale.length ? `${stale.length} over ${USABLE.freshDays} days` : "all", want: `every account in ${USABLE.freshDays} days`, fix: "Refresh: run `swipe pull` again on the same graph" },
  ]
  const usable = checks.every((c) => c.ok)
  const calls = callsOf(g.map)
  const h = g.history ?? []
  const held = calls.filter((c) => h.length >= 2 && h.slice(-2).every((s) => s.calls.includes(c)) && h.at(-1).posts > h.at(-2).posts)
  checks.push(
    { id: "calls", label: "Calls made", ok: calls.length >= 2, have: `${calls.length}`, want: "2 or more", fix: usable ? `No call yet: keep refreshing and widening where formats are short. Saying "nothing works more than luck" is an answer too, once it's usable` : undefined },
    { id: "held", label: "Calls held", ok: held.length > 0, have: held.length ? `${held.length} through 2 refreshes` : "none yet", want: "1 or more held through 2 refreshes" },
  )
  const order = ["fresh", "makers", "type", "format", "depth", "brand", "size", "calls"]
  const next = order.map((id) => checks.find((c) => c.id === id)).filter((c) => !c.ok && c.fix).map((c) => c.fix)
  return { stage: !usable ? "seeding" : calls.length >= 2 && held.length ? "proven" : "usable", checks, next }
}

// ---- where a post came from: pulled and measured, or added by hand (found in the wild, or ours) and never counted

export const SOURCES = ["wild", "ours"]
/** "pulled" (measured against its account), "found" (someone else's, added by hand) or "ours" (a concept we made) */
export const originOf = (i) => (!i.added ? "pulled" : i.added.source === "ours" ? "ours" : "found")
/** the posts the arithmetic rests on: pulled from the graph's accounts and measured. One added by hand was picked, not
 *  sampled, and has no account's usual to be measured against, so it never counts in a call or the health. */
export const measured = (g) => g.items.filter((i) => !i.added)
export function addedLine(g) {
  const found = g.items.filter((i) => originOf(i) === "found").length
  const ours = g.items.filter((i) => originOf(i) === "ours").length
  return `${[found ? `${found} found` : "", ours ? `${ours} of ours` : ""].filter(Boolean).join(" and ")} added by hand: on the map, never counted`
}

/** a link's platform, its post id and its maker's handle where the link says them */
export function linkOf(url) {
  let u
  try {
    u = new URL(url)
  } catch {
    throw new Error(`"${url}" isn't a link`)
  }
  const host = u.hostname.replace(/^www\.|^m\./, "")
  const path = u.pathname
  let m
  if (/(^|\.)tiktok\.com$/.test(host) && (m = /^\/@([^/]+)\/(?:video|photo)\/([\w-]+)/.exec(path))) return { platform: "tiktok", id: m[2], handle: m[1] }
  if (/(^|\.)instagram\.com$/.test(host) && (m = /^\/(?:[^/]+\/)?(?:reels?|p)\/([\w-]+)/.exec(path))) return { platform: "instagram", id: m[1], handle: null }
  if (host === "youtu.be") return { platform: "youtube", id: path.slice(1).split("/")[0], handle: null }
  if (/(^|\.)youtube\.com$/.test(host) && (m = /^\/shorts\/([\w-]+)/.exec(path))) return { platform: "youtube", id: m[1], handle: null }
  if (/(^|\.)youtube\.com$/.test(host) && u.searchParams.get("v")) return { platform: "youtube", id: u.searchParams.get("v"), handle: null }
  if (/(^|\.)facebook\.com$/.test(host) && /^\/ads\/library/.test(path) && u.searchParams.get("id")) return { platform: "meta_ads", id: u.searchParams.get("id"), handle: u.searchParams.get("view_all_page_id") }
  return { platform: "web", id: `${host}${path}`.replace(/\/+$/, "").slice(0, 160), handle: null }
}

/** a post added by hand: { url, source: "wild" | "ours", maker?, format?, style?, hook?, summary?, note?, by? }.
 *  Attributed to its maker (ours: the graph's own account, or `own`, the brand an old fingerprint file named), labelled when labels are
 *  given (every axis, or none: then it's read like any unread post), and never counted. */
export function addItem(g, p, now = Date.now(), own = null) {
  if (!SOURCES.includes(p.source)) throw new Error(`say where it came from: ${SOURCES.join(" or ")}`)
  const l = linkOf(p.url)
  if (l.platform !== "web" && kindOf(l.platform) !== g.kind) throw new Error(g.kind === "ads" ? "this graph maps ads: that's a post" : "this graph maps posts: that's an ad")
  const id = `${l.platform}:${l.id}`
  const was = g.items.find((i) => i.id === id)
  if (was) throw new Error(was.added ? `${id} is already here, added by hand` : `${id} is already here, pulled and measured: nothing to add`)
  const given = g.axes.filter((a) => typeof p[a.id] === "string" && p[a.id].trim())
  if (given.length && given.length < g.axes.length) throw new Error(`give every label (${g.axes.map((a) => a.id).join(", ")}) or none`)
  const mine = g.brands.find((b) => b.role === "own" && !b.flag)
  const named = (p.maker ?? "").trim().replace(/^@/, "")
  const known = g.brands.find((b) => (l.handle && b.platform === l.platform && b.handle.toLowerCase() === l.handle.replace(/^@/, "").toLowerCase()) || (named && (slug(b.name) === slug(named) || b.handle.toLowerCase() === named.toLowerCase())))
  const maker = p.source === "ours" ? (mine ?? null) : (known ?? null)
  const name = maker?.name ?? (p.source === "ours" ? (named || own || "ours") : named || l.handle || "unknown maker")
  if (p.source === "wild" && !maker && !named && !l.handle) throw new Error("say who made it (--maker): the link doesn't")
  const item = {
    id, url: p.url, platform: l.platform, brand: maker?.id ?? `maker:${slug(name) || "unknown"}`, by: name, caption: String(p.summary ?? p.note ?? "").slice(0, 1200), posted_at: null, seconds: null,
    metrics: {}, result: { score: null, label: "not measured: added by hand" }, cover: p.cover ?? null, words: "",
    added: { source: p.source, by: p.by ?? null, at: now, note: String(p.note ?? "").slice(0, 400) },
  }
  g.items.push(item)
  if (given.length) applyReading(g, id, { ...p, looked: "given" })
  return item
}

/** a post added by hand taken out; a pulled one can't be (the next pull would bring it back) */
export function removeItem(g, id) {
  const i = g.items.find((x) => x.id === id)
  if (!i) throw new Error(`no post ${id} in this graph`)
  if (!i.added) throw new Error(`${id} was pulled and measured: only posts added by hand come out`)
  g.items = g.items.filter((x) => x !== i)
  return i
}

// ---- the map by meaning, in words: TF-IDF over each read post's reading, flattened to its two widest directions

const STOP = new Set("a an and are as at be but by for from has have in into is it its of on or that the their this to was were with you your our we they them he she his her not no so if then than just only also very can will what when who how all any more most one two".split(" "))
const words = (t) => String(t).toLowerCase().match(/[a-z0-9']{2,}/g)?.filter((w) => !STOP.has(w)) ?? []
const textOf = (g, i) => {
  const lab = g.axes.map((a) => a.labels.find((l) => l.id === i.read?.labels[a.id])?.name ?? "").join(" ")
  return [lab, i.read?.hook, i.read?.summary, i.added?.note, i.caption.slice(0, 300)].filter(Boolean).join(" ")
}
/** the read posts as unit TF-IDF vectors over one vocabulary, and a way to put any text in the same space */
export function wordSpace(g) {
  const items = readItems(g)
  const docs = items.map((i) => words(textOf(g, i)))
  const df = new Map()
  for (const d of docs) for (const w of new Set(d)) df.set(w, (df.get(w) ?? 0) + 1)
  const vocab = [...df.keys()].filter((w) => df.get(w) >= 2 || docs.length < 8)
  const ix = new Map(vocab.map((w, k) => [w, k]))
  const idf = vocab.map((w) => Math.log((1 + docs.length) / (1 + df.get(w))) + 1)
  const vec = (ws) => {
    const v = new Float64Array(vocab.length)
    for (const w of ws) { const k = ix.get(w); if (k !== undefined) v[k] += idf[k] }
    let n = 0
    for (const x of v) n += x * x
    n = Math.sqrt(n)
    if (n) for (let k = 0; k < v.length; k++) v[k] /= n
    return v
  }
  return { items, vecs: docs.map(vec), embed: (t) => vec(words(t)) }
}
const dot = (a, b) => { let s = 0; for (let k = 0; k < a.length; k++) s += a[k] * b[k]; return s }

/** the two widest directions of the vectors (PCA by power iteration, the second taken after the first is removed),
 *  each post's place on them scaled to -1..1. Deterministic: the start vector is fixed. */
export function flatten(vecs, iters = 60) {
  const n = vecs.length
  if (n < 3 || !vecs[0]?.length) return vecs.map(() => [0, 0])
  const d = vecs[0].length
  const mean = new Float64Array(d)
  for (const v of vecs) for (let k = 0; k < d; k++) mean[k] += v[k] / n
  const X = vecs.map((v) => v.map((x, k) => x - mean[k]))
  const dirs = []
  for (let c = 0; c < 2; c++) {
    let u = new Float64Array(d).map((_, k) => Math.sin(k * 12.9898 + c * 78.233) + 1e-3)
    for (let t = 0; t < iters; t++) {
      const proj = X.map((x) => dot(x, u))
      const next = new Float64Array(d)
      X.forEach((x, r) => { for (let k = 0; k < d; k++) next[k] += x[k] * proj[r] })
      for (const p of dirs) { const s = dot(next, p); for (let k = 0; k < d; k++) next[k] -= s * p[k] }
      const norm = Math.sqrt(dot(next, next))
      if (!norm) break
      u = next.map((x) => x / norm)
    }
    dirs.push(u)
  }
  const pts = X.map((x) => dirs.map((u) => dot(x, u)))
  const span = [0, 1].map((a) => Math.max(1e-9, ...pts.map((p) => Math.abs(p[a]))))
  return pts.map((p) => [Math.round((p[0] / span[0]) * 1000) / 1000, Math.round((p[1] / span[1]) * 1000) / 1000])
}

/** each read post's place on the map by meaning (i.at), and the posts nearest each (i.near, ids) */
export function placeByWords(g) {
  const { items, vecs } = wordSpace(g)
  const at = flatten(vecs)
  for (const i of g.items) { delete i.at; delete i.near }
  items.forEach((i, k) => {
    i.at = at[k]
    i.near = items.map((x, j) => [x.id, j === k ? -1 : dot(vecs[k], vecs[j])]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => id)
  })
  return items.length
}

/** the read posts nearest a post of the graph or a sentence, by cosine in words. Near means alike in what it is,
 *  whoever made it and however it did: it claims nothing about results. */
export function nearest(g, q, k = 8) {
  const space = wordSpace(g)
  const self = q.post ? space.items.findIndex((i) => i.id === q.post) : -1
  if (q.post && self < 0) throw new Error(`no read post ${q.post} in this graph`)
  const v = self >= 0 ? space.vecs[self] : space.embed(q.text ?? "")
  if (!v.some((x) => x)) throw new Error("none of those words are in this graph's readings: say it the way the posts are described")
  return space.items
    .map((i, j) => ({ i, sim: j === self ? -1 : dot(v, space.vecs[j]) }))
    .filter((x) => x.sim > 0)
    .sort((a, b) => b.sim - a.sim)
    .slice(0, k)
    .map(({ i, sim }) => ({ id: i.id, url: i.url, by: i.by, from: originOf(i), likeness: Math.round(sim * 100) / 100, result: i.result.label, format: g.axes[0].labels.find((l) => l.id === i.read.labels[g.axes[0].id])?.name, style: g.axes[1].labels.find((l) => l.id === i.read.labels[g.axes[1].id])?.name, hook: i.read.hook, summary: i.read.summary }))
}

// ---- the brands we pull from

/** every maker across graphs as one brand a company (merged by its site, else its name): its accounts, its role in
 *  each graph, its posts (pulled, found, ours) and the concepts it makes most (format · style) */
export function brandIndex(graphs) {
  const host = (s) => (s ? String(s).replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0].toLowerCase() : "")
  const out = new Map()
  for (const g of graphs) {
    const [F, S] = g.axes
    const name = (a, id) => a.labels.find((l) => l.id === id)?.name ?? id
    const makers = new Map()
    for (const b of g.brands) makers.set(b.id, { key: host(b.site) || slug(b.name) || b.id, name: b.name, site: host(b.site) || null, industry: b.industry, about: b.about, account: { platform: b.platform, handle: b.handle, followers: b.followers, ...(b.flag ? { left_out: b.flag } : {}) }, role: b.role ?? null })
    for (const i of g.items) if (!makers.has(i.brand)) makers.set(i.brand, { key: slug(i.by) || i.brand, name: i.by, site: null, industry: null, about: "", account: null, role: null })
    for (const [id, m] of makers) {
      const e = out.get(m.key) ?? { name: m.name, site: m.site, industry: null, about: "", accounts: [], graphs: [], posts: 0, found: 0, ours: 0, pairs: new Map() }
      e.site ??= m.site
      e.industry ??= m.industry ?? null
      e.about ||= m.about ?? ""
      if (m.account && !e.accounts.some((a) => a.platform === m.account.platform && a.handle === m.account.handle)) e.accounts.push(m.account)
      const mine = g.items.filter((i) => i.brand === id)
      if (!e.graphs.some((x) => x.graph === g.title)) e.graphs.push({ graph: g.title, ...(m.role ? { role: m.role } : {}) })
      e.posts += mine.filter((i) => !i.added).length
      e.found += mine.filter((i) => originOf(i) === "found").length
      e.ours += mine.filter((i) => originOf(i) === "ours").length
      for (const i of mine) if (i.read) { const k = `${name(F, i.read.labels[F.id])} · ${name(S, i.read.labels[S.id])}`; e.pairs.set(k, (e.pairs.get(k) ?? 0) + 1) }
      out.set(m.key, e)
    }
  }
  return [...out.values()]
    .map(({ pairs, ...e }) => ({ ...e, makes: [...pairs.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => `${k} (${n})`) }))
    .sort((a, b) => b.posts + b.found + b.ours - (a.posts + a.found + a.ours))
}
