// Shared helpers for fit.cjs, check.cjs and export.cjs: deck.json, the built HTML, and a Chromium browser.
// Playwright: npm i -D playwright (in this folder) ; uses installed Chrome if present (PW_CHANNEL=chrome|msedge), else bundled Chromium.
const path = require('path'), fs = require('fs');
const D = JSON.parse(fs.readFileSync(path.join(__dirname, 'deck.json'), 'utf8'));
const OUT = path.resolve(__dirname, D.out);
const URL = 'file:///' + OUT.split(path.sep).join('/');
async function browser() {
  let chromium;
  try { ({ chromium } = require('playwright')); } catch (e) { throw new Error('Playwright missing: run "npm i -D playwright" in ' + __dirname); }
  for (const channel of [process.env.PW_CHANNEL || 'chrome', 'msedge', undefined]) {
    try { return await chromium.launch(channel ? { channel } : {}); } catch (e) { /* try the next one */ }
  }
  throw new Error('No browser: install Chrome/Edge or run "npx playwright install chromium"');
}
module.exports = { D, OUT, URL, browser, VW: 1600, VH: 900 };
