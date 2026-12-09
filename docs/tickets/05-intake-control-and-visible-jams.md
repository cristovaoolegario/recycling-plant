# 05: Intake control and visible jams

**Milestone:** Pre-Alpha

**Status:** ready-for-agent

## What to build

The player can turn the intake rate up and down. Pushing it above the line's capacity visibly jams the line and the HUD shows why.

## Blocked by

- 01: Fork the factory runtime and build the sample
- 04: Recycling machine models

## Definition of Done

- [ ] An intake rate control sits in the HUD (tonnes per hour)
- [ ] Above capacity, buffers fill, upstream stations show blocked and the throughput stops rising
- [ ] The bottleneck outline and card follow the constraint

## Checks

- [ ] Headless: at 80% and 130% of capacity, blocked share upstream of the bottleneck rises and throughput at 130% is within 5% of capacity
- [ ] Same seed gives the same numbers on two runs
- [ ] On the live page, raising intake to the maximum shows full buffers and amber stations within one production hour

## Result

_Filled in when done: what was checked, the output or link, and the date._
