#!/usr/bin/env node
// node scripts/purity-live.mjs <page.html> [out.png]
// Task 09 browser check (needs Playwright): in film mode run the plant at 7 t/h intake, read the purity of every
// stream in the HUD, raise intake to 10 t/h, run two more hours and read again. Passes when the purity of the
// sorted streams drops and the page logs no errors. Saves a screenshot when out.png is given.
import { pathToFileURL } from 'node:url'
import path from 'node:path'
import fs from 'node:fs'
const [page, out] = process.argv.slice(2)
if (!page) { console.error('usage: node scripts/purity-live.mjs <page.html> [out.png]'); process.exit(2) }
let pw
try { pw = await import(process.env.PLAYWRIGHT || 'playwright') } catch { console.error('Playwright not found: set PLAYWRIGHT=/path/to/playwright/index.mjs'); process.exit(2) }
const browser = await pw.chromium.launch({ headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization'] })
const p = await browser.newPage({ viewport: { width: 1600, height: 900 } })
const errors = []
p.on('pageerror', (e) => errors.push('pageerror: ' + e.message))
p.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()) })
await p.goto(pathToFileURL(path.resolve(page)).href + '?assemble=0&film=1&contract=0', { timeout: 240000, waitUntil: 'commit' })
await p.waitForFunction(() => window.__film && window.factory, null, { timeout: 240000, polling: 250 })
const read = () => p.evaluate(() => Object.fromEntries([...document.querySelectorAll('.fs-stream')].map((r) => [r.querySelector('.n').textContent, r.querySelector('[data-q]').textContent])))
const run = (intake, hours) => p.evaluate(([intake, hours]) => {
  const f = window.factory, film = window.__film
  f.setIntake(intake)
  f.sim.runUntil(f.sim.t + hours * 3600)
  for (let k = 0; k < 4; k++) film.step(0.25) // repaint the HUD
}, [intake, hours])
await run(7000, 3)
const lo = await read()
await run(10000, 2)
const hi = await read()
if (out) { const cdp = await p.context().newCDPSession(p); const shot = await cdp.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(out, Buffer.from(shot.data, 'base64')) }
await browser.close()
let ok = errors.length === 0, dropped = 0
for (const k of Object.keys(lo)) {
  console.log(`  ${k.padEnd(20)} purity at 7 t/h ${lo[k].padStart(5)}   at 10 t/h ${hi[k].padStart(5)}`)
  if (parseFloat(hi[k]) < parseFloat(lo[k])) dropped++
}
console.log(`${dropped ? 'PASS' : 'FAIL'}  purity per stream changes when intake changes (${dropped} streams dropped)`)
ok = ok && dropped > 0
for (const e of errors) console.log(e)
console.log(errors.length ? `FAIL  ${errors.length} console error(s)` : 'PASS  no console errors')
process.exit(ok ? 0 : 1)
