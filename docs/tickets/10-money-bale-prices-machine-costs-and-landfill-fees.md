# 10: Money: bale prices, machine costs and landfill fees

**Milestone:** Alpha

**Status:** done

## What to build

Bales earn money by stream and purity; machines cost money to buy and to run; residue costs a landfill fee. Cash is shown live.

## Blocked by

- 08: Four streams with their own balers
- 09: Purity drops with load, then the sorter jams
- 06: Research real plant numbers

## Definition of Done

- [x] Prices, costs and fees come from the research sheet
- [x] Low-purity bales are downgraded or rejected per the buyer threshold
- [x] Buying a machine costs money; every machine costs money per hour
- [x] Cash in and out shown live in the HUD

## Checks

- [x] Headless: a run that sends everything to residue ends with negative cash
- [x] Headless: a balanced line at rated load ends with positive cash
- [x] Headless: the money total equals the sum of its line items

## Result

2026-12-10. The research sheet gained the numbers money needed, with four new sources:

- the gate fee (€70/t, from the \$75 to 80/t processing fees councils pay MRFs)
- the wage cost (€21/h, from UK refuse sorter pay plus employer costs)
- electricity (about €1/t, folded into running costs)
- a machine table with buy prices, running costs and crews, marked typical because no list prices are published

The engine (`runtime/des.js`) keeps a ledger from `spec.economy` and each station's `buy`, `run` and `crew`:

- **Gate fee:** paid per tonne when material enters the line.
- **Bale sales:** paid by stream when a bale leaves its baler. A bale is graded by purity (the mean chance its loads are the right material): 95% or more gets full price, 90 to 95% gets 70%, and below 90% the bale is rejected and pays landfill.
- **Landfill:** residue, picked-out rejects and rejected bales all pay it.
- **Wages and running costs:** charged per installed machine per production hour.
- **Machines bought:** a machine's price is paid when it is added.

Cash is the start cash plus income minus costs, and `sim.money()` returns every line.

In the HUD, a Cash card shows cash, cash per hour and the six line items. The inspector shows a machine's price, running cost and crew. The + button is disabled when cash is short, and says why. The forecast line adds cash per day. The plant starts with €250k, so the first affordable fix is a second pre-sort cabin (€150k), which is the bottleneck.

`npm run check:money` (also in CI), one shift from zero cash:

```
pure contamination: cash -€4,290 = gate €1,974 + bales €0 - landfill €2,400 - wages €1,344 - running €2,520 - machines €0  (bales full 0, 70% 0, rejected 0)
PASS  a run that sends everything to residue ends with negative cash
balanced line: cash €4,194 = gate €5,047 + bales €5,507 - landfill €2,496 - wages €1,344 - running €2,520 - machines €0  (bales full 0, 70% 88, rejected 0)
PASS  the balanced line at rated intake ends with positive cash
PASS  ledger: cash = start + income - costs
PASS  ledger: bale sales = sum of sales by stream
PASS  ledger: gate fee = tonnes received x fee
PASS  ledger: wages and running costs = machine hours x rates
PASS  ledger: landfill = (residue + picked out + rejected bales) x fee
sorters at 97%: cash €6,555 = gate €5,047 + bales €7,868 - landfill €2,496 - wages €1,344 - running €2,520 - machines €0  (bales full 88, 70% 0, rejected 0)
sorters at 92%: cash €4,194 = gate €5,047 + bales €5,507 - landfill €2,496 - wages €1,344 - running €2,520 - machines €0  (bales full 0, 70% 88, rejected 0)
sorters at 85%: cash -€7,265 = gate €5,047 + bales €0 - landfill €8,448 - wages €1,344 - running €2,520 - machines €0  (bales full 0, 70% 0, rejected 88)
PASS  bales at 95% purity or better are sold at full price
PASS  bales at 90 to 95% are sold at 70%
PASS  bales below 90% are rejected and pay landfill
PASS  ledger with rejected bales: cash = start + income - costs
PASS  ledger with rejected bales: bale sales = sum of sales by stream
PASS  ledger with rejected bales: gate fee = tonnes received x fee
PASS  ledger with rejected bales: wages and running costs = machine hours x rates
PASS  ledger with rejected bales: landfill = (residue + picked out + rejected bales) x fee
bought one Optical sorter (NIR) after an hour: machines €450,000
PASS  buying a machine costs its price
PASS  ledger after a purchase: cash = start + income - costs
PASS  ledger after a purchase: bale sales = sum of sales by stream
PASS  ledger after a purchase: gate fee = tonnes received x fee
PASS  ledger after a purchase: wages and running costs = machine hours x rates
PASS  ledger after a purchase: landfill = (residue + picked out + rejected bales) x fee
PASS  same seed gives the same money twice
```

Live page check (`npm run check:money-live`, film mode, not in CI). The screenshot is `docs/screenshots/task-10-money.png`.

```
after 2 h: cash €253k (), {"gate":"+€3.2k","sales":"+€3.3k","landfill":"−€1.3k","wages":"−€843","running":"−€1.6k","purchases":"−€0"}
optical sorter + button: disabled, "not enough cash: a machine costs €450k"
pre-sort cabin + button: enabled, "buy one for €150k"
after buying a pre-sort cabin and 1 h more: cash €103k, {"gate":"+€3.8k","sales":"+€4k","landfill":"−€1.8k","wages":"−€1.1k","running":"−€1.9k","purchases":"−€150k"}
PASS  the Cash card shows the engine ledger
PASS  a machine dearer than the cash cannot be bought, and the button says why
PASS  an affordable machine names its price
PASS  the purchase shows as Machines bought
PASS  no console errors
```

`check`, `check:examples` (same numbers as before), `check:intake`, `check:split`, `check:streams`, `check:purity` and `check:research` all pass. `check:visual` gives `off-belt moves at 300x 0 of 641444 token frames`.
