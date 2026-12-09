# 02: Publish to GitHub Pages on every push

**Milestone:** Pre-Alpha

**Status:** ready-for-agent

## What to build

Every push to the main branch builds the game and publishes it, so there is always a live link.

## Blocked by

- 01: Fork the factory runtime and build the sample

## Definition of Done

- [x] A GitHub Actions workflow builds the page and deploys it to GitHub Pages
- [x] The workflow runs the headless check first and stops the deploy if it fails
- [x] The live link is in the README

## Checks

- [x] The latest workflow run on main is green
- [ ] Opening the Pages URL loads the game with no console errors
- [ ] Breaking the spec on a test branch makes the workflow fail before deploy

## Result

2026-12-09. The workflow is `.github/workflows/pages.yml`. Run 48429332329 on main went green after Pages was switched to GitHub Actions (build, then deploy). Live link: https://cristovaoolegario.github.io/recycling-plant/
Still open: adding the live link to the README, the person confirming the live page loads (it can't be reached from Claude's sandbox), and the broken-spec branch test.
