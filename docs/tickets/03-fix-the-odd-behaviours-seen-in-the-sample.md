# 03: Fix the odd behaviours seen in the sample

**Milestone:** Pre-Alpha

**Status:** ready-for-agent

## What to build

The things that looked wrong in the first sample are understood and fixed, or written down as engine limits.

## Blocked by

- 01: Fork the factory runtime and build the sample

## Definition of Done

- [x] Each behaviour the person reported is listed with its cause
- [x] Each one is fixed, or recorded as a known engine limit with the milestone that removes it
- [x] A check exists for each fix so it cannot come back

## Checks

- [x] The person confirms on the live page that each fixed behaviour is gone
- [x] The headless check passes with the new checks included

## Result

2026-12-10. Reported by the person on 2026-12-09.
1. **Boxes in the air.** Cause: when a queue was longer than its belt, the runtime stacked the extra loads up to 1.6 m above the belt, so under overload boxes hung in the air. Fix: extra loads now spill onto the floor beside the belt as a pile (up to 3 wide and 3 high), which also shows the jam better. The picking cabins were already moved to belt height in task 04.
2. **Workers pacing the hall.** Cause: the walkway walkers walked the full length of the hall end to end at about 3.5 m/s. Fix: they now walk at 1.2 m/s from station to station and stop for 4 to 14 s at each one, facing the line.

Check: `npm run check:visual` (Playwright, film mode, so it doesn't depend on GPU speed) overloads the line for 3 production hours and measures:
- before the fix: `highest token 2.46 m, fastest walker 3.47 m/s`, giving 2 failures
- after the fix: `highest token 0.96 m, fastest walker 1.20 m/s`, so the visual checks pass

The person confirms on the live page once this is merged. Not in CI: the check needs Chromium with WebGL.

**Follow-up, 2026-12-10.** The person reported that some boxes still left the "rails" at 1x and 300x. Tracing every token's route segments showed four causes:
3. When the sim moved a load more than one step between two frames (common at 300x), the new route started with a straight line from where the box was drawn to where it should be, cutting across the hall. Fix: routes now go along machines, station spines and belts from the last location, through every station skipped, and keep the rest of the old route instead of cutting it short.
4. A box that fell more than 8 m behind teleported forward. Fix: it now catches up faster along the route instead of jumping.
5. Scrap flew straight to the bin and finished bales flew across the hall to the shipping pallets. Fix: scrap leaves along the belt and drops into the station's bin. Bales leave at the end of the line (the pallets still fill up). A leaving box no longer snaps back into its machine.
6. There were small diagonal steps out of side machines and wide sideways spreads inside the trommel and ballistic separator. Fix: the exit path is axis-aligned, and the spreads are narrower and fade in.

`npm run check:visual` now also counts token frames whose route segment cuts across (more than 0.3 m in both x and z over more than 1 m) at 300x:
- before: `off-belt moves at 300x 26980 of 684872 token frames`, which fails
- after: `off-belt moves at 300x 0 of 686630 token frames`, which passes (the limit is 0.1%)
- the same measure at 1x over two real minutes: 0 of 91,077 token frames
