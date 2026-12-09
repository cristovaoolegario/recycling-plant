// "a recycling plant that sorts 10 tonnes of mixed household recyclables an hour"
// Sample for the Recycling Plant game. The factory engine has one sink, so this models the
// container line: everything that is not a container is removed along the way (counted as
// "scrap" by the engine, but in the game these become the paper, fines and residue streams).
// One token = one 100 kg load of material on the belt.
FactorySkill.define({
  id: 'recycling-plant',
  prompt: 'a recycling plant that sorts 10 tonnes of mixed recyclables an hour',
  title: 'Recycling plant: container line',
  product: { name: 'load', unit: 'kg', perToken: 100 },
  demand: { perHour: 2400 },
  calendar: { shifts: 2, hoursPerShift: 8, startHour: 6 },
  sizing: { targetUtil: 0.85 },
  intake: { perHour: 9000 },     // kg per production hour off the tipping floor; the player changes it in the HUD
  seed: 7,
  stations: [
    { id: 'tip', name: 'Tipping floor + infeed', machine: 'kitting', ct: 34, cv: 0.15, buffer: 16, input: 'truck', stage: 'mixed',
      note: 'wheel loader into a metering bin, about 10 t/h (typical single-stream MRF)' },
    { id: 'bag', name: 'Bag opener', machine: 'rollers', ct: 30, cv: 0.05, buffer: 10, stage: 'mixed', mtbf: 6 * 3600, mttr: 20 * 60,
      note: 'rotating shaft bag splitter, 12 t/h rated (typical)' },
    { id: 'pre', name: 'Pre-sort cabin', machine: 'cabin', ct: 40, cv: 0.18, buffer: 10, yield: 0.95, stage: 'mixed', operators: 0, look: { pickers: 2 },
      note: 'pickers pull bulky items, film and hazards; about 5% removed (typical)' },
    { id: 'trom', name: 'Trommel screen', machine: 'trommel', ct: 90, cv: 0.03, perMachine: 4, buffer: 10, yield: 0.85,
      stage: 'mixed', mtbf: 4 * 3600, mttr: 25 * 60, length: 6,
      note: 'removes fines and glass shards under 50 mm (about 15%); film wraps the drum, hence the short MTBF' },
    { id: 'ball', name: 'Ballistic separator', machine: 'ballistic', ct: 28, cv: 0.04, buffer: 10, yield: 0.45, stage: 'containers',
      mtbf: 8 * 3600, mttr: 20 * 60, note: 'splits flat 2D paper and card (about 55%) from rolling 3D containers' },
    { id: 'mag', name: 'Overband magnet', machine: 'magnet', ct: 70, cv: 0.03, buffer: 8, stage: 'containers',
      note: 'pulls steel cans; kept on this line for the sample (the game splits it into its own stream)' },
    { id: 'eddy', name: 'Eddy current separator', machine: 'eddy', ct: 60, cv: 0.03, buffer: 8, stage: 'containers',
      mtbf: 10 * 3600, mttr: 20 * 60, note: 'spinning magnetic rotor throws aluminium cans off the belt; kept on this line for the sample' },
    { id: 'opt', name: 'Optical sorter (NIR)', machine: 'vision', ct: 75, cv: 0.04, buffer: 8, yield: 0.92, stage: 'containers',
      mtbf: 12 * 3600, mttr: 15 * 60, note: 'near-infrared sorter, 90 to 95% purity at rated load; rejects go to residue' },
    { id: 'qc', name: 'QC picking cabin', machine: 'cabin', ct: 85, cv: 0.15, buffer: 8, yield: 0.95, stage: 'containers', operators: 0, look: { pickers: 2 },
      note: 'pickers take out the last wrong items before baling' },
    { id: 'baler', name: 'Two-ram baler', machine: 'press', ct: 240, cv: 0.05, batch: 5, buffer: 12, stage: 'bale',
      mtbf: 5 * 3600, mttr: 30 * 60, note: 'about 500 kg bales, 4 min a bale (typical)' },
  ],
  stages: {
    truck: { shape: 'crate', color: '#7c8a6e' },
    mixed: { shape: 'bag', color: '#6f8f5a' },
    containers: { shape: 'tote', color: '#3c7fb8' },
    bale: { shape: 'box', color: '#d1a54a', scale: 1.2 },
  },
})
