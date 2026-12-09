# Recycling Plant: grill-me interview log

Started 2026-12-09. Skills: grill-me / grilling and to-spec (github.com/mattpocock/skills), factory-skill (github.com/AirsupHQ/factory-skill).
Starting point: Game delivery plans doc https://claude.ai/artifact/1Mf7gfn2z23CoMPCmjQTvj

## Round 1 (answered 2026-12-09)
- Q1 Player role: plant manager who sizes and tunes the line (management sim with time speed-up). AGREED
- Q2 Structure: scenario contracts, one shift each with a goal; sandbox later (contracts at Alpha, sandbox at Beta). AGREED
- Q3 Streams at launch: 4 (paper/cardboard, plastics, metals, residue); glass etc. later. AGREED
- Q4 Fixed route vs free placement: OPEN (asked to re-explain)
- Q5 Engine: fork factory-skill runtime (MIT), extend DES with stream splitting; fallback own engine reusing its art. AGREED
- Q6 Realism: real recycling-plant numbers, simplified, never invented. AGREED
- Q7 Platform: browser only for now; no phone/touch commitment. ANSWERED "just browser first"
- Q8 Builder: Claude in a new private GitHub repo under the person's account. AGREED
- Q4 (re-explained): fixed process chain; player sets how much of each step (machine counts, upgrades, intake rate, buffers), not where it goes. Optional branches (e.g. glass vs film line) later. AGREED

## Round 2 (answered 2026-12-09)
- Q9 Win: bale target tonnage per stream at or above buyer purity, within budget. AGREED
- Q10 Money: bales pay by stream and purity; machines cost to buy and run; residue pays a landfill fee per tonne. AGREED
- Q11 Core tension: sorters above rated load lose purity before they jam. AGREED
- Q12 Trouble: Alpha has jams (overload, film wrapping) and contaminated loads; Beta adds lithium battery fires. AGREED
- Q13 Waste mix and truck arrivals set per contract; seasonal mixes. Person likes it. FUTURE idea: themed weather tied to plant location.
- Q14 Shift about 10 real minutes at 1x, with pause, 2x, 4x. AGREED

## Round 3 (answered 2026-12-09)
- Q15 Campaign: one growing plant, money and machines carry over. AGREED. FUTURE: expansion per country / states within a country.
- Q16 Hand-picking cabin with hired pickers at Beta. AGREED
- Q17 End-of-shift report (tonnes, purity, cash, top 3 throughput losses). AGREED, plus person asked for worker wellness (see round 4).
- Q18 Keep tilt-shift look, add recycling machine models (trommel, ballistic separator, magnet, eddy current, baler). AGREED. Person wants innovative tech researched for later versions.
- Q19 Light "did you know" facts on unlock. AGREED
- Q20 Free game, hosted on GitHub Pages.
- Q21 Testing: the factory skill's headless check script for now; browser tests later, optional.

## Round 4 (answered 2026-12-09)
- Q22 Worker wellness per picker crew (belt speed, overtime, dust, noise down; breaks, ventilation, PPE up); low wellness = slower, less accurate picks, sick days, incidents; shown in shift report; Beta. AGREED
- Q23 Public repo (GitHub Pages is free only for public repos). AGREED
- Q24 Innovative tech research tree after First stable: AI robotic pickers first, hyperspectral cameras, digital watermark sorting, X-ray/laser alloy sorting, chemical recycling. AGREED
- Q25 One generic region at launch; country/state expansions after First stable. AGREED

Frontier empty. Spec: spec.md in this folder.
