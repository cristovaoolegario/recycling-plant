// Shared by the scripts: load a spec file and the DES engine in a sandbox.
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
const here = path.dirname(fileURLToPath(import.meta.url))
export function loadSpecFile(specPath) {
  const ctx = { console }
  ctx.globalThis = ctx
  vm.createContext(ctx)
  vm.runInContext(fs.readFileSync(path.join(here, '../runtime/des.js'), 'utf8'), ctx)
  vm.runInContext(fs.readFileSync(path.join(here, '../runtime/contract.js'), 'utf8'), ctx)
  let spec = null
  ctx.FactorySkill.define = (s) => { spec = s }
  vm.runInContext(fs.readFileSync(specPath, 'utf8'), ctx, { filename: specPath })
  if (!spec) throw new Error('the spec file must call FactorySkill.define({...})')
  const plan = ctx.FactorySkill.plan(spec)
  return { FS: ctx.FactorySkill, spec, plan }
}

// Recycling Plant (task 11): load the plant spec and contract files (FactorySkill.contract) into one sandbox
export function loadContracts(specPath, contractPaths) {
  const ctx = { console }
  ctx.globalThis = ctx
  vm.createContext(ctx)
  vm.runInContext(fs.readFileSync(path.join(here, '../runtime/des.js'), 'utf8'), ctx)
  vm.runInContext(fs.readFileSync(path.join(here, '../runtime/contract.js'), 'utf8'), ctx)
  let spec = null
  ctx.FactorySkill.define = (s) => { spec = s }
  vm.runInContext(fs.readFileSync(specPath, 'utf8'), ctx, { filename: specPath })
  for (const c of contractPaths) vm.runInContext(fs.readFileSync(c, 'utf8'), ctx, { filename: c })
  return { FS: ctx.FactorySkill, spec, contracts: ctx.FactorySkill.contracts }
}

/**
 * Recycling Plant (task 11): play one contract headless. Warms the line up 3 h (as the page does), starts the shift,
 * applies a simple strategy (buy one more machine at each station in `buy`, set the intake) and runs to the end.
 */
export function runContract(FS, spec, c, { seed, buy = [], intake = null } = {}) {
  const plan = FS.plan(FS.withContract(spec, c))
  const sim = new FS.Sim(plan, { seed: seed != null ? seed : plan.seed })
  sim.runUntil(3 * 3600)
  FS.startContract(sim, c)
  for (const id of buy) sim.setServers(id, sim.st[id].servers.filter((x) => !x.retire).length + Math.max(1, plan.byId[id].perMachine || 1))
  if (intake) sim.setIntake(intake)
  sim.runUntil(sim.shift.end)
  return FS.shiftResult(plan, sim, c)
}
