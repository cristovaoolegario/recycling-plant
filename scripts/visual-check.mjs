#!/usr/bin/env node
// node scripts/visual-check.mjs <page.html>
// Task 03 checks in a real browser (needs Playwright): overload the line, then
//  - no product token is drawn more than 1.9 m above the floor (queues spill onto the floor, not into the air)
//  - walkers on the walkway move at walking pace (at most 1.6 m/s)
// Runs in film mode (frames stepped by the script), so results do not depend on GPU speed.
// Prints the measurements; exit 1 if a check fails or the page logs an error.
import { pathToFileURL } from 'node:url'
import path from 'node:path'
const [page] = process.argv.slice(2)
if (!page) { console.error('usage: node scripts/visual-check.mjs <page.html>'); process.exit(2) }
const probe = `(async () => {
  // film mode: the page clock is stopped and every frame is stepped here, so results do not depend on GPU speed
  const f = window.factory, w = f.world, film = window.__film
  const frames = (n, dt) => { for (let i = 0; i < n; i++) film.step(dt) }
  frames(2, 0.5)
  if (f.setIntake) f.setIntake(18000)
  f.sim.runUntil(f.sim.t + 3 * 3600) // three production hours of overload
  frames(10, 0.5) // let tokens travel to their places
  let maxY = 0
  const m = new THREE.Matrix4()
  for (const im of Object.values(w.stageMesh)) for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m); maxY = Math.max(maxY, m.elements[13]) }
  const walkers = w.walkers.filter((x) => x.kind === 'walk')
  const xs = walkers.map((x) => x.p.g.position.x)
  frames(6, 0.5) // three seconds
  const vmax = Math.max(0, ...walkers.map((x, i) => Math.abs(x.p.g.position.x - xs[i]) / 3))
  console.log('visual-check: highest token ' + maxY.toFixed(2) + ' m, fastest walker ' + vmax.toFixed(2) + ' m/s, tipping floor pile ' + Math.round(f.sim.stock ? f.sim.stock() : 0))
  if (maxY > 1.9) console.error('FAIL token drawn in the air at y=' + maxY.toFixed(2))
  if (vmax > 1.6) console.error('FAIL walker faster than walking pace: ' + vmax.toFixed(2) + ' m/s')
})()`
let pw
try { pw = await import(process.env.PLAYWRIGHT || 'playwright') } catch { console.error('Playwright not found: set PLAYWRIGHT=/path/to/playwright/index.mjs'); process.exit(2) }
const browser = await pw.chromium.launch({ headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization'] })
const p = await browser.newPage({ viewport: { width: 1280, height: 720 } })
const errors = []
p.on('pageerror', (e) => errors.push('pageerror: ' + e.message))
p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); else if (m.text().startsWith('visual-check')) console.log(m.text()) })
await p.goto(pathToFileURL(path.resolve(page)).href + '?assemble=0&film=1', { timeout: 240000, waitUntil: 'commit' })
await p.waitForFunction(() => window.__film && window.factory, null, { timeout: 240000, polling: 250 })
await p.evaluate(probe)
await browser.close()
for (const e of errors) console.log(e)
console.log(errors.length ? `${errors.length} failure(s)` : 'visual checks passed')
process.exit(errors.length ? 1 : 0)
