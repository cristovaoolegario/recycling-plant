// "a recycling plant that sorts 9 tonnes of mixed household recyclables an hour"
// Recycling Plant (task 08): the line sorts mixed recyclables into four streams, each with its own baler or
// compactor: paper and card, metals, plastics and residue. Sorters split the flow by the waste mix
// (docs/research/plant-numbers.md). Items the pickers pull and the fines the trommel screens out drop into
// red bins and go to landfill with the residue.
// One token = one 100 kg load of material on the belt.
FactorySkill.define({
  id: 'recycling-plant',
  prompt: 'a recycling plant that sorts 9 tonnes of mixed recyclables an hour into four streams',
  title: 'Recycling plant: four streams',
  product: { name: 'load', unit: 'kg', perToken: 100 },
  demand: { perHour: 7400 },     // kg per hour leaving the four output lines (sizing target)
  calendar: { shifts: 2, hoursPerShift: 8, startHour: 6 },
  sizing: { targetUtil: 0.85 },
  intake: { perHour: 9000 },     // kg per production hour off the tipping floor; the player changes it in the HUD
  seed: 7,
  layout: { maxCols: 12 },
  // waste mix by weight (research sheet); split shares name these keys
  mix: { paper: 0.55, plastics: 0.10, metals: 0.08, glassFines: 0.12, contamination: 0.15 },
  // share of plastic film in the input (part of the contamination); film wraps the trommel (task 09)
  film: 0.06,
  // Sorters (task 09): `sort.rated` is the rated load in kg/h. Purity is `sort.purity` at or under it and drops
  // 1 point per 5% over (research sheet, typical). Above 130% of rated for an hour the sorter jams for about
  // 20 minutes. `sort.pull` names the outputs the sorter pulls material into; wrong items end up there.
  // the four streams shown in the HUD: name, last station, and whether picked-out rejects count in it
  streams: [
    { id: 'paper', name: 'Paper and card', sink: 'paperBaler' },
    { id: 'metals', name: 'Metals', sink: 'metalBaler' },
    { id: 'plastics', name: 'Plastics', sink: 'plasticBaler' },
    { id: 'residue', name: 'Residue (landfill)', sink: 'residue', rejects: true },
  ],
  stations: [
    { id: 'tip', name: 'Tipping floor + infeed', machine: 'kitting', ct: 30, cv: 0.15, buffer: 16, input: 'truck', stage: 'mixed',
      note: 'wheel loader into a metering bin, about 12 t/h (typical single-stream MRF)' },
    { id: 'bag', name: 'Bag opener', machine: 'rollers', ct: 30, cv: 0.05, buffer: 10, stage: 'mixed', mtbf: 6 * 3600, mttr: 20 * 60,
      note: 'rotating shaft bag splitter, 12 t/h rated (typical)' },
    { id: 'pre', name: 'Pre-sort cabin', machine: 'cabin', ct: 36, cv: 0.18, buffer: 10, yield: 0.95, stage: 'mixed', operators: 0, look: { pickers: 2 }, servers: 1,
      note: 'pickers pull bulky items, film and hazards; about 5% removed to landfill (typical). About 10 t/h, so it is the first to jam when intake rises' },
    { id: 'trom', name: 'Trommel screen', machine: 'trommel', ct: 90, cv: 0.03, perMachine: 4, buffer: 10, yield: 0.88,
      stage: 'mixed', mtbf: 4 * 3600, mttr: 25 * 60, length: 6, wrap: { film: 0.06 },
      note: 'screens out glass and fines under 50 mm (the 12% glass and fines in the mix) to landfill; film wraps the drum, hence the short MTBF' },
    { id: 'ball', name: 'Ballistic separator', machine: 'ballistic', ct: 28, cv: 0.04, buffer: 10, stage: 'containers',
      mtbf: 8 * 3600, mttr: 20 * 60, split: { paperBaler: 'paper', mag: ['plastics', 'metals', 'contamination'] },
      sort: { rated: 7500, purity: 0.92, pull: ['paperBaler'] },
      note: 'flat 2D paper and card go to the paper baler; rolling 3D containers carry on' },
    { id: 'paperBaler', name: 'Paper baler', machine: 'press', ct: 300, cv: 0.05, batch: 7, buffer: 14, stage: 'paperBale', after: 'ball',
      mtbf: 5 * 3600, mttr: 30 * 60, note: 'two-ram baler, 700 kg paper bales (research sheet)' },
    { id: 'mag', name: 'Overband magnet', machine: 'magnet', ct: 70, cv: 0.03, buffer: 8, stage: 'containers', after: 'ball',
      note: 'lifts steel cans off the belt; they join the aluminium at the metals baler' },
    { id: 'eddy', name: 'Eddy current separator', machine: 'eddy', ct: 60, cv: 0.03, buffer: 8, stage: 'containers',
      mtbf: 10 * 3600, mttr: 20 * 60, split: { metalBaler: 'metals', opt: ['plastics', 'contamination'] },
      sort: { rated: 2800, purity: 0.93, pull: ['metalBaler'] },
      note: 'spinning magnetic rotor throws aluminium cans off the belt; steel and aluminium go to the metals baler' },
    { id: 'metalBaler', name: 'Metals baler', machine: 'press', ct: 240, cv: 0.05, batch: 4, buffer: 8, stage: 'metalBale', after: 'eddy',
      note: '400 kg metal bales (research sheet)' },
    { id: 'opt', name: 'Optical sorter (NIR)', machine: 'vision', ct: 75, cv: 0.04, buffer: 8, stage: 'containers', after: 'eddy',
      mtbf: 12 * 3600, mttr: 15 * 60, split: { qc: 'plastics', residue: 'contamination' },
      sort: { rated: 2100, purity: 0.92, pull: ['qc'] },
      note: 'near-infrared sorter blows plastics off the belt; what is left is residue' },
    { id: 'qc', name: 'QC picking cabin', machine: 'cabin', ct: 85, cv: 0.15, buffer: 8, yield: 0.95, stage: 'containers', operators: 0, look: { pickers: 2 },
      after: 'opt', note: 'pickers take out the last wrong items before baling; they go to landfill' },
    { id: 'plasticBaler', name: 'Plastics baler', machine: 'press', ct: 240, cv: 0.05, batch: 3, buffer: 8, stage: 'plasticBale', after: 'qc',
      mtbf: 5 * 3600, mttr: 30 * 60, note: '270 kg plastic bales (research sheet)' },
    { id: 'residue', name: 'Residue compactor', machine: 'press', ct: 300, cv: 0.05, batch: 10, buffer: 10, stage: 'residueBale', after: 'opt',
      note: 'compacts what is left into a roll-off container for landfill' },
  ],
  stages: {
    truck: { shape: 'crate', color: '#7c8a6e' },
    mixed: { shape: 'bag', color: '#6f8f5a' },
    containers: { shape: 'tote', color: '#7fa6bf' },
    paperBale: { shape: 'box', color: '#c9a46a', scale: 1.2 },
    metalBale: { shape: 'box', color: '#a3acb4', scale: 1.2 },
    plasticBale: { shape: 'box', color: '#2f6fd0', scale: 1.2 },
    residueBale: { shape: 'box', color: '#5b4e45', scale: 1.2 },
  },
})
