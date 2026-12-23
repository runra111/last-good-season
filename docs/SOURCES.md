# Sources

Read in December 2026.

## Spec and runtime

| What | Where | Licence |
| --- | --- | --- |
| Minimum Viable Specification for a Worldwide Agentic Web, MVP Profile 0.2, 6 November 2026 | https://github.com/cognizant-ai-labs/agentic-web at commit `db5661602843f09050b4e20792053d5f69e9b4b6` (11 November 2026, the last commit of that day; the spec file last changed in `fd872b9`, 10 November) | Apache 2.0 |
| Profile 0.3, 18 November 2026 (`a0ceda3`) | the same repository; compared with 0.2, only links and wording differ | Apache 2.0 |
| Reference browser runtime, in `runtime/` | folder `skills/agentify-website/runtime/` at commit `1dea725bfd77e2a6cdeca13eea3547ad7672fabe`; changes in `runtime/README.md` | Apache 2.0, `runtime/LICENSE.txt` |
| Conformance tool, not copied | folder `conformance/` at the same commit | Apache 2.0 |

## Numbers

| What | Source | Used in |
| --- | --- | --- |
| Viability equation v = Ki − p / 10^(KE − CW log10 m − CH t − CQ t²), with v in probits, p in days, m in % of fresh weight, t in °C | R. H. Ellis and E. H. Roberts, "Improved Equations for the Prediction of Seed Longevity", Annals of Botany 45 (1980), 13–30 | `src/js/core/viability.js` |
| Constants KE, CW, CH, CQ per species | table `viabilityconstants` of the R package viabilitymetrics, https://aravind-j.github.io/viabilitymetrics/articles/Introduction.html, which names the original paper of each row | `src/js/core/crops.js` |
| Isolation distance for home use and minimum population per crop | Organic Seed Alliance, *A Seed Saving Guide for Gardeners and Farmers* (2010), crop chart, pages 25–27. Copy read: https://www.browncountylibrary.org/wp-content/uploads/2023/02/Seed-Saving-Guide.pdf | `src/js/core/crops.js` |
| Compared with | Seed Matters chart, https://ucanr.edu/sites/MontereyBayMasterGardeners/files/269192.pdf, which asks for longer distances for some crops | not used in the code |
| Regenerate when viability falls to 85% of the initial value | FAO and IPGRI, *Genebank Standards* (1994), paragraph 37, https://www.fao.org/4/aj680e/aj680e.pdf | `src/js/core/crops.js` |

Only single facts (constants, distances, counts) are taken from these works, with their source. No text or pictures are copied.

Assumptions of this project, not from a source: space per plant, 70% of living seeds becoming seed-bearing plants, sowing on 1 April, the order "one last-chance variety outranks nine that are due".

## Fonts

Sofia Sans and Sofia Sans Condensed, © 2019 The Sofia Sans Project Authors, SIL Open Font License 1.1 (`src/fonts/OFL.txt`). Latin subset from Google Fonts.

## Drawings and data

Seed shapes and maps are drawn by the code in `src/js/ui/seeds.js` and `src/js/ui/fields.js`. The libraries in `libraries/`, the garden and the example in the starter form are invented.

## Models used for the evaluation and the recordings

qwen3-vl:4b-instruct and gemma2 (9B), run locally with Ollama. No model is part of this repository.
