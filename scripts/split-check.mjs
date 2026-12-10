#!/usr/bin/env node
// node scripts/split-check.mjs [spec.js]
// Task 07 checks: a split station sends one stream to several outputs.
//  1. conservation: units started = shipped at every output + scrapped + still on the line (within 1 token)
//  2. each output's share is within 2 points of its set share over 5 days
//  3. the same seed gives the same result twice
//  4. sizing handles splits: released at demand, the line makes >= 97% of demand and no station is over 95% busy + down
// Exit code 1 if any check fails.
import path from 'node:path'
import { loadSpecFile } from './lib.mjs'

const file = process.argv[2] || 'game/tests/split-line.js'
const { FS, plan } = loadSpecFile(path.resolve(file))
const unit = plan.spec.product?.unit || 'units'
const days = 5
const splits = plan.stations.filter((s) => s.split)
if (!splits.length) { console.error(`${file} has no split station`); process.exit(2) }

// 1 + 2: run the engine directly so every counter is visible
const run = (seed) => {
  const sim = new FS.Sim(plan, { seed, release: 'takt', snapEvery: 600 })
  const gapNow = () => sim.started - (plan.sinks.reduce((x, id) => x + sim.st[id].shipped, 0) + sim.scrapped + sim.wip())
  sim.runUntil(plan.cal.hoursPerShift * 3600) // one full shift
  const shiftGap = gapNow()
  sim.runUntil(days * plan.daySec)
  const perSink = Object.fromEntries(plan.sinks.map((id) => [id, sim.st[id].shipped]))
  const sent = Object.fromEntries(splits.map((s) => [s.id, { ...sim.st[s.id].sent }]))
  return { shiftGap, started: sim.started, shipped: sim.shipped, scrapped: sim.scrapped, wip: sim.wip(), perSink, sent }
}
const a = run(plan.seed), b = run(plan.seed)
const sinkSum = Object.values(a.perSink).reduce((x, y) => x + y, 0)
const gap = a.started - (sinkSum + a.scrapped + a.wip)
console.log(`${days} days: started ${a.started}, shipped ${sinkSum} (${Object.entries(a.perSink).map(([k, v]) => `${plan.byId[k].name} ${v}`).join(', ')}), scrapped ${a.scrapped}, on the line ${a.wip}`)

let worst = 0
for (const s of splits) {
  const tot = Object.values(a.sent[s.id]).reduce((x, y) => x + y, 0)
  console.log(`split at ${s.name}: ${tot} units`)
  for (const [k, share] of Object.entries(s.shares)) {
    const got = (a.sent[s.id][k] || 0) / Math.max(1, tot)
    worst = Math.max(worst, Math.abs(got - share))
    console.log(`  -> ${plan.byId[k].name.padEnd(20)} set ${(share * 100).toFixed(1)}%  got ${(got * 100).toFixed(1)}%`)
  }
}

// 4: sizing. Release at demand and see that the auto sized line keeps up.
const f = FS.forecast(plan, {}, { days, release: 'takt' })
const maxActive = Math.max(...plan.stations.map((s) => f.st[s.id].active))
const busiest = plan.stations.find((s) => f.st[s.id].active === maxActive)
console.log(`sizing: demand ${FS.fmt(plan.perDay)} ${unit}/day, made ${FS.fmt(f.perDay)} (${((f.perDay / plan.perDay) * 100).toFixed(1)}%), busiest ${busiest.name} ${(maxActive * 100).toFixed(0)}%`)
for (const s of plan.stations) console.log(`  ${s.name.padEnd(24)} ${s.servers} machine(s)  ${s.sizing}`)

// shares follow the waste mix: a season with less paper sends less to the paper line
const spec2 = JSON.parse(JSON.stringify(plan.spec))
const mixKeys = new Set(splits.flatMap((s) => Object.values(plan.spec.stations.find((d) => d.id === s.id).split).filter((v) => typeof v === 'string')))
let mixOk = mixKeys.size === 0
if (mixKeys.size) {
  const key = [...mixKeys][0]
  spec2.mix[key] = spec2.mix[key] / 2
  const p2 = FS.plan(spec2)
  const s0 = splits[0], out = Object.entries(plan.spec.stations.find((d) => d.id === s0.id).split).find(([, v]) => v === key)[0]
  const tot = Object.values(spec2.mix).reduce((x, y) => x + y, 0)
  mixOk = Math.abs(p2.byId[s0.id].shares[out] - spec2.mix[key] / tot) < 1e-9 && p2.byId[s0.id].shares[out] < s0.shares[out]
  console.log(`mix: halving ${key} moves ${plan.byId[out].name} from ${(s0.shares[out] * 100).toFixed(1)}% to ${(p2.byId[s0.id].shares[out] * 100).toFixed(1)}%`)
}
// each output is sized for its own share of the flow, not the whole stream
const sizedForShare = splits.every((s) => Object.entries(s.shares).every(([k, share]) =>
  Math.abs(plan.byId[k].rateIn - plan.byId[s.id].rateIn * plan.byId[s.id].yield * share) < 1e-12))

const checks = [
  ['split shares follow the waste mix', mixOk],
  ['sizing handles splits: each output is sized for its share of the flow', sizedForShare],
  ['after one shift: units in = units out at every output + scrapped + on the line (within 1 token)', Math.abs(a.shiftGap) <= 1],
  ['after 5 days: units in = units out at every output + scrapped + on the line (within 1 token)', Math.abs(gap) <= 1],
  ['every output share within 2 points of its set share over 5 days', worst <= 0.02],
  ['same seed gives the same result twice', JSON.stringify(a) === JSON.stringify(b)],
  ['sizing handles splits: released at demand the line makes >= 97% of demand', f.perDay >= 0.97 * plan.perDay],
  ['sizing handles splits: no station over 95% busy + down', maxActive <= 0.95],
]
let ok = true
for (const [name, pass] of checks) { console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}`); ok = ok && pass }
process.exit(ok ? 0 : 1)
