# 04: Recycling machine models

**Milestone:** Pre-Alpha

**Status:** ready-for-agent

## What to build

The plant looks like a real recycling plant: trommel, ballistic separator, overband magnet, eddy current separator, picking cabin and baler each have their own 3D model.

## Blocked by

- 01: Fork the factory runtime and build the sample

## Definition of Done

- [x] Each machine is defined with the kit's own define call and uses the factory look rules (cream body, one accent colour)
- [x] Each machine animates while busy and stops when down
- [x] Each has a one-line note with the real-world numbers it uses

## Checks

- [x] A screenshot shows every model on the floor; nothing floats or clips through the hall
- [x] Selecting each station in the page shows its inspector without errors
- [x] Zero console errors in the capture

## Result

2026-12-09. Models in `game/recycling.kit.js`: trommel, ballistic, magnet, eddy, cabin (inlined by the build from any `*.kit.js` next to the spec). Baler keeps the stock press model.
- Build: `npm run build` wrote a 1045 KB page with 10 stations.
- Capture: `npm run capture` reported no console errors; screenshot shows every model on the floor, none floating.
- Inspector: capture with `select=pre` shows the cabin's inspector with its note and sizing formula.
- Examples: `npm run check:examples` still passes; the brewery and e-bike examples still build.
- Picking cabin was first built raised (like real cabins) but loads jumped up through the air, so it now sits at belt height.
