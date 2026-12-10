#!/usr/bin/env node
// node scripts/money-live.mjs <page.html> [out.png]
// Task 10 browser check (needs Playwright): in film mode run the plant for two hours, read the Cash card, buy an
// optical sorter through the inspector, run another hour and read it again. Passes when the cash shown matches the
// engine's ledger, a machine dearer than the cash cannot be bought, a pre-sort cabin can and shows up as
// "Machines bought", and the page logs no errors.
import { pathToFileURL } from 'node:url'
import path from 'node:path'
import fs from 'node:fs'
const [page, out] = process.argv.slice(2)
if (!page) { console.error('usage: node scripts/money-live.mjs <page.html> [out.png]'); process.exit(2) }
let pw
try { pw = await import(process.env.PLAYWRIGHT || 'playwright') } catch { console.error('Playwright not found: set PLAYWRIGHT=/path/to/playwright/index.mjs'); process.exit(2) }
const browser = await pw.chromium.launch({ headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization'] })
const p = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
const errors = []
p.on('pageerror', (e) => errors.push('pageerror: ' + e.message))
p.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()) })
await p.goto(pathToFileURL(path.resolve(page)).href + '?assemble=0&film=1&contract=0', { timeout: 240000, waitUntil: 'commit' })
await p.waitForFunction(() => window.__film && window.factory, null, { timeout: 240000, polling: 250 })
const read = () => p.evaluate(() => {
  const c = document.getElementById('fs-cash')
  const lines = Object.fromEntries([...c.querySelectorAll('[data-l]')].map((b) => [b.dataset.l, b.textContent]))
  const m = window.factory.sim.money()
  return { shown: document.getElementById('fs-cashv').textContent, expect: window.factory.eur(m.cash), rate: document.getElementById('fs-cashrate').textContent, lines, purchases: m.purchases }
})
const run = (hours) => p.evaluate((hours) => { const f = window.factory, film = window.__film; f.sim.runUntil(f.sim.t + hours * 3600); for (let k = 0; k < 4; k++) film.step(0.25) }, hours)
await run(2)
const a = await read()
const button = (id) => p.evaluate((id) => { window.factory.select(id); for (let k = 0; k < 2; k++) window.__film.step(0.25); const b = document.querySelector('#fs-insp [data-a="m+"]'); return { title: b.getAttribute('title'), disabled: b.disabled } }, id)
const opt = await button('opt'), pre = await button('pre')
await p.evaluate(() => { document.querySelector('#fs-insp [data-a="m+"]').click(); for (let k = 0; k < 2; k++) window.__film.step(0.25) })
await run(1)
const b = await read()
if (out) { const cdp = await p.context().newCDPSession(p); const shot = await cdp.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(out, Buffer.from(shot.data, 'base64')) }
await browser.close()
console.log(`after 2 h: cash ${a.shown} (${a.rate}), ${JSON.stringify(a.lines)}`)
console.log(`optical sorter + button: ${opt.disabled ? 'disabled' : 'enabled'}, "${opt.title}"`)
console.log(`pre-sort cabin + button: ${pre.disabled ? 'disabled' : 'enabled'}, "${pre.title}"`)
console.log(`after buying a pre-sort cabin and 1 h more: cash ${b.shown}, ${JSON.stringify(b.lines)}`)
const checks = [
  ['the Cash card shows the engine ledger', a.shown === a.expect && b.shown === b.expect],
  ['a machine dearer than the cash cannot be bought, and the button says why', opt.disabled && /not enough cash.*€450k/.test(opt.title || '')],
  ['an affordable machine names its price', !pre.disabled && /€150k/.test(pre.title || '')],
  ['the purchase shows as Machines bought', b.purchases - a.purchases === 150000 && /150k/.test(b.lines.purchases)],
  ['no console errors', errors.length === 0],
]
let ok = true
for (const [n, pass] of checks) { console.log(`${pass ? 'PASS' : 'FAIL'}  ${n}`); ok = ok && pass }
for (const e of errors) console.log(e)
process.exit(ok ? 0 : 1)
