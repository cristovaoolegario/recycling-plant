/*
 * Recycling Plant (task 11): contracts. A contract is a data file that calls FactorySkill.contract({...}); the same
 * file runs in the page and in scripts/contract.mjs. It changes the plant for one shift and says how to win.
 *
 *   id, title, brief            name and the text of the brief screen
 *   order                        position in the campaign (lowest first)
 *   hours, realMinutes           shift length in production hours, and how long it takes at 1x (default 8 and 10)
 *   mix, film                    the waste mix and film share of this contract's trucks
 *   trucks, pile                 truck schedule [{ from, to (hours), every (minutes), tonnes }] and tonnes on the floor
 *   intake                       the infeed setting the shift starts with (kg per hour)
 *   targets                      tonnes to bale per stream id, counting only bales at or above `purity`
 *   purity                       the buyer's minimum purity
 *   startCash, budget            cash at the start, and how much of it the player may spend (end cash >= start - budget)
 */
;(function (root) {
  const FS = (root.FactorySkill = root.FactorySkill || {})
  FS.contracts = FS.contracts || []
  FS.contract = function contract(c) {
    if (!c || !c.id) throw new Error('a contract needs an id')
    for (const k of ['targets', 'purity']) if (c[k] == null) throw new Error(`contract ${c.id}: missing ${k}`)
    FS.contracts = FS.contracts.filter((x) => x.id !== c.id).concat([c]).sort((a, b) => (a.order || 0) - (b.order || 0))
    return c
  }
  /** the plant spec as this contract runs it (waste mix, film, intake, start cash) */
  FS.withContract = function withContract(spec, c) {
    const s = Object.assign({}, spec)
    if (c.mix) s.mix = Object.assign({}, c.mix)
    if (c.film != null) s.film = c.film
    if (c.intake) s.intake = Object.assign({}, spec.intake, { perHour: c.intake })
    if (spec.economy) s.economy = Object.assign({}, spec.economy, c.startCash != null ? { startCash: c.startCash } : {})
    return s
  }
  /** production seconds per real second at 1x, so a shift lasts `realMinutes` */
  FS.shiftSpeed = (c) => ((c.hours || 8) * 3600) / ((c.realMinutes || 10) * 60)
  /** start the contract's shift on a running sim */
  FS.startContract = function startContract(sim, c) {
    sim.startShift({ hours: c.hours || 8, startCash: c.startCash, minPurity: c.purity, trucks: c.trucks, pile: c.pile })
  }
  /** win or lose, with the reasons, from the sim at (or after) the end of the shift */
  FS.shiftResult = function shiftResult(plan, sim, c) {
    const xs = FS.streams(plan, sim)
    const m = sim.money()
    const reasons = []
    const streams = []
    for (const [id, target] of Object.entries(c.targets)) {
      const x = xs.find((y) => y.id === id)
      if (!x) throw new Error(`contract ${c.id}: no stream ${id}`)
      const got = x.okTonnes
      const met = got >= target - 1e-9
      streams.push({ id, name: x.name, tonnes: got, target, met })
      reasons.push(`${met ? 'met' : 'missed'}: ${x.name} ${FS.fmt(got)} t of ${FS.fmt(target)} t at ${Math.round(c.purity * 100)}% purity or better`)
    }
    const limit = m.start - (c.budget || 0)
    const inBudget = m.cash >= limit - 1e-9
    reasons.push(`${inBudget ? 'met' : 'missed'}: cash €${FS.fmt(m.cash)}, must stay at or above €${FS.fmt(limit)} (budget €${FS.fmt(c.budget || 0)})`)
    const win = streams.every((x) => x.met) && inBudget
    return { id: c.id, title: c.title, win, reasons, streams, cash: { start: m.start, end: m.cash, limit, inBudget }, money: m, done: sim.shift ? sim.t >= sim.shift.end - 1e-6 : false }
  }
})(typeof globalThis !== 'undefined' ? globalThis : window)
