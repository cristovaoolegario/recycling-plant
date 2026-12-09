# 10: Money: bale prices, machine costs and landfill fees

**Milestone:** Alpha

**Status:** ready-for-agent

## What to build

Bales earn money by stream and purity; machines cost money to buy and to run; residue costs a landfill fee. Cash is shown live.

## Blocked by

- 08: Four streams with their own balers
- 09: Purity drops with load, then the sorter jams
- 06: Research real plant numbers

## Definition of Done

- [ ] Prices, costs and fees come from the research sheet
- [ ] Low-purity bales are downgraded or rejected per the buyer threshold
- [ ] Buying a machine costs money; every machine costs money per hour
- [ ] Cash in and out shown live in the HUD

## Checks

- [ ] Headless: a run that sends everything to residue ends with negative cash
- [ ] Headless: a balanced line at rated load ends with positive cash
- [ ] Headless: the money total equals the sum of its line items

## Result

_Filled in when done: what was checked, the output or link, and the date._
