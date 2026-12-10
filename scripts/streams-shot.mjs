#!/usr/bin/env node
// node scripts/streams-shot.mjs <page.html> <out.png>
// Task 08 browser check (needs Playwright): run the line for two production hours in film mode, then save a
// screenshot of the four output lines and print the HUD stream rows. Exit 1 if the page logs an error.
import { pathToFileURL } from 'node:url'
import path from 'node:path'
const [page, out] = process.argv.slice(2)
if (!page || !out) { console.error('usage: node scripts/streams-shot.mjs <page.html> <out.png>'); process.exit(2) }
let pw
try { pw = await import(process.env.PLAYWRIGHT || 'playwright') } catch { console.error('Playwright not found: set PLAYWRIGHT=/path/to/playwright/index.mjs'); process.exit(2) }
const browser = await pw.chromium.launch({ headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization'] })
const p = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: Number(process.env.DPR || 1) })
const errors = []
p.on('pageerror', (e) => errors.push('pageerror: ' + e.message))
p.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()) })
await p.goto(pathToFileURL(path.resolve(page)).href + '?assemble=0&film=1&contract=0', { timeout: 240000, waitUntil: 'commit' })
await p.waitForFunction(() => window.__film && window.factory, null, { timeout: 240000, polling: 250 })
const rows = await p.evaluate(() => {
  const f = window.factory, film = window.__film
  for (let i = 0; i < 4; i++) film.step(0.5)
  // two production hours, then 30 s of frames at 60x so tokens sit on the belts and bales reach the pallets
  f.sim.runUntil(f.sim.t + 2 * 3600)
  film.app.speed = 60
  for (let k = 0; k < 150; k++) film.step(0.2)
  return [...document.querySelectorAll('.fs-stream')].map((r) => r.innerText.replace(/\s+/g, ' ').trim())
})
for (const r of rows) console.log('stream row: ' + r)
const cdp = await p.context().newCDPSession(p)
const shot = await cdp.send('Page.captureScreenshot', { format: 'png' })
const fs = await import('node:fs')
fs.writeFileSync(out, Buffer.from(shot.data, 'base64'))
// a close-up of the output lines, HUD hidden
await p.evaluate(() => {
  const f = window.factory, film = window.__film, w = f.world
  const ids = f.plan.sinks || [f.plan.sink]
  const c = ids.reduce((a, id) => a.add(w.st[id].g.position.clone().multiplyScalar(1 / ids.length)), new THREE.Vector3())
  film.app.showHud(false)
  film.app.camTo({ az: 0.25, el: 0.9, dist: 64, target: c }, 0.1)
  for (let k = 0; k < 10; k++) film.step(0.2)
})
const shot2 = await cdp.send('Page.captureScreenshot', { format: 'png' })
fs.writeFileSync(out.replace(/\.png$/, '-close.png'), Buffer.from(shot2.data, 'base64'))
await browser.close()
for (const e of errors) console.log(e)
console.log(errors.length ? `${errors.length} error(s)` : 'no console errors', '->', out)
process.exit(errors.length ? 1 : 0)
