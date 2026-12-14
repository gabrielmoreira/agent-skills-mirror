// A swipe graph, drawn: the same map raea's app shows (formats down, styles across, each cell its posts and their
// median result over its strongest covers; green works, red falls short; faint is too few to call; dashed is nobody
// does this), the picks to try first, how usable the graph is, and a cell's posts beside the map, playable in the
// platform's own player. A second view, By meaning, puts every read post on a plane by what it is in words (the two
// widest directions of its reading), with posts added by hand marked: ours a square, found ones a ring; they're on the
// map and never in a call. One file, React only: a Claude artifact as it is, or a page (swipe artifact writes both).
// `swipe artifact` puts the graph's data where GRAPH is.
import React, { useState } from "react"

const GRAPH = /*GRAPH*/ null

const fmt = (n) => (n == null ? "" : n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(n >= 1e4 ? 0 : 1)}K` : String(n))
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const PLATFORM = { tiktok: "TikTok", instagram: "Instagram", youtube: "YouTube", meta_ads: "Meta ads" }
const originOf = (i) => (!i.added ? "pulled" : i.added.source === "ours" ? "ours" : "found")
const ORIGIN = { ours: "Ours", found: "Found" }
const HUES = ["#2f6fdf", "#d9480f", "#1f8a4c", "#9c36b5", "#c2255c", "#0c8599", "#e8a10b", "#5c5f66"]
const STAGE = {
  seeding: ["Seeding", "Too little, or too lopsided, for anything it calls to mean much yet. Use its posts as examples."],
  usable: ["Usable", "Broad and deep enough that what it calls, or its saying nothing beats luck, can go in a brief."],
  proven: ["Proven", "A call has held through two refreshes with new posts in them."],
}
const STATE = { working: "Working", weak: "Falls short", crowded: "Most made, no call", steady: "No call", thin: "Too few to call", open: "Nobody does this" }
const ago = (t) => {
  const d = Math.floor((Date.now() - t) / 86_400_000)
  return d <= 0 ? "today" : d === 1 ? "yesterday" : `${d} days ago`
}
const pulledOf = (g) => { const at = (g.brands || []).filter((b) => !b.flag).map((b) => b.pulled_at).filter((t) => t > 0); return at.length ? Math.min(...at) : g.updated }
const said = (g, s) => (s == null ? "" : g.kind === "ads" ? `outlasted ${Math.round(s * 100)}%` : `${s.toFixed(1)}× usual`)
function playerOf(i) {
  const id = i.id.slice(i.id.indexOf(":") + 1)
  if (i.platform === "tiktok") return { frame: `https://www.tiktok.com/player/v1/${encodeURIComponent(id)}?autoplay=1&rel=0&description=0&music_info=0` }
  if (i.platform === "instagram") return { frame: `https://www.instagram.com/reel/${encodeURIComponent(id)}/embed/` }
  if (i.platform === "youtube") return { frame: `https://www.youtube.com/embed/${encodeURIComponent(id)}?autoplay=1&playsinline=1&rel=0` }
  return i.video ? { video: i.video } : {}
}

function Cover({ i, big }) {
  const [bad, setBad] = useState(false)
  if (!i?.cover || bad) return <span className={`sg-cv sg-cv-none${big ? " sg-big" : ""}`} />
  return <img className={`sg-cv${big ? " sg-big" : ""}`} src={i.cover} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBad(true)} />
}

function Post({ g, i, noun }) {
  const [playing, setPlaying] = useState(false)
  const p = playerOf(i)
  const ok = (i.result.score ?? 0) >= (g.kind === "ads" ? 0.65 : 1.5)
  return (
    <article className={`sg-post${playing ? " sg-playing" : ""}`}>
      {playing && p.frame ? <iframe className="sg-frame" src={p.frame} title={`${i.by}'s ${noun}`} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        : playing && p.video ? <video className="sg-frame" src={p.video} controls autoPlay playsInline poster={i.cover ?? ""} />
        : <button type="button" className="sg-play" onClick={() => (p.frame || p.video ? setPlaying(true) : window.open(i.url, "_blank", "noopener"))} aria-label={`Play ${i.by}'s ${noun}`}><Cover i={i} big /><span className="sg-tri" aria-hidden="true" /></button>}
      <div className="sg-pt">
        <b>{i.by}{i.added ? <span className={`sg-orig sg-o-${originOf(i)}`}>{ORIGIN[originOf(i)]}</span> : null}</b>
        <em className={ok ? "sg-ok" : ""}>{i.result.label}</em>
        {i.added?.note ? <i>{i.added.note}</i> : null}
        {i.metrics?.views ? <i>{fmt(i.metrics.views)} views</i> : null}
        {i.read?.hook ? <q>{i.read.hook}</q> : null}
        <p>{i.read?.summary || i.caption.slice(0, 160)}</p>
        <a href={i.url} target="_blank" rel="noopener noreferrer">Open on {PLATFORM[i.platform] ?? "its site"}</a>
      </div>
    </article>
  )
}

export default function SwipeGraph({ graph = GRAPH }) {
  const g = graph
  const [open, setOpen] = useState(null) // { row, col }: a cell, or a whole format (col "") or style (row ""); { post }: one post on the map
  const [view, setView] = useState("grid")
  if (!g) return <div className="sg"><style>{CSS}</style><p className="sg-none">No swipe graph here: run `swipe artifact GRAPH.json`.</p></div>
  const [F, S] = g.axes
  const m = g.map
  const item = new Map(g.items.map((i) => [i.id, i]))
  const name = (a, id) => a.labels.find((l) => l.id === id)?.name ?? id
  const used = g.brands.filter((b) => !b.flag)
  const out = g.brands.filter((b) => b.flag)
  const noun = g.kind === "ads" ? "ad" : "post"
  const groupOf = (row, col) => (!m ? null : row && col ? m.cells.find((c) => c.row === row && c.col === col) : row ? m.by_row.find((l) => l.id === row) : m.by_col.find((l) => l.id === col)) ?? null
  const titleOf = (row, col) => (row && col ? `${name(F, row)} · ${name(S, col)}` : row ? `${name(F, row)}, any ${S.name.toLowerCase()}` : `${name(S, col)}, any ${F.name.toLowerCase()}`)
  const upOf = (x) => `${x.up} of ${x.n} ${g.kind === "ads" ? "outran their brand's middle ad" : "beat their account's middle post"}`
  const pickOf = (r, c) => (m ? m.picks.findIndex((p) => (p.row ?? "") === r && (p.col ?? "") === c) : -1)
  const show = (row, col) => setOpen({ row, col })

  const h = g.health
  const [word, line] = h ? (STAGE[h.stage] ?? STAGE.seeding) : []
  const added = g.items.filter((i) => i.added)
  const ours = added.filter((i) => originOf(i) === "ours").length
  const found = added.length - ours
  const placed = g.items.filter((i) => Array.isArray(i.at))

  const Head = (
    <>
      <header className="sg-head">
        <div className="sg-t">
          <span className="sg-kicker">Swipe graph</span>
          <h1>{g.title}</h1>
          <p>{m ? `${plural(m.n, noun)} from ${plural(used.length, "account")}` : `${plural(g.items.length, noun)}, still being read`} · {g.kind === "ads" ? "each ad by how long it ran against its own brand's other ads" : "each post against its own account's usual, a week old or more"} · pulled {ago(pulledOf(g))}{added.length ? ` · ${[found ? `${found} found` : "", ours ? `${ours} of ours` : ""].filter(Boolean).join(" and ")} added by hand, not counted` : ""}</p>
        </div>
        {placed.length ? (
          <div className="sg-tabs" role="tablist">
            {[["grid", "What works"], ["meaning", "By meaning"]].map(([v, t]) => <button key={v} type="button" role="tab" aria-selected={view === v} className={view === v ? "sg-on" : ""} onClick={() => { setView(v); setOpen(null) }}>{t}</button>)}
          </div>
        ) : null}
      </header>
      <div className="sg-accts">
        {used.map((b) => <span key={b.id} className="sg-acct" title={[b.industry, b.about].filter(Boolean).join(" · ")}><b>{b.name}</b>{b.followers != null ? ` ${fmt(b.followers)}` : ""}<i>{PLATFORM[b.platform] ?? b.platform}{b.role ? ` · ${b.role}` : ""}</i></span>)}
        {out.map((b) => <span key={b.id} className="sg-acct sg-out" title={b.flag}><b>{b.handle}</b><i>left out: {b.flag}</i></span>)}
      </div>
      {h ? (
        <section className="sg-health" aria-label="How usable it is">
          <div className="sg-hl"><span className={`sg-stage sg-st-${h.stage}`}>{word}</span><span className="sg-hl-t">{line} <i>{h.checks.filter((c) => c.ok).length} of {h.checks.length} checks pass.</i></span></div>
          {h.checks.some((c) => !c.ok) ? (
            <details className="sg-needs"><summary>What it needs</summary>
              <ul>{h.checks.map((c) => <li key={c.id} className={c.ok ? "ok" : ""}><span className="sg-ck" aria-label={c.ok ? "Passes" : "Short"} /><b>{c.label}</b><span>{c.have}</span><i>needs {c.want}</i></li>)}</ul>
            </details>
          ) : null}
        </section>
      ) : null}
    </>
  )

  const Picks = !m ? null : (
    <section className="sg-picks" aria-label="Try first">
      {m.picks.length ? m.picks.map((p, k) => (
        <button key={k} type="button" className="sg-pick" onClick={() => show(p.row ?? "", p.col ?? "")}>
          <span className="sg-pk-n">{k + 1}</span>
          <span className="sg-pk-t"><b>{titleOf(p.row, p.col)}</b><em className={p.kind === "working" ? "sg-ok" : ""}>{p.kind === "working" ? "Working" : "Open: hardly anyone does it yet"}</em><small>{p.why}</small></span>
          <span className="sg-pk-cv">{p.see.slice(0, 3).map((id) => <Cover key={id} i={item.get(id)} />)}</span>
        </button>
      )) : <p className="sg-none">Nothing here is strong enough to recommend. No format, style or pairing beat its accounts' middle {noun} more often than luck would. Use the {noun}s as examples.</p>}
    </section>
  )

  const Line = ({ l, row }) => {
    const x = groupOf(row ? l.id : "", row ? "" : l.id)
    const k = pickOf(row ? l.id : "", row ? "" : l.id)
    const called = x.state === "working" || x.state === "weak"
    return (
      <button type="button" className={`sg-h${called ? ` sg-${x.state}` : ""}`} title={l.what} onClick={() => show(row ? l.id : "", row ? "" : l.id)} aria-label={`${l.name}: ${plural(x.n, noun)}, ${STATE[x.state]}`}>
        {k >= 0 ? <span className="sg-c-pk">{k + 1}</span> : null}{l.name}{called ? <i>{x.up} of {x.n}</i> : null}
      </button>
    )
  }

  const Grid = !m ? <p className="sg-none">This graph isn't mapped yet: run `swipe map`.</p> : (() => {
    const rows = F.labels.filter((l) => m.cells.some((c) => c.row === l.id))
    const cols = S.labels.filter((l) => m.cells.some((c) => c.col === l.id))
    return (
      <>
        <div className="sg-scroll">
          <table className="sg-grid">
            <thead><tr><th />{cols.map((c) => <th key={c.id} scope="col"><Line l={c} row={false} /></th>)}</tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.id}>
                <th scope="row"><Line l={r} row /></th>
                {cols.map((c) => {
                  const x = m.cells.find((y) => y.row === r.id && y.col === c.id)
                  const k = pickOf(r.id, c.id)
                  const sel = open && open.row === r.id && open.col === c.id
                  if (!x.n) return <td key={c.id}><button type="button" className={`sg-c sg-open${k >= 0 ? " sg-pick-c" : ""}${sel ? " sg-sel" : ""}`} onClick={() => show(r.id, c.id)} aria-label={`${r.name} in ${c.name}: nobody does this`}>{k >= 0 ? <span className="sg-c-pk">{k + 1}</span> : null}</button></td>
                  return (
                    <td key={c.id}>
                      <button type="button" className={`sg-c sg-${x.state}${k >= 0 ? " sg-pick-c" : ""}${sel ? " sg-sel" : ""}`} onClick={() => show(r.id, c.id)} aria-label={`${r.name} in ${c.name}: ${plural(x.n, noun)}, ${STATE[x.state]}`}>
                        {k >= 0 ? <span className="sg-c-pk">{k + 1}</span> : null}
                        <span className="sg-c-n">{x.n}</span>
                        <span className="sg-c-s">{x.state === "thin" ? (x.n >= 3 ? "one account" : "too few") : said(g, x.score)}</span>
                        <span className="sg-c-cv">{x.items.slice(0, 3).map((id) => <Cover key={id} i={item.get(id)} />)}</span>
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}</tbody>
          </table>
        </div>
        <p className="sg-key"><span className="sg-k sg-working" />Working: its {noun}s {g.kind === "ads" ? "outran their own brand's middle ad" : "beat their own account's middle post"} more often than luck explains, in 2 or more accounts <span className="sg-k sg-weak" />Falls short, by the same test <span className="sg-k sg-crowded" />Most made, no call <span className="sg-k sg-thin" />Too few to call <span className="sg-k sg-open" />Nobody does this</p>
        <p className="sg-key">Anything without a call is no evidence either way. A format or style name is a call on all its {noun}s.</p>
      </>
    )
  })()

  const Meaning = (() => {
    if (!placed.length) return null
    const W = 640, H = 420, P = 22
    const fmts = F.labels.filter((l) => placed.some((i) => i.read?.labels[F.id] === l.id))
    const hue = (i) => HUES[Math.max(0, fmts.findIndex((l) => l.id === i.read?.labels[F.id])) % HUES.length]
    // posts read alike land on one spot: each is nudged a few pixels by its id (always the same way), so all show
    const nudge = (id, k) => { let h = k * 7919; for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0; return ((h % 1000) / 1000) * 14 }
    const xy = (i) => [P + ((i.at[0] + 1) / 2) * (W - 2 * P) + nudge(i.id, 1), P + ((1 - i.at[1]) / 2) * (H - 2 * P) + nudge(i.id, 2)]
    const sel = open?.post
    return (
      <>
        <div className="sg-mean">
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${plural(placed.length, noun)} placed by what they are, in words`}>
            {placed.filter((i) => !i.added).map((i) => { const [x, y] = xy(i); return <circle key={i.id} cx={x} cy={y} r={sel === i.id ? 7 : 5} fill={hue(i)} fillOpacity={sel && sel !== i.id ? 0.35 : 0.85} className="sg-dot" onClick={() => setOpen({ post: i.id })}><title>{`${i.by}: ${i.read?.summary ?? ""}`}</title></circle> })}
            {placed.filter((i) => i.added).map((i) => { const [x, y] = xy(i); return originOf(i) === "ours"
              ? <rect key={i.id} x={x - 6} y={y - 6} width={12} height={12} rx={2} fill="#18181a" stroke="#fff" strokeWidth={2} className="sg-dot" onClick={() => setOpen({ post: i.id })}><title>{`Ours: ${i.read?.summary ?? i.url}`}</title></rect>
              : <circle key={i.id} cx={x} cy={y} r={6} fill="#fff" stroke={hue(i)} strokeWidth={2.5} className="sg-dot" onClick={() => setOpen({ post: i.id })}><title>{`Found: ${i.by}: ${i.read?.summary ?? ""}`}</title></circle> })}
          </svg>
        </div>
        <p className="sg-key">{fmts.map((l, k) => <span key={l.id} className="sg-kf"><span className="sg-k" style={{ background: HUES[k % HUES.length], borderRadius: 99 }} />{l.name}</span>)}{ours ? <span className="sg-kf"><span className="sg-k" style={{ background: "#18181a" }} />Ours</span> : null}{found ? <span className="sg-kf"><span className="sg-k" style={{ boxShadow: "inset 0 0 0 2px #6b6b72", borderRadius: 99 }} />Found</span> : null}</p>
        <p className="sg-key">Near means alike in what it is (its labels, hook and summary in words), whoever made it and however it did. It says nothing about what works: that's the other view. {added.length ? "Posts added by hand are placed here and never counted." : ""}</p>
      </>
    )
  })()

  let Side = null
  if (open?.post) {
    const i = item.get(open.post)
    const near = (i?.near ?? []).map((id) => item.get(id)).filter(Boolean)
    Side = !i ? null : (
      <section className="sg-side" aria-label={i.by}>
        <header>
          <div>
            <h2>{i.by}</h2>
            <p>{[name(F, i.read?.labels[F.id]), name(S, i.read?.labels[S.id])].filter(Boolean).join(" · ")}{i.added ? ` · ${originOf(i) === "ours" ? "ours" : "found in the wild"}: not measured` : ""}</p>
          </div>
          <button type="button" className="sg-x" onClick={() => setOpen(null)} aria-label="Close">×</button>
        </header>
        <div className="sg-posts">
          <Post g={g} i={i} noun={noun} />
          {near.length ? <h3 className="sg-near">Nearest in what it is</h3> : null}
          {near.map((x) => <Post key={x.id} g={g} i={x} noun={noun} />)}
        </div>
      </section>
    )
  } else if (open) {
    const x = groupOf(open.row, open.col)
    const p = x && m.picks.find((q) => (q.row ?? "") === open.row && (q.col ?? "") === open.col)
    const items = (x?.items?.length ? x.items : (p?.see ?? [])).map((id) => item.get(id)).filter(Boolean)
    const tone = x && (x.state === "working" ? "sg-ok" : x.state === "weak" ? "sg-bad" : "")
    Side = (
      <section className="sg-side" aria-label={titleOf(open.row, open.col)}>
        <header>
          <div>
            <h2>{titleOf(open.row, open.col)}</h2>
            {x ? <p><b className={tone}>{STATE[x.state]}</b>{x.n ? ` · ${plural(x.n, noun)} from ${plural(x.accounts, "account")}${x.state !== "thin" ? ` · ${upOf(x)}` : ""}` : ""}</p> : null}
            {p && p.kind === "open" ? <p className="sg-why">{p.why}</p> : x?.state === "thin" ? <p className="sg-why">Under 3 {noun}s, or all from one account: examples, not evidence.</p> : x && (x.state === "steady" || x.state === "crowded") ? <p className="sg-why">{x.up * 2 > x.n ? `No call yet: ${x.up} of ${x.n} beat their account's middle ${noun}, more than half but not more than luck explains.` : x.up * 2 < x.n ? `No call yet: ${x.up} of ${x.n} beat their account's middle ${noun}, under half but not further under than luck explains.` : `No evidence either way: as many beat their account's middle ${noun} as missed it.`}</p> : null}
          </div>
          <button type="button" className="sg-x" onClick={() => setOpen(null)} aria-label="Close">×</button>
        </header>
        <div className="sg-posts">{items.length ? items.map((i) => <Post key={i.id} g={g} i={i} noun={noun} />) : <p className="sg-none">No {noun}s here.</p>}</div>
      </section>
    )
  }

  return (
    <div className={`sg${open ? " sg-has-side" : ""}`} onKeyDown={(e) => e.key === "Escape" && setOpen(null)}>
      <style>{CSS}</style>
      <div className="sg-main">{Head}{view === "meaning" && Meaning ? Meaning : <>{Picks}{Grid}</>}</div>
      {Side}
    </div>
  )
}

const CSS = `
.sg { --page:#f6f5f2; --card:#fff; --col:#eeece7; --ink:#18181a; --ink-2:#3b3b40; --ink-3:#6b6b72; --ink-4:#a2a2a8; --line:#e3e1db; --line-2:#cfccc4; --ok:#1f8a4c; --ok-soft:#e5f4ea; --bad:#c2410c; --bad-soft:#fbeadf; --shadow:0 4px 14px rgba(0,0,0,.06);
  --sans: ui-sans-serif, -apple-system, "Inter", "Segoe UI", system-ui, sans-serif;
  display:flex; min-height:100vh; background:var(--page); color:var(--ink); font:14px/1.4 var(--sans); }
.sg *, .sg *::before, .sg *::after { box-sizing:border-box; }
.sg button { font:inherit; color:inherit; cursor:pointer; }
.sg-main { flex:1; min-width:0; overflow:auto; padding:28px 32px 40px; }
.sg-kicker { font-size:12px; font-weight:600; letter-spacing:.04em; text-transform:uppercase; color:var(--ink-4); }
.sg-t h1 { margin:2px 0 4px; font:650 24px/1.2 var(--sans); letter-spacing:-.015em; }
.sg-t p { margin:0; max-width:80ch; font-size:13px; color:var(--ink-3); }
.sg-accts { display:flex; flex-wrap:wrap; gap:6px; margin:14px 0 20px; }
.sg-acct { display:inline-flex; align-items:baseline; gap:5px; padding:3px 9px; border-radius:99px; background:var(--card); box-shadow:0 0 0 1px var(--line); font-size:12px; color:var(--ink-2); }
.sg-acct b { font-weight:600; color:var(--ink); }
.sg-acct i { font-style:normal; color:var(--ink-4); }
.sg-out { background:none; box-shadow:0 0 0 1px var(--line) inset; }
.sg-out b { color:var(--ink-3); font-weight:500; text-decoration:line-through; }
.sg-ok { color:var(--ok); }
.sg-bad { color:var(--bad); }
.sg-health { margin:-6px 0 22px; padding:12px 14px; border-radius:12px; background:var(--card); box-shadow:0 0 0 1px var(--line); display:grid; gap:10px; font-size:13px; }
.sg-hl { display:flex; align-items:baseline; gap:10px; }
.sg-hl-t { color:var(--ink-2); line-height:1.45; }
.sg-hl-t i { font-style:normal; color:var(--ink-4); }
.sg-stage { flex:none; display:inline-block; padding:1px 8px; border-radius:99px; font:600 11.5px/18px var(--sans); background:var(--col); color:var(--ink-2); }
.sg-st-usable { background:var(--ok-soft); color:var(--ok); }
.sg-st-proven { background:var(--ok); color:#fff; }
.sg-needs summary { cursor:pointer; width:max-content; font-size:12.5px; color:var(--ink-3); }
.sg-needs ul { list-style:none; margin:8px 0 0; padding:0; display:grid; gap:4px; }
.sg-needs li { display:grid; grid-template-columns:14px minmax(120px,max-content) minmax(0,1fr); column-gap:10px; align-items:baseline; font-size:12.5px; }
.sg-needs li b { font-weight:500; }
.sg-needs li span { color:var(--ink-2); }
.sg-needs li i { grid-column:3; font-style:normal; font-size:12px; color:var(--ink-4); }
.sg-needs li.ok b, .sg-needs li.ok span { color:var(--ink-3); }
.sg-needs li.ok i { display:none; }
.sg-ck { width:10px; height:10px; border-radius:99px; box-shadow:inset 0 0 0 1.5px var(--ink-4); align-self:center; }
li.ok .sg-ck { background:var(--ok); box-shadow:none; }
.sg-picks { display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:10px; margin-bottom:22px; }
.sg-pick { display:flex; align-items:flex-start; gap:10px; padding:12px; border:0; border-radius:12px; background:var(--card); box-shadow:0 0 0 1px var(--line); text-align:left; }
.sg-pick:hover { box-shadow:0 0 0 1px var(--line-2), var(--shadow); }
.sg-pk-n, .sg-c-pk { flex:none; display:grid; place-items:center; width:20px; height:20px; border-radius:99px; background:var(--ink); color:#fff; font:600 11px var(--sans); }
.sg-pk-t { flex:1; min-width:0; display:grid; gap:2px; }
.sg-pk-t b { font-weight:600; }
.sg-pk-t em { font-style:normal; font-size:12px; color:var(--ink-3); }
.sg-pk-t em.sg-ok { color:var(--ok); }
.sg-pk-t small { font-size:12px; line-height:1.4; color:var(--ink-3); }
.sg-pk-cv { flex:none; display:flex; gap:3px; }
.sg-cv { display:block; width:27px; height:48px; border-radius:4px; object-fit:cover; background:var(--col); }
.sg-scroll { overflow-x:auto; margin:0 -32px; padding:0 32px 6px; }
.sg-grid { border-collapse:separate; border-spacing:4px; }
.sg-grid th { font:500 12px var(--sans); color:var(--ink-3); white-space:nowrap; }
.sg-grid thead th { padding:0 2px 4px; text-align:left; }
.sg-grid tbody th { position:sticky; left:-32px; z-index:1; padding:0 10px 0 32px; text-align:right; background:var(--page); }
.sg-grid td { padding:0; }
.sg-c { position:relative; display:grid; grid-template:"n cv" auto "s cv" 1fr / 1fr auto; column-gap:6px; width:132px; height:64px; padding:7px 8px; border:0; border-radius:9px; background:var(--card); box-shadow:0 0 0 1px var(--line); text-align:left; transition:box-shadow .15s, transform .15s; }
.sg-c:hover { box-shadow:0 0 0 1px var(--line-2), var(--shadow); }
.sg-c.sg-sel { box-shadow:0 0 0 2px var(--ink); }
.sg-c-n { grid-area:n; font:600 16px/1 var(--sans); }
.sg-c-s { grid-area:s; align-self:end; font-size:11px; color:var(--ink-3); white-space:nowrap; }
.sg-c-cv { grid-area:cv; display:flex; gap:2px; align-items:center; }
.sg-c-cv .sg-cv { width:18px; height:32px; border-radius:3px; }
.sg-c-cv .sg-cv:nth-child(n+3) { display:none; }
.sg-c-pk { position:absolute; top:-6px; right:-6px; width:18px; height:18px; font-size:10px; box-shadow:0 0 0 2px var(--page); }
.sg-working { background:var(--ok-soft); box-shadow:0 0 0 1px color-mix(in srgb, var(--ok) 35%, transparent); }
.sg-working .sg-c-s, .sg-working .sg-c-n { color:var(--ok); }
.sg-weak { background:var(--bad-soft); box-shadow:0 0 0 1px color-mix(in srgb, var(--bad) 30%, transparent); }
.sg-weak .sg-c-s, .sg-weak .sg-c-n { color:var(--bad); }
.sg-h { position:relative; display:inline-flex; align-items:baseline; gap:6px; padding:4px 8px; border:0; border-radius:7px; background:none; white-space:nowrap; }
.sg-h:hover { background:var(--col); }
.sg-h i { font-style:normal; font-size:11px; }
.sg-h.sg-working { color:var(--ok); background:none; box-shadow:none; } .sg-h.sg-weak { color:var(--bad); background:none; box-shadow:none; }
.sg-crowded { background:var(--col); }
.sg-thin { background:none; box-shadow:0 0 0 1px var(--line) inset; }
.sg-thin .sg-c-n, .sg-thin .sg-c-s { color:var(--ink-4); }
.sg-thin .sg-cv { opacity:.55; }
.sg-open { background:none; box-shadow:none; outline:1px dashed var(--line-2); outline-offset:-1px; }
.sg-open.sg-pick-c { outline-color:var(--ink); }
.sg-key { display:flex; flex-wrap:wrap; align-items:center; gap:4px 6px; margin:12px 0 0; font-size:12px; color:var(--ink-3); }
.sg-k { display:inline-block; width:12px; height:12px; margin-left:10px; border-radius:3px; }
.sg-k:first-child { margin-left:0; }
.sg-none { margin:18px 0; font-size:13px; color:var(--ink-3); }
.sg-head { display:flex; justify-content:space-between; align-items:flex-start; gap:16px; }
.sg-tabs { flex:none; display:flex; gap:2px; padding:3px; border-radius:10px; background:var(--col); }
.sg-tabs button { border:0; border-radius:8px; padding:5px 12px; background:none; font-size:13px; color:var(--ink-3); }
.sg-tabs button.sg-on { background:var(--card); color:var(--ink); box-shadow:0 1px 2px rgba(0,0,0,.08); }
.sg-mean { max-width:760px; border-radius:12px; background:var(--card); box-shadow:0 0 0 1px var(--line); }
.sg-mean svg { display:block; width:100%; height:auto; }
.sg-dot { cursor:pointer; }
.sg-kf { display:inline-flex; align-items:center; gap:5px; margin-right:10px; }
.sg-kf .sg-k { margin-left:0; }
.sg-orig { display:inline-block; margin-left:6px; padding:0 6px; border-radius:99px; font:600 10.5px/16px var(--sans); vertical-align:1px; }
.sg-o-ours { background:var(--ink); color:#fff; }
.sg-o-found { box-shadow:inset 0 0 0 1px var(--line-2); color:var(--ink-2); }
.sg-near { margin:6px 0 0; font:600 12px var(--sans); color:var(--ink-3); text-transform:uppercase; letter-spacing:.04em; }
.sg-side { flex:none; width:400px; max-height:100vh; position:sticky; top:0; display:flex; flex-direction:column; background:var(--card); box-shadow:-1px 0 0 var(--line); }
.sg-side > header { display:flex; justify-content:space-between; gap:10px; padding:18px 18px 12px; }
.sg-side h2 { margin:0 0 2px; font:600 16px/1.25 var(--sans); }
.sg-side header p { margin:0; font-size:12px; color:var(--ink-3); }
.sg-side header p b { font-weight:600; color:var(--ink-2); }
.sg-side header p b.sg-ok { color:var(--ok); } .sg-side header p b.sg-bad { color:var(--bad); }
.sg-side .sg-why { margin-top:6px; line-height:1.45; }
.sg-x { flex:none; width:28px; height:28px; border:0; border-radius:8px; background:none; font-size:20px; line-height:1; color:var(--ink-3); }
.sg-x:hover { background:var(--col); color:var(--ink); }
.sg-posts { flex:1; overflow:auto; padding:0 18px 24px; display:grid; gap:14px; align-content:start; }
.sg-post { display:grid; grid-template-columns:132px 1fr; gap:12px; }
.sg-post.sg-playing { grid-template-columns:1fr; }
.sg-play { position:relative; padding:0; border:0; border-radius:10px; overflow:hidden; background:var(--col); aspect-ratio:9/16; }
.sg-big { width:100%; height:100%; border-radius:0; }
.sg-tri { position:absolute; left:50%; top:50%; width:34px; height:34px; margin:-17px; border-radius:99px; background:rgba(20,20,22,.6); }
.sg-tri::after { content:""; position:absolute; left:13px; top:10px; border:7px solid transparent; border-left:11px solid #fff; border-right:0; }
.sg-frame { display:block; width:100%; max-width:330px; margin:0 auto; aspect-ratio:9/16; border:0; border-radius:10px; background:#000; }
.sg-pt { min-width:0; display:grid; gap:3px; align-content:start; font-size:13px; }
.sg-pt b { font-weight:600; }
.sg-pt em { font-style:normal; font-size:12px; color:var(--ink-3); }
.sg-pt em.sg-ok { color:var(--ok); }
.sg-pt i { font-style:normal; font-size:12px; color:var(--ink-4); }
.sg-pt q { margin-top:4px; font-weight:500; }
.sg-pt p { margin:0; color:var(--ink-3); line-height:1.45; }
.sg-pt a { margin-top:4px; font-size:12px; color:var(--ink-3); text-decoration:underline; }
@media (max-width: 860px) {
  .sg-main { padding:16px 16px 32px; }
  .sg-scroll { margin:0 -16px; padding:0 16px 6px; }
  .sg-grid tbody th { left:-16px; padding-left:16px; max-width:92px; white-space:normal; }
  .sg-c { width:96px; }
  .sg-c-cv .sg-cv:nth-child(n+2) { display:none; }
  .sg-has-side .sg-main { display:none; }
  .sg-side { width:100%; box-shadow:none; }
}
`
