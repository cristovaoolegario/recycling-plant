#!/usr/bin/env node
// node scripts/purity-check.mjs [spec.js]
// Task 09 checks, headless: each sorter (a station with `sort`) is fed at 100%, 120% and 150% of its rated load.
//  - at rated load the purity of what it pulls out is in its typical band (90 to 95%)
//  - at 120% purity is lower than at 100%
//  - at 150% held for an hour at least one jam happens
//  - more film in the input makes the screen that film wraps fail more often
// Every other station gets extra machines (as a player would add) so the sorter really sees that load.
// Exit code 1 if any check fails.
import path from 'node:path'
import { loadSpecFile } from './lib.mjs'

const file = process.argv[2] || 'game/recycling-plant.js'
const { FS, plan, spec } = loadSpecFile(path.resolve(file))
const sorters = plan.stations.filter((s) => s.sort)
if (!sorters.length) { console.error(`${file} has no sorter`); process.exit(2) }
const pct = (v) => (v * 100).toFixed(1) + '%'

// run the plant with intake set so that sorter `s` sees `f` x its rated load. Every other station gets three times
// its machines (as a player could add), so nothing before it starves it and nothing after it blocks it.
const run = (s, f, hours, seed = plan.seed) => {
  const p = Object.assign({}, plan, { stations: plan.stations.map((d) => d.id === s.id ? d : Object.assign({}, d, { servers: d.servers * 3 })) })
  const ratedUnits = s.sort.rated / plan.perToken
  const intake = (f * ratedUnits / s.frac) * plan.perToken // kg per hour off the tipping floor
  const sim = new FS.Sim(p, { seed, intake })
  sim.runUntil(3600) // fill the line
  const st = sim.st[s.id], w0 = st.wrongIn, n0 = st.sortedIn, j0 = st.jams, t0 = sim.t
  let loadSum = 0, k = 0
  while (sim.t < t0 + hours * 3600) { sim.runUntil(sim.t + 300); loadSum += sim.load(s.id) / sim.rated(s.id); k++ }
  return { purity: 1 - (st.wrongIn - w0) / Math.max(1, st.sortedIn - n0), jams: st.jams - j0, load: loadSum / k, intake }
}

let ok = true
const check = (name, pass) => { console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}`); ok = ok && pass }
for (const s of sorters) {
  const r100 = run(s, 1.0, 120), r120 = run(s, 1.2, 120), r150 = run(s, 1.5, 3)
  console.log(`${s.name}: rated ${FS.fmt(s.sort.rated / 1000)} t/h, purity ${pct(s.sort.purity)} at rated`)
  for (const [n, r] of [['100%', r100], ['120%', r120], ['150%', r150]]) console.log(`  at ${n}: intake ${FS.fmt(r.intake / 1000)} t/h, measured load ${pct(r.load)}, purity ${pct(r.purity)}, jams ${r.jams}`)
  check(`${s.name}: purity at rated load in the 90 to 95% band`, r100.purity >= 0.9 && r100.purity <= 0.95)
  check(`${s.name}: purity at 120% is lower than at 100%`, r120.purity < r100.purity)
  check(`${s.name}: at 150% held for three hours, at least one jam`, r150.jams >= 1)
  check(`${s.name}: no jam at rated load`, r100.jams === 0)
}
// film wrap: the screen with `wrap` fails more often when there is more film in the input
const wrapped = plan.stations.filter((s) => s.wrap)
for (const s of wrapped) {
  const fails = (film) => { const sim = new FS.Sim(plan, { seed: plan.seed, film }); sim.runUntil(5 * plan.daySec); return sim.st[s.id].failures }
  const lo = fails(spec.film / 2), mid = fails(spec.film), hi = fails(spec.film * 2)
  console.log(`${s.name}: failures in 5 days with film ${pct(spec.film / 2)} ${lo}, ${pct(spec.film)} ${mid}, ${pct(spec.film * 2)} ${hi}`)
  check(`${s.name}: more film, more wrap failures`, lo < mid && mid < hi)
}
// same seed, same numbers
const a = run(sorters[0], 1.2, 2), b = run(sorters[0], 1.2, 2)
check('same seed gives the same result twice', JSON.stringify(a) === JSON.stringify(b))
process.exit(ok ? 0 : 1)
