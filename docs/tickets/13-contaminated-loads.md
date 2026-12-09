# 13: Contaminated loads

**Milestone:** Alpha

**Status:** ready-for-agent

## What to build

Now and then a truck brings a contaminated load (food-soiled paper, wrong items) that lowers purity unless the player reacts.

## Blocked by

- 09: Purity drops with load, then the sorter jams
- 11: Contracts with goals, a 10 minute shift and speed controls

## Definition of Done

- [ ] Contracts can schedule or randomise contaminated loads
- [ ] The player is warned when one arrives
- [ ] A contaminated load lowers purity of the affected stream

## Checks

- [ ] Headless with a fixed seed: the contaminated load arrives at the same time every run
- [ ] Headless: purity dip after the load is measurable and recovers after it passes

## Result

_Filled in when done: what was checked, the output or link, and the date._
