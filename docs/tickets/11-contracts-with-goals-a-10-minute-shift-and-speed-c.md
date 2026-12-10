# 11: Contracts with goals, a 10 minute shift and speed controls

**Milestone:** Alpha

**Status:** done

## What to build

A contract is a data file: waste mix, truck schedule, targets per stream, buyer purity and budget. A shift lasts about 10 real minutes at 1x, with pause, 2x and 4x, and ends with win or lose.

## Blocked by

- 10: Money: bale prices, machine costs and landfill fees

## Definition of Done

- [x] Contracts are data files read by both the page and the headless check
- [x] A brief screen shows the contract before the shift starts
- [x] Speed buttons are pause, 1x, 2x and 4x; one shift takes about 10 minutes at 1x
- [x] At shift end the game decides win or lose from targets, purity and budget

## Checks

- [x] Headless: running a contract prints win or lose with the reason
- [x] Timing a shift at 1x in the browser takes 9 to 11 minutes
- [x] Adding a new contract file needs no engine change

## Result

2026-12-10.

A contract is a data file in `game/contracts/` that calls `FactorySkill.contract({...})`. It sets:

- the waste mix, film share and starting intake
- the truck schedule and the tonnes already on the tipping floor
- the targets per stream and the buyer's purity
- the start cash and the budget

`runtime/contract.js` reads it, both in the page and in `scripts/contract.mjs`. The build inlines every file in `game/contracts/`, so a new contract is a new file and nothing else. There are two contracts:

- **First shift:** won with no changes.
- **Plastics week:** more plastics in the mix. At the default 9 t/h the optical sorter runs over its rating, plastics purity drops below 90% and the bales are rejected (0.6 t of 6 t). Turning the intake down to 8 t/h wins it. That is the lesson the contract teaches.

Trucks now feed the tipping floor pile, and the infeed takes from that pile. During a shift, money, bale counts and stream tonnes start from zero. Only bales at the buyer's purity or better count towards a target.

In the page:

- A brief screen shows the contract before the shift starts, and the plant waits until Start shift is pressed.
- The speed bar is pause, 1x, 2x and 4x, where 1x is 48 production seconds per real second, so an 8 h shift lasts 10 minutes.
- The shift runs on the real clock, so a slow frame does not make it longer.
- A Contract card shows the time left and the cash floor. The Streams card shows good tonnes against each target.
- At the end the sim stops exactly at the shift end, and a result screen shows whether the contract was met, with one line per goal, plus Retry and Next contract.
- `?contract=<id>` picks a contract, and `?contract=0` runs the plant freely as before. The older browser checks use the free plant.

Screenshots: `docs/screenshots/11-brief.png`, `11-mid-shift.png`, `11-result.png`.

**Check 1: headless win or lose with reasons.** `npm run contract -- --seed 7`:

```
First shift (first-shift): WIN
  met: Paper and card 37.8 t of 30 t at 90% purity or better
  met: Metals 5.6 t of 4 t at 90% purity or better
  met: Plastics 5.4 t of 4.5 t at 90% purity or better
  met: cash €254,113, must stay at or above €200,000 (budget €50,000)
Plastics week (plastics-week): LOSE
  met: Paper and card 35.7 t of 26 t at 90% purity or better
  met: Metals 5.2 t of 4 t at 90% purity or better
  missed: Plastics 0.6 t of 6 t at 90% purity or better
  met: cash €252,447, must stay at or above €150,000 (budget €100,000)
```

With intake 8 t/h:

```
First shift (first-shift), intake 8 t/h: WIN
  met: Paper and card 33.6 t of 30 t at 90% purity or better
  met: Metals 5.2 t of 4 t at 90% purity or better
  met: Plastics 4.8 t of 4.5 t at 90% purity or better
  met: cash €253,386, must stay at or above €200,000 (budget €50,000)
Plastics week (plastics-week), intake 8 t/h: WIN
  met: Paper and card 28.7 t of 26 t at 90% purity or better
  met: Metals 4.8 t of 4 t at 90% purity or better
  met: Plastics 7.5 t of 6 t at 90% purity or better
  met: cash €253,320, must stay at or above €150,000 (budget €100,000)
```

**Check 2: a 1x shift in the browser takes 9 to 11 minutes.** `npm run check:shift-live` (Playwright, real page clock, not film mode):

```
page ready in 10 s
PASS  brief screen shows the contract: CONTRACT 1 OF 2 / First shift
PASS  speed bar: || 1x 2x 4x
PASS  the shift clock waits on the brief screen
PASS  pause holds the shift clock (10800 → 10800)
PASS  shift at 1x took 10.60 min of play (10.77 min on the wall clock, less the 10 s pause; page counted 10.00 min; 272 frames, 2.38 s each)
PASS  the sim stopped at the end of the shift (0.000000 s past it)
PASS  result screen: Contract met, 4 reasons
PASS  page result equals the headless runner: WIN
      met: Paper and card 37.8 t of 30 t at 90% purity or better
      met: Metals 5.6 t of 4 t at 90% purity or better
      met: Plastics 5.4 t of 4.5 t at 90% purity or better
      met: cash €254,113, must stay at or above €200,000 (budget €50,000)
PASS  no page errors
shift-live ok
```

The first run took 12.8 minutes. Frames in the sandbox take about 2.4 s each, and the frame loop capped each step at 2 s, so time was lost. The shift now follows the real clock. Time while the tab is hidden still does not count.

**Check 3: a new contract file needs no engine change.** `npm run check:contracts` (also in CI) copies `game/` to a temp folder, adds `99-test-night.js`, and checks two things: the runner plays it and the build inlines it, and no file in `runtime/` or `scripts/` changed.

```
PASS  2 contracts loaded from 2 files
PASS  first-shift: WIN with 4 reasons (all goals met)
PASS  plastics-week: LOSE with 4 reasons (missed: Plastics 0.6 t of 6 t at 90% purity or better)
PASS  first-shift: winnable on seed 7 with {}
PASS  plastics-week: winnable on seed 7 with {"intake":8000}
PASS  first-shift: 8 h shift at 1x (48 production s per real s) lasts 10 min
PASS  plastics-week: 8 h shift at 1x (48 production s per real s) lasts 10 min
PASS  a contract without targets is refused: "contract broken: missing targets"
PASS  new contract file runs headless: Test night (test-night): WIN
PASS  the build inlines the new contract file next to the others
PASS  no engine file changed (runtime/, scripts/)
contracts ok
```

The other checks still pass: `check`, `check:examples`, `check:intake`, `check:split`, `check:streams`, `check:purity` (0 FAIL), `check:money` (0 FAIL), `check:research` and `check:visual` (0 of 641,444 token frames off the belts).
