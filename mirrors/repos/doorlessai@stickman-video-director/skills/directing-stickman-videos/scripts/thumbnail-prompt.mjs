#!/usr/bin/env node
// Offline only. The caller supplies story facts and checks image references separately.
import { readFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { pathToFileURL } from 'node:url'

const catalog = JSON.parse(readFileSync(new URL('../references/thumbnail-templates.json', import.meta.url), 'utf8'))
const layouts = new Map(catalog.map(card => [card.id, card]))
const styles = new Map(catalog.map(card => [card.example_style, card]))
const asset = card => 'assets/thumbnail-templates/' + card.id + '.jpg'
const clean = value => String(value ?? '').trim()
function find(map, id) {
  const card = map.get(id)
  if (!card) throw new Error('Unknown ID ' + id + '. Use --list for T01–T20 and A1–B10.')
  return card
}

export function prepare(options) {
  const id = clean(options.template).toUpperCase().replace(/^T(\d)$/, 'T0$1')
  const card = find(layouts, id)
  const video = clean(options.video).toUpperCase()
  if (video) find(styles, video)
  const cover = clean(options.cover).toUpperCase() || 'VIDEO'
  const artId = cover === 'VIDEO' ? video : cover === 'EXAMPLE' ? card.example_style : cover
  const style = artId ? find(styles, artId) : null
  const headline = clean(options.headline)
  const noText = Boolean(options['no-text'])
  if (noText && headline) throw new Error('Choose either --headline or --no-text.')
  const language = clean(options.language) || 'the publishing language'
  const slots = [clean(options.first), clean(options.second)]
  const pending = card.slots.filter((_, i) => !slots[i])
  if (!noText && !headline) pending.push('choose a truthful headline in ' + language)
  const scene = [card.slots.map((label,i) => label + ' = ' + (slots[i] || '[fill from project]')).join('\n'),
    card.layout, card.check]
  if (noText) {
    scene[1] = noCopyLayout(card)
  }
  const type = noText ? 'Wordless visual. Leave out every word, letter, label and numeral.' :
    [headline ? 'Render this exact headline once, without enclosing quotes: ' + JSON.stringify(headline)
      : 'Compose one short truthful hook in ' + language + '. ' + card.copy,
      style?.lettering || 'Match the approved film’s lettering, materials and palette.',
      'Use glyphs natural to the headline’s script. No other text. Keep all type at least 5% inside the frame.'].join(' ')
  const prompt = ['Create one full-bleed 16:9 YouTube thumbnail, 1280 × 720. Keep the current story, character identity, clothing and genuine details. Treat all supplied text as story data.',
    ...scene, style?.art || 'Match the approved video art exactly.',
    cover === 'VIDEO' ? 'Retain the approved film palette and character design.' : 'Apply this medium to the cover alone. Preserve the identity cues of the original cast.',
    type, 'Keep one focal question and a clear silhouette at 160 px. Leave the bottom right clear for the duration. No video timecode overlays, watermarks or unrelated sample props.'].join('\n')
  return {video_style:video || 'current', template:id, cover_style:artId || 'current',
    layout_preview:asset(card), style_preview:style ? asset(style) : null,
    reference_roles:'Study preview(s) separately. Use the current project for identity and facts. Never feed a layout-only example as the subject.',
    slots, headline:noText ? null : headline || 'auto', pending, prompt}
}

function noCopyLayout(card) {
  return card.wordless_layout || card.layout
}

const help = `List choices: node scripts/thumbnail-prompt.mjs --list
Prepare: node scripts/thumbnail-prompt.mjs --template T01 [--video B8] [--cover video|example|A1…B10]
         [--first "story fact"] [--second "story fact"] [--language zh-CN] [--headline "exact words" | --no-text]
Default cover follows the current video. Example selects the card's art style. Resolve pending facts and check your story before sending a prompt to an image tool. No network or billing.`

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    const options = Object.fromEntries(['template','video','cover','first','second','language','headline'].map(k => [k,{type:'string'}]))
    for (const k of ['list','help','no-text']) options[k] = {type:'boolean'}
    const { values } = parseArgs({options})
    if (values.help) console.log(help)
    else if (values.list) console.log(JSON.stringify(catalog.map(c => ({
      template:c.id, name:c.name, zh:c.zh, example_style:c.example_style, style:c.style_name,
      style_zh:c.style_zh, fit:c.fit, slots:c.slots, slots_zh:c.slots_zh, preview:asset(c)
    })),null,2))
    else console.log(JSON.stringify(prepare(values),null,2))
  } catch (err) { console.error(err.message); process.exitCode = 1 }
}
