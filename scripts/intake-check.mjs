#!/usr/bin/env node
// node scripts/intake-check.mjs <spec.js>
// Task 05 checks: run the line at 80% and 130% of its capacity and prove that overload jams it.
// Exit code 1 if any check fails.
import path from 'node:path'
import { loadSpecFile } from './lib.mjs'

const file = process.argv[2]
if (!file) { console.error('usage: node scripts/intake-check.mjs <spec.js>'); process.exit(2) }
const { FS, plan } = loadSpecFile(path.resolve(file))
const unit = plan.spec.product?.unit || 'units'
const hours = plan.daySec / 3600
const days = 2

const cap = FS.forecast(plan, {}, { days, release: 'capacity' })
const capPerHour = cap.inPerDay / hours // input capacity: what the line can take in
const bn = cap.bottleneck
const upstream = new Set()
const up = (id) => { for (const p of plan.byId[id].after) { upstream.add(p); up(p) } }
up(bn)

const run = (f) => FS.forecast(plan, {}, { days, intake: capPerHour * f })
const lo = run(0.8), hi = run(1.3), hi2 = run(1.3)
const blocked = (r) => [...upstream].reduce((a, id) => a + r.st[id].blocked, 0) / Math.max(1, upstream.size)
const pct = (v) => (v * 100).toFixed(1) + '%'

console.log(`input capacity ${FS.fmt(capPerHour)} ${unit}/h (output ${FS.fmt(cap.perDay / hours)} ${unit}/h), bottleneck ${plan.byId[bn].name}, upstream: ${[...upstream].map((id) => plan.byId[id].name).join(', ') || 'none'}`)
for (const [name, r] of [['80%', lo], ['130%', hi]]) {
  console.log(`  intake ${name}: in ${FS.fmt(r.inPerDay / hours)}, out ${FS.fmt(r.perDay / hours)} ${unit}/h, upstream blocked ${pct(blocked(r))}, tipping floor pile ${FS.fmt(r.stock)} ${unit}, bottleneck ${plan.byId[r.bottleneck].name}`)
}

const checks = [
  ['overload raises blocked share upstream of the bottleneck', upstream.size === 0 || blocked(hi) > blocked(lo)],
  ['output at 130% intake stays within 5% of capacity (it stops rising)', Math.abs(hi.perDay - cap.perDay) / cap.perDay <= 0.05],
  ['overload leaves a growing pile on the tipping floor', hi.stock > lo.stock],
  ['same seed gives the same numbers twice', hi.perDay === hi2.perDay && hi.stock === hi2.stock],
]
let ok = true
for (const [name, pass] of checks) { console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}`); ok = ok && pass }
process.exit(ok ? 0 : 1)
