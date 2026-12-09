# 01: Fork the factory runtime and build the sample

**Milestone:** Pre-Alpha

**Status:** ready-for-agent

## What to build

The repo holds a fork of factory-skill (MIT) and builds the current recycling sample into one offline HTML page with a single command.

## Blocked by

None (can start immediately).

## Definition of Done

- [ ] Runtime, kit, look, vendor three.js and scripts copied from AirsupHQ/factory-skill with its MIT licence and a NOTICE crediting it
- [ ] One build command turns the recycling spec into a single HTML file
- [ ] One check command runs the headless simulation of the spec
- [ ] README says what the game is, how to build, and how to run the checks

## Checks

- [ ] Run the build command: it exits 0 and writes one HTML file under 1.5 MB
- [ ] Run the check command: it prints the station table, a forecast and a bottleneck
- [ ] Screenshot the built page with the capture script: zero console errors
- [ ] The LICENSE file contains the original factory-skill copyright line

## Result

_Filled in when done: what was checked, the output or link, and the date._
