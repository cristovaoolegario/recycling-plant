# 03: Fix the odd behaviours seen in the sample

**Milestone:** Pre-Alpha

**Status:** ready-for-agent

## What to build

The things that looked wrong in the first sample are understood and fixed, or written down as engine limits.

## Blocked by

- 01: Fork the factory runtime and build the sample

## Definition of Done

- [ ] Each behaviour the person reported is listed with its cause
- [ ] Each one is fixed, or recorded as a known engine limit with the milestone that removes it
- [ ] A check exists for each fix so it cannot come back

## Checks

- [ ] The person confirms on the live page that each fixed behaviour is gone
- [ ] The headless check passes with the new checks included

## Result

In progress. Reported 2026-12-09 by the person (accepted as sample weirdness, not blocking):
1. Boxes travel through the air from one belt to another. Cause: the engine's transfer between a station's lane conveyor and the next station's input is a straight hop between belt ends at different positions. Partly fixed in task 04 (picking cabins at belt height). Remaining hops to fix in world.js transfers.
2. Workers walk from one side to the other across the hall. Cause: the factory runtime adds decorative walkers on the front walkway that pass through the scene. Fix: keep walkers on walkways only or drop them for the plant.
