# Recycling Plant: task plan

Built with the to-tickets skill from [spec.md](../spec.md). Each task is a vertical slice with a Definition of Done (DoD) and Checks. The DoD says what must be true; the Checks say how to prove it. A task is only done when every Check passes and its result is written in the task.

| # | Milestone | Task | Blocked by |
|---|---|---|---|
| 01 | Pre-Alpha | [Fork the factory runtime and build the sample](01-fork-the-factory-runtime-and-build-the-sample.md) | None |
| 02 | Pre-Alpha | [Publish to GitHub Pages on every push](02-publish-to-github-pages-on-every-push.md) | 01 |
| 03 | Pre-Alpha | [Fix the odd behaviours seen in the sample](03-fix-the-odd-behaviours-seen-in-the-sample.md) | 01 |
| 04 | Pre-Alpha | [Recycling machine models](04-recycling-machine-models.md) | 01 |
| 05 | Pre-Alpha | [Intake control and visible jams](05-intake-control-and-visible-jams.md) | 01, 04 |
| 06 | Alpha | [Research real plant numbers](06-research-real-plant-numbers.md) | None |
| 07 | Alpha | [Split one stream into several outputs](07-split-one-stream-into-several-outputs.md) | 01 |
| 08 | Alpha | [Four streams with their own balers](08-four-streams-with-their-own-balers.md) | 07, 04 |
| 09 | Alpha | [Purity drops with load, then the sorter jams](09-purity-drops-with-load-then-the-sorter-jams.md) | 07 |
| 10 | Alpha | [Money: bale prices, machine costs and landfill fees](10-money-bale-prices-machine-costs-and-landfill-fees.md) | 08, 09, 06 |
| 11 | Alpha | [Contracts with goals, a 10 minute shift and speed controls](11-contracts-with-goals-a-10-minute-shift-and-speed-c.md) | 10 |
| 12 | Alpha | [End-of-shift report](12-end-of-shift-report.md) | 11 |
| 13 | Alpha | [Contaminated loads](13-contaminated-loads.md) | 09, 11 |
| 14 | Alpha | [Campaign with save](14-campaign-with-save.md) | 11, 12, 06 |
| 15 | Beta | [Hand-picking cabin with hired pickers](15-hand-picking-cabin-with-hired-pickers.md) | 14 |
| 16 | Beta | [Worker wellness](16-worker-wellness.md) | 15 |
| 17 | Beta | [Battery fires](17-battery-fires.md) | 14 |
| 18 | Beta | [Seasonal waste mixes and 8 or more contracts](18-seasonal-waste-mixes-and-8-or-more-contracts.md) | 14 |
| 19 | Beta | [Sandbox mode](19-sandbox-mode.md) | 14 |
| 20 | Beta | [Did-you-know facts](20-did-you-know-facts.md) | 14 |
| 21 | Beta | [Plant sound](21-plant-sound.md) | 05 |
| 22 | Beta | [Tutorial](22-tutorial.md) | 14 |
| 23 | Beta | [Balance pass and tester round](23-balance-pass-and-tester-round.md) | 16, 17, 18, 19, 20, 21, 22 |
| 24 | First stable | [Performance mode](24-performance-mode.md) | 23 |
| 25 | First stable | [Accessibility pass](25-accessibility-pass.md) | 23 |
| 26 | First stable | [Release 1.0](26-release-1-0.md) | 24, 25 |
