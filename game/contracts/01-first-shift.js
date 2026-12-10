// Contract 1: a calm first shift. Steady trucks, the usual mix, modest targets.
FactorySkill.contract({
  id: 'first-shift',
  order: 1,
  title: 'First shift',
  brief: 'The council sends a steady stream of household recycling: one 3 t truck every 20 minutes. Keep the line running, keep the sorters near their rated load and bale enough of each material for the buyers.',
  hours: 8,
  realMinutes: 10,
  mix: { paper: 0.55, plastics: 0.10, metals: 0.08, glassFines: 0.12, contamination: 0.15 },
  film: 0.06,
  trucks: [{ from: 0, to: 8, every: 20, tonnes: 3 }],
  pile: 10,
  intake: 9000,
  targets: { paper: 30, metals: 4, plastics: 4.5 },
  purity: 0.9,
  startCash: 250000,
  budget: 50000,
})
