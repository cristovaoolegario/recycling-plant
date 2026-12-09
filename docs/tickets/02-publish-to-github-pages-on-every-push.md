# 02: Publish to GitHub Pages on every push

**Milestone:** Pre-Alpha

**Status:** ready-for-agent

## What to build

Every push to the main branch builds the game and publishes it, so there is always a live link.

## Blocked by

- 01: Fork the factory runtime and build the sample

## Definition of Done

- [ ] A GitHub Actions workflow builds the page and deploys it to GitHub Pages
- [ ] The workflow runs the headless check first and stops the deploy if it fails
- [ ] The live link is in the README

## Checks

- [ ] The latest workflow run on main is green
- [ ] Opening the Pages URL loads the game with no console errors
- [ ] Breaking the spec on a test branch makes the workflow fail before deploy

## Result

_Filled in when done: what was checked, the output or link, and the date._
