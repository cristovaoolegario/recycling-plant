# 11: Contracts with goals, a 10 minute shift and speed controls

**Milestone:** Alpha

**Status:** ready-for-agent

## What to build

A contract is a data file: waste mix, truck schedule, targets per stream, buyer purity and budget. A shift lasts about 10 real minutes at 1x, with pause, 2x and 4x, and ends with win or lose.

## Blocked by

- 10: Money: bale prices, machine costs and landfill fees

## Definition of Done

- [ ] Contracts are data files read by both the page and the headless check
- [ ] A brief screen shows the contract before the shift starts
- [ ] Speed buttons are pause, 1x, 2x and 4x; one shift takes about 10 minutes at 1x
- [ ] At shift end the game decides win or lose from targets, purity and budget

## Checks

- [ ] Headless: running a contract prints win or lose with the reason
- [ ] Timing a shift at 1x in the browser takes 9 to 11 minutes
- [ ] Adding a new contract file needs no engine change

## Result

_Filled in when done: what was checked, the output or link, and the date._
