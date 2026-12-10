#!/usr/bin/env node
// Task 06 check: every number row in docs/research/plant-numbers.md cites a source [n] or is marked typical,
// every cited source exists, the JSON parses, and the waste mix adds up to 100%.
import fs from 'node:fs'
const md = fs.readFileSync('docs/research/plant-numbers.md', 'utf8')
const data = JSON.parse(fs.readFileSync('docs/research/plant-numbers.json', 'utf8'))
const sources = new Set([...md.matchAll(/^(\d+)\. .*https?:\/\//gm)].map((m) => m[1]))
const rows = md.split('\n').filter((l) => l.startsWith('|') && !/^\|\s*-/.test(l) && /\d/.test(l) && !/^\| (Value|Stream|Material) /.test(l))
const fails = []
for (const r of rows) {
  const cites = [...r.matchAll(/\[(\d+)\]/g)].map((m) => m[1])
  const ok = cites.length > 0 || /typical|midpoints|factory-skill default|check only/i.test(r)
  if (!ok) fails.push('no source or typical: ' + r.slice(0, 90))
  for (const c of cites) if (!sources.has(c)) fails.push(`source [${c}] not listed: ` + r.slice(0, 60))
}
const mix = Object.entries(data.mix).filter(([k]) => k !== 'seasonalSwing').reduce((a, [, v]) => a + v, 0)
if (Math.abs(mix - 1) > 1e-9) fails.push('waste mix adds up to ' + mix)
console.log(`${rows.length} number rows, ${sources.size} sources, mix ${(mix * 100).toFixed(0)}%`)
for (const f of fails) console.log('FAIL ' + f)
console.log(fails.length ? `${fails.length} failure(s)` : 'research sheet ok')
process.exit(fails.length ? 1 : 0)
