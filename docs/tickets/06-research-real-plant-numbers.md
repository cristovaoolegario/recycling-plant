# 06: Research real plant numbers

**Milestone:** Alpha

**Status:** done

## What to build

A short sourced sheet of real recycling plant numbers that the game uses: throughputs, sorter purity and recovery, bale weights, prices per stream and grade, landfill fees, typical waste mix.

## Blocked by

None (can start immediately).

## Definition of Done

- [x] Every number has a source link or is marked typical with a reason
- [x] Values are grouped the way contracts and the economy will read them
- [x] The sheet is in the repo and in the project folder

## Checks

- [x] Every number in the sheet has a source or a typical label
- [x] The person reviews and accepts the sheet (accepted by merging PR 5, 2026-12-10)

## Result

2026-12-10. The sheet is `docs/research/plant-numbers.md`, with the machine-readable copy in `plant-numbers.json`. It is grouped as line, sorting, mix, bales, economy and people, and draws on 8 sources: Recycling Today, the National Academies 2025, US EPA, BIR via Compact, Resource Recycling (Aug 2026), WRAP and GOV.UK.
Check `npm run check:research` (also run in CI) gives `43 number rows, 8 sources, mix 100%` and `research sheet ok`. A test row without a source makes it fail.
Open item: the person reviews and accepts the numbers. These rows are marked typical because no published figure was found: the purity-versus-overload curve, picks per minute, the purity grades and the landfill cost for the generic region.
