/*
 * Factory Skill: discrete event simulation engine.
 *
 * Pure, deterministic (seeded) and renderer free. It runs in the browser and
 * in Node (scripts/check.mjs). Everything the HUD shows comes from here:
 * throughput, takt, utilization, WIP, lead time and the bottleneck.
 *
 * Model
 *   A factory is a tree of stations that flows into one sink (the last
 *   station). A station has `servers` identical machines that each process
 *   `batch` tokens per cycle. The cycle time is lognormal around `ct` with a
 *   coefficient of variation `cv`. Every edge into a station is a finite FIFO
 *   buffer of `buffer` tokens. A finished machine that cannot hand its output
 *   to a full buffer is BLOCKED (blocking after service). A station with
 *   several predecessors is an assembly join: it needs `batch` tokens from
 *   every input to start.
 *   Breakdowns are operation dependent: each machine fails after an
 *   exponential amount of BUSY time (mean `mtbf`) and is repaired after an
 *   exponential time (mean `mttr`); the interrupted cycle resumes.
 *   Units can be scrapped at a station with probability 1 - `yield`.
 *   The clock is production time: shifts * hoursPerShift per day, mapped back
 *   to a wall clock for display.
 *
 * Release
 *   'capacity': raw material is always there, the line runs as fast as its
 *               constraint allows (find the capacity and the bottleneck).
 *   'takt':     raw material is released at the demand rate.
 *
 * Bottleneck
 *   The station with the highest active fraction (busy + down, per machine)
 *   over a sliding window. In capacity mode that is the constraint; machines
 *   upstream of it block and machines downstream starve.
 */
;(function (root) {
  'use strict'
  const FS = (root.FactorySkill = root.FactorySkill || {})

  /* ------------------------------------------------------------ random */
  function mulberry32(seed) {
    let a = seed >>> 0
    return function () {
      a = (a + 0x6d2b79f5) >>> 0
      let t = a
      t = Math.imul(t ^ (t >>> 15), t | 1)
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  }
  function normal(r) {
    let u = 0, v = 0
    while (u === 0) u = r()
    while (v === 0) v = r()
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
  }
  function lognormal(r, mean, cv) {
    if (!(cv > 0)) return mean
    const s2 = Math.log(1 + cv * cv)
    return Math.exp(Math.log(mean) - s2 / 2 + Math.sqrt(s2) * normal(r))
  }
  function expo(r, mean) { return -Math.log(1 - r()) * mean }

  /* -------------------------------------------------------------- heap */
  class Heap {
    constructor() { this.a = [] }
    get size() { return this.a.length }
    peek() { return this.a[0] }
    push(e) {
      const a = this.a
      a.push(e)
      let i = a.length - 1
      while (i > 0) {
        const p = (i - 1) >> 1
        if (less(a[p], a[i])) break
        ;[a[p], a[i]] = [a[i], a[p]]
        i = p
      }
    }
    pop() {
      const a = this.a, top = a[0], last = a.pop()
      if (a.length) {
        a[0] = last
        let i = 0
        for (;;) {
          const l = 2 * i + 1, r = l + 1
          let m = i
          if (l < a.length && less(a[l], a[m])) m = l
          if (r < a.length && less(a[r], a[m])) m = r
          if (m === i) break
          ;[a[m], a[i]] = [a[i], a[m]]
          i = m
        }
      }
      return top
    }
  }
  const less = (x, y) => x.t < y.t || (x.t === y.t && x.seq < y.seq)

  /* -------------------------------------------------------------- plan */
  const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d)

  /**
   * Normalise a spec and size every station from demand:
   *   machines = CEIL(rate_in * ct / (batch * A * targetUtil))
   * where rate_in is the token rate the station must START (demand divided by
   * the yield of this and every downstream station) and A = MTBF/(MTBF+MTTR).
   */
  FS.plan = function plan(spec) {
    const cal = Object.assign({ shifts: 2, hoursPerShift: 8, startHour: 6 }, spec.calendar || {})
    const daySec = cal.shifts * cal.hoursPerShift * 3600
    const perToken = num(spec.product && spec.product.perToken, 1)
    const d = spec.demand || {}
    const perDay = d.perDay != null ? d.perDay : d.perHour != null ? d.perHour * daySec / 3600 : d.perWeek != null ? d.perWeek / 5 : 1000
    const targetUtil = num(spec.sizing && spec.sizing.targetUtil, 0.85)
    const tokRate = perDay / perToken / daySec // tokens per production second
    const byId = {}
    const stations = spec.stations.map((s, i) => {
      const st = Object.assign({ cv: 0.1, batch: 1, buffer: 6, yield: 1, after: null, servers: 'auto' }, s)
      st.index = i
      // a station that names raw `input` starts a branch; otherwise it follows the previous station
      if (!st.after) st.after = i === 0 || s.input ? [] : [spec.stations[i - 1].id]
      if (!Array.isArray(st.after)) st.after = [st.after]
      st.mtbf = num(st.mtbf, 0)
      st.mttr = num(st.mttr, 0)
      st.A = st.mtbf > 0 && st.mttr > 0 ? st.mtbf / (st.mtbf + st.mttr) : 1
      byId[st.id] = st
      return st
    })
    for (const st of stations) {
      for (const p of st.after) if (!byId[p]) throw new Error(`station ${st.id}: unknown predecessor ${p}`)
      st.succ = null
    }
    // Recycling Plant (task 07): a station with `split: { nextId: share | 'mixKey' | ['mixKey', ...], ... }` sends each finished
    // unit to one of several next stations, by share. Shares may name keys of spec.mix. Each branch runs to its
    // own last station (sink); without any split the model is the original tree into one sink.
    for (const st of stations) {
      st.succs = []
      if (st.split) {
        const sh = {}
        for (const [k, v] of Object.entries(st.split)) {
          // a share is a number, a key of spec.mix, or a list of mix keys that are added up
          const mixOf = (k) => num(spec.mix && spec.mix[k], NaN)
          const val = Array.isArray(v) ? v.reduce((a, k) => a + mixOf(k), 0) : typeof v === 'string' ? mixOf(v) : num(v, NaN)
          if (!(val >= 0)) throw new Error(`station ${st.id}: split share for ${k} is not a number (${v})`)
          sh[k] = val
        }
        const tot = Object.values(sh).reduce((a, b) => a + b, 0)
        if (!(tot > 0)) throw new Error(`station ${st.id}: split shares add up to 0`)
        for (const k in sh) sh[k] /= tot
        st.shares = sh
      }
    }
    for (const st of stations) for (const p of st.after) {
      const P = byId[p]
      if (P.split) {
        if (!(st.id in P.shares)) throw new Error(`station ${st.id} follows split ${p} but is not one of its outputs`)
        P.succs.push(st.id)
        continue
      }
      if (P.succ) throw new Error(`station ${p} feeds two stations; give it a split to send units to several`)
      P.succ = st.id
      P.succs.push(st.id)
    }
    for (const st of stations) if (st.split) {
      const missing = Object.keys(st.shares).filter((k) => !st.succs.includes(k))
      if (missing.length) throw new Error(`station ${st.id}: split output ${missing.join(', ')} has no station after it`)
    }
    const hasSplit = stations.some((s) => s.split)
    const sinks = stations.filter((s) => !s.succs.length)
    if (!hasSplit && sinks.length !== 1) throw new Error(`need exactly one last station, found ${sinks.map((s) => s.id).join(', ')}`)
    const sink = sinks[0]
    // flow fraction: share of released units that start each station (splits divide the flow by share)
    const frac = {}
    const fr = (st) => frac[st.id] != null ? frac[st.id] : (frac[st.id] = st.after.length ? Math.max(...st.after.map((p) => fr(byId[p]) * byId[p].yield * (byId[p].split ? byId[p].shares[st.id] : 1))) : 1)
    stations.forEach(fr)
    const outFrac = sinks.reduce((a, k) => a + frac[k.id] * k.yield, 0)
    // yield chain: rate a station must start = demand / product of yields from it to the sink
    for (const st of stations) {
      let y = 1, c = st
      while (c) { y *= c.yield; c = c.succ ? byId[c.succ] : null }
      st.frac = frac[st.id]
      st.rateIn = hasSplit ? (tokRate * frac[st.id]) / outFrac : tokRate / y
      st.need = st.rateIn * st.ct / st.batch / st.A // machines at 100 %
      st.autoServers = Math.max(1, Math.ceil(st.need / targetUtil - 1e-9))
      // a continuous machine (tunnel oven, spiral, formation rack) holds perMachine units: whole machines only
      const pm = Math.max(1, st.perMachine || 1)
      const slotsNeeded = st.autoServers
      if (pm > 1) st.autoServers = Math.ceil(st.autoServers / pm) * pm
      st.servers = st.servers === 'auto' || st.servers == null ? st.autoServers : Math.max(1, Math.round(st.servers))
      st.sizing = `CEIL(${fmt(st.rateIn * daySec * perToken)} ${spec.product && spec.product.unit || 'units'}/day x ${fmt(st.ct)} s / (${fmt(daySec)} s x ${st.batch > 1 ? st.batch + ' per batch x ' : ''}${st.A < 1 ? st.A.toFixed(2) + ' avail x ' : ''}${targetUtil}${perToken > 1 ? ' x ' + perToken + ' per token' : ''})) = ${pm > 1 ? `${slotsNeeded} places = ${st.autoServers / pm} machines of ${pm}` : st.autoServers}`
    }
    // depth from sources, for layout
    const depth = {}
    const dep = (st) => depth[st.id] != null ? depth[st.id] : (depth[st.id] = st.after.length ? 1 + Math.max(...st.after.map((p) => dep(byId[p]))) : 0)
    stations.forEach(dep)
    for (const st of stations) st.depth = depth[st.id]
    // longest raw processing path (seconds): how long an empty line takes to fill
    const path = {}
    const pt = (st) => path[st.id] != null ? path[st.id] : (path[st.id] = st.ct + (st.after.length ? Math.max(...st.after.map((p) => pt(byId[p]))) : 0))
    const pathCT = Math.max(...stations.map(pt))
    return {
      spec, stations, byId, sink: sink.id, sinks: sinks.map((s) => s.id), hasSplit, outFrac, pathCT, daySec, perDay, perToken, tokRate, targetUtil, cal,
      taktToken: hasSplit ? outFrac / tokRate : 1 / tokRate, // production seconds per released token
      takt: daySec / perDay, // production seconds per unit
      release: spec.release || (spec.intake ? 'takt' : 'capacity'),
      // Recycling Plant: intake rate (units per production hour) set by the player; drives release in takt mode
      intake: spec.intake && spec.intake.perHour ? spec.intake.perHour : null,
      seed: num(spec.seed, 7),
    }
  }

  function fmt(v) {
    if (Math.abs(v) >= 1000) return Math.round(v).toLocaleString('en-US')
    if (Math.abs(v) >= 100) return String(Math.round(v))
    if (Math.abs(v) >= 10) return v.toFixed(1).replace(/\.0$/, '')
    return v.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')
  }
  FS.fmt = fmt

  /* --------------------------------------------------------------- sim */
  const STATES = ['busy', 'blocked', 'idle', 'down']

  class Sim {
    constructor(plan, opts = {}) {
      this.plan = plan
      this.r = mulberry32(opts.seed != null ? opts.seed : plan.seed)
      this.t = 0
      this.seq = 0
      this.q = new Heap()
      this.jobSeq = 0
      this.shipped = 0
      this.scrapped = 0
      this.started = 0
      this.release = opts.release || plan.release
      this.windowSec = opts.windowSec || 4 * 3600
      this.snapEvery = opts.snapEvery || 300
      this.snaps = []
      this.leadEw = 0
      this.leadN = 0
      this.pending = new Set()
      this.st = {}
      this.list = plan.stations.map((d) => {
        const s = {
          def: d, id: d.id, ct: d.ct, cv: d.cv, batch: d.batch, cap: d.buffer, yield: d.yield,
          mtbf: d.mtbf, mttr: d.mttr, succ: d.succ, after: d.after.slice(),
          split: d.split ? Object.entries(d.shares) : null, sent: {}, shipped: 0,
          // Recycling Plant (task 09): sorters have a rated load; purity falls above it and a long overload jams them
          sort: d.sort ? Object.assign({ purity: 0.92, drop: 0.2, over: 1.3, full: 1.5, after: 3600, clear: 20 * 60, pull: [] }, d.sort) : null,
          meter: 0, meterT: null, jams: 0, wrongIn: 0, sortedIn: 0,
          wrong: 0, purEw: null, // at last stations: wrong items received, rolling purity
          inputs: {}, servers: [], failures: 0, done: 0, scrap: 0,
          acc: { busy: 0, blocked: 0, idle: 0, down: 0 }, // closed totals of removed servers
        }
        if (d.after.length) for (const p of d.after) s.inputs[p] = []
        else s.inputs.$src = []
        this.st[d.id] = s
        for (let i = 0; i < d.servers; i++) this._addServer(s)
        return s
      })
      this.sink = this.st[plan.sink]
      // Recycling Plant (task 09): share of plastic film in the input; screens that film wraps fail more often with more film
      this.film = opts.film != null ? opts.film : plan.spec.film != null ? plan.spec.film : 0
      // Recycling Plant (task 10): money. spec.economy gives the gate fee, landfill fee, wage, bale prices by last
      // station and the purity grades; stations give `buy` (€ per machine), `run` (€ per machine hour) and `crew`.
      this.eco = plan.spec.economy || null
      this.cash0 = this.eco ? this.eco.startCash || 0 : 0
      this.ledger = { gate: 0, sales: 0, salesBy: {}, landfill: 0, wages: 0, running: 0, purchases: 0 }
      this.bales = { full: 0, downgraded: 0, rejected: 0, rejectedTonnes: 0 }
      this.accT = 0
      this.sources = this.list.filter((s) => !s.after.length)
      this.intake = opts.intake != null ? opts.intake : plan.intake
      this.releaseInterval = this.intake ? (3600 * plan.perToken) / this.intake : plan.taktToken
      if (this.release === 'takt') for (const s of this.sources) this._at(0, () => this._release(s))
      this._at(0, () => this._snap())
      for (const s of this.list) this._kick(s)
      this._flush()
    }

    /* ---- scheduling */
    _at(t, fn) { this.q.push({ t, seq: this.seq++, fn }) }
    _addServer(s) {
      const sv = { st: s, i: s.servers.length, state: 'idle', since: this.t, acc: { busy: 0, blocked: 0, idle: 0, down: 0 }, jobs: [], out: [], ttf: s.mtbf > 0 ? expo(this.r, this._mtbf(s)) : Infinity, cycle: 0, done: 0, segStart: 0, gen: 0, retire: false, born: this.t }
      s.servers.push(sv)
      return sv
    }
    /** mean busy time between failures; a screen that film wraps (`wrap: { film }`, the film share its mtbf is
     *  quoted at) fails in proportion to the film share in the input */
    _mtbf(s) {
      const w = s.def.wrap
      if (!w || !(s.mtbf > 0)) return s.mtbf
      return s.mtbf * Math.max(0.001, w.film) / Math.max(0.001, this.film != null ? this.film : w.film)
    }
    /**
     * Recycling Plant (task 09): the load fed to a station in units per hour. It is the infeed rate, or less if a
     * machine in front of it cannot keep up (counting only machines that are running now), times the share of the
     * flow that reaches this station, and at most what the station itself can take. Using the feed rate instead of
     * counting 100 kg loads keeps the purity readout steady and makes it follow the intake slider.
     */
    load(s) {
      if (typeof s === 'string') s = this.st[s]
      const cap = (x) => (x.servers.filter((v) => !v.retire && v.state !== 'down').length * x.batch * 3600) / x.ct
      if (!s.up) { s.up = []; const add = (id) => { for (const p of this.st[id].after) if (!s.up.includes(this.st[p])) { s.up.push(this.st[p]); add(p) } }; add(s.id) }
      let feed = this.release === 'takt' ? 3600 / this.releaseInterval : Infinity
      for (const u of s.up) feed = Math.min(feed, cap(u) / Math.max(1e-9, u.def.frac))
      return Math.min(feed * s.def.frac, cap(s))
    }
    /** rated load in units per hour: the spec gives kg per hour per machine */
    rated(s) { if (typeof s === 'string') s = this.st[s]; return s.sort ? (s.sort.rated / this.plan.perToken) * Math.max(1, this.machines(s)) : 0 }
    /** purity a sorter reaches at its current load: −1 point per 5% over rated (research sheet) */
    sortPurity(s) {
      if (typeof s === 'string') s = this.st[s]
      const over = Math.max(0, this.load(s) / this.rated(s) - 1)
      return Math.max(0.5, s.sort.purity - s.sort.drop * over)
    }
    /** rolling purity (about the last half hour) of what arrives at a last station; null before anything arrived */
    purity(id) { const s = this.st[id]; return s ? s.purEw : null }
    _set(sv, state) {
      const now = this.t
      sv.acc[sv.state] += now - sv.since
      sv.since = now
      sv.state = state
    }

    /* ---- release (takt mode) */
    _release(s) {
      // Recycling Plant (task 11): with a truck schedule the infeed only takes what trucks have tipped
      if (this.pile == null || this.pile >= 1) {
        if (this.pile != null) this.pile--
        s.inputs.$src.push(this._job())
      }
      this._kick(s)
      this._flush()
      this._at(this.t + this.releaseInterval, () => this._release(s))
    }
    _job() { return { id: ++this.jobSeq, born: -1, stage: null, parts: 0 } }

    /* ---- the agenda: hand blocked output on, then start what can start */
    _kick(s) { if (s) this.pending.add(s) }
    _flush() {
      let guard = 0
      while (this.pending.size) {
        const s = this.pending.values().next().value
        this.pending.delete(s)
        this._unblock(s)
        this._tryStart(s)
        if (++guard > 1e6) throw new Error('agenda did not settle')
      }
    }
    _unblock(s) {
      const blocked = s.servers.filter((sv) => sv.state === 'blocked').sort((a, b) => a.since - b.since)
      for (const sv of blocked) this._push(sv)
    }
    _tryStart(s) {
      for (const sv of s.servers) {
        if (sv.state !== 'idle' || sv.retire) continue
        // every input must hold a full batch
        const keys = Object.keys(s.inputs)
        const cap = this.release === 'capacity' && keys[0] === '$src'
        if (!cap && !keys.every((k) => s.inputs[k].length >= s.batch)) break
        const jobs = []
        for (let b = 0; b < s.batch; b++) {
          let main = null, parts = 0
          for (const k of keys) {
            const j = cap ? this._job() : s.inputs[k].shift()
            if (!main) main = j
            else parts += 1 + (j.parts || 0)
          }
          main.parts += parts
          if (main.born < 0) { main.born = this.t; this.started++; if (this.eco) this.ledger.gate += this._t(1) * (this.eco.gateFee || 0) }
          jobs.push(main)
        }
        for (const k of keys) if (k !== '$src') this._kick(this.st[k])
        sv.jobs = jobs
        sv.gen++
        this._set(sv, 'busy')
        sv.cycle = lognormal(this.r, s.ct, s.cv)
        sv.done = 0
        if (s.sort) {
          // overload meter: above `over` x rated it fills, faster the further over (at `full` x rated one second per
          // second, so a jam after `after` seconds); below `over` it drains at half speed, so a short dip does not
          // reset it. Research sheet: jam after about an hour well above 130% of rated.
          const dt = this.t - (s.meterT != null ? s.meterT : this.t)
          s.meterT = this.t
          const L = this.load(s) / this.rated(s)
          const fill = L > s.sort.over ? dt * Math.min(1, (L - s.sort.over) / (s.sort.full - s.sort.over)) : -0.5 * dt
          s.meter = (s.meter || 0) < 0 ? s.meter + dt : Math.max(0, (s.meter || 0) + fill)
          if (s.meter >= s.sort.after) { sv.ttf = 0; sv.jam = true; s.meter = 0 }
        }
        this._work(sv, sv.cycle)
      }
    }
    _work(sv, dur) {
      const s = sv.st, gen = sv.gen
      sv.segStart = this.t
      if (sv.ttf <= dur) {
        const fail = sv.ttf
        sv.remaining = dur - fail
        sv.ttf = 0
        this._at(this.t + fail, () => { if (sv.gen === gen) this._fail(sv, fail) })
      } else {
        sv.ttf -= dur
        this._at(this.t + dur, () => { if (sv.gen === gen) this._finish(sv) })
      }
    }
    _fail(sv, worked) {
      const s = sv.st
      sv.done += worked
      s.failures++
      if (sv.jam) s.jams++
      this._set(sv, 'down')
      sv.downUntil = this.t + expo(this.r, sv.jam ? s.sort.clear : s.mttr)
      sv.jam = false
      const gen = sv.gen
      this._at(sv.downUntil, () => {
        if (sv.gen !== gen) return
        sv.ttf = s.mtbf > 0 ? expo(this.r, this._mtbf(s)) : Infinity
        // a sorter that was stopped restarts with a backlog: the crew gets a grace hour before it can jam again
        if (s.sort) s.meter = Math.min(s.meter || 0, -s.sort.after)
        this._set(sv, 'busy')
        this._work(sv, sv.remaining)
        this._flush()
      })
      this._flush()
    }
    _finish(sv) {
      const s = sv.st
      sv.done = sv.cycle
      const out = []
      for (const j of sv.jobs) {
        if (s.yield < 1 && this.r() > s.yield) { s.scrap++; this.scrapped++; if (this.eco) this.ledger.landfill += this._t(1) * (this.eco.landfill || 0); continue }
        j.stage = s.id
        if (s.split) { // pick the output by share
          let u = this.r(), k = 0
          while (k < s.split.length - 1 && u >= s.split[k][1]) { u -= s.split[k][1]; k++ }
          j.dest = s.split[k][0]
          s.sent[j.dest] = (s.sent[j.dest] || 0) + 1
          // a pulled output gets a wrong item with probability 1 - purity at the current load
          if (s.sort && s.sort.pull.includes(j.dest)) {
            s.sortedIn++
            const pu = this.sortPurity(s)
            j.pq = (j.pq != null ? j.pq : 1) * pu // chance this unit is the right material
            if (this.r() > pu) { j.wrong = true; s.wrongIn++ }
          }
        }
        out.push(j)
      }
      s.done += sv.jobs.length
      sv.jobs = []
      sv.out = out
      this._set(sv, 'blocked')
      this._push(sv)
      this._flush()
    }
    _push(sv) {
      const s = sv.st
      if (s.split) { // each unit to its own output; a full output blocks the units behind it
        while (sv.out.length) {
          const nx = this.st[sv.out[0].dest], qq = nx.inputs[s.id]
          if (qq.length >= nx.cap) break
          qq.push(sv.out.shift())
          this._kick(nx)
        }
      } else if (!s.succ) {
        s.shipped += sv.out.length
        for (const j of sv.out) {
          this.shipped++
          if (j.wrong) s.wrong++
          // rolling purity over about the last half hour, from each unit's chance of being the right material
          // (what quality sampling would estimate); the wrong items themselves are counted in s.wrong
          const pu = j.pq != null ? j.pq : 1, k = 1 - Math.exp(-Math.max(1, this.t - (s.purT || 0)) / 1800)
          s.purEw = s.purEw == null ? pu : s.purEw + (pu - s.purEw) * k
          s.purT = this.t
          const lt = this.t - j.born
          this.leadN++
          this.leadEw = this.leadN === 1 ? lt : this.leadEw + (lt - this.leadEw) * 0.02
        }
        if (this.eco && sv.out.length) this._sell(s, sv.out)
        sv.out = []
      } else {
        const nx = this.st[s.succ], qq = nx.inputs[s.id]
        while (sv.out.length && qq.length < nx.cap) qq.push(sv.out.shift())
        this._kick(nx)
      }
      if (!sv.out.length) {
        this._set(sv, 'idle')
        if (sv.retire) this._dropServer(sv)
        else this._kick(s)
      }
    }
    /** tonnes in n units (the game's unit is kg) */
    _t(n) { return (n * this.plan.perToken) / 1000 }
    /** Recycling Plant (task 10): a bale (or container) leaves a last station. A stream with a price is graded by
     *  purity (the buyer's sample: the mean chance its loads are the right material); a bale below every grade is
     *  rejected and goes to landfill. A last station without a price (residue) pays the landfill fee. */
    _sell(s, units) {
      const e = this.eco, t = this._t(units.length), price = e.prices && e.prices[s.id]
      if (price == null) { this.ledger.landfill += t * (e.landfill || 0); return }
      const purity = units.reduce((a, j) => a + (j.pq != null ? j.pq : 1), 0) / units.length
      const g = (e.grades || [{ min: 0, pay: 1 }]).find((x) => purity >= x.min - 1e-9)
      const pay = g ? g.pay : 0
      s.lastBale = { t: this.t, purity, pay, tonnes: t }
      if (pay > 0 && purity >= (this.minPurity || 0) - 1e-9) s.okT = (s.okT || 0) + t // counts towards a contract target
      if (pay > 0) {
        const v = t * price * pay
        this.ledger.sales += v
        this.ledger.salesBy[s.id] = (this.ledger.salesBy[s.id] || 0) + v
        if (pay >= 1) this.bales.full++
        else this.bales.downgraded++
      } else {
        this.ledger.landfill += t * (e.landfill || 0)
        this.bales.rejected++
        this.bales.rejectedTonnes += t
      }
    }
    /** machines installed at a station (a continuous machine holds perMachine places) */
    machines(s) {
      if (typeof s === 'string') s = this.st[s]
      return Math.ceil(s.servers.filter((x) => !x.retire).length / Math.max(1, s.def.perMachine || 1))
    }
    /** crew per machine: `crew`, or the pickers of a cabin */
    crew(s) { const d = s.def; return d.crew != null ? d.crew : d.look && d.look.pickers ? d.look.pickers : 0 }
    /** book wages and machine running costs up to now (per installed machine, per production hour) */
    _accrue() {
      if (!this.eco) return
      const h = (this.t - this.accT) / 3600
      this.accT = this.t
      if (h <= 0) return
      for (const s of this.list) {
        const m = this.machines(s)
        this.ledger.running += h * m * (s.def.run || 0)
        this.ledger.wages += h * m * this.crew(s) * (this.eco.wage || 0)
      }
    }
    /** cash now, and the ledger behind it (every line item; cash = start + income - costs) */
    money() {
      this._accrue()
      const L = this.ledger
      const income = L.gate + L.sales, costs = L.landfill + L.wages + L.running + L.purchases
      return { start: this.cash0, cash: this.cash0 + income - costs, income, costs, ...L, salesBy: { ...L.salesBy }, bales: { ...this.bales } }
    }
    _dropServer(sv) {
      const s = sv.st
      this._set(sv, 'idle')
      for (const k of STATES) s.acc[k] += sv.acc[k]
      sv.gen++
      s.servers.splice(s.servers.indexOf(sv), 1)
      s.servers.forEach((x, i) => (x.i = i))
    }

    /* ---- running */
    runUntil(t) {
      while (this.q.size && this.q.peek().t <= t) {
        const e = this.q.pop()
        this.t = e.t
        e.fn()
      }
      this.t = t
    }
    step(dt) { this.runUntil(this.t + dt) }
    _snap() {
      this._accrue()
      const snap = { t: this.t, shipped: this.shipped, st: {} }
      for (const s of this.list) snap.st[s.id] = this.totals(s)
      this.snaps.push(snap)
      const keep = Math.ceil((24 * 3600) / this.snapEvery) + 2
      if (this.snaps.length > keep) this.snaps.shift()
      this._at(this.t + this.snapEvery, () => this._snap())
    }

    /* ---- measurement */
    totals(s) {
      const a = { busy: s.acc.busy, blocked: s.acc.blocked, idle: s.acc.idle, down: s.acc.down, n: 0 }
      for (const sv of s.servers) {
        for (const k of STATES) a[k] += sv.acc[k]
        a[sv.state] += this.t - sv.since
      }
      a.n = s.servers.length
      return a
    }
    /** the snapshot at least `w` seconds old (or the oldest) */
    _base(w) {
      const want = this.t - w
      let b = this.snaps[0]
      for (const sn of this.snaps) { if (sn.t <= want) b = sn; else break }
      return b
    }
    /** per station state fractions over the window (or since the last reset) */
    window(w = this.windowSec) {
      const b = this._base(w)
      const span = Math.max(1e-9, this.t - b.t)
      const res = {}
      for (const s of this.list) {
        const now = this.totals(s), was = b.st[s.id] || { busy: 0, blocked: 0, idle: 0, down: 0 }
        const tot = STATES.reduce((x, k) => x + (now[k] - was[k]), 0) || 1e-9
        const f = {}
        for (const k of STATES) f[k] = Math.max(0, (now[k] - was[k]) / tot)
        // idle in a line that has work upstream is starvation
        f.starved = f.idle
        f.active = f.busy + f.down
        f.util = f.busy
        res[s.id] = f
      }
      return { span, shipped: this.shipped - b.shipped, st: res }
    }
    /** units per production day over the window */
    perDay(w = this.windowSec) {
      const b = this._base(w)
      const span = this.t - b.t
      if (span < 60) return 0
      return ((this.shipped - b.shipped) / span) * this.plan.daySec * this.plan.perToken
    }
    bottleneck(w = this.windowSec) {
      const win = this.window(w)
      let best = null, bv = -1
      for (const s of this.list) {
        const v = win.st[s.id].active
        if (v > bv + 1e-6) { bv = v; best = s.id }
      }
      return { id: best, active: bv, win }
    }
    wip() {
      let n = 0
      for (const s of this.list) {
        for (const k in s.inputs) if (k !== '$src') n += s.inputs[k].length
        for (const sv of s.servers) n += sv.jobs.length + sv.out.length
      }
      return n
    }
    /** wall clock of the production clock */
    clock() {
      const c = this.plan.cal, day = Math.floor(this.t / this.plan.daySec), off = this.t - day * this.plan.daySec
      const h = c.startHour + off / 3600
      const shift = Math.min(c.shifts - 1, Math.floor(off / (c.hoursPerShift * 3600)))
      return { day: day + 1, hh: Math.floor(h) % 24, mm: Math.floor((h * 60) % 60), shift: 'ABC'[shift] || String(shift + 1) }
    }
    /** progress 0..1 of a machine's current cycle */
    progress(sv) {
      if (sv.state === 'busy') return Math.min(1, (sv.done + (this.t - sv.segStart)) / (sv.cycle || 1))
      if (sv.state === 'down') return Math.min(1, sv.done / (sv.cycle || 1))
      return sv.state === 'blocked' ? 1 : 0
    }

    /* ---- what-if, applied live */
    setServers(id, n) {
      const s = this.st[id]
      n = Math.max(1, Math.round(n))
      this._accrue()
      const before = this.machines(s)
      for (const sv of s.servers) if (sv.retire && s.servers.filter((x) => !x.retire).length < n) sv.retire = false
      let live = s.servers.filter((x) => !x.retire).length
      while (live < n) { this._addServer(s); live++ }
      while (live > n) {
        const idle = s.servers.find((x) => !x.retire && x.state === 'idle')
        const sv = idle || [...s.servers].reverse().find((x) => !x.retire)
        if (sv.state === 'idle') this._dropServer(sv)
        else sv.retire = true
        live--
      }
      // buying a machine costs its price; taking one out gives nothing back
      if (this.eco) this.ledger.purchases += Math.max(0, this.machines(s) - before) * (s.def.buy || 0)
      this._kick(s)
      this._flush()
    }
    setCT(id, ct) { this.st[id].ct = Math.max(0.01, ct) }
    setBuffer(id, cap) {
      const s = this.st[id]
      s.cap = Math.max(1, Math.round(cap))
      for (const p of s.after) this._kick(this.st[p])
      this._flush()
    }
    setRelease(mode) {
      if (mode === this.release) return
      this.release = mode
      if (mode === 'takt') for (const s of this.sources) this._at(this.t, () => this._release(s))
    }
    /** Recycling Plant: set the intake rate in units per production hour (switches to takt release) */
    setIntake(perHour) {
      this.intake = Math.max(1, perHour)
      this.releaseInterval = (3600 * this.plan.perToken) / this.intake
      this.setRelease('takt')
    }
    /** Recycling Plant: material waiting at the sources (the tipping floor pile), in units */
    stock() { return (this.sources.reduce((a, s) => a + (s.inputs.$src ? s.inputs.$src.length : 0), 0) + (this.pile || 0)) * this.plan.perToken }
    /**
     * Recycling Plant (task 11): trucks tip onto the floor pile; the infeed (intake) takes from it. `trucks` is a list
     * of { from, to (hours into the shift), every (minutes), tonnes }; `pile` is tonnes already on the floor.
     */
    setTrucks(trucks, pileTonnes, t0 = this.t) {
      const unit = this.plan.perToken / 1000
      this.pile = (pileTonnes || 0) / unit
      this.delivered = this.pile
      for (const tr of trucks || []) {
        for (let h = tr.from || 0; h < (tr.to != null ? tr.to : 24) - 1e-9; h += (tr.every || 60) / 60) {
          this._at(t0 + h * 3600, () => { const n = (tr.tonnes || 0) / unit; this.pile += n; this.delivered += n })
        }
      }
    }
    /**
     * Recycling Plant (task 11): start a contract shift from the running line. Money and stream counts restart from
     * here; `minPurity` is the buyer's level for a bale to count towards a target.
     */
    startShift(o = {}) {
      this._accrue()
      this.ledger = { gate: 0, sales: 0, salesBy: {}, landfill: 0, wages: 0, running: 0, purchases: 0 }
      this.bales = { full: 0, downgraded: 0, rejected: 0, rejectedTonnes: 0 }
      if (o.startCash != null) this.cash0 = o.startCash
      this.minPurity = o.minPurity || 0
      this.shift = { t0: this.t, end: this.t + (o.hours || 8) * 3600, base: Object.fromEntries(this.list.map((s) => [s.id, s.shipped])), scrapped: this.scrapped, started: this.started }
      for (const x of this.list) { x.okT = 0; x.wrong = 0 }
      if (o.trucks) this.setTrucks(o.trucks, o.pile, this.t)
      this.resetWindow()
    }
    /** forget the measurement window, so the HUD shows the new line quickly */
    resetWindow() {
      this.snaps = [{ t: this.t, shipped: this.shipped, st: Object.fromEntries(this.list.map((s) => [s.id, this.totals(s)])) }]
    }
    /** the current parameters as overrides for a forecast */
    overrides() {
      const o = {}
      for (const s of this.list) o[s.id] = { servers: s.servers.filter((x) => !x.retire).length, ct: s.ct, buffer: s.cap }
      return o
    }
  }
  FS.Sim = Sim

  /**
   * Run a fresh simulation for `days` production days (after `warm` days of
   * warm up) with optional per station overrides and return the result.
   * This is what the inspector's "forecast" line and scripts/check.mjs use.
   */
  FS.forecast = function forecast(plan, over = {}, opts = {}) {
    const days = opts.days || 5, warm = Math.max(opts.warm != null ? opts.warm : 0.5, (plan.pathCT * 2.5) / plan.daySec)
    const p = Object.assign({}, plan, {
      stations: plan.stations.map((d) => Object.assign({}, d, over[d.id] || {})),
    })
    const sim = new Sim(p, { seed: opts.seed != null ? opts.seed : plan.seed, release: opts.intake ? 'takt' : opts.release, intake: opts.intake, snapEvery: 600 })
    sim.runUntil(warm * plan.daySec)
    sim.resetWindow()
    const t0 = sim.t, s0 = sim.shipped, scrap0 = sim.scrapped, in0 = sim.started, m0 = sim.money()
    const sink0 = Object.fromEntries((plan.sinks || [plan.sink]).map((id) => [id, sim.st[id].shipped]))
    sim.runUntil(t0 + days * plan.daySec)
    const span = sim.t - t0
    const w = sim.window(span + 1)
    const bn = sim.bottleneck(span + 1)
    return {
      perDay: ((sim.shipped - s0) / span) * plan.daySec * plan.perToken,
      cashPerDay: ((sim.money().cash - m0.cash) / span) * plan.daySec, // Recycling Plant (task 10)
      inPerDay: ((sim.started - in0) / span) * plan.daySec * plan.perToken,
      perSink: Object.fromEntries((plan.sinks || [plan.sink]).map((id) => [id, ((sim.st[id].shipped - sink0[id]) / span) * plan.daySec * plan.perToken])),
      scrapPerDay: ((sim.scrapped - scrap0) / span) * plan.daySec * plan.perToken,
      bottleneck: bn.id,
      st: w.st,
      servers: Object.fromEntries(sim.list.map((s) => [s.id, s.servers.length])),
      wip: sim.wip(),
      stock: sim.stock(),
      leadTime: sim.leadEw,
      failures: Object.fromEntries(sim.list.map((s) => [s.id, s.failures])),
      days,
    }
  }

  /**
   * Recycling Plant (task 08): what each stream has made so far, from spec.streams
   * ([{ id, name, sink, rejects }]). A stream with `rejects` also counts every unit picked out along the line
   * (they go to landfill with the residue). Returns [{ id, name, sink, units, kg }].
   */
  FS.streams = function streams(plan, sim) {
    const list = plan.spec.streams || (plan.sinks || [plan.sink]).map((id) => ({ id, name: plan.byId[id].name, sink: id }))
    const b = sim.shift // since the shift started, when there is one
    return list.map((x) => {
      const units = sim.st[x.sink].shipped - (b ? b.base[x.sink] : 0) + (x.rejects ? sim.scrapped - (b ? b.scrapped : 0) : 0)
      return { id: x.id, name: x.name, sink: x.sink, rejects: !!x.rejects, units, kg: units * plan.perToken, okTonnes: sim.st[x.sink].okT || 0 }
    })
  }

  FS.rng = mulberry32
  FS.lognormal = lognormal
})(typeof globalThis !== 'undefined' ? globalThis : window)
