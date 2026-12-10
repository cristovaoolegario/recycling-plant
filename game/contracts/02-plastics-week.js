// Contract 2: a plastics drive fills the trucks with more plastic. At the usual intake the optical sorter runs
// over its rated load and plastics purity falls below the buyer's level; the player has to find the intake that
// keeps it clean, and still bale enough paper.
FactorySkill.contract({
  id: 'plastics-week',
  order: 2,
  title: 'Plastics week',
  brief: 'The council ran a plastics campaign, so this week\'s trucks carry more plastic bottles and pots. The plastics buyer wants 90% purity. Watch the optical sorter: above its rated load its purity drops fast.',
  hours: 8,
  realMinutes: 10,
  mix: { paper: 0.52, plastics: 0.13, metals: 0.08, glassFines: 0.12, contamination: 0.15 },
  film: 0.07,
  trucks: [{ from: 0, to: 8, every: 20, tonnes: 3 }],
  pile: 10,
  intake: 9000,
  targets: { paper: 26, metals: 4, plastics: 6 },
  purity: 0.9,
  startCash: 250000,
  budget: 100000,
})
