# Recycling Plant

A free browser game about running a recycling plant. Mixed waste comes in by truck; you size and tune the sorting line so it makes clean bales without jamming. Every number comes from a live discrete event simulation.

Status: Pre-Alpha. Play: https://cristovaoolegario.github.io/recycling-plant/ Design: [docs/spec.md](docs/spec.md). Task plan with Definition of Done and Checks: [docs/tickets](docs/tickets/README.md).

## Build and check

Needs Node 20 or newer. No dependencies to install.

    npm run check    # headless 5-day run: stations, forecast, bottleneck
    npm run build    # writes dist/index.html, one offline page (~1 MB)
    npm run capture  # screenshot + console error check (needs Playwright)
    npm run check:visual  # browser checks: no loads in the air, walkers at walking pace (needs Playwright)

Open `dist/index.html` in a WebGL2 browser. No server needed.

## Credits

Built on a fork of [factory-skill](https://github.com/AirsupHQ/factory-skill) (MIT). See NOTICE and LICENSE.
