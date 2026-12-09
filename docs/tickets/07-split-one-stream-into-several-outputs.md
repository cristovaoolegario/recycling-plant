# 07: Split one stream into several outputs

**Milestone:** Alpha

**Status:** ready-for-agent

## What to build

The simulation can split one input into several outputs by share, so one line can feed paper, plastics, metals and residue. Written so Port Logistics can reuse it.

## Blocked by

- 01: Fork the factory runtime and build the sample

## Definition of Done

- [ ] A split station type exists in the DES: one input, several outputs, a share per output
- [ ] Each output has its own buffer and its own downstream chain to its own sink
- [ ] Shares can depend on the waste mix
- [ ] The sizing rule handles split outputs

## Checks

- [ ] Headless: over a full shift, the sum of all outputs plus WIP equals the input within one token
- [ ] Headless: each output's share is within 2 points of its set share over 5 days
- [ ] Same seed gives the same result twice
- [ ] The six original factory-skill examples still build and check

## Result

_Filled in when done: what was checked, the output or link, and the date._
