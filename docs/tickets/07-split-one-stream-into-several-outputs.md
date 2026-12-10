# 07: Split one stream into several outputs

**Milestone:** Alpha

**Status:** done

## What to build

The simulation can split one input into several outputs by share, so one line can feed paper, plastics, metals and residue. Written so Port Logistics can reuse it.

## Blocked by

- 01: Fork the factory runtime and build the sample

## Definition of Done

- [x] A split station type exists in the DES: one input, several outputs, a share per output
- [x] Each output has its own buffer and its own downstream chain to its own sink
- [x] Shares can depend on the waste mix
- [x] The sizing rule handles split outputs

## Checks

- [x] Headless: over a full shift, the sum of all outputs plus WIP equals the input within one token
- [x] Headless: each output's share is within 2 points of its set share over 5 days
- [x] Same seed gives the same result twice
- [x] The six original factory-skill examples still build and check

## Result

2026-12-10. `runtime/des.js` takes `split: { nextStation: share }` on a station. A share is a number or a key of `spec.mix`, and shares are normalised to add up to 1. Each output station keeps its own input buffer and runs its own chain to its own last station. A full output buffer blocks the splitter (head of line), like any full buffer. The sizing rule sizes each branch for its share of the flow. Lines without a split give byte-identical numbers to before (game and all six examples compared against main).

Test line: `game/tests/split-line.js` (tip, bag opener, sorter split by the research mix into paper, plastics, metals, fines and residue). `npm run check:split` (also in CI):

```
split at Sorter: 4799 units
  -> Paper baler          set 55.0%  got 55.4%
  -> Plastics baler       set 10.0%  got 10.2%
  -> Metals baler         set 8.0%  got 8.0%
  -> Fines bunker         set 12.0%  got 11.9%
  -> Residue compactor    set 15.0%  got 14.6%
sizing: demand 96,000 kg/day, made 96,000 (100.0%), busiest Tipping floor + infeed 56%
mix: halving paper moves Paper baler from 55.0% to 37.9%
PASS  split shares follow the waste mix
PASS  sizing handles splits: each output is sized for its share of the flow
PASS  after one shift: units in = units out at every output + scrapped + on the line (within 1 token)
PASS  after 5 days: units in = units out at every output + scrapped + on the line (within 1 token)
PASS  every output share within 2 points of its set share over 5 days
PASS  same seed gives the same result twice
PASS  sizing handles splits: released at demand the line makes >= 97% of demand
PASS  sizing handles splits: no station over 95% busy + down
```

`npm run check:examples` prints `examples ok`. The share check was also run with a deliberately skewed share and it failed, so it can catch a bad split. Bad specs (an output with no station after it, a share naming a missing mix key) stop with a clear error.

Not in this task: the 3D world still lays out one last station, so the game page does not use a split yet. Task 08 draws the four streams.
