#!/usr/bin/env node
// node scripts/contract.mjs [contract.js ...] [--seed 7] [--buy station[,station]] [--intake kg/h] [--json]
// Runs each contract headless on the game plant (game/recycling-plant.js): warms the line up, starts the shift,
// optionally plays a simple strategy (buy one more machine at each named station and set the intake at the start),
// runs the shift to its end and prints win or lose with the reasons. With no files it runs every contract in
// game/contracts. Exit code 1 if a contract does not load; win or lose does not change the exit code.
import fs from 'node:fs'
import path from 'node:path'
import { loadContracts, runContract } from './lib.mjs'

const args = process.argv.slice(2)
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d }
const files = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--') && args[i - 1] !== '--json'))
const dir = 'game/contracts'
const paths = files.length ? files : fs.readdirSync(dir).filter((f) => f.endsWith('.js')).sort().map((f) => path.join(dir, f))
const { FS, spec, contracts } = loadContracts(path.resolve('game/recycling-plant.js'), paths.map((p) => path.resolve(p)))
const seed = opt('--seed') != null ? Number(opt('--seed')) : undefined
const buy = opt('--buy') ? opt('--buy').split(',') : []
const intake = opt('--intake') ? Number(opt('--intake')) : null

const out = []
for (const c of contracts) {
  const r = runContract(FS, spec, c, { seed, buy, intake })
  out.push(r)
  if (args.includes('--json')) continue
  console.log(`${c.title} (${c.id})${buy.length ? `, bought ${buy.join(', ')}` : ''}${intake ? `, intake ${FS.fmt(intake / 1000)} t/h` : ''}: ${r.win ? 'WIN' : 'LOSE'}`)
  for (const line of r.reasons) console.log('  ' + line)
}
if (args.includes('--json')) console.log(JSON.stringify(out, null, 2))
