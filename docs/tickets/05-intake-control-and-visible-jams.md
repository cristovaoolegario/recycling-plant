# 05: Intake control and visible jams

**Milestone:** Pre-Alpha

**Status:** ready-for-agent

## What to build

The player can turn the intake rate up and down. Pushing it above the line's capacity visibly jams the line and the HUD shows why.

## Blocked by

- 01: Fork the factory runtime and build the sample
- 04: Recycling machine models

## Definition of Done

- [x] An intake rate control sits in the HUD (tonnes per hour)
- [x] Above capacity, buffers fill, upstream stations show blocked and the throughput stops rising
- [x] The bottleneck outline and card follow the constraint

## Checks

- [x] Headless: at 80% and 130% of capacity, blocked share upstream of the bottleneck rises and throughput at 130% is within 5% of capacity
- [x] Same seed gives the same numbers on two runs
- [x] On the live page, raising intake to the maximum shows full buffers and amber stations within one production hour

## Result

2026-12-09. The spec sets `intake: { perHour: 9000 }` (kg/h). The DES gets `setIntake()` and `stock()` (the tipping floor pile), and the HUD gets an Intake slider (20% to 200%) and a Tipping floor pile readout that turns red when the pile is more than an hour of intake. Run it with `npm run check:intake`:

```
input capacity 8,722 kg/h (output 2,719 kg/h), bottleneck Pre-sort cabin, upstream: Bag opener, Tipping floor + infeed
  intake 80%: in 6,975, out 2,234 kg/h, upstream blocked 7.5%, tipping floor pile 0 kg
  intake 130%: in 8,722, out 2,719 kg/h, upstream blocked 20.3%, tipping floor pile 116,500 kg
PASS  overload raises blocked share upstream of the bottleneck
PASS  output at 130% intake stays within 5% of capacity (it stops rising)
PASS  overload leaves a growing pile on the tipping floor
PASS  same seed gives the same numbers twice
```
Browser: the capture with `factory.setIntake(18000)` shows Intake at 18 t/h, the pile growing, the pre-sort cabin at 100% busy with a red outline, and the bag opener amber (blocked). No console errors.
Note: the "within one production hour" check was seen in the capture at 1200x (the pile and amber stations appeared within about 40 minutes of production time).
