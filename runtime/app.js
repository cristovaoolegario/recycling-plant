/*
 * Factory Skill: the page. FactorySkill.define(spec) boots everything:
 * plan (sizing) -> Sim (DES) -> Look (renderer) -> World (3D) -> HUD.
 *
 * URL options: ?intro=1 types the prompt and assembles the factory,
 * ?speed=60, ?seed=3, ?release=takt, ?select=<station>, ?film=1 (no clock:
 * window.__film.step(dt) drives every frame), ?ui=0 hides the HUD.
 * Recycling Plant (task 11): ?contract=<id> plays that contract (default: the first one), ?contract=0 runs the
 * plant freely with no contract; in a contract ?speed=N starts at Nx.
 */
;(function (root) {
  'use strict'
  const FS = (root.FactorySkill = root.FactorySkill || {})
  const T = root.THREE
  const Q = new URLSearchParams(root.location ? root.location.search : '')
  const fmt = (v) => FS.fmt(v)
  const $ = (h) => { const d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstChild }
  const COL = { busy: 'var(--fs-busy)', down: 'var(--fs-down)', blocked: 'var(--fs-block)', starved: 'var(--fs-starve)' }

  FS.define = function define(spec) {
    FS.spec = spec
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => boot(spec))
    else boot(spec)
  }

  function niceSpeed(v) {
    const S = [1, 2, 5, 10, 20, 30, 60, 120, 300, 600, 1200, 3600]
    return S.reduce((a, b) => (Math.abs(Math.log(b / v)) < Math.abs(Math.log(a / v)) ? b : a))
  }

  function boot(spec) {
    if (Q.get('seed')) spec.seed = Number(Q.get('seed'))
    if (Q.get('release')) spec.release = Q.get('release')
    // Recycling Plant (task 11): a contract changes the plant for one shift (mix, film, intake, start cash)
    const contract = FS.contracts && FS.contracts.length && spec.economy && Q.get('contract') !== '0' ? FS.contracts.find((c) => c.id === Q.get('contract')) || FS.contracts[0] : null
    if (contract) { spec = FS.withContract(spec, contract); FS.spec = spec }
    const plan = FS.plan(spec)
    const sim = new FS.Sim(plan)
    const film = Q.get('film') === '1'
    if (film) document.body.classList.add('fs-film')
    const canvas = document.createElement('canvas')
    canvas.id = 'fs-canvas'
    document.body.appendChild(canvas)
    const clean = Q.get('clean') === '1'
    const look = new FS.Look(canvas, {
      background: clean ? '#f6f5f2' : undefined, preserve: film || Q.get('preserve') === '1', pixelRatio: Number(Q.get('pr')) || undefined, maxPixelRatio: film ? 1 : 2, ao: Q.get('ao') !== '0', bloom: Q.get('bloom') !== '0', tilt: Q.get('tilt') !== '0', grade: Q.get('grade') !== '0' })
    look.setTilt(Object.assign({ focusY: 0.46, band: 0.075, amount: 20, tilt: -0.04 }, spec.look && spec.look.tilt || {}))
    if (clean) { look.tableColor = '#eeebe5'; look.scene.fog.near = 400; look.grade.uniforms.vig.value = 0.1; look.grade.uniforms.grain.value = 0.008 }
    const world = new FS.World(look, plan, sim)

    // warm the line up so it opens running: 3 production hours
    const warm = Q.get('warm') != null ? Number(Q.get('warm')) : Math.max(3, (plan.pathCT * 2.5) / 3600)
    sim.runUntil(Math.min(2, warm * 0.6) * 3600)
    sim.resetWindow()
    sim.runUntil(warm * 3600)
    if (contract) FS.startContract(sim, contract)

    const base = niceSpeed(plan.taktToken * 1.6)
    // in a contract 1x is the speed at which the shift lasts `realMinutes` (48 production seconds per second)
    const k1 = contract ? FS.shiftSpeed(contract) : 1
    const app = {
      plan, sim, look, world, spec, film, contract, k1,
      speed: contract ? k1 * (Number(Q.get('speed')) || 1) : Number(Q.get('speed')) || base,
      speeds: contract ? [k1, k1 * 2, k1 * 4] : [1, base, niceSpeed(base * 5), niceSpeed(base * 25)].filter((v, i, a) => a.indexOf(v) === i),
      paused: !!contract, phase: contract ? 'brief' : 'free', result: null, realSec: 0, sel: Q.get('select') || null, t: 0, assembleT: 0, assembleLen: Q.get('build') ? Number(Q.get('build')) : Q.get('assemble') === '0' ? 0.001 : Q.get('intro') === '1' ? 5.5 : 2.6, introLen: Q.get('intro') === '1' ? 3.4 : 0,
      bn: null, bnStable: null, forecastRes: null, lastChangeT: -1e9,
    }
    root.factory = app

    /* ---- camera */
    const cam = look.camera
    const b = world.base
    const lb = world.lineBounds
    const ctr = new T.Vector3((lb.x0 + lb.x1) / 2, 0, (lb.z0 + lb.z1) / 2 + 1.5)
    const span = Math.max(lb.x1 - lb.x0, (lb.z1 - lb.z0) * 1.75) * 0.66
    const view = Object.assign({ az: 0.68, el: 0.72, dist: span / (2 * Math.tan((cam.fov * Math.PI) / 360)) * 0.98 + 6 }, spec.look && spec.look.camera || {})
    const controls = new T.OrbitControls(cam, canvas)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.maxPolarAngle = 1.2
    controls.minPolarAngle = 0.25
    controls.minDistance = 12
    controls.maxDistance = span * 5
    controls.target.copy(ctr)
    const setView = (v, target = ctr) => {
      cam.position.set(target.x + Math.sin(v.az) * Math.cos(v.el) * v.dist, target.y + Math.sin(v.el) * v.dist, target.z + Math.cos(v.az) * Math.cos(v.el) * v.dist)
      controls.target.copy(target)
      cam.lookAt(target)
    }
    setView(view)
    app.home = { ...view, target: ctr.clone() }
    app.view = setView
    let camAnim = null
    /** glide the camera to {az, el, dist, target} over dur seconds */
    app.camTo = (v, dur = 2) => {
      const from = { pos: cam.position.clone(), tgt: controls.target.clone() }
      const tgt = v.target ? new T.Vector3().copy(v.target) : controls.target.clone()
      const to = new T.Vector3(tgt.x + Math.sin(v.az) * Math.cos(v.el) * v.dist, tgt.y + Math.sin(v.el) * v.dist, tgt.z + Math.cos(v.az) * Math.cos(v.el) * v.dist)
      camAnim = { from, to, tgt, t: 0, dur }
    }
    app.stationCenter = (id) => { const S = world.st[id]; return new T.Vector3(S.g.position.x, 0.8, S.g.position.z) }

    /* ---- HUD */
    const ui = Q.get('ui') !== '0' && !clean
    const uiMin = Q.get('ui') === 'min'
    const unit = spec.product.unit || 'units'
    const frame = $(`<div class="fs-frame"><div class="fs-corner tl"><b>${spec.fig || 'Factory skill'}</b> &nbsp;·&nbsp; ${esc(spec.kicker || 'live discrete event simulation')}</div><div class="fs-corner tr">${esc(spec.title)}</div><div class="fs-corner bl">click a station to change it &nbsp;·&nbsp; drag to orbit</div><div class="fs-corner br" id="fs-readout"></div></div>`)
    const prompt = $(`<div class="fs-prompt"><span class="chev">&gt;</span><span class="q"></span><span class="caret"></span><span class="send">&#8593;</span></div>`)
    const panel = $(`<div class="fs-panel">
      ${contract ? `<div class="fs-card fs-fade" id="fs-contract"><div class="fs-row"><span class="fs-lab">Contract</span><span class="fs-lab" id="fs-left"></span></div><div class="fs-cname">${esc(contract.title)}</div><div class="fs-row" style="margin-top:6px"><span class="fs-lab">buyer purity ${Math.round(contract.purity * 100)} %</span><span class="fs-lab" id="fs-budget"></span></div></div>` : ''}
      <div class="fs-card fs-fade" id="fs-kpi">
        <div class="fs-row"><span class="fs-lab">Throughput</span><span class="fs-lab" id="fs-pct"></span></div>
        <div class="fs-row" style="margin-top:8px"><span class="fs-big" id="fs-tp">0<small>${esc(unit)} / day</small></span></div>
        <div class="fs-target"><i id="fs-tbar"></i><u id="fs-ttick"></u></div>
        <div class="fs-row" style="margin-top:7px"><span class="fs-lab">target ${fmt(plan.perDay)} / day</span><span class="fs-lab" id="fs-win"></span></div>
        <canvas class="fs-spark" id="fs-spark" width="600" height="68"></canvas>
        <div class="fs-kpis">
          <div class="fs-kpi"><span class="fs-lab">Takt</span><b>${fmt(plan.takt)}<small>s</small></b></div>
          <div class="fs-kpi"><span class="fs-lab">WIP</span><b id="fs-wip">0</b></div>
          <div class="fs-kpi"><span class="fs-lab">Lead time</span><b id="fs-lead">0</b></div>
        </div>
      </div>
      ${plan.intake ? `<div class="fs-card fs-fade" id="fs-intake"><div class="fs-ctl"><label>Intake</label><input class="fs-range" type="range" data-a="intake" min="${Math.round(plan.intake * 0.2)}" max="${Math.round(plan.intake * 2)}" step="${Math.max(1, Math.round(plan.intake / 100))}" value="${plan.intake}"><output id="fs-intake-v">${fmt(plan.intake / 1000)} t/h</output></div><div class="fs-row" style="margin-top:6px"><span class="fs-lab">Tipping floor pile</span><span class="fs-lab" id="fs-pile">0</span></div></div>` : ''}
      ${spec.economy ? `<div class="fs-card fs-fade" id="fs-cash"><div class="fs-row"><span class="fs-lab">Cash</span><span class="fs-lab" id="fs-cashrate"></span></div><div class="fs-row" style="margin-top:6px"><span class="fs-big" id="fs-cashv">€0</span></div><div class="fs-ledger">${[['gate', 'Gate fees', 1], ['sales', 'Bale sales', 1], ['landfill', 'Landfill', -1], ['wages', 'Wages', -1], ['running', 'Machines running', -1], ['purchases', 'Machines bought', -1]].map(([k, n, sg]) => `<div><span>${n}</span><b data-l="${k}" class="${sg > 0 ? 'in' : 'out'}">€0</b></div>`).join('')}</div></div>` : ''}
      ${plan.hasSplit ? `<div class="fs-card fs-fade" id="fs-streams"><div class="fs-row" style="margin-bottom:8px"><span class="fs-lab">Streams</span><span class="fs-lab">${contract ? 'good / target · share · purity' : 'baled · share · purity'}</span></div>${FS.streams(plan, sim).map((x) => { const c = (spec.stages && spec.stages[plan.byId[x.sink].stage] || {}).color || '#888'; return `<div class="fs-stream" data-stream="${esc(x.id)}"><i style="background:${c}"></i><span class="n">${esc(x.name)}</span><b data-t>0 t</b><span class="fs-lab" data-p></span><span class="fs-pur" data-q></span></div>` }).join('')}</div>` : ''}
      <div class="fs-card fs-fade" id="fs-bncard"><div class="fs-lab" style="margin-bottom:9px">Bottleneck</div><div class="fs-bn"><div class="fs-pulse"></div><div><div class="name" id="fs-bn">measuring</div><div class="sub" id="fs-bnsub"></div></div></div></div>
      <div class="fs-card fs-insp fs-fade" id="fs-insp"></div>
      <div class="fs-card fs-list fs-fade" id="fs-list"></div>
    </div>`)
    const xLabel = (s) => `${FS.fmt(s / k1)}x`
    const speedBar = contract
      ? $(`<div class="fs-speed"><button class="fs-btn" data-s="0">||</button>${app.speeds.map((s) => `<button class="fs-btn" data-s="${s}">${xLabel(s)}</button>`).join('')}<span class="fs-clock" id="fs-clock"></span></div>`)
      : $(`<div class="fs-speed">${app.speeds.map((s) => `<button class="fs-btn" data-s="${s}">${s}x</button>`).join('')}<button class="fs-btn" data-s="0">||</button><span class="fs-clock" id="fs-clock"></span></div>`)
    if (ui) { if (uiMin) document.body.append(frame, prompt); else document.body.append(frame, prompt, panel, speedBar) }
    const el = (id) => document.getElementById(id)
    prompt.querySelector('.q').textContent = app.introLen ? '' : spec.prompt
    speedBar.addEventListener('click', (e) => {
      const s = e.target.dataset && e.target.dataset.s
      if (s == null) return
      if (app.phase === 'brief' || app.phase === 'over') return // the shift has not started, or has ended
      if (s === '0') app.paused = !app.paused
      else { app.speed = Number(s); app.paused = false }
      paintSpeed()
    })
    const paintSpeed = () => speedBar.querySelectorAll('.fs-btn').forEach((b) => b.classList.toggle('on', b.dataset.s === '0' ? app.paused : !app.paused && Number(b.dataset.s) === app.speed))
    paintSpeed()

    // station rows
    const list = el('fs-list')
    if (list) {
      list.innerHTML = `<div class="fs-legend"><span style="--c:var(--fs-busy)">busy</span><span style="--c:var(--fs-block)">blocked</span><span style="--c:var(--fs-starve)">starved</span><span style="--c:var(--fs-down)">down</span></div>` +
        plan.stations.map((s) => `<div class="fs-st" data-id="${s.id}"><span class="n">${esc(s.name)}</span><span class="x" data-x></span><span class="u" data-u></span><div class="bar"><i data-k="busy" style="background:${COL.busy}"></i><i data-k="blocked" style="background:${COL.blocked}"></i><i data-k="starved" style="background:${COL.starved}"></i><i data-k="down" style="background:${COL.down}"></i></div></div>`).join('')
      list.addEventListener('click', (e) => { const r = e.target.closest('.fs-st'); if (r) select(r.dataset.id) })
    }

    function select(id) {
      app.sel = id && app.sel === id ? null : id
      paintInspector()
      if (list) list.querySelectorAll('.fs-st').forEach((r) => r.classList.toggle('sel', r.dataset.id === app.sel))
    }
    app.select = (id) => { app.sel = null; select(id) }

    function paintInspector() {
      const box = el('fs-insp')
      if (!box) return
      if (!app.sel) { box.classList.remove('on'); return }
      const d = plan.byId[app.sel], s = sim.st[app.sel], S = world.st[app.sel]
      const live = s.servers.filter((x) => !x.retire).length
      const maxM = S.I.Pmax
      const nPhys = Math.ceil(live / S.I.pm)
      const capDay = (nPhys * S.I.pm * d.batch * d.A * plan.daySec / s.ct) * plan.perToken
      box.classList.add('on')
      box.innerHTML = `<button class="fs-close" data-a="close">close</button><div class="fs-lab">${esc(d.machine)}${d.batch > 1 ? ` · batch ${d.batch}` : ''}${S.I.pm > 1 ? ` · ${S.I.pm} units inside each` : ''}</div>
        <h3>${esc(d.name)}</h3><div class="note">${esc(d.note || '')}</div>
        <div class="fs-ctl"><label>Machines</label><div class="fs-step"><button data-a="m-">&minus;</button><b>${nPhys}</b><button data-a="m+" ${nPhys >= maxM ? 'disabled title="no more floor space"' : spec.economy && d.buy && sim.money().cash < d.buy ? `disabled title="not enough cash: a machine costs ${eur(d.buy)}"` : spec.economy && d.buy ? `title="buy one for ${eur(d.buy)}"` : ''}>+</button></div><output>${fmt(capDay)}/d</output></div>
        <div class="fs-ctl"><label>Cycle time</label><input class="fs-range" type="range" data-a="ct" min="${(d.ct * 0.4).toFixed(2)}" max="${(d.ct * 1.6).toFixed(2)}" step="${(d.ct / 100).toFixed(3)}" value="${s.ct}"><output data-o="ct">${fmt(s.ct)} s</output></div>
        <div class="fs-ctl"><label>Buffer</label><input class="fs-range" type="range" data-a="buf" min="1" max="${Math.max(20, d.buffer * 3)}" step="1" value="${s.cap}"><output data-o="buf">${s.cap}</output></div>
        <div class="fs-formula">${esc(d.sizing)}${d.mtbf ? `<br>MTBF ${fmt(d.mtbf / 3600)} h · MTTR ${fmt(d.mttr / 60)} min · failures so far ${s.failures}` : ''}${d.yield < 1 ? `<br>yield ${(d.yield * 100).toFixed(1)} % · scrapped ${s.scrap}` : ''}${d.sort ? `<br><span id="fs-sortline"></span>` : ''}${spec.economy && (d.buy || d.run) ? `<br>machine ${eur(d.buy || 0)} to buy · runs ${eur(d.run || 0)}/h${sim.crew(s) ? ` · crew ${sim.crew(s)} × ${eur(spec.economy.wage)}/h` : ''}` : ''}</div>
        <div class="fs-fc" id="fs-fc"></div>`
      paintForecast()
    }
    panel.addEventListener('click', (e) => {
      const a = e.target.dataset && e.target.dataset.a
      if (a === 'intake') { app.setIntake(Number(e.target.value)); return }
      if (!a || !app.sel) return
      const id = app.sel, s = sim.st[id], S = world.st[id]
      if (a === 'close') return select(null)
      const live = s.servers.filter((x) => !x.retire).length
      if (a === 'm+') app.setMachines(id, Math.ceil(live / S.I.pm) + 1)
      if (a === 'm-') app.setMachines(id, Math.ceil(live / S.I.pm) - 1)
    })
    panel.addEventListener('input', (e) => {
      const a = e.target.dataset && e.target.dataset.a
      if (!a || !app.sel) return
      const v = Number(e.target.value)
      if (a === 'ct') { app.setCT(app.sel, v); e.target.parentNode.querySelector('[data-o="ct"]').textContent = fmt(v) + ' s' }
      if (a === 'buf') { app.setBuffer(app.sel, v); e.target.parentNode.querySelector('[data-o="buf"]').textContent = v }
    })

    /* ---- what-if API (also used by the film) */
    app.setMachines = (id, n) => {
      const S = world.st[id]
      n = Math.max(1, Math.min(S.I.Pmax, n))
      sim.setServers(id, n * S.I.pm)
      world.syncMachines(id)
      changed()
      paintInspector()
    }
    app.setIntake = (v) => { sim.setIntake(v); const o = el('fs-intake-v'); if (o) o.textContent = fmt(v / 1000) + ' t/h'; changed(true) }
    app.setCT = (id, ct) => { sim.setCT(id, ct); changed(true) }
    app.setBuffer = (id, v) => { sim.setBuffer(id, v); changed(true) }
    let fcTimer = null
    function changed(quiet) {
      app.lastChangeT = sim.t
      sim.resetWindow()
      app.forecastRes = null
      clearTimeout(fcTimer)
      fcTimer = setTimeout(runForecast, quiet ? 250 : 30)
      paintForecast()
    }
    function runForecast() {
      app.forecastRes = FS.forecast(plan, sim.overrides(), { days: 3, warm: 0.4, release: sim.release, intake: sim.release === 'takt' ? sim.intake : undefined })
      paintForecast()
    }
    app.forecast = () => { runForecast(); return app.forecastRes }
    function paintForecast() {
      const f = el('fs-fc')
      if (!f) return
      const r = app.forecastRes
      f.innerHTML = r ? `Forecast, 3 production days, same engine: <b>${fmt(r.perDay)}</b> ${esc(unit)}/day, bottleneck <b>${esc(plan.byId[r.bottleneck].name)}</b>${spec.economy ? `, cash <b>${eur(r.cashPerDay)}</b>/day` : ''}` : app.lastChangeT > -1e8 ? 'Forecasting…' : ''
    }

    /* ---- picking stations in 3D */
    const ray = new T.Raycaster(), ptr = new T.Vector2()
    let down = null
    canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY] })
    canvas.addEventListener('pointerup', (e) => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return
      const r = canvas.getBoundingClientRect()
      ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
      ray.setFromCamera(ptr, cam)
      const hits = ray.intersectObjects(Object.values(world.st).map((S) => S.hit), false)
      select(hits.length ? hits[0].object.userData.station : null)
    })

    /* ---- the frame loop */
    let hudT = 0
    function frameStep(dt, simDt = dt) {
      app.t += dt
      // intro: type the prompt, then the factory assembles itself
      if (app.introLen && app.t < app.introLen + 0.3) {
        const n = Math.floor(Math.min(1, app.t / (app.introLen - 0.6)) * spec.prompt.length)
        prompt.querySelector('.q').textContent = spec.prompt.slice(0, n)
        prompt.querySelector('.send').classList.toggle('hit', app.t > app.introLen - 0.4 && app.t < app.introLen)
      }
      const at = Math.max(0, app.t - app.introLen)
      const af = Math.min(1, at / app.assembleLen)
      world.assemble(af)
      const running = af >= 1
      if (running && app.hudAuto) { app.hudAuto = false; setTimeout(() => app.showHud(true), 0) }
      for (const im of Object.values(world.stageMesh)) im.visible = running
      if (running && !app.paused) {
        if (contract) {
          // never run past the end of the shift; count the real seconds the shift has been playing
          const d = Math.min(simDt * app.speed, sim.shift.end - sim.t)
          if (d > 0) { sim.step(d); app.realSec += d / app.speed }
          if (sim.t >= sim.shift.end - 1e-6) endShift()
        } else sim.step(dt * app.speed)
      }
      if (camAnim) {
        camAnim.t += dt
        const k = FS.Kit.ease(Math.min(1, camAnim.t / camAnim.dur))
        cam.position.lerpVectors(camAnim.from.pos, camAnim.to, k)
        controls.target.lerpVectors(camAnim.from.tgt, camAnim.tgt, k)
        if (camAnim.t >= camAnim.dur) camAnim = null
      }
      if (app.drift) { // slow film orbit
        const v = controls.target.clone(), off = cam.position.clone().sub(v)
        off.applyAxisAngle(new T.Vector3(0, 1, 0), app.drift * dt)
        cam.position.copy(v).add(off)
      }
      controls.update()
      world.update(dt, running ? (app.paused ? 0 : app.speed) : 0)
      world.animateLife(dt)
      // bottleneck over the window (or since the last change, once there is enough data)
      const span = sim.t - (sim.snaps[0] ? sim.snaps[0].t : 0)
      if (span > 1200) { app.bn = sim.bottleneck(); app.bnStable = app.bn.id }
      world.highlight(running ? app.bnStable : null, app.sel, app.t)
      hudT -= dt
      if (hudT <= 0 && ui) { hudT = film ? 0 : 0.25; paintHud(span) }
      look.render(dt)
    }

    const spark = []
    // Recycling Plant (task 10): euros, short form (€1.2k, €450k, €1.25M)
    const eur = (v) => { const a = Math.abs(v), sg = v < 0 ? '−' : ''; return sg + '€' + (a >= 1e6 ? (a / 1e6).toFixed(2).replace(/\.?0+$/, '') + 'M' : a >= 1e4 ? Math.round(a / 1e3) + 'k' : a >= 1e3 ? (a / 1e3).toFixed(1).replace(/\.0$/, '') + 'k' : Math.round(a)) }
    app.eur = eur
    function paintHud(span) {
      if (uiMin) { el('fs-readout').textContent = ''; return }
      const perDay = sim.perDay()
      const c = sim.clock()
      el('fs-readout').textContent = `day ${c.day} · ${String(c.hh).padStart(2, '0')}:${String(c.mm).padStart(2, '0')} · shift ${c.shift}`
      if (contract) {
        const left = Math.max(0, sim.shift.end - sim.t), hh = Math.floor(left / 3600), mm = Math.floor((left % 3600) / 60)
        const lab = `${hh}:${String(mm).padStart(2, '0')} h left`
        el('fs-clock').textContent = `${lab} · ${app.phase === 'over' ? 'shift over' : app.paused ? 'paused' : xLabel(app.speed)}`
        el('fs-left').textContent = app.phase === 'over' ? 'shift over' : `${lab} · ${Math.ceil(left / k1 / 60)} min at 1x`
        const m = sim.money(), lim = m.start - (contract.budget || 0)
        el('fs-budget').textContent = `keep cash ≥ ${eur(lim)}`
        el('fs-budget').style.color = m.cash < lim ? 'var(--fs-down)' : ''
      } else el('fs-clock').textContent = `${String(c.hh).padStart(2, '0')}:${String(c.mm).padStart(2, '0')} · ${app.paused ? 'paused' : app.speed + 'x'}`
      if (span > 1800) {
        el('fs-tp').firstChild.nodeValue = fmt(perDay)
        const pct = perDay / plan.perDay
        el('fs-pct').textContent = `${Math.round(pct * 100)} % of target`
        const bar = el('fs-tbar')
        const scale = Math.max(1.25, pct * 1.05)
        bar.style.width = Math.min(100, (pct / scale) * 100) + '%'
        bar.style.background = pct >= 0.995 ? 'var(--fs-busy)' : pct > 0.9 ? 'var(--fs-block)' : 'var(--fs-down)'
        el('fs-ttick').style.left = (1 / scale) * 100 + '%'
      }
      el('fs-win').textContent = span < 3 * 3600 ? `last ${fmt(span / 60)} min` : 'last 4 h'
      el('fs-wip').textContent = sim.wip()
      if (plan.intake && el('fs-pile')) { const pile = sim.stock(); el('fs-pile').textContent = `${fmt(pile / 1000)} t`; el('fs-pile').style.color = pile > plan.intake ? 'var(--fs-down)' : '' }
      if (plan.hasSplit && el('fs-streams')) {
        const xs = FS.streams(plan, sim), tot = xs.reduce((a, x) => a + x.kg, 0)
        for (const x of xs) {
          const row = el('fs-streams').querySelector(`[data-stream="${x.id}"]`)
          if (!row) continue
          const tg = contract && contract.targets[x.id]
          row.querySelector('[data-t]').textContent = tg != null ? `${fmt(x.okTonnes)} / ${fmt(tg)} t` : `${fmt(x.kg / 1000)} t`
          row.querySelector('[data-t]').style.color = tg != null && x.okTonnes >= tg ? 'var(--fs-busy)' : ''
          row.querySelector('[data-p]').textContent = tot ? `${Math.round((x.kg / tot) * 100)} %` : ''
          // Recycling Plant (task 09): rolling purity of the stream (wrong items the sorters let through)
          const q = row.querySelector('[data-q]'), pu = x.rejects ? null : sim.purity(x.sink)
          q.textContent = pu == null ? '–' : `${(pu * 100).toFixed(0)} %`
          q.style.color = pu == null ? '' : pu >= 0.95 ? 'var(--fs-busy)' : pu >= 0.9 ? 'var(--fs-block)' : 'var(--fs-down)'
        }
      }
      if (spec.economy && el('fs-cash')) {
        const m = sim.money()
        el('fs-cashv').textContent = eur(m.cash)
        el('fs-cashv').style.color = m.cash < 0 ? 'var(--fs-down)' : ''
        for (const k of ['gate', 'sales', 'landfill', 'wages', 'running', 'purchases']) el('fs-cash').querySelector(`[data-l="${k}"]`).textContent = (['gate', 'sales'].includes(k) ? '+' : '−') + eur(m[k]).replace('−', '')
        // cash per production hour over about the last hour, from the snapshots
        app.cashHist = (app.cashHist || []).filter((x) => x.t > sim.t - 3600 && x.t <= sim.t)
        app.cashHist.push({ t: sim.t, c: m.cash })
        const h0 = app.cashHist[0], dt = sim.t - h0.t
        el('fs-cashrate').textContent = dt > 300 ? `${eur(((m.cash - h0.c) / dt) * 3600)} / h` : ''
      }
      // Recycling Plant (task 09): live line for the selected sorter
      if (app.sel && el('fs-sortline')) {
        const s = sim.st[app.sel], L = sim.load(s), R = sim.rated(s)
        el('fs-sortline').textContent = `rated ${fmt(s.sort.rated / 1000)} t/h · load ${fmt((L * plan.perToken) / 1000)} t/h (${Math.round((L / R) * 100)} %) · purity ${(sim.sortPurity(s) * 100).toFixed(0)} % · jams ${s.jams}${s.meter > 60 ? ` · jam in ${fmt(Math.max(0, s.sort.after - s.meter) / 60)} min if it stays this high` : ''}`
      }
      el('fs-lead').innerHTML = `${fmt(sim.leadEw / 60)}<small>min</small>`
      // sparkline of shipments per production hour
      const sn = sim.snaps
      const cv = el('fs-spark'), x = cv.getContext('2d')
      x.clearRect(0, 0, cv.width, cv.height)
      const pts = []
      const step = 3600 / sim.snapEvery
      for (let i = sn.length - 1; i - step >= 0 && pts.length < 20; i -= 1) pts.unshift(((sn[i].shipped - sn[i - step].shipped) / 3600) * plan.daySec * plan.perToken)
      if (pts.length > 1) {
        const mx = Math.max(plan.perDay * 1.3, ...pts)
        const ty = cv.height - (plan.perDay / mx) * cv.height
        x.strokeStyle = 'rgba(36,38,42,0.35)'
        x.setLineDash([6, 6])
        x.beginPath(); x.moveTo(0, ty); x.lineTo(cv.width, ty); x.stroke()
        x.setLineDash([])
        x.strokeStyle = '#24262a'
        x.lineWidth = 3
        x.beginPath()
        pts.forEach((v, i) => { const px = (i / (pts.length - 1)) * cv.width, py = cv.height - (v / mx) * (cv.height - 6) - 3; i ? x.lineTo(px, py) : x.moveTo(px, py) })
        x.stroke()
      }
      // bottleneck card
      if (app.bnStable) {
        const w = app.bn.win.st[app.bnStable]
        el('fs-bn').textContent = plan.byId[app.bnStable].name
        el('fs-bnsub').textContent = `${Math.round(w.busy * 100)} % busy · ${Math.round(w.down * 100)} % down · ${Math.ceil(sim.st[app.bnStable].servers.length / world.st[app.bnStable].I.pm)} ${Math.ceil(sim.st[app.bnStable].servers.length / world.st[app.bnStable].I.pm) > 1 ? 'machines' : 'machine'}`
      }
      // station rows
      if (list && app.bn) {
        for (const r of list.querySelectorAll('.fs-st')) {
          const id = r.dataset.id, w = app.bn.win.st[id], s = sim.st[id], S = world.st[id]
          r.classList.toggle('hot', id === app.bnStable)
          r.querySelector('[data-x]').textContent = '×' + Math.ceil(s.servers.length / S.I.pm)
          r.querySelector('[data-u]').textContent = Math.round(w.active * 100) + '%'
          for (const i of r.querySelectorAll('i')) i.style.width = (w[i.dataset.k] * 100).toFixed(1) + '%'
        }
      }
    }

    /* ---- clocks: real time, or stepped by a recorder */
    function resize() {
      const w = root.innerWidth, h = root.innerHeight
      look.setSize(w, h)
    }
    root.addEventListener('resize', resize)
    resize()
    if (app.sel) setTimeout(() => app.select(app.sel), 50)
    if (film) {
      root.__film = { ready: true, step(dt, draw = true) { frameStep(dt) }, app }
    } else {
      let last = performance.now()
      const loop = (now) => {
        const raw = (now - last) / 1000
        const dt = Math.min(0.05, raw)
        last = now
        // a contract shift runs on real time (a slow frame does not slow the shift); visuals still step at most 50 ms.
        // Time while the tab is hidden does not count (see visibilitychange below); 10 s caps a stalled machine.
        app.frames = (app.frames || 0) + 1
        if (!document.hidden) frameStep(dt, contract ? Math.min(10, raw) : dt)
        requestAnimationFrame(loop)
      }
      requestAnimationFrame(loop)
      document.addEventListener('visibilitychange', () => { if (!document.hidden) last = performance.now() })
    }
    // fade the HUD in after the factory has assembled
    for (const c of document.querySelectorAll('.fs-card.fs-fade')) c.classList.add('fs-hidden')
    app.hudAuto = true
    app.showHud = (on) => document.querySelectorAll('.fs-card.fs-fade').forEach((c) => c.classList.toggle('fs-hidden', !on))

    /* ---- Recycling Plant (task 11): the contract brief, the start of the shift, and the result */
    const nameOf = (k) => ({ glassFines: 'glass and fines' })[k] || k.replace(/([A-Z])/g, ' $1').toLowerCase()
    const streamName = (id) => ((spec.streams || []).find((x) => x.id === id) || { name: id }).name
    const overlay = $(`<div class="fs-over"><div class="fs-card fs-dlg" id="fs-dlg"></div></div>`)
    const goTo = (id) => { const q = new URLSearchParams(root.location.search); q.set('contract', id); root.location.search = q.toString() }
    app.goTo = goTo
    app.startShift = () => {
      if (app.phase !== 'brief') return
      app.phase = 'play'
      app.paused = false
      app.startedAt = performance.now()
      overlay.remove()
      paintSpeed()
    }
    function endShift() {
      if (app.phase === 'over') return
      app.phase = 'over'
      app.paused = true
      app.endedAt = performance.now()
      app.wallSec = app.startedAt != null ? (app.endedAt - app.startedAt) / 1000 : null
      app.result = FS.shiftResult(plan, sim, contract)
      paintSpeed()
      if (!ui) return
      const r = app.result, i = FS.contracts.indexOf(contract), next = FS.contracts[i + 1]
      el2(overlay).innerHTML = `<div class="fs-lab">End of shift · ${esc(contract.title)}</div>
        <h2 class="${r.win ? 'win' : 'lose'}">${r.win ? 'Contract met' : 'Contract missed'}</h2>
        <ul class="fs-reasons">${r.reasons.map((x) => `<li class="${x.startsWith('met') ? 'ok' : 'no'}">${esc(x.replace(/^(met|missed): /, '').replace(/^./, (ch) => ch.toUpperCase()))}</li>`).join('')}</ul>
        <div class="fs-acts"><button class="fs-btn" data-a="retry">Retry</button>${next ? `<button class="fs-btn go" data-a="next">Next: ${esc(next.title)}</button>` : ''}</div>`
      document.body.append(overlay)
    }
    app.endShift = endShift
    const el2 = (o) => o.querySelector('#fs-dlg')
    overlay.addEventListener('click', (e) => {
      const a = e.target.dataset && e.target.dataset.a
      if (a === 'start') app.startShift()
      if (a === 'retry') goTo(contract.id)
      if (a === 'next') goTo(FS.contracts[FS.contracts.indexOf(contract) + 1].id)
    })
    if (contract) {
      if (!ui) app.startShift()
      else {
        const per = contract.trucks || []
        const delivered = per.reduce((a, t) => a + Math.ceil(((t.to - (t.from || 0)) * 60) / t.every - 1e-9) * t.tonnes, 0)
        el2(overlay).innerHTML = `<div class="fs-lab">Contract ${FS.contracts.indexOf(contract) + 1} of ${FS.contracts.length}</div>
          <h2>${esc(contract.title)}</h2><p>${esc(contract.brief || '')}</p>
          <div class="fs-facts">
            <div><span class="fs-lab">Shift</span><b>${fmt(contract.hours || 8)} h · about ${fmt(contract.realMinutes || 10)} min at 1x</b></div>
            <div><span class="fs-lab">Trucks</span><b>${per.map((t) => `${fmt(t.tonnes)} t every ${fmt(t.every)} min`).join(', ')} · ${fmt(delivered)} t by truck, plus ${fmt(contract.pile || 0)} t already on the floor</b></div>
            <div><span class="fs-lab">Mix</span><b>${Object.entries(spec.mix || {}).map(([k, v]) => `${nameOf(k)} ${Math.round(v * 100)} %`).join(' · ')}</b></div>
            <div><span class="fs-lab">Targets</span><b>${Object.entries(contract.targets).map(([k, v]) => `${esc(streamName(k))} ${fmt(v)} t`).join(' · ')}</b></div>
            <div><span class="fs-lab">Buyer purity</span><b>bales count only at ${Math.round(contract.purity * 100)} % or better</b></div>
            <div><span class="fs-lab">Budget</span><b>start with ${eur(sim.money().start)}, spend at most ${eur(contract.budget || 0)}</b></div>
          </div>
          <div class="fs-acts"><button class="fs-btn go" data-a="start">Start shift</button></div>`
        document.body.append(overlay)
      }
    }
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]) }
})(typeof globalThis !== 'undefined' ? globalThis : window)
