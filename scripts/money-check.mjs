#!/usr/bin/env node
// node scripts/money-check.mjs [spec.js]
// Task 10 checks, headless, over one shift starting from zero cash:
//  - a load of pure contamination (everything goes to residue) ends with negative cash
//  - the balanced line at its rated intake ends with positive cash
//  - cash equals the start plus every income line minus every cost line, and each line matches its own count
//  - bales below 90% purity are rejected (landfill), 90 to 95% pay 70%, 95% or better pay full price
//  - buying a machine costs its price
// Exit code 1 if any check fails.
import path from 'node:path'
import { loadSpecFile } from './lib.mjs'

const file = process.argv[2] || 'game/recycling-plant.js'
const { FS, spec } = loadSpecFile(path.resolve(file))
const shift = spec.calendar.hoursPerShift * 3600
const eur = (v) => (v < 0 ? '-€' : '€') + FS.fmt(Math.abs(v))
const clone = (x) => JSON.parse(JSON.stringify(x))
const make = (edit) => { const s = clone(spec); s.economy.startCash = 0; if (edit) edit(s); return FS.plan(s) }
const shiftRun = (plan, during) => { const sim = new FS.Sim(plan, { seed: plan.seed }); if (during) during(sim); sim.runUntil(shift); return { sim, m: sim.money() } }
const show = (name, m) => console.log(`${name}: cash ${eur(m.cash)} = gate ${eur(m.gate)} + bales ${eur(m.sales)} - landfill ${eur(m.landfill)} - wages ${eur(m.wages)} - running ${eur(m.running)} - machines ${eur(m.purchases)}  (bales full ${m.bales.full}, 70% ${m.bales.downgraded}, rejected ${m.bales.rejected})`)

let ok = true
const check = (name, pass) => { console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}`); ok = ok && pass }
const near = (a, b) => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(a), Math.abs(b))

// 1. everything to residue: the same plant (same machines) fed nothing but contamination
const plant0 = make()
const dump = shiftRun(make((s) => { for (const k in s.mix) s.mix[k] = k === 'contamination' ? 1 : 0; for (const d of s.stations) d.servers = plant0.byId[d.id].servers }))
show('pure contamination', dump.m)
check('a run that sends everything to residue ends with negative cash', dump.m.cash < 0 && dump.m.sales === 0)

// 2. the balanced line
const base = make()
const good = shiftRun(base)
show('balanced line', good.m)
check('the balanced line at rated intake ends with positive cash', good.m.cash > 0)

// 3. ledger adds up, line by line
const lines = (r, bought) => {
  const { sim, m } = r, e = spec.economy, t = (n) => (n * base.perToken) / 1000
  const sinks = base.sinks
  const residueT = sinks.filter((id) => e.prices[id] == null).reduce((a, id) => a + t(sim.st[id].shipped), 0)
  const rejectedT = m.bales.rejectedTonnes
  // machine hours: every machine for the whole shift, less the hours before a machine was bought
  let hours = sim.t / 3600, run = 0, wages = 0
  for (const s of sim.list) {
    const n = sim.machines(s), early = bought && bought.id === s.id ? bought.at / 3600 : 0
    run += (hours * n - early) * (s.def.run || 0)
    wages += (hours * n - early) * sim.crew(s) * e.wage
  }
  return [
    ['cash = start + income - costs', near(m.cash, m.start + m.gate + m.sales - m.landfill - m.wages - m.running - m.purchases)],
    ['bale sales = sum of sales by stream', near(m.sales, Object.values(m.salesBy).reduce((a, b) => a + b, 0))],
    ['gate fee = tonnes received x fee', near(m.gate, t(sim.started) * e.gateFee)],
    ['wages and running costs = machine hours x rates', near(m.wages, wages) && near(m.running, run)],
    ['landfill = (residue + picked out + rejected bales) x fee', near(m.landfill, (residueT + t(sim.scrapped) + rejectedT) * e.landfill)],
  ]
}
for (const [name, pass] of lines(good)) check(`ledger: ${name}`, pass)

// 4. purity grades: run the same line with every sorter's purity set high, normal and low
const gradedRun = (purity) => shiftRun(make((s) => { for (const d of s.stations) if (d.sort) d.sort.purity = purity }))
const graded = (purity) => gradedRun(purity).m
const hi = graded(0.97), mid = graded(0.92), lo = graded(0.85)
show('sorters at 97%', hi); show('sorters at 92%', mid); show('sorters at 85%', lo)
check('bales at 95% purity or better are sold at full price', hi.bales.full > 0 && hi.bales.downgraded === 0 && hi.bales.rejected === 0)
check('bales at 90 to 95% are sold at 70%', mid.bales.downgraded > 0 && mid.bales.full === 0 && mid.bales.rejected === 0)
check('bales below 90% are rejected and pay landfill', lo.bales.rejected > 0 && lo.sales === 0 && lo.landfill > mid.landfill)
for (const [name, pass] of lines(gradedRun(0.85))) check(`ledger with rejected bales: ${name}`, pass)

// 5. buying a machine
const buyer = shiftRun(base, (sim) => { sim.runUntil(3600); sim.setServers('opt', sim.st.opt.servers.length + 1) })
const price = base.byId.opt.buy
console.log(`bought one ${base.byId.opt.name} after an hour: machines ${eur(buyer.m.purchases)}`)
check('buying a machine costs its price', near(buyer.m.purchases, price))
for (const [name, pass] of lines(buyer, { id: 'opt', at: 3600 })) check(`ledger after a purchase: ${name}`, pass)

// 6. same seed, same money
check('same seed gives the same money twice', JSON.stringify(shiftRun(base).m) === JSON.stringify(good.m))
process.exit(ok ? 0 : 1)
