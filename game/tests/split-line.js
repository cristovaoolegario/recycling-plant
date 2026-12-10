// Test line for task 07 (split station). Not part of the game build: scripts/split-check.mjs runs it headless.
// tip -> bag opener -> sorter that splits the flow by the waste mix -> one output line per material.
// One token = 100 kg. Demand is the total of all outputs.
FactorySkill.define({
  id: 'split-line',
  prompt: 'a sorting line that splits mixed recyclables into five outputs',
  title: 'Split test line',
  product: { name: 'load', unit: 'kg', perToken: 100 },
  demand: { perHour: 6000 },
  calendar: { shifts: 2, hoursPerShift: 8, startHour: 6 },
  sizing: { targetUtil: 0.85 },
  seed: 11,
  // waste mix by weight (docs/research/plant-numbers.md); split shares name these keys
  mix: { paper: 0.55, plastics: 0.10, metals: 0.08, glassFines: 0.12, contamination: 0.15 },
  stations: [
    { id: 'tip', name: 'Tipping floor + infeed', machine: 'kitting', ct: 34, cv: 0.15, buffer: 16, stage: 'mixed' },
    { id: 'bag', name: 'Bag opener', machine: 'rollers', ct: 30, cv: 0.05, buffer: 10, stage: 'mixed' },
    { id: 'sort', name: 'Sorter', machine: 'vision', ct: 20, cv: 0.04, buffer: 10, stage: 'mixed',
      split: { paperBaler: 'paper', plasticBaler: 'plastics', metalBaler: 'metals', fines: 'glassFines', residue: 'contamination' } },
    { id: 'paperBaler', name: 'Paper baler', machine: 'press', ct: 300, cv: 0.05, batch: 3, buffer: 14, stage: 'paper', after: ['sort'] },
    { id: 'plasticBaler', name: 'Plastics baler', machine: 'press', ct: 200, cv: 0.05, batch: 3, buffer: 8, stage: 'plastics', after: ['sort'] },
    { id: 'metalBaler', name: 'Metals baler', machine: 'press', ct: 200, cv: 0.05, batch: 4, buffer: 8, stage: 'metals', after: ['sort'] },
    { id: 'fines', name: 'Fines bunker', machine: 'kitting', ct: 40, cv: 0.1, buffer: 8, stage: 'fines', after: ['sort'] },
    { id: 'residue', name: 'Residue compactor', machine: 'press', ct: 60, cv: 0.05, buffer: 8, stage: 'residue', after: ['sort'] },
  ],
  stages: {
    mixed: { shape: 'bag', color: '#6f8f5a' },
    paper: { shape: 'box', color: '#d1a54a' },
    plastics: { shape: 'tote', color: '#3c7fb8' },
    metals: { shape: 'box', color: '#9aa3ab' },
    fines: { shape: 'bag', color: '#8a7f70' },
    residue: { shape: 'bag', color: '#5a5a5a' },
  },
})
