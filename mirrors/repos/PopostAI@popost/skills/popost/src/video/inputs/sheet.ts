/**
 * The input sheet: one picture (or a few, for a long list) that shows the user what goes to the models before any of
 * it is paid for. On top the product pictures exactly as they are sent (the crop, when one was made), the cast with
 * their pictures and names, and the voice; below, one row per clip or picture with its caption (file, what it shows,
 * seconds, aspect ratio, resolution, model, credits) and every picture sent with it. Drawn by the local browser from
 * an HTML page that holds only the project's own files as data: URLs: nothing is fetched.
 */
import { escapeHtml } from '../../core/util';
import { msg } from '../../i18n';
import { sniffImageMime } from '../../providers/api';
import { hasBrokenImage, openOfflineContext, settlePage, withBrowser } from '../../render/offline';
import type { Runtime } from '../../runtime';
import type { Summary, SummaryItem } from './summary';

/** How many clips or pictures one sheet holds; the first sheet also holds the product, the cast and the voice. */
export const ROWS_A_SHEET = 6;
const WIDTH = 1600;
const FONTS = '"Helvetica Neue", Arial, "Noto Sans CJK SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const CSS = '*{margin:0;padding:0;box-sizing:border-box}'
  + 'body{width:' + WIDTH + 'px;background:#f4f4f2;color:#16181b;font-family:' + FONTS + ';font-size:20px;line-height:1.35;padding:28px}'
  + 'h1{font-size:30px;margin-bottom:6px}h2{font-size:22px;margin:22px 0 10px;border-bottom:2px solid #16181b;padding-bottom:4px}'
  + '.sum{font-size:20px;color:#3b4046}.row{display:flex;gap:14px;flex-wrap:wrap;align-items:flex-start}'
  + '.tile{width:236px}.tile .box{width:236px;height:236px;background:#fff;border:3px solid #9aa0a8;display:flex;align-items:center;justify-content:center}'
  + '.tile img{max-width:100%;max-height:100%;display:block}.tile.product .box{border-color:#e8a020;border-width:5px}.tile.cast .box{border-color:#2f6fd0;border-width:5px}'
  + '.tile .cap{font-size:16px;margin-top:4px;overflow-wrap:anywhere}.tile .role{font-weight:700}'
  + '.card{background:#fff;border:1px solid #c9cdd3;padding:12px 14px;margin-bottom:12px}.card .head{font-weight:700;font-size:21px}'
  + '.card .spec{color:#3b4046;margin:2px 0 6px}.card .what{margin-bottom:8px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}'
  + '.note{font-size:16px;color:#6a4b00}.none{font-size:16px;color:#6b7079}';

const short = (text: string, n: number): string => (text.length > n ? text.slice(0, n - 1).trimEnd() + '…' : text);

/** The page of one sheet. data: the bytes of every picture it shows, by its path in the project. */
export const sheetHtml = (s: Summary, rows: readonly SummaryItem[], first: boolean, page: string, data: ReadonlyMap<string, Uint8Array>): string => {
  const img = (file: string): string => {
    const bytes = data.get(file);
    const mime = bytes ? sniffImageMime(bytes.subarray(0, 16)) : undefined;
    return bytes && mime ? '<img alt="" src="data:' + mime + ';base64,' + Buffer.from(bytes).toString('base64') + '">' : '<span class="none">' + escapeHtml(msg('not a picture that can be shown', '无法显示的图片')) + '</span>';
  };
  const tile = (kind: string, file: string, role: string, caption: string): string =>
    '<div class="tile ' + kind + '"><div class="box">' + img(file) + '</div><div class="cap"><span class="role">' + escapeHtml(role) + '</span> ' + escapeHtml(caption) + '</div></div>';
  const t = s.totals;
  const out: string[] = ['<h1>' + escapeHtml(msg('Inputs to confirm', '待确认的输入内容')) + ' ' + escapeHtml(page) + '</h1>',
    '<div class="sum">' + escapeHtml(t.clips + msg(' clip(s), ', ' 个视频片段，') + t.seconds + msg(' s', ' 秒') + ' · ' + t.pictures + msg(' picture(s)', ' 张图片') + ' · ' + s.voices.length + msg(' voice(s)', ' 个配音') + ' · ' + msg('total ', '合计 ') + t.credits + msg(' credits', ' 积分')
      + (t.unpriced ? msg(' + ' + t.unpriced + ' unpriced', ' + ' + t.unpriced + ' 项未定价') : '') + (t.balance !== undefined ? ' · ' + msg('balance ', '余额 ') + t.balance : '')) + '</div>'];
  if (first && s.products.length) {
    out.push('<h2>' + escapeHtml(msg('Product: the picture exactly as it is sent', '商品：实际发送的图片')) + '</h2><div class="row">');
    for (const p of s.products) for (const x of p.pictures) out.push(tile('product', x.file, p.id, x.original ? msg('crop of ', '裁剪自 ') + x.original : msg('the user\'s picture, whole', '用户原图，未裁剪')));
    out.push('</div>');
  }
  if (first && (s.cast.length || s.anchor || s.sittings?.some((x) => x.picture))) {
    out.push('<h2>' + escapeHtml(msg('People', '出镜人物')) + '</h2><div class="row">');
    for (const c of s.cast) out.push(c.picture ? tile('cast', c.picture, c.id, short(c.description, 90)) : '<div class="tile cast"><div class="box"><span class="none">' + escapeHtml(msg('described in the prompt, no picture', '仅在提示词中描述，无图片')) + '</span></div><div class="cap"><span class="role">' + escapeHtml(c.id) + '</span> ' + escapeHtml(short(c.description, 90)) + '</div></div>');
    if (s.anchor) out.push(tile('cast', s.anchor.file, msg('anchor', '锚定图'), s.anchor.note));
    for (const x of s.sittings ?? []) if (x.picture) out.push(tile('cast', x.picture, msg('sitting ', '同场 ') + x.id, short(x.shares, 90)));
    out.push('</div>');
  }
  if (first && s.voices.length) {
    out.push('<h2>' + escapeHtml(msg('Voice', '配音')) + '</h2>');
    for (const v of s.voices) out.push('<div class="card"><div class="head">' + escapeHtml(v.speaker + ': ' + (v.name ?? v.voice)) + '</div><div class="spec">' + escapeHtml([v.language, msg('speed ', '语速 ') + v.speed, v.lines.length + msg(' line(s)', ' 句台词'), v.credits === null ? '' : v.credits + msg(' credits', ' 积分')].filter(Boolean).join(' · ')) + '</div>'
      + '<div class="what">' + escapeHtml(short(v.script.display ?? v.lines.join(' / '), 260)) + '</div><div class="note">' + escapeHtml(v.sample ? msg('listen: ', '试听：') + v.sample.file : msg('no free sample', '没有免费试听')) + '</div></div>');
  }
  if (rows.length) out.push('<h2>' + escapeHtml(msg('Clips and pictures to generate', '待生成的视频片段和图片')) + '</h2>');
  for (const i of rows) {
    const spec = [i.kind === 'video' && i.seconds !== undefined ? i.seconds + msg(' s', ' 秒') : '', i.aspect ?? '', i.resolution ?? '', i.model ?? '', i.credits === null ? msg('price unknown', '价格未知') : i.credits + msg(' credits', ' 积分')].filter(Boolean).join(' · ');
    out.push('<div class="card"><div class="head">' + escapeHtml(i.file) + '</div><div class="spec">' + escapeHtml(spec) + '</div><div class="what">' + escapeHtml(short(i.prompt.display ?? i.what, 300)) + '</div><div class="row">'
      + (i.pictures.length ? i.pictures.map((p) => tile(p.role === 'product' ? 'product' : p.role === 'cast' ? 'cast' : '', p.file, p.name, p.role === 'product' || p.role === 'cast' ? '' : p.role)).join('') : '<span class="none">' + escapeHtml(msg('no picture is sent with it: made from the prompt alone', '不随请求发送图片：仅凭提示词生成')) + '</span>')
      + '</div>' + i.notes.map((n) => '<div class="note">' + escapeHtml(n) + '</div>').join('') + '</div>');
  }
  return '<!doctype html><html><head><meta charset="utf-8"><style>' + CSS + '</style></head><body>' + out.join('') + '</body></html>';
};

/** Writes the sheets of a summary into `outDir` (in the project) and returns their paths in the project. Needs the local browser. */
export const writeSheets = async (rt: Runtime, dir: string, outDir: string, s: Summary): Promise<string[]> => {
  const files = new Set([...s.products.flatMap((p) => p.pictures.map((x) => x.file)), ...s.cast.flatMap((c) => (c.picture ? [c.picture] : [])), ...(s.anchor ? [s.anchor.file] : []), ...(s.sittings ?? []).flatMap((x) => (x.picture ? [x.picture] : [])), ...s.items.flatMap((i) => i.pictures.map((p) => p.file))]);
  const data = new Map<string, Uint8Array>();
  for (const f of files) { const bytes = await rt.fs.readFile(rt.path.resolve(dir, f)).catch(() => undefined); if (bytes) data.set(f, bytes); }
  const pages = Math.max(1, Math.ceil(s.items.length / ROWS_A_SHEET));
  const written: string[] = [];
  await rt.fs.mkdir(rt.path.resolve(dir, outDir));
  await withBrowser(rt, async (browser) => {
    const { context } = await openOfflineContext(rt, browser, rt.cwd, { scale: 1 });
    try {
      for (let k = 0; k < pages; k++) {
        const page = await context.newPage();
        await page.setViewportSize({ width: WIDTH, height: 900 });
        await page.setContent(sheetHtml(s, s.items.slice(k * ROWS_A_SHEET, (k + 1) * ROWS_A_SHEET), k === 0, pages > 1 ? (k + 1) + '/' + pages : '', data), { waitUntil: 'load', timeout: 30_000 });
        await settlePage(page);
        if (await hasBrokenImage(page)) throw new Error('A picture of the input sheet could not be decoded; check the product, cast and reference pictures of the list.');
        const file = outDir + '/input-sheet' + (pages > 1 ? '-' + (k + 1) : '') + '.jpg';
        await rt.fs.writeFile(rt.path.resolve(dir, file), await page.screenshot({ type: 'jpeg', quality: 82, fullPage: true, animations: 'disabled' }));
        written.push(file);
        await page.close();
      }
    } finally {
      await context.close();
    }
  });
  return written;
};
