// Offline checks for the swipe graph's arithmetic (node tools/test.mjs): no network, no sign-in.
import assert from "node:assert/strict"
import * as core from "./core.mjs"
import * as fp from "./fpcore.mjs"
import { execFileSync } from "node:child_process"
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, dirname } from "node:path"
import { fileURLToPath } from "node:url"

const DAY = 86_400_000
const now = Date.UTC(2026, 11, 1)
let seed = 7
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)

/** an account's posts: `hot` posts (the ones in `fmt`) get about 3x the views; the rest vary around the usual */
function account(handle, n, fmtOf) {
  return Array.from({ length: n }, (_, k) => {
    const fmt = fmtOf(k)
    const views = Math.round((fmt === "list" ? 30_000 : 10_000) * (0.7 + rand() * 0.6))
    return { id: `${handle}${k}`, platform: "tiktok", kind: "organic", url: `https://www.tiktok.com/@${handle}/video/${handle}${k}`, caption: `${fmt} ${k}`, cover: null, video: null, posted_at: now - (8 + k) * DAY, metrics: { views, likes: Math.round(views * 0.05), comments: 10, shares: 5, saves: 2 }, duration: 30, fmt }
  })
}

const g = core.newGraph("test niche", "organic", now)
const makers = ["alpha", "bravo", "charlie", "delta"]
const posts = new Map()
for (const [k, h] of makers.entries()) {
  const ps = account(h, 20, (i) => (i % 4 === 0 ? "list" : ["take", "story", "skit"][i % 3]))
  for (const p of ps) posts.set(`tiktok:${p.id}`, p.fmt)
  core.takeAccount(g, { platform: "tiktok", handle: h, name: h, followers: k < 2 ? 50_000 : 2_000_000, site: null, category: null, role: k ? "competitor" : "leader", posts: ps }, now)
}
// a dead handle is left out with its reason, never guessed at
core.takeAccount(g, { platform: "tiktok", handle: "ghost", name: "ghost", followers: null, site: null, category: null, posts: [] }, now)
assert.equal(g.brands.find((b) => b.handle === "ghost").flag, "no videos found: the handle may be wrong, private or gone")
assert.equal(g.items.length, 80)
core.chooseAxes(g)
assert.equal(g.lens, "general")

for (const i of g.items) core.applyReading(g, i.id, { format: posts.get(i.id), style: i.id.endsWith("1") ? "Talking head" : "screen", hook: "h", summary: "s" })
g.map = core.buildMap(g)
const list = g.map.by_row.find((l) => l.id === "list")
assert.equal(list.state, "working", "lists beat their accounts' middle post in all four accounts")
assert.equal(list.up, 20)
assert.ok(g.map.picks.some((p) => p.row === "list"), "a working format is picked")
assert.ok(["weak", "steady"].includes(g.map.by_row.find((l) => l.id === "take").state))

// a new label named by a reading is added, not refused
core.applyReading(g, g.items[0].id, { format: "Unboxing", style: "screen", hook: "", summary: "" })
assert.ok(g.axes[0].labels.some((l) => l.id === "unboxing"))

// luck: the sign test's numbers
assert.ok(core.atLeast(6, 6) <= core.ALPHA && core.atLeast(8, 9) <= core.ALPHA && core.atLeast(5, 6) > core.ALPHA)

// health says what's missing, in order
const h = core.health(g, now)
assert.equal(h.stage, "seeding")
assert.ok(h.next[0].startsWith("Widen"), h.next[0])

// one graph holds posts or ads, never both
assert.throws(() => core.takeAccount(g, { platform: "meta_ads", handle: "123456", name: "x", followers: null, site: null, category: null, posts: [] }, now), /graph of their own/)

const s = core.summary(g, now)
assert.match(s.rests_on, /from 4 accounts/)
assert.ok(s.left_out[0].startsWith("ghost"))

// ---- posts added by hand: attributed, labelled, placed, never counted
const before = JSON.stringify(core.buildMap(g))
const ours = core.addItem(g, { url: "https://www.tiktok.com/@alpha/video/999", source: "ours", format: "list", style: "screen", hook: "our list", summary: "our list of three" }, now, "Alpha Co")
assert.equal(ours.by, "Alpha Co", "ours without an own account goes to the fingerprint's name")
assert.equal(core.originOf(ours), "ours")
const found = core.addItem(g, { url: "https://www.tiktok.com/@zulu/video/5", source: "wild", format: "skit", style: "screen", summary: "a skit" }, now)
assert.equal(found.by, "zulu", "a found post's maker comes from its link")
assert.throws(() => core.addItem(g, { url: "https://example.com/x", source: "wild" }, now), /who made it/)
assert.throws(() => core.addItem(g, { url: "https://www.tiktok.com/@q/video/6", source: "wild", format: "list" }, now), /every label/)
assert.throws(() => core.addItem(g, { url: g.items[0].url, source: "wild" }, now), /pulled and measured/)
assert.deepEqual(core.linkOf("https://www.facebook.com/ads/library/?id=42&view_all_page_id=7"), { platform: "meta_ads", id: "42", handle: "7" })
assert.equal(core.linkOf("https://youtu.be/abc").platform, "youtube")
g.map = core.buildMap(g)
assert.equal(JSON.stringify(g.map), before, "posts added by hand change no call")
assert.equal(core.health(g, now).checks.find((c) => c.id === "size").have, "80")
assert.match(core.summary(g, now).added_by_hand, /1 found and 1 of ours/)
// kept through a pull and a trim
const again = account("alpha", 20, (i) => (i % 4 === 0 ? "list" : ["take", "story", "skit"][i % 3]))
core.takeAccount(g, { platform: "tiktok", handle: "alpha", name: "alpha", followers: 50_000, site: "alpha.com", category: null, role: "leader", posts: again }, now)
core.trim(g, 20)
assert.ok(g.items.includes(ours) && g.items.includes(found), "added posts survive a pull and a trim")
assert.equal(core.measured(g).length, 20)
// a found post that a pull brings becomes measured, its reading kept
const bravoPost = `tiktok:${"bravo"}3`
const g2 = core.newGraph("two", "organic", now)
core.addItem(g2, { url: "https://www.tiktok.com/@bravo/video/bravo3", source: "wild", format: "list", style: "screen", summary: "kept" }, now)
core.takeAccount(g2, { platform: "tiktok", handle: "bravo", name: "bravo", followers: 50_000, site: null, category: null, posts: account("bravo", 6, () => "list") }, now)
const became = g2.items.find((i) => i.id === bravoPost)
assert.ok(became && !became.added && became.read.summary === "kept", "pulled now, measured, reading kept")
assert.equal(g2.items.filter((i) => i.id === bravoPost).length, 1)
core.removeItem(g, found.id)
assert.throws(() => core.removeItem(g, g.items.find((i) => !i.added).id), /only posts added by hand/)
core.removeItem(g, ours.id)

// ---- the map by meaning, in words
const m = core.newGraph("meaning", "organic", now)
core.takeAccount(m, { platform: "tiktok", handle: "a", name: "a", followers: 50_000, site: null, category: null, posts: account("a", 12, () => "x") }, now)
m.items.forEach((i, k) => core.applyReading(m, i.id, k % 2 ? { format: "skit", style: "scene", hook: "a dog chef cooks dinner", summary: "dog chef kitchen comedy" } : { format: "list", style: "talking-head", hook: "three vet tips", summary: "vet explains nutrition tips" }))
assert.equal(core.placeByWords(m), 12)
const xs = (k) => m.items.filter((_, j) => j % 2 === k).map((i) => i.at[0])
assert.ok(Math.max(...xs(0)) < Math.min(...xs(1)) || Math.min(...xs(0)) > Math.max(...xs(1)), "the two kinds of post sit apart on the first axis")
const near = core.nearest(m, { text: "a vet with nutrition tips" }, 3)
assert.equal(near[0].format, "List")
assert.throws(() => core.nearest(m, { text: "zzzz qqqq" }), /none of those words/)

// ---- the brands index
const idx = core.brandIndex([g, m])
assert.ok(idx.find((b) => b.name === "alpha").site === "alpha.com")
assert.ok(idx.every((b) => Array.isArray(b.makes)))

// ---- a fingerprint as one file, and both commands on it
const f = fp.newFingerprint("Alpha Co", "brand", now)
fp.addRule(f, "logo in the last 2 seconds")
assert.throws(() => fp.addRule(f, "Logo in the last 2 seconds"), /already/)
fp.addReference(f, { url: "https://www.tiktok.com/@alpha/video/1", verdict: "good", note: "the bar" })
assert.throws(() => fp.addReference(f, { url: "x", verdict: "ok" }), /good/)
fp.takeGraph(f, structuredClone(g))
assert.equal(fp.graphAt(f, "test niche"), 0)
assert.equal(fp.graphAt(f), 0)
const md = fp.brief(f, now)
assert.match(md, /## Rules/)
assert.match(md, /Works: List/)

const HERE = dirname(fileURLToPath(import.meta.url))
const dir = mkdtempSync(join(tmpdir(), "fingerprint-"))
const run = (tool, ...a) => execFileSync(process.execPath, [join(HERE, tool), ...a], { encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] })
const FP = join(dir, "alpha.json"), G = join(dir, "g.json")
writeFileSync(G, JSON.stringify(m))
run("fingerprint.mjs", "new", FP, "--name", "Alpha Co", "--site", "https://alpha.com/")
run("fingerprint.mjs", "rule", FP, "no", "stock", "music")
run("fingerprint.mjs", "take", FP, G)
run("swipe.mjs", "map", FP)
const added = JSON.parse(run("swipe.mjs", "add", FP, "https://example.com/our-storyboard", "--ours", "--format", "list", "--style", "talking-head", "--summary", "a vet gives three tips"))
assert.equal(added.from, "ours")
assert.equal(added.by, "Alpha Co")
assert.equal(added.near[0].format, "List")
const nearOut = JSON.parse(run("swipe.mjs", "near", FP, "--text", "dog chef comedy", "--n", "2"))
assert.equal(nearOut.posts[0].format, "Skit")
const shown = JSON.parse(run("fingerprint.mjs", "show", FP))
assert.equal(shown.graphs[0].posts, 12)
assert.match(shown.graphs[0].added, /1 of ours/)
assert.equal(JSON.parse(run("fingerprint.mjs", "brands", FP)).find((b) => b.name === "Alpha Co").ours, 1)
const art = JSON.parse(run("swipe.mjs", "artifact", FP))
assert.ok(existsSync(art.html) && readFileSync(art.jsx, "utf8").includes('"at":['), "the artifact carries the map by meaning")
assert.equal(JSON.parse(readFileSync(FP, "utf8")).graphs.length, 1, "swipe wrote the graph back into the fingerprint")
console.log("fingerprint + swipe-graph: all checks pass")
