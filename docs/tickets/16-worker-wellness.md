# 16: Worker wellness

**Milestone:** Beta

**Status:** ready-for-agent

## What to build

Each picker crew has a wellness level that drops with fast belts, overtime, dust and noise and rises with breaks, ventilation and protective gear. Low wellness slows picking, adds mistakes, sick days and incidents.

## Blocked by

- 15: Hand-picking cabin with hired pickers

## Definition of Done

- [ ] Wellness 0 to 100 per crew, shown in the HUD and the shift report
- [ ] Breaks, ventilation and protective gear can be bought or set and raise it
- [ ] Low wellness lowers picking speed and accuracy; below a threshold, sick days and incidents can happen

## Checks

- [ ] Headless: a shift at 130% belt speed ends with lower wellness than at 100%
- [ ] Headless: with ventilation and breaks, the same shift ends with higher wellness
- [ ] Headless: a crew under the threshold shows at least one sick day over 5 days

## Result

_Filled in when done: what was checked, the output or link, and the date._
