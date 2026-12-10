#!/usr/bin/env node
// node scripts/contracts-check.mjs
// Task 11 checks for contracts, headless:
//  1. every contract in game/contracts loads, runs a shift and prints WIN or LOSE with a reason per goal
//  2. every contract can be won by at least one simple strategy (so none is a dead end)
//  3. one shift lasts about 10 real minutes at 1x (shift hours at FS.shiftSpeed)
//  4. a broken contract is refused with a clear message
//  5. a NEW contract file, dropped into a copy of game/contracts, is played by the runner and inlined by the build
//     with no change to the engine (runtime/, scripts/)
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { loadContracts, runContract } from './lib.mjs'

let fails = 0
const ok = (cond, msg) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${msg}`); if (!cond) fails++ }
const specPath = path.resolve('game/recycling-plant.js')
const dir = path.resolve('game/contracts')
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js')).sort().map((f) => path.join(dir, f))
const { FS, spec, contracts } = loadContracts(specPath, files)

// 1. each contract plays and explains the result
ok(contracts.length === files.length && contracts.length >= 2, `${contracts.length} contracts loaded from ${files.length} files`)
for (const c of contracts) {
  const r = runContract(FS, spec, c)
  const goals = Object.keys(c.targets).length + 1
  ok(r.done && r.reasons.length === goals && r.reasons.every((x) => /^(met|missed): /.test(x)), `${c.id}: ${r.win ? 'WIN' : 'LOSE'} with ${r.reasons.length} reasons (${r.reasons.filter((x) => x.startsWith('missed')).join('; ') || 'all goals met'})`)
}

// 2. every contract can be won: try the do-nothing run, then lower intakes and one extra machine where the line is short
const strategies = [{}, { intake: 8000 }, { intake: 7500 }, { buy: ['opt'] }, { buy: ['pre'] }]
for (const c of contracts) {
  const won = strategies.find((st) => runContract(FS, spec, c, { seed: 7, ...st }).win)
  ok(!!won, `${c.id}: winnable on seed 7${won ? ` with ${JSON.stringify(won)}` : ''}`)
}

// 3. shift length in real time at 1x
for (const c of contracts) {
  const realMin = ((c.hours || 8) * 3600) / FS.shiftSpeed(c) / 60
  ok(realMin >= 9 && realMin <= 11, `${c.id}: ${c.hours || 8} h shift at 1x (${FS.fmt(FS.shiftSpeed(c))} production s per real s) lasts ${FS.fmt(realMin)} min`)
}

// 4. a contract without targets is refused
let msg = ''
try { FS.contract({ id: 'broken', purity: 0.9 }) } catch (e) { msg = e.message }
ok(/missing targets/.test(msg), `a contract without targets is refused: "${msg}"`)

// 5. a new contract file needs no engine change
const engine = ['runtime', 'scripts'].flatMap((d) => fs.readdirSync(d).map((f) => path.join(d, f))).map((f) => [f, fs.readFileSync(f, 'utf8')])
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rp-contract-'))
fs.cpSync('game', path.join(tmp, 'game'), { recursive: true })
const extra = path.join(tmp, 'game/contracts/99-test-night.js')
fs.writeFileSync(extra, `FactorySkill.contract({ id: 'test-night', order: 99, title: 'Test night', brief: 'A test contract.', hours: 8, realMinutes: 10,
  trucks: [{ from: 0, to: 6, every: 30, tonnes: 4 }], pile: 5, intake: 7000, targets: { paper: 10, metals: 1 }, purity: 0.9, startCash: 250000, budget: 20000 })\n`)
const out = execFileSync(process.execPath, [path.resolve('scripts/contract.mjs'), extra], { cwd: tmp, encoding: 'utf8' })
ok(/^Test night \(test-night\): (WIN|LOSE)/m.test(out) && /met: Paper and card/.test(out), `new contract file runs headless: ${out.split('\n')[0]}`)
const html = path.join(tmp, 'index.html')
execFileSync(process.execPath, [path.resolve('scripts/build.mjs'), path.join(tmp, 'game/recycling-plant.js'), html], { encoding: 'utf8' })
const page = fs.readFileSync(html, 'utf8')
ok(page.includes("id: 'test-night'") && page.includes("id: 'first-shift'"), 'the build inlines the new contract file next to the others')
ok(engine.every(([f, src]) => fs.readFileSync(f, 'utf8') === src), 'no engine file changed (runtime/, scripts/)')
fs.rmSync(tmp, { recursive: true, force: true })

console.log(fails ? `${fails} FAIL` : 'contracts ok')
process.exit(fails ? 1 : 0)
