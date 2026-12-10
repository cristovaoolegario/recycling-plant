// Recycling machine models for the Kit (task 04). Loaded in the page before the spec.
// Every builder follows the factory look: cream body, one accent colour, moving parts in K.live groups.
// Guarded so the headless check can load the file without a browser.
;(function () {
  if (typeof FactorySkill === 'undefined' || !FactorySkill.Kit) return
  const K = FactorySkill.Kit, T = window.THREE, V = (x, y, z) => K.V(x, y, z), TAU = Math.PI * 2

  /** belt on legs from -L/2 to L/2 at height y; returns nothing (static) */
  function beltOnLegs(g, M, L, y, w) {
    const belt = K.mesh(g, new T.BoxGeometry(L, 0.05, w), K.beltMat(), 0, y, 0)
    belt.userData.keep = true
    const n = Math.max(2, Math.round(L / 1.6))
    for (let i = 0; i <= n; i++) for (const sz of [-1, 1]) K.box(g, 0.08, y, 0.08, M.dark, -L / 2 + (L * i) / n, 0, sz * (w / 2 + 0.05))
    for (const sz of [-1, 1]) K.box(g, L, 0.12, 0.06, M.steel, 0, y - 0.1, sz * (w / 2 + 0.06))
  }

  // ---- trommel screen: a long perforated rotating drum on a tilted frame
  K.def('trommel', (o) => {
    const L = o.length || 6, R = 1.0, d = 2.8
    const g = new T.Group(), M = K.M()
    const body = K.paint(o.color || K.C.cream, 0.5), acc = K.paint(o.accent || '#5f8f4e', 0.45)
    const y = 1.6
    // frame and fines hopper under the drum
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box(g, 0.16, y - 0.2, 0.16, M.dark, sx * (L / 2 - 0.4), 0, sz * (R + 0.15))
    K.box(g, L - 1.2, 0.5, 1.6, body, 0, 0.1, 0, { r: 0.05 })
    K.box(g, L - 1.0, 0.08, 1.8, acc, 0, 0.6, 0, { r: 0.02 })
    // drum (live, spins about x)
    const drum = K.live(K.group(g, 0, y + 0.1, 0))
    const shell = K.paint('#a7adb2', 0.5, 0.5)
    K.cyl(drum, R, L - 0.4, shell, 0, 0, 0, { axis: 'x', seg: 24 })
    const holes = K.paint('#2a2e33', 0.9)
    for (let i = 0; i < 7; i++) for (let j = 0; j < 8; j++) {
      const a = (j / 8) * TAU, x = -L / 2 + 0.7 + i * ((L - 1.4) / 6)
      K.box(drum, 0.22, 0.02, 0.22, holes, x, Math.sin(a) * (R + 0.005) - 0.01, Math.cos(a) * (R + 0.005), { r: 0, rx: -a })
    }
    for (const x of [-L / 2 + 0.5, L / 2 - 0.5]) K.tor(drum, R + 0.02, 0.07, acc, x, 0, 0, { ry: Math.PI / 2 })
    // drive motor
    K.box(g, 0.6, 0.5, 0.5, acc, -L / 2 + 0.4, 0, R + 0.7, { r: 0.04 })
    // in and out chutes
    K.box(g, 0.8, 0.08, 0.9, M.steel, -L / 2 - 0.3, y - 0.25, 0, { rz: -0.3 })
    K.box(g, 0.8, 0.08, 0.9, M.steel, L / 2 + 0.3, y - 0.45, 0, { rz: 0.3 })
    return K.finish({
      g, kind: 'inline', w: L + 1.2, d, h: y + R + 0.4, entry: V(-L / 2 - 0.6, 0.85, 0), exit: V(L / 2 + 0.6, 0.85, 0),
      work: (i, p) => V(-L / 2 + 0.3 + p * (L - 0.6), y - R * 0.55, ((i % 3) - 1) * 0.25 * Math.min(1, p * 4)),
      anim(s) { if (s.state === 'busy' || s.state === 'blocked') drum.rotation.x += s.dt * 1.6 },
    }, o, [-L / 2 + 0.1, y + R + 0.2, -R + 0.2])
  })

  // ---- ballistic separator: an inclined deck of paddles that shake in turn
  K.def('ballistic', (o) => {
    const L = 4.2, d = 2.4
    const g = new T.Group(), M = K.M()
    const body = K.paint(o.color || K.C.cream, 0.5), acc = K.paint(o.accent || '#c07a2a', 0.45)
    K.box(g, L, 0.9, 2.0, body, 0, 0, 0, { r: 0.06 })
    for (const sz of [-1, 1]) K.box(g, L + 0.1, 0.5, 0.1, acc, 0, 0.9, sz * 1.0, { r: 0.02 })
    const deck = []
    const n = 8
    for (let i = 0; i < n; i++) {
      const p = K.live(K.group(g, 0, 1.0, -0.85 + i * (1.7 / (n - 1))))
      K.box(p, L - 0.2, 0.05, 0.18, K.paint('#7b8288', 0.5, 0.4), 0, 0, 0, { rz: -0.18 })
      deck.push(p)
    }
    // eccentric drive at the low end, 2D chute high, 3D chute low
    K.cyl(g, 0.35, 0.3, M.dark, -L / 2 - 0.1, 0.65, 0, { axis: 'z', seg: 16 })
    K.box(g, 0.7, 0.5, 1.2, acc, L / 2 + 0.3, 0.6, 0, { r: 0.04 })
    K.panel(g, -L / 2 - 0.4, 0, -1.3, 0.3, 'bars')
    return K.finish({
      g, kind: 'inline', w: L + 0.8, d, h: 1.9, entry: V(-L / 2 - 0.4, 0.85, 0), exit: V(L / 2 + 0.4, 0.85, 0),
      work: (i, p) => V(-L / 2 + 0.3 + p * (L - 0.6), 1.15 + p * 0.5, ((i % 3) - 1) * 0.25 * Math.min(1, p * 4)),
      anim(s) { const on = s.state === 'busy'; deck.forEach((m, i) => { m.position.y = 1.0 + (on ? Math.max(0, Math.sin(s.t * 9 + i * 1.3)) * 0.08 : 0) }) },
    }, o, [L / 2 - 0.2, 1.4, -1.0])
  })

  // ---- overband magnet: a cross belt with a magnet box hanging over the line
  K.def('magnet', (o) => {
    const L = 3.0, d = 3.0
    const g = new T.Group(), M = K.M()
    const acc = K.paint(o.accent || '#c23b2e', 0.45)
    beltOnLegs(g, M, L, 0.82, 0.9)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box(g, 0.12, 2.4, 0.12, M.dark, sx * 0.7, 0, sz * 1.2)
    K.box(g, 1.6, 0.1, 2.6, M.steel, 0, 2.4, 0)
    K.box(g, 1.1, 0.45, 1.4, acc, 0, 1.75, 0, { r: 0.05 })
    const cross = K.live(K.group(g, 0, 1.65, 0))
    for (let i = 0; i < 8; i++) K.box(cross, 1.2, 0.03, 0.08, M.rubber, 0, 0, -1.3 + i * 0.37)
    // steel cans collect in a skip at the side
    K.box(g, 1.2, 0.7, 0.9, K.paint('#3f6f9e', 0.6), 0, 0, 1.9, { r: 0.04 })
    return K.finish({
      g, kind: 'inline', w: L, d, h: 2.6, entry: V(-L / 2, 0.85, 0), exit: V(L / 2, 0.85, 0),
      work: (i, p) => V(-L / 2 + 0.3 + p * (L - 0.6), 0.85, 0),
      anim(s) { if (s.state === 'busy') cross.children.forEach((m) => { m.position.z += s.dt * 0.8; if (m.position.z > 1.4) m.position.z -= 2.96 }) },
    }, o, [0.6, 2.5, -1.1])
  })

  // ---- eddy current separator: belt ending in a fast spinning rotor and a splitter
  K.def('eddy', (o) => {
    const L = 3.2, d = 2.2
    const g = new T.Group(), M = K.M()
    const body = K.paint(o.color || K.C.cream, 0.5), acc = K.paint(o.accent || '#7a5bb0', 0.45)
    beltOnLegs(g, M, L, 0.82, 1.0)
    K.box(g, 0.9, 1.1, 1.6, body, L / 2 - 0.3, 0, 0, { r: 0.05 })
    const rotor = K.live(K.group(g, L / 2 - 0.3, 1.2, 0))
    K.cyl(rotor, 0.25, 1.2, acc, 0, 0, 0, { axis: 'z', seg: 18 })
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; K.box(rotor, 0.05, 0.04, 1.22, M.chrome, Math.cos(a) * 0.25, Math.sin(a) * 0.25 - 0.02, 0) }
    K.box(g, 0.08, 0.9, 1.4, M.steel, L / 2 + 0.5, 0, 0)
    K.panel(g, -L / 2 - 0.3, 0, -1.0, 0.3, 'graph')
    return K.finish({
      g, kind: 'inline', w: L + 0.8, d, h: 1.8, entry: V(-L / 2, 0.85, 0), exit: V(L / 2 + 0.4, 0.85, 0),
      work: (i, p) => V(-L / 2 + 0.3 + p * (L - 0.6), 0.85, 0),
      anim(s) { if (s.state === 'busy') rotor.rotation.z -= s.dt * 30 },
    }, o, [-L / 2 + 0.2, 1.0, -0.6])
  })

  // ---- picking cabin: a glazed cabin around the belt with pickers inside, at belt height so loads stay on the belt
  K.def('cabin', (o) => {
    const L = o.length || 4.4, d = 3.0
    const g = new T.Group(), M = K.M()
    const body = K.paint(o.color || K.C.cream, 0.5), acc = K.paint(o.accent || '#2f8a7a', 0.45)
    K.box(g, L, 0.06, d, M.steel, 0, 0, 0)
    const belt = K.mesh(g, new T.BoxGeometry(L + 0.6, 0.05, 0.9), K.beltMat(), 0, 0.82, 0)
    belt.userData.keep = true
    K.box(g, L + 0.6, 0.78, 1.0, body, 0, 0, 0, { r: 0.03 })
    const glass = K.glass('#d6ecf2', 0.3)
    for (const sz of [-1, 1]) {
      K.box(g, L, 0.9, 0.08, body, 0, 0, sz * (d / 2 - 0.04))
      const gw = K.box(g, L - 0.2, 1.4, 0.04, glass, 0, 0.9, sz * (d / 2 - 0.04), { r: 0 })
      gw.castShadow = false
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box(g, 0.1, 2.4, 0.1, acc, sx * (L / 2 - 0.05), 0, sz * (d / 2 - 0.05))
    K.box(g, L + 0.1, 0.14, d + 0.1, acc, 0, 2.4, 0, { r: 0.03 })
    // extraction duct on the roof (dust), bins for picked items
    K.cyl(g, 0.18, 0.9, M.steel, -L / 4, 2.5, 0, { seg: 12 })
    for (let i = 0; i < 3; i++) K.bin(g, -L / 2 + 0.8 + i * ((L - 1.6) / 2), 0.06, 1.0, ['#3f6f9e', '#c23b2e', '#5f8f4e'][i], 0.4)
    const people = []
    const n = Math.max(2, Math.min(6, o.pickers || 2))
    const cols = Math.ceil(n / 2)
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1, c = Math.floor(i / 2)
      const p = K.person(g, { seed: (o.seed || 1) * 7 + i, mask: true })
      p.g.position.set(cols === 1 ? 0 : -L / 2 + 0.7 + c * ((L - 1.4) / (cols - 1)), 0.06, side * 0.85)
      p.g.rotation.y = side > 0 ? Math.PI : 0
      K.live(p.g)
      people.push(p)
    }
    return K.finish({
      g, kind: 'inline', w: L + 0.6, d, h: 2.6, entry: V(-L / 2 - 0.3, 0.85, 0), exit: V(L / 2 + 0.3, 0.85, 0),
      work: (i, p) => V(-L / 2 + p * L, 0.85, ((i % 3) - 1) * 0.25 * Math.min(1, p * 4)),
      anim(s) { people.forEach((p, i) => p.pose(s.state === 'busy' ? 'work' : 'stand', s.t + i)) },
    }, o, [L / 2 - 0.1, 2.55, -d / 2 + 0.2])
  })
  for (const n of ['trommel', 'ballistic', 'magnet', 'eddy', 'cabin']) K.inlineNames.add(n)
})()
