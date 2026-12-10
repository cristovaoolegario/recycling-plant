#!/usr/bin/env node
// node scripts/shift-live.mjs <page.html> [out.png] [--contract first-shift]
// Task 11 browser check (needs Playwright), on the real page clock (not film mode): open a contract, read the brief,
// press Start shift, pause for 10 s, then let the shift play at 1x to its end. Passes when the speed bar is
// pause/1x/2x/4x, the pause stops the shift clock, the shift takes 9 to 11 minutes of play, the result screen shows
// win or lose with one reason per goal, the result equals the headless runner's on the same seed, and no errors.
// Takes about 15 minutes in the sandbox (the page load alone can take 4).
import { pathToFileURL } from 'node:url'
import path from 'node:path'
import fs from 'node:fs'
import { loadContracts, runContract } from './lib.mjs'
const args = process.argv.slice(2)
const [page, out] = args.filter((a, i) => !a.startsWith('--') && !(i && args[i - 1].startsWith('--')))
const id = args.includes('--contract') ? args[args.indexOf('--contract') + 1] : 'first-shift'
if (!page) { console.error('usage: node scripts/shift-live.mjs <page.html> [out.png] [--contract id]'); process.exit(2) }
let pw
try { pw = await import(process.env.PLAYWRIGHT || 'playwright') } catch { console.error('Playwright not found: set PLAYWRIGHT=/path/to/playwright/index.mjs'); process.exit(2) }
let fails = 0
const ok = (cond, msg) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${msg}`); if (!cond) fails++ }
const browser = await pw.chromium.launch({ headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization'] })
const p = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const errors = []
p.on('pageerror', (e) => errors.push('pageerror: ' + e.message))
p.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()) })
const shot = async (file) => { if (!file) return; const cdp = await p.context().newCDPSession(p); const s = await cdp.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(file, Buffer.from(s.data, 'base64')); await cdp.detach() }
const t0 = Date.now()
await p.goto(pathToFileURL(path.resolve(page)).href + `?assemble=0&contract=${id}`, { timeout: 300000, waitUntil: 'commit' })
await p.waitForFunction(() => window.factory && document.querySelector('.fs-over [data-a="start"]'), null, { timeout: 300000, polling: 1000 })
console.log(`page ready in ${Math.round((Date.now() - t0) / 1000)} s`)
const brief = await p.evaluate(() => ({ text: document.getElementById('fs-dlg').innerText, speeds: [...document.querySelectorAll('.fs-speed .fs-btn')].map((b) => b.textContent), phase: window.factory.phase, t: window.factory.sim.t, left: window.factory.sim.shift.end - window.factory.sim.t }))
ok(/targets/i.test(brief.text) && /budget/i.test(brief.text) && /start shift/i.test(brief.text), `brief screen shows the contract: ${brief.text.split('\n').slice(0, 2).join(' / ')}`)
ok(brief.speeds.join(' ') === '|| 1x 2x 4x', `speed bar: ${brief.speeds.join(' ')}`)
await p.waitForTimeout(3000)
ok(await p.evaluate((t) => window.factory.sim.t === t, brief.t), 'the shift clock waits on the brief screen')
await shot(out && out.replace(/\.png$/, '-brief.png'))
const click = (sel) => p.evaluate((sel) => document.querySelector(sel).click(), sel) // a real click waits on a busy page
await click('.fs-over [data-a="start"]')
const tStart = Date.now()
// pause for 10 s right after the start
await p.waitForTimeout(5000)
await click('.fs-speed [data-s="0"]')
const tp = await p.evaluate(() => window.factory.sim.t)
await p.waitForTimeout(10000)
const tp2 = await p.evaluate(() => window.factory.sim.t)
await click('.fs-speed [data-s="48"]')
ok(tp2 === tp, `pause holds the shift clock (${tp} → ${tp2})`)
const tPaused = 10
// mid-shift screenshot after about 5 minutes
await p.waitForTimeout(5 * 60 * 1000 - 15000)
await shot(out)
await p.waitForFunction(() => window.factory.phase === 'over', null, { timeout: 12 * 60 * 1000, polling: 2000 })
const wall = (Date.now() - tStart) / 1000
const r = await p.evaluate(() => { const f = window.factory; return { frames: f.frames, phase: f.phase, realSec: f.realSec, wallSec: f.wallSec, result: f.result, text: document.getElementById('fs-dlg').innerText, over: f.sim.t - f.sim.shift.end } })
await shot(out && out.replace(/\.png$/, '-result.png'))
await browser.close()
const play = wall - tPaused
ok(play >= 540 && play <= 660, `shift at 1x took ${(play / 60).toFixed(2)} min of play (${(wall / 60).toFixed(2)} min on the wall clock, less the 10 s pause; page counted ${(r.realSec / 60).toFixed(2)} min; ${r.frames} frames, ${(wall / r.frames).toFixed(2)} s each)`)
ok(Math.abs(r.over) < 1e-6, `the sim stopped at the end of the shift (${r.over.toFixed(6)} s past it)`)
ok(/Contract (met|missed)/.test(r.text) && r.result.reasons.length === Object.keys(r.result.streams).length + 1, `result screen: ${r.text.split('\n').slice(1, 2).join('')}, ${r.result.reasons.length} reasons`)
const { FS, spec, contracts } = loadContracts(path.resolve('game/recycling-plant.js'), fs.readdirSync('game/contracts').filter((f) => f.endsWith('.js')).sort().map((f) => path.resolve('game/contracts', f)))
const h = runContract(FS, spec, contracts.find((c) => c.id === id))
ok(h.win === r.result.win && JSON.stringify(h.reasons) === JSON.stringify(r.result.reasons), `page result equals the headless runner: ${r.result.win ? 'WIN' : 'LOSE'}`)
for (const line of r.result.reasons) console.log('      ' + line)
ok(errors.length === 0, `no page errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`)
console.log(fails ? `${fails} FAIL` : 'shift-live ok')
process.exit(fails ? 1 : 0)
