# Real plant numbers (task 06)

Researched 2026-12-10. These are the starting values for Alpha balancing. Every number either has a source or is marked **typical**, with the reason. Prices change monthly, so the game uses them as a fixed snapshot. The machine-readable copy is [plant-numbers.json](plant-numbers.json), with the same groups: line, sorting, mix, bales, economy and people.

Currency: the game shows **€**. US prices are converted at **$1 = €0.92** and UK prices at **£1 = €1.17**. These rates are **typical**: they are rounded for the game, not taken from a quoted market rate.

## Line

| Value | Game number | Source / reason |
|---|---|---|
| Plant size | small plant 8 to 12 t/h, large plant 25 t/h | Recycling Today: "MRFs processing 12 tons per hour" and "a 25-ton-per-hour plant" [1] |
| Sample line intake | 9 t/h | **typical**: the small end of [1], so the first contracts fit one line |
| OCC baler throughput | 15 to 30 t/h | two-ram baler guide [2] |
| PET baler throughput | 4 to 12 t/h | [2] |
| Aluminium can (UBC) baler throughput | 10 to 16 t/h | [2] |
| Bale size | about 1.3 m³ (45 × 30 × 60 in) | [2] |

## Sorting

| Value | Game number | Source / reason |
|---|---|---|
| Optical (NIR) sorter purity at rated load | 90 to 95%, up to 99% when tuned | "a purity rate of up to 99 percent" [1]. The game starts at 92% so that upgrades have something to improve |
| PET recovery by optical sorters | 90 to 95% | [1] |
| Whole-plant capture of accepted materials | 87% (aim 95%) | Recycling Partnership 2024, via National Academies [3] |
| Steel can capture (magnet) | 96% | [3] |
| HDPE bottle capture | 93% | [3] |
| Non-bottle PET capture | 60% | [3] |
| Film capture (where accepted) | 40% | [3]. This is why film is a nuisance stream |
| Purity drop above rated load | −1 point per 5% overload, jam after 1 h above 130% | **typical**: no published curve was found. Chosen so overload hurts before it jams. Checked in task 09 (`npm run check:purity`): at 120% purity drops 3 to 6 points and sorters do not jam; held at 150% they jam within about an hour |

## Waste mix (what arrives on the trucks)

| Stream at launch | Share by weight | Source / reason |
|---|---|---|
| Paper and cardboard | 55% | Paper is 67% of recycled municipal waste [3]. Lowered because inbound material also holds glass and contamination |
| Plastics | 10% | Plastics are 4% of recycled MSW by weight [3]. Raised for gameplay so the plastics line matters, and still light by weight |
| Metals | 8% | Metals are 13% of recycled MSW [3], but that includes scrap that doesn't come through a kerbside MRF |
| Glass and fines (to residue until a glass line exists) | 12% | **typical**: glass is 4% of recycled MSW [3], but much more of kerbside single-stream by weight. A glass stream is out of scope at launch |
| Contamination (to residue) | 15% | "15–20 percent on average" of what's collected is not recyclable [3] |

Seasonal contracts move these by up to ±10 points, for example more cardboard after Christmas. That's **typical**, a design choice.

## Bales

| Material | Bale weight | Source |
|---|---|---|
| Cardboard (OCC) | 550 to 870 kg per 1.3 m³ bale | EPA conversion factors: 700 to 1,100 lb per cubic yard baled [4] |
| PET bottles | 240 to 290 kg | [4]: 525 to 630 lb per 30 × 42 × 48 in bale |
| HDPE | 240 to 320 kg | [4]: 525 to 700 lb |
| Aluminium cans | 200 to 395 kg per 1.3 m³ | [4]: 250 to 500 lb per cubic yard |
| Steel cans | 550 to 790 kg per 1.3 m³ | [4]: 700 to 1,000 lb per cubic yard |
| Game default | paper 700 kg, plastics 270 kg, metals 400 kg (mixed alu and steel) | midpoints of the rows above |

## Economy

| Value | Price | Game € per tonne | Source |
|---|---|---|---|
| Cardboard (OCC), Europe | about €105/t | 105 | BIR market commentary, late 2025 to early 2026, via Compact [5] |
| OCC (PS 11), US Aug 2026 | $80 to 85/ton | (check only) | Resource Recycling [6] |
| Mixed paper (PS 54), US Aug 2026 | $30 to 35/ton | 30 | [6] |
| PET bottles, US Aug 2026 | 2.63 ¢/lb = $58/t | 55 | [6]. Very low that month |
| Natural HDPE, US Aug 2026 | 37.25 ¢/lb = $821/t | 755 | [6] |
| Colour HDPE, US Aug 2026 | 6.44 ¢/lb = $142/t | 130 | [6] |
| PP, US Aug 2026 | 6.50 ¢/lb = $143/t | 130 | [6] |
| Aluminium cans (UBC), US Aug 2026 | 93.75 ¢/lb = $2,067/t | 1,900 | [6] |
| Steel cans, US Aug 2026 | $198/ton | 180 | [6] |
| Mixed plastics bale (game) | | 150 | **typical**: a weighted blend of PET, HDPE and PP above, until plastics are split |
| Mixed metals bale (game) | | 600 | **typical**: about 25% aluminium and 75% steel by weight |
| Landfill gate fee, UK median 2024/25 | £26/t | 30 | WRAP gate fees report [7] |
| Landfill tax, UK from 1 Apr 2026 | £130.75/t | 153 | GOV.UK [8] |
| Landfill cost used for residue | | 120 | **typical**: below UK gate fee plus tax (€183) because the game region is generic and many EU countries charge less. Still high enough that dumping everything loses money |
| Purity grades | ≥ 95% full price, 90 to 95% at 70%, < 90% rejected (pays landfill) | **typical**: buyer bale specs exist (APR) but are per material; to be refined |
| Processing fee paid to the MRF per tonne received | $75 to 80/t | 70 | Austin pays Balcones \$75/t, Titus quotes \$80/t (Oregon DEQ report, 2020) [9]. Game calls it the gate fee |
| MRF processing cost, all in | about $95/t (2018) | (check only) | Oregon DEQ report [9]; The Recycling Partnership assumes \$100/t [10]. The game's running costs land near €60/t because machine purchases and depreciation are counted separately |
| Electricity use | 4.7 to 7.8 kWh per tonne in | 6 kWh/t at €0.15/kWh | Pressley et al. 2015 [11]; the electricity price is **typical** for EU industry. It comes to about €1/t, so it is folded into machine running costs |

## Machines

| Machine | Buy € | Running €/h | Crew | Source / reason |
|---|---|---|---|---|
| Whole new MRF, equipment only | $10 to 20 million | | | Oregon DEQ report [9]. The game prices single machines; belts, building and controls are not charged |
| AI picking robot (later tech) | $300,000 each | | | Yale model via AMP [10] |
| Infeed (loader and metering bin) | 300,000 | 45 | 1 | **typical**: loader fuel and upkeep, one loader driver |
| Bag opener | 180,000 | 20 | 0 | **typical** |
| Picking cabin | 150,000 | 10 | crew = pickers | **typical**: the cabin itself is cheap; the cost is the pickers |
| Trommel screen | 550,000 | 40 | 0 | **typical**: big drive, film cutting downtime |
| Ballistic separator | 350,000 | 25 | 0 | **typical** |
| Overband magnet | 80,000 | 8 | 0 | **typical** |
| Eddy current separator | 250,000 | 20 | 0 | **typical** |
| Optical (NIR) sorter | 450,000 | 35 | 0 | **typical**: air compressor power and upkeep |
| Two-ram baler | 500,000 | 30 | 1 | **typical**: wire, upkeep, one baler operator |
| Residue compactor | 120,000 | 12 | 0 | **typical** |

All machine prices are **typical**: no list prices are published, so they are set so that a full line costs a few million euros (well under the \$10 to 20 million for a whole plant) and so that the running costs add up to about €60/t at rated load.

## People

| Value | Game number | Source / reason |
|---|---|---|
| Pickers per cabin | 2 to 6 | **typical**: matches the cabin model |
| Picks per picker | about 30 per minute | **typical**: no reliable public figure was found; to be checked in task 15 |
| Shift | 2 × 8 h | factory-skill default; the game contract is one shift |
| Sorter (picker) wage | £2,255 a month at 38 h a week, about £13.70/h = €16/h | WageIndicator UK, refuse sorters [12] |
| Wage cost to the plant | €21/h per worker | **typical**: the wage above plus about 30% employer costs |

## Sources

1. Recycling Today, "Eye on quality" (optical sorting): https://www.recyclingtoday.com/article/eye-on-quality
2. Recycling Today, "Baler guide: two-ram tough": https://www.recyclingtoday.com/article/baler-guide----two-ram-tough
3. National Academies (2025), *Municipal Solid Waste Recycling in the United States*, chapter 4: https://www.nationalacademies.org/read/27978/chapter/4
4. US EPA, volume-to-weight conversion factors (2016): https://www.epa.gov/sites/production/files/2016-04/documents/volume_to_weight_conversion_factors_memorandum_04192016_508fnl.pdf
5. Compact, "€105/tonne benchmark" (OCC Europe): https://compact.ie/sell-cardboard-bales/
6. Resource Recycling, "Bale pricing diverges for August" (2026-08-18): https://resource-recycling.com/recycling/2026/08/18/bale-pricing-diverges-for-august/
7. WRAP, UK gate fees report 2024-25: https://www.wrap.ngo/resources/report/uk-gate-fees-report-2024-25
8. GOV.UK, landfill tax rates from 1 April 2026: https://www.gov.uk/government/publications/landfill-tax-rates-for-2026-to-2027/landfill-tax-increase-in-rates-from-1-april-2026
9. Oregon DEQ, Recycling Steering Committee, processing alternatives report (2020): https://www.oregon.gov/deq/recycling/Documents/RSCprocAlternativesRep.pdf
10. AMP via endwaste, "AI waste sorting cost: what MRF operators actually pay" (2026-11-12): https://endwaste.io/2026/11/12/ai-waste-sorting-cost-what-mrf-operators-actually-pay-and-get-back/
11. Pressley et al. (2015), "Analysis of material recovery facilities for use in life-cycle assessment", Waste Management: https://www.osti.gov/scitech/biblio/22443617
12. WageIndicator, refuse sorters, UK (2026): https://wageindicator.org/en-gb/work-in-uk/role-and-pay/refuse-sorters
