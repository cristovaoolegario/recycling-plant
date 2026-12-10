# 08: Four streams with their own balers

**Milestone:** Alpha

**Status:** done

## What to build

Waste is sorted into paper and cardboard, plastics, metals and residue. Each stream has its own baler or bunker, visible on the floor and in the HUD.

## Blocked by

- 07: Split one stream into several outputs
- 04: Recycling machine models

## Definition of Done

- [x] The recycling line uses the split station for the four streams
- [x] Each stream has its own row in the HUD with tonnes baled
- [x] Bales of each stream have their own colour on the floor

## Checks

- [x] Headless prints tonnes per stream; together they match the input minus WIP
- [x] Screenshot shows four distinct output lines and bale colours
- [x] Zero console errors

## Result

2026-12-10. The game line (`game/recycling-plant.js`) now sorts into four streams through three split stations, each splitting by the research waste mix:

- the ballistic separator sends paper and card to the paper baler
- the eddy current separator sends metals to the metals baler
- the optical sorter sends plastics through the QC cabin to the plastics baler, and what is left to the residue compactor

Items the pickers pull out and the fines the trommel screens out count as residue (landfill). A split share can now also be a list of mix keys (`['plastics', 'metals', 'contamination']`).

The 3D world lays out a line with splits from its start. The main line keeps its row, and the other output lines share a row behind it. Each output has its own belt and its own pallets, and the pallets fill with that stream's bale colour: paper tan, metals silver, plastics blue, residue dark brown. The HUD has a Streams card with one row per stream showing tonnes baled and the share of the total.

`npm run check:streams` (also in CI):

```
5 production days at 9 t/h intake: in 720 t, still on the line 2.9 t
  Paper and card           376 t   52.4 %  (expected 52.3 %)
  Metals                  55.2 t    7.7 %  (expected 7.6 %)
  Plastics                62.1 t    8.7 %  (expected 9.0 %)
  Residue (landfill)       224 t   31.2 %  (expected 31.1 %)
  together                 717 t  = in - on the line 717 t
PASS  the line uses split stations
PASS  four streams, each with its own last station
PASS  each stream has its own bale colour
PASS  streams together match the input minus what is on the line (within one token)
PASS  each stream share within 2 points of what the mix predicts
```

In the browser (`npm run check:shot`, film mode, not in CI), the HUD rows read Paper and card 23.8 t, Metals 4 t, Plastics 4.5 t and Residue 14.5 t after two hours, and the page logs no console errors. Screenshots: `docs/screenshots/task-08-overview.png` and `task-08-outputs.png`. `npm run check:visual` gives `off-belt moves at 300x 0 of 776258 token frames`, highest token 1.52 m, and `visual checks passed`. `check`, `check:intake`, `check:split`, `check:examples` and `check:research` all pass.

The pre-sort cabin is fixed at one machine (about 10 t/h), so it stays the first thing to jam when intake rises (task 05).
