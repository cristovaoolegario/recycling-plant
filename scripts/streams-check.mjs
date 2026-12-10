#!/usr/bin/env node
// node scripts/streams-check.mjs [spec.js]
// Task 08 checks, headless: the game line sorts into its streams through split stations.
//  - prints tonnes per stream over 5 production days
//  - the streams together match the input minus what is still on the line (within one token)
//  - every stream has its own last station, and each last station has its own bale colour
//  - each stream's share is close to what the waste mix and the line's rejects predict
// Exit code 1 if any check fails.
import path from 'node:path'
import { loadSpecFile } from './lib.mjs'

const file = process.argv[2] || 'game/recycling-plant.js'
const { FS, plan, spec } = loadSpecFile(path.resolve(file))
const days = 5
const sim = new FS.Sim(plan, { seed: plan.seed, snapEvery: 600 })
sim.runUntil(days * plan.daySec)
const xs = FS.streams(plan, sim)
const tot = xs.reduce((a, x) => a + x.kg, 0)
const inKg = sim.started * plan.perToken, wipKg = sim.wip() * plan.perToken
console.log(`${days} production days at ${FS.fmt(plan.intake / 1000)} t/h intake: in ${FS.fmt(inKg / 1000)} t, still on the line ${FS.fmt(wipKg / 1000)} t`)
// expected share of each stream from the plan's flow fractions (splits by mix, yields as rejects)
const expect = {}
for (const x of spec.streams) {
  const s = plan.byId[x.sink]
  expect[x.id] = s.frac * s.yield + (x.rejects ? plan.stations.reduce((a, d) => a + d.frac * (1 - d.yield), 0) : 0)
}
let worst = 0
for (const x of xs) {
  const share = x.kg / tot
  worst = Math.max(worst, Math.abs(share - expect[x.id]))
  console.log(`  ${x.name.padEnd(20)} ${FS.fmt(x.kg / 1000).padStart(7)} t  ${(share * 100).toFixed(1).padStart(5)} %  (expected ${(expect[x.id] * 100).toFixed(1)} %)`)
}
console.log(`  ${'together'.padEnd(20)} ${FS.fmt(tot / 1000).padStart(7)} t  = in - on the line ${FS.fmt((inKg - wipKg) / 1000)} t`)
const sinks = spec.streams.map((x) => x.sink)
const colours = sinks.map((id) => (spec.stages[plan.byId[id].stage] || {}).color)
const checks = [
  ['the line uses split stations', plan.hasSplit && plan.stations.filter((s) => s.split).length >= 1],
  ['four streams, each with its own last station', spec.streams.length === 4 && new Set(sinks).size === 4 && sinks.every((id) => plan.sinks.includes(id)) && plan.sinks.length === 4],
  ['each stream has its own bale colour', colours.every(Boolean) && new Set(colours).size === 4],
  ['streams together match the input minus what is on the line (within one token)', Math.abs(tot - (inKg - wipKg)) <= plan.perToken],
  ['each stream share within 2 points of what the mix predicts', worst <= 0.02],
]
let ok = true
for (const [name, pass] of checks) { console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}`); ok = ok && pass }
process.exit(ok ? 0 : 1)
