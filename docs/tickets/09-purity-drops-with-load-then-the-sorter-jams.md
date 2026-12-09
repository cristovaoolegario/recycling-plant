# 09: Purity drops with load, then the sorter jams

**Milestone:** Alpha

**Status:** ready-for-agent

## What to build

Each sorter has a rated load. Above it, purity falls; held too long, the sorter jams. Film can wrap the screen.

## Blocked by

- 07: Split one stream into several outputs

## Definition of Done

- [ ] Each sorter has a rated load and a purity-versus-load curve from the research sheet
- [ ] Wrong items carried into a stream lower that stream's purity
- [ ] A jam failure fires when load stays above a threshold for a set time
- [ ] Film wrap failure rate on the screen grows with film share

## Checks

- [ ] Headless: at rated load, sorter purity is within its typical band (about 90 to 95%)
- [ ] Headless: at 120% of rated load, purity is lower than at 100%
- [ ] Headless: at 150% of rated load held for an hour, at least one jam happens
- [ ] Live page shows purity per stream changing when intake changes

## Result

_Filled in when done: what was checked, the output or link, and the date._
