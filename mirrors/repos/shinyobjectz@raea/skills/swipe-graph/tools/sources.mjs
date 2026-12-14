// Where a swipe graph's posts come from: raea's content intelligence (api.raea.io/v1/intel), the public posts, videos,
// transcripts and ad libraries of TikTok, Instagram, YouTube and Meta, charged to the person's raea plan (Pro and
// Studio include a monthly allowance; a repeat of the same query within a day is free). Each account's recent short
// videos (or a company's video ads) are turned into one shape, Post, that core.mjs measures.
//   tiktok     tiktok/videos      newest first, pinned left out, about 10 a page, paged until 20 posts are a week old
//   instagram  instagram/reels    reels only, 12 a page; followers and site from instagram/profile
//   youtube    youtube/shorts     Shorts only, newest first; subscribers and links from youtube/channel
//   meta_ads   meta/company       video ads by Ad Library page id, the running ones and the ended ones
// Signing in: RAEA_TOKEN, or the token `swipe login` keeps (raea's device link: a code, one press on raea.io).
import { homedir, hostname } from "node:os"
import { join, dirname } from "node:path"
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs"

export const API = (process.env.RAEA_API ?? "https://api.raea.io").replace(/\/+$/, "")
export const TOKEN_FILE = join(process.env.XDG_CONFIG_HOME ?? join(homedir(), ".config"), "raea", "swipe-graph.json")

const str = (v) => (typeof v === "string" ? v : "")
const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && /^\d+(\.\d+)?$/.test(v) ? Number(v) : null)
const ms = (sec) => (num(sec) ? num(sec) * 1000 : null)

export function token() {
  if (process.env.RAEA_TOKEN) return process.env.RAEA_TOKEN
  if (existsSync(TOKEN_FILE)) return JSON.parse(readFileSync(TOKEN_FILE, "utf8")).token ?? null
  return null
}

/** raea's device link, headless: prints a link to open (on any device), waits for the press, keeps the token */
export async function login({ say = console.error, f = fetch } = {}) {
  const post = async (path, body) => {
    const res = await f(`${API}${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
    return { status: res.status, j: await res.json().catch(() => ({})) }
  }
  const { status, j: code } = await post("/auth/link/code", { device_name: `swipe-graph on ${hostname()}` })
  if (status !== 200 || !code.device_code) throw new Error(`raea.io didn't give a sign-in code (${status})`)
  say(`Open this link, sign in to raea and press Link:\n  ${code.verification_uri_complete}\n(code ${code.user_code}, good for ${Math.round(code.expires_in / 60)} minutes)`)
  const until = Date.now() + code.expires_in * 1000
  while (Date.now() < until) {
    await new Promise((r) => setTimeout(r, Math.max(2, code.interval ?? 2) * 1000))
    const { status: s, j } = await post("/auth/link/token", { device_code: code.device_code })
    if (s === 200 && j.token) {
      mkdirSync(dirname(TOKEN_FILE), { recursive: true })
      writeFileSync(TOKEN_FILE, JSON.stringify({ token: j.token, user: j.user?.email ?? j.user?.login ?? null, at: new Date().toISOString() }, null, 2), { mode: 0o600 })
      return j.user
    }
    if (s === 403) throw new Error("the sign-in was turned down")
    if (s === 410) break
  }
  throw new Error("the sign-in code expired: run `swipe login` again")
}

/** one content-intelligence call: { data, cached }. Errors carry raea's own words (plan, allowance, not found) */
export async function intel(source, params = {}, f = fetch) {
  const t = token()
  if (!t) throw Object.assign(new Error("not signed in to raea: run `swipe login` (or set RAEA_TOKEN)"), { code: "signed_out" })
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "").map(([k, v]) => [k, String(v)]))
  const res = await f(`${API}/v1/intel/${source}${q.size ? `?${q}` : ""}`, { headers: { authorization: `Bearer ${t}` }, signal: AbortSignal.timeout(90_000) })
  const text = await res.text()
  let j = null
  try { j = JSON.parse(text) } catch {}
  if (!res.ok) {
    const why = j?.message ?? j?.error?.message ?? (typeof j?.error === "string" ? j.error : "") ?? ""
    const code = j?.code ?? j?.error?.code ?? (typeof j?.error === "string" ? j.error : "")
    throw Object.assign(new Error(res.status === 401 ? "raea didn't take the sign-in: run `swipe login` again" : `${source}: ${why || text.slice(0, 200) || res.status}`), { status: res.status, code })
  }
  if (j?.data?.success === false) throw new Error(`${source}: ${j.data.message ?? "the platform said no"}`)
  return { data: j.data ?? {}, cached: !!j.cached }
}

/** a profile's link as a site: its host, unless it's a link-in-bio service or another social platform */
const NOT_A_SITE = /(^|\.)(linktr\.ee|linkin\.bio|beacons\.ai|bit\.ly|lnk\.bio|stan\.store|campsite\.bio|msha\.ke|taplink\.cc|hoo\.be|flow\.page|solo\.to|bio\.link|instagram\.com|tiktok\.com|youtube\.com|youtu\.be|facebook\.com|twitter\.com|x\.com|amazon\.com|amzn\.to|apple\.com|google\.com|spotify\.com|shopmy\.us|ltk\.app|shopltk\.com|snipfeed\.co|komi\.io|direct\.me)$/
export function siteOf(link) {
  const s = str(link).trim()
  if (!s) return null
  try {
    const host = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`).hostname.toLowerCase().replace(/^www\./, "")
    return host.includes(".") && !NOT_A_SITE.test(host) ? host : null
  } catch {
    return null
  }
}
/** a linked site, only when it's the account's own (its name is in the handle or name): a creator's link is as often a sponsor's */
export function ownSite(site, handle, name) {
  if (!site) return null
  const flat = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "")
  const label = flat(site.split(".").slice(0, -1).join("").replace(/^(get|try|shop|join|the)/, ""))
  const who = [flat(handle), flat(name)]
  return label.length >= 4 && who.some((w) => w.includes(label) || (w.length >= 4 && label.includes(w))) ? site : null
}

const metrics = (o) => ({ views: o.views ?? null, likes: o.likes ?? null, comments: o.comments ?? null, shares: o.shares ?? null, saves: o.saves ?? null })
const WANT_SETTLED = 20
const MAX_PAGES = 6
const WEEK = 7 * 86_400_000
const enough = (posts, now) => posts.filter((p) => p.posted_at && now - p.posted_at >= WEEK).length >= WANT_SETTLED

async function tiktok(handle, now, f) {
  const posts = []
  let cursor = ""
  let calls = 0
  let name = handle
  let followers = null
  for (let p = 0; p < MAX_PAGES; p++) {
    const { data: j } = await intel("tiktok/videos", { handle, sort_by: "latest", include_pinned: "false", trim: "true", max_cursor: cursor }, f)
    calls++
    for (const a of j.aweme_list ?? []) {
      const id = str(a?.aweme_id)
      if (!id || a?.image_post_info || !num(a?.video?.duration)) continue
      name = str(a?.author?.nickname) || name
      followers = num(a?.author?.follower_count) ?? followers
      const s = a?.statistics ?? {}
      const covers = a?.video?.cover?.url_list ?? []
      posts.push({
        id, platform: "tiktok", kind: "organic", url: `https://www.tiktok.com/@${str(a?.author?.unique_id) || handle}/video/${id}`, caption: str(a?.desc),
        cover: covers.find((u) => /\.jpe?g/i.test(u)) ?? covers.at(-1) ?? null, video: str(a?.video?.play_addr?.url_list?.[0]) || null, posted_at: ms(a?.create_time),
        metrics: metrics({ views: num(s.play_count), likes: num(s.digg_count), comments: num(s.comment_count), shares: num(s.share_count), saves: num(s.collect_count) }),
        duration: num(a.video.duration) / 1000,
      })
    }
    cursor = j.has_more && j.max_cursor ? String(j.max_cursor) : ""
    if (!cursor || (p >= 1 && enough(posts, now))) break
  }
  return { posts, name, followers, site: null, category: null, calls }
}

async function instagram(handle, now, f) {
  const posts = []
  let cursor = ""
  let calls = 0
  for (let p = 0; p < MAX_PAGES; p++) {
    const { data: j } = await intel("instagram/reels", { handle, max_id: cursor }, f)
    calls++
    for (const it of j.items ?? []) {
      const m = it?.media ?? it
      const code = str(m?.code)
      if (!code) continue
      posts.push({
        id: code, platform: "instagram", kind: "organic", url: `https://www.instagram.com/reel/${code}/`, caption: str(m?.caption?.text),
        cover: str(m?.image_versions2?.candidates?.[0]?.url) || str(m?.display_uri) || null, video: str(m?.video_versions?.[0]?.url) || null, posted_at: ms(m?.taken_at),
        metrics: metrics({ views: num(m?.play_count) ?? num(m?.ig_play_count), likes: num(m?.like_count), comments: num(m?.comment_count) }),
        duration: num(m?.video_duration),
      })
    }
    cursor = j.paging_info?.more_available ? str(j.paging_info?.max_id) : ""
    if (!cursor || (p >= 1 && enough(posts, now))) break
  }
  const u = await intel("instagram/profile", { handle, trim: "true" }, f).then(({ data }) => (calls++, data?.data?.user)).catch(() => null)
  return { posts, name: str(u?.full_name) || handle, followers: num(u?.edge_followed_by?.count) ?? num(u?.follower_count), site: ownSite(siteOf(u?.external_url), handle, str(u?.full_name)), category: str(u?.category_name) || null, calls }
}

async function youtube(handle, f) {
  const h = handle.replace(/^@/, "")
  const { data: j } = await intel("youtube/shorts", { handle: h, sort: "newest" }, f)
  let calls = 1
  const posts = (j.shorts ?? []).flatMap((v) => {
    const id = str(v?.id)
    if (!id) return []
    const at = Date.parse(str(v?.publishDate))
    return [{
      id, platform: "youtube", kind: "organic", url: `https://www.youtube.com/shorts/${id}`, caption: [str(v?.title), str(v?.description).slice(0, 400)].filter(Boolean).join("\n"),
      cover: `https://i.ytimg.com/vi/${id}/oar2.jpg`, video: `https://www.youtube.com/watch?v=${id}`, posted_at: Number.isFinite(at) ? at : null,
      metrics: metrics({ views: num(v?.viewCountInt), likes: num(v?.likeCountInt), comments: num(v?.commentCountInt) }),
      duration: num(v?.durationMs) ? num(v.durationMs) / 1000 : null,
    }]
  })
  const c = await intel("youtube/channel", { handle: h }, f).then(({ data }) => (calls++, data)).catch(() => null)
  const site = (c?.links ?? []).map((l) => ownSite(siteOf(l), h, str(c?.name))).find(Boolean) ?? null
  return { posts, name: str(c?.name) || h, followers: num(c?.subscriberCount), site, category: null, calls }
}

async function metaAds(pageId, f) {
  if (!/^\d{6,}$/.test(pageId)) throw new Error("meta_ads takes an Ad Library page id (digits): find it in the brand's Ad Library page link (view_all_page_id=...)")
  const seen = new Map()
  let name = pageId
  let followers = null
  let category = null
  let calls = 0
  for (const status of ["ACTIVE", "INACTIVE"]) {
    const { data: j } = await intel("meta/company", { pageId, status, media_type: "VIDEO" }, f).catch((e) => (status === "ACTIVE" ? Promise.reject(e) : { data: { results: [] } }))
    calls++
    for (const r of j.results ?? []) {
      const s = r?.snapshot ?? {}
      const id = str(r?.ad_archive_id)
      const card = (s.cards ?? []).find((c) => c?.video_sd_url || c?.video_hd_url) ?? (s.cards ?? [])[0] ?? {}
      const vid = (s.videos ?? [])[0] ?? {}
      const video = str(vid.video_sd_url) || str(card.video_sd_url) || str(vid.video_hd_url) || str(card.video_hd_url) || null
      const key2 = str(r?.collation_id) || id
      if (!id || !video || seen.has(key2)) continue
      name = str(r?.page_name) || str(s.page_name) || name
      followers = num(s.page_like_count) ?? followers
      category = category ?? (str((s.page_categories ?? [])[0]) || null)
      const body = str(s.body?.text) || str(card.body)
      seen.set(key2, {
        id, platform: "meta_ads", kind: "ad", url: `https://www.facebook.com/ads/library/?id=${id}`, caption: [str(s.title) || str(card.title), /\{\{/.test(body) ? "" : body].filter(Boolean).join(": "),
        cover: str(vid.video_preview_image_url) || str(card.video_preview_image_url) || null, video, posted_at: ms(r?.start_date), metrics: metrics({}), duration: null,
        active: !!r?.is_active, ended_at: r?.is_active ? null : ms(r?.end_date), cta: str(s.cta_text) || str(card.cta_text) || null, link: str(s.link_url) || str(card.link_url) || null,
      })
    }
  }
  const posts = [...seen.values()]
  return { posts, name, followers, site: siteOf(posts.find((p) => p.link)?.link), category, calls }
}

/** an account's recent short videos, or a company's video ads */
export function pull(platform, handle, f = fetch, now = Date.now()) {
  const h = handle.trim().replace(/^@/, "")
  if (!h) return Promise.reject(new Error("an account needs a handle"))
  return platform === "tiktok" ? tiktok(h, now, f) : platform === "instagram" ? instagram(h, now, f) : platform === "youtube" ? youtube(h, f) : platform === "meta_ads" ? metaAds(h, f) : Promise.reject(new Error(`unknown platform ${platform}: tiktok, instagram, youtube or meta_ads`))
}

const vttWords = (vtt) => vtt.split(/\r?\n/).filter((l) => l.trim() && !/^WEBVTT/.test(l) && !/-->/.test(l) && !/^\d+$/.test(l.trim())).join(" ")
/** what's said in a post (one call); "" when the platform has none */
export async function transcript(item, f = fetch) {
  const url = item.url
  const said =
    item.platform === "tiktok" ? vttWords(str((await intel("tiktok/transcript", { url }, f)).data.transcript))
    : item.platform === "instagram" ? ((await intel("instagram/transcript", { url }, f)).data.transcripts ?? []).map((t) => str(t?.text)).join(" ")
    : item.platform === "youtube" ? str((await intel("youtube/transcript", { url }, f)).data.transcript_only_text)
    : ""
  return said.replace(/\s+/g, " ").trim().slice(0, 3000)
}
