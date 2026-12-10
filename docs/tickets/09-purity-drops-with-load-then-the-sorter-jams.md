# 09: Purity drops with load, then the sorter jams

**Milestone:** Alpha

**Status:** done

## What to build

Each sorter has a rated load. Above it, purity falls; held too long, the sorter jams. Film can wrap the screen.

## Blocked by

- 07: Split one stream into several outputs

## Definition of Done

- [x] Each sorter has a rated load and a purity-versus-load curve from the research sheet
- [x] Wrong items carried into a stream lower that stream's purity
- [x] A jam failure fires when load stays above a threshold for a set time
- [x] Film wrap failure rate on the screen grows with film share

## Checks

- [x] Headless: at rated load, sorter purity is within its typical band (about 90 to 95%)
- [x] Headless: at 120% of rated load, purity is lower than at 100%
- [x] Headless: at 150% of rated load held for an hour, at least one jam happens
- [x] Live page shows purity per stream changing when intake changes

## Result

2026-12-10. The sorters (ballistic, eddy current, optical) take `sort: { rated, purity, pull }` in `runtime/des.js`.

- **Load:** the feed rate into the sorter. That is the intake, or less when a running machine in front of it cannot keep up, times the share of the flow that reaches it. Measuring the feed rate keeps the readout steady. An earlier version counted the 100 kg loads that went past, and it swung too much at low flows.
- **Purity:** purity at rated load is ballistic 92%, eddy 93% and optical 92%. It drops 1 point per 5% of load over rated (research sheet).
- **Wrong items:** each unit a sorter pulls out is wrong with probability 1 − purity, and it carries that into its stream. Last stations count the wrong items, and keep a rolling half-hour purity for the HUD.
- **Jams:** an overload meter fills while the load is above 130% of rated. It fills faster the further over the load is, and at 150% it reaches an hour in an hour. Below 130% it drains at half speed. When it reaches an hour, the sorter jams for about 20 minutes. After any stop, the sorter gets a grace hour while the backlog clears.
- **Film wrap:** the trommel's MTBF is quoted at 6% film and scales with the film share (`spec.film`). More film means more wraps.

HUD changes: the Streams card has a purity column, coloured by grade (95% or more, 90 to 95%, under 90%). Clicking a sorter shows its rated load, current load, purity, jams, and a "jam in N min" warning.

`npm run check:purity` (also in CI). Every other station gets three times its machines, so each sorter sees the load that is set:

```
Ballistic separator: rated 7.5 t/h, purity 92.0% at rated
  at 100%: intake 8.97 t/h, measured load 98.3%, purity 91.8%, jams 0
  at 120%: intake 10.8 t/h, measured load 116.2%, purity 88.0%, jams 0
  at 150%: intake 13.5 t/h, measured load 141.7%, purity 81.3%, jams 2
PASS  Ballistic separator: purity at rated load in the 90 to 95% band
PASS  Ballistic separator: purity at 120% is lower than at 100%
PASS  Ballistic separator: at 150% held for three hours, at least one jam
PASS  Ballistic separator: no jam at rated load
Eddy current separator: rated 2.8 t/h, purity 93.0% at rated
  at 100%: intake 8.93 t/h, measured load 99.5%, purity 93.8%, jams 0
  at 120%: intake 10.7 t/h, measured load 116.2%, purity 90.8%, jams 0
  at 150%: intake 13.4 t/h, measured load 120.8%, purity 75.9%, jams 2
PASS  Eddy current separator: purity at rated load in the 90 to 95% band
PASS  Eddy current separator: purity at 120% is lower than at 100%
PASS  Eddy current separator: at 150% held for three hours, at least one jam
PASS  Eddy current separator: no jam at rated load
Optical sorter (NIR): rated 2.1 t/h, purity 92.0% at rated
  at 100%: intake 8.84 t/h, measured load 99.0%, purity 92.7%, jams 0
  at 120%: intake 10.6 t/h, measured load 118.6%, purity 85.8%, jams 0
  at 150%: intake 13.3 t/h, measured load 133.3%, purity 88.1%, jams 2
PASS  Optical sorter (NIR): purity at rated load in the 90 to 95% band
PASS  Optical sorter (NIR): purity at 120% is lower than at 100%
PASS  Optical sorter (NIR): at 150% held for three hours, at least one jam
PASS  Optical sorter (NIR): no jam at rated load
Trommel screen: failures in 5 days with film 3.0% 20, 6.0% 35, 12.0% 70
PASS  Trommel screen: more film, more wrap failures
PASS  same seed gives the same result twice
```

The same checks pass with seeds 1 to 10.

Live page check (`npm run check:purity-live`, film mode, not in CI):

```
Paper and card       purity at 7 t/h  92 %   at 10 t/h  90 %
  Metals               purity at 7 t/h  93 %   at 10 t/h  93 %
  Plastics             purity at 7 t/h  92 %   at 10 t/h  91 %
  Residue (landfill)   purity at 7 t/h     –   at 10 t/h     –
PASS  purity per stream changes when intake changes (2 streams dropped)
PASS  no console errors
```

`check`, `check:examples` (same numbers as before), `check:intake`, `check:split`, `check:streams` and `check:research` all pass. `check:visual` gives `off-belt moves at 300x 0 of 641444 token frames`.

Seen on the live page: when a baler is down for long, its sorter stops, because a full output blocks the splitter. A real plant has a bunker in front of each baler. That is left for a buffers or bunkers task.
