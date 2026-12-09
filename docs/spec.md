# Recycling Plant: game spec

Status: draft for review, 2026-12-09. Written with the to-spec skill from the grill-me interview in [grill-me-log.md](grill-me-log.md). It builds on the Recycling Plant section of the [Game delivery plans](https://claude.ai/artifact/1Mf7gfn2z23CoMPCmjQTvj) doc. Numbers marked *typical* are starting values to check against real plant data before balancing.

## Problem Statement

Recycling looks simple from the kerb, but a sorting plant is a tight, noisy chain of machines. Push more waste through and quality drops, a single slow baler backs up the whole line, and the people picking by hand pay for a belt that runs too fast. No browser game today lets a player run that chain with honest numbers and feel why a plant jams, why a bale gets rejected, or why "just landfill it" costs money. The player wants a short, readable management game that is fun to tune and quietly teaches how real recycling works.

## Solution

Recycling Plant is a free browser game, hosted on GitHub Pages. The player is the manager of a single material recovery plant shown as a live 3D tilt-shift miniature. Mixed waste arrives by truck. The process chain is fixed: tipping floor, bag opener, screen, sorters for paper, plastics and metals, residue, and balers. The player decides how much of each step they have and how hard they run it: machine counts and upgrades, intake rate, buffer sizes, and later pickers and their working conditions.

Each **contract** is one shift, about 10 real minutes at 1x speed. To win, the player bales a target tonnage per stream at or above the buyer's purity level, within budget. Above its rated load a sorter first loses purity and then jams, and that trade-off is the core of the game. Money and machines carry over, so the plant grows through a campaign. After each shift a report explains what happened, including how the workers are doing.

Under the scene runs a fork of the factory-skill discrete event simulation (DES), extended so that one stream can split into several outputs. Every number on screen comes from the simulation.

## User Stories

### Starting and playing a shift
1. As a player, I want to open the game from a link in my desktop browser with no install, so that I can start in seconds.
2. As a player, I want to see my plant as a 3D miniature with waste moving on belts, so that I can understand the process at a glance.
3. As a new player, I want a short guided first contract, so that I learn intake, sorters, buffers and balers one at a time.
4. As a player, I want to read a contract brief before the shift (waste mix, truck schedule, targets per stream, buyer purity, budget), so that I can plan my line.
5. As a player, I want to pause, play at 1x, 2x and 4x, so that I can think during busy moments and skip quiet ones.
6. As a player, I want a shift to last about 10 minutes at 1x, so that a contract fits a short session.
7. As a player, I want a clock showing shift time left, so that I can pace my production.

### Tuning the line
8. As a player, I want to click any station and see its machines, load, purity, utilisation and buffer, so that I know how it is doing.
9. As a player, I want to add or remove machines at a station, so that I can fix a bottleneck.
10. As a player, I want to upgrade a machine to a faster or more accurate model, so that I can improve a step without adding floor space.
11. As a player, I want to set the intake rate from the tipping floor, so that I can trade throughput for quality.
12. As a player, I want to resize buffers, so that the line absorbs surges from truck arrivals.
13. As a player, I want to see how a change would affect the shift before I pay for it, so that I can make informed decisions.
14. As a player, I want the bottleneck station highlighted, so that I know where to look first.
15. As a player, I want each station's time split into busy, blocked, starved and down, so that I can tell a slow machine from a starved one.

### Sorting, purity and jams
16. As a player, I want mixed waste to split into paper and cardboard, plastics, metals and residue, so that each stream builds its own bales.
17. As a player, I want a sorter's purity to fall when it runs above its rated load, so that pushing harder has a visible quality cost.
18. As a player, I want a sorter to jam when it is overloaded for too long, so that ignoring warnings has consequences.
19. As a player, I want film to sometimes wrap the screen and stop it, so that I learn why real plants pull film early.
20. As a player, I want contaminated loads to arrive now and then (food-soiled paper, wrong items), so that I have to react mid-shift.
21. As a player, I want to see each stream's purity live, so that I know whether its bales will be accepted.
22. As a player, I want a bale below the buyer's purity to be downgraded or rejected, so that quality matters as much as tonnage.
23. As a player (Beta), I want lithium batteries in the waste to occasionally start a fire, so that safety becomes part of running the plant.

### Money
24. As a player, I want bales to earn money by stream and purity, so that cleaner material pays better.
25. As a player, I want machines to cost money to buy and to run per hour, so that over-building is not free.
26. As a player, I want residue to cost a landfill fee per tonne, so that dumping everything as residue is a losing move.
27. As a player, I want to see cash in and out during the shift, so that I can stay within budget.

### Contracts and campaign
28. As a player, I want each contract to have its own waste mix and truck arrival pattern, so that each contract plays differently.
29. As a player, I want seasonal mixes (such as lots of cardboard after Christmas), so that the world feels alive.
30. As a player, I want one plant across the campaign, with money and machines carrying over, so that I see it grow.
31. As a player, I want contracts to unlock in order with harder targets, so that difficulty ramps up.
32. As a player, I want my campaign saved in the browser, so that I can come back later.
33. As a player (Beta), I want a sandbox mode with free money and a waste mix I choose, so that I can experiment.

### Shift report and learning
34. As a player, I want an end-of-shift report with tonnes and purity per stream, cash in and out, and whether I won, so that I know how I did.
35. As a player, I want the report to name the top 3 causes of lost throughput (such as "baler blocked 22% of the shift"), so that I can explain why my line jammed.
36. As a player, I want a one-line "did you know" fact when I unlock a machine, so that I learn real recycling without being lectured.

### People (Beta)
37. As a player, I want to build a hand-picking cabin and hire pickers to clean a stream, so that I have a cheap but slow way to raise purity.
38. As a player, I want each picker crew to have a wellness level, so that the people in my plant matter.
39. As a player, I want wellness to drop with a fast belt, overtime, dust and noise, so that pushing the line has a human cost.
40. As a player, I want to raise wellness with breaks, ventilation and protective gear, so that I can invest in my crew.
41. As a player, I want low wellness to cause slower, less accurate picking, sick days and incidents, so that neglect shows up in results.
42. As a player, I want wellness in the shift report next to tonnes and money, so that I weigh all three.

### Look and sound
43. As a player, I want the factory skill's tilt-shift miniature look, with recycling machines (trommel, ballistic separator, magnet, eddy current separator, optical sorter, baler), so that the plant looks real and charming.
44. As a player (Beta), I want plant sounds that change with load, so that I can hear trouble coming.

### Later versions (after First stable)
45. As a player, I want a research tree of new technology (AI robotic pickers first, then hyperspectral cameras, digital watermark sorting, X-ray and laser alloy sorting, chemical recycling), so that the late game has new goals.
46. As a player, I want expansions per country or state, each with its own waste mix, prices, rules such as bottle deposit schemes, and weather, so that I can run plants in new places.
47. As a player, I want optional branches in the chain, such as a glass line or a film line, so that I can specialise my plant.

### Developer
48. As the developer, I want to run a contract headless from the command line with a fixed seed, so that I can check balance without a browser.
49. As the developer, I want each contract defined as a data file, so that adding a contract needs no engine change.
50. As the developer, I want every push to the main branch to publish the game to GitHub Pages, so that the live link is always current.

## Implementation Decisions

- **Engine: a fork of factory-skill.** Fork the AirsupHQ/factory-skill runtime (MIT, v0.1.0) into a new public GitHub repo under the person's account, and keep the MIT notice. The page stays one self-contained HTML file of about 1 MB (three.js, the DES, the HUD), built with Node 20+ and run offline in a WebGL2 browser. Fallback if the DES can't be extended cleanly: a custom simulation that reuses only the kit and the look modules.
- **The main engine change is splitting.** Today the model is a tree into one sink. Add a split station: one input, several outputs, and a share per output that comes from the waste mix and the sorter's recovery rate. Each output feeds its own chain to its own baler. Wrong items carried into a stream count against its purity.
- **Load-dependent purity.** Each sorter has a rated load in tonnes per hour (*typical* optical sorter purity at rated load is 90 to 95%). Above rated load, purity falls along a curve. Past a jam threshold held for a set time, the sorter has a jam failure (MTTR applies). Film wrapping on the screen is a separate failure mode whose rate grows with the film share of the mix.
- **Fixed chain, tuned by the player.** Stations, in order: tipping floor (intake rate), bag opener, trommel or screen, ballistic separator (2D and 3D split), magnet (steel), eddy current separator (aluminium), optical sorters (plastics, paper), residue, balers per stream. Player levers: machine count, upgrade tier, intake rate, buffer size, and at Beta the picking cabin. The player never places machines; floor slots are reserved per station, as in factory-skill.
- **The game layer sits on top of the DES and does not replace it.** A contract module (brief, targets, purity thresholds, budget, waste mix, truck schedule, events), an economy module (bale prices by stream and purity grade, capex, opex per hour, landfill fee), a campaign module (unlocks, carry-over, save in browser local storage), and a report module (per-stream results plus top-3 loss causes taken from the DES state times).
- **Contracts are data.** Each contract is a spec file in the same style as factory-skill's `define` with game fields added. The same file runs headless and in the page.
- **Real numbers, simplified.** Throughputs, purities, prices and fees come from real plant practice and are marked *typical* where estimated. They are never tuned to make a nicer result. Balance comes from targets and budgets, not from fake machine numbers.
- **New kit models** for the trommel, ballistic separator, magnet, eddy current separator and picking cabin, defined with `Kit.def`. The optical sorter uses the existing `vision` model and the baler uses `press`.
- **Wellness (Beta).** Each picker crew has a value from 0 to 100. Belt speed over rated, overtime, dust and noise lower it; breaks, ventilation and protective gear raise it. Picking speed and accuracy scale with it, and below set thresholds there is a chance of sick days or incidents.
- **Platform.** Desktop browser only; phone and touch are not planned. Hosted on GitHub Pages from the public repo, published by a GitHub Actions workflow on pushes to the main branch.
- **Free, MIT.** No monetisation.

### Milestones (updated from the delivery plan)

| Milestone | Scope | Done when |
|---|---|---|
| Pre-Alpha | Fork, recycling chain with stock and new kit machines, single sink as today (all output to one baler), intake and machine counts as the only controls | Pushing intake above capacity visibly jams the line and the HUD shows it; page live on GitHub Pages |
| Alpha | Split station in the DES, 4 streams, load-dependent purity, jams and film wrap, contaminated loads, economy, contracts as data, shift report, 3 to 5 contracts, campaign save | One campaign of contracts is playable; the split and purity are checked headless |
| Beta | Picking cabin and wellness, battery fires, seasonal mixes, sandbox, 8+ contracts, "did you know" facts, sound, tutorial, balance pass | Testers can explain from the report why their line jammed |
| First stable | Performance mode for weaker GPUs, accessibility pass, polish, public link | Runs without console errors on Chrome, Firefox and Safari desktop |
| After stable | Research tree (AI pickers first), country and state expansions with weather, optional glass and film lines | Planned separately |

## Testing Decisions

- **One seam: the headless check script.** Extend factory-skill's `check.mjs` so that it loads a contract file, runs one shift with a fixed seed, and prints tonnes and purity per stream, money, jams, failures and the top loss causes. Tests assert on that output only, never on engine internals.
- **What a good test looks like:** given a contract and a seed, the result is the same every run. It checks behaviour the player can see, for example "at 120% of rated load the plastics sorter's purity is below 90%", "landfilling everything loses money on contract 1", or "adding a baler moves the bottleneck".
- **What gets tested:** the split station (stream shares add up to the input), load-dependent purity, the economy totals, contract win and lose, and wellness effects once they exist.
- **Prior art:** factory-skill's own `check.mjs` and its `evals` folder.
- **Browser tests:** not required now. One screenshot check per build with `capture.mjs` is enough. Playwright tests can come later and are optional.

## Out of Scope

- Free placement of machines and conveyors (Factorio style).
- Phone and touch layouts.
- Monetisation, accounts and online features.
- Multiplayer.
- Until after First stable: the innovative tech research tree, country and state expansions, location-based weather, and the glass and film branches.

## Further Notes

- Main risk: the DES is a tree into one sink. If splitting can't be added cleanly, use the fallback above and keep the art.
- The first Port Logistics milestone reuses the same fork, so the split work should be written to be reused.
- Tech references for later: [NIST on robotic sorting in MRFs](https://www.nist.gov/publications/robotic-sorting-and-artificial-intelligence-material-recovery-facilities-mixed-methods), [Plastics Technology on advanced sorting](https://ptonline.com/articles/recycling-whats-ahead-in-advanced-sorting-technology), [Resource Recycling on AI and robotics in MRFs](https://resource-recycling.com/recycling/2026/02/12/the-cyber-physical-mrf-ai-and-robotics-reshape-e-waste-recovery/).
- Price, fee and throughput values still need a short research pass before Alpha balancing.
