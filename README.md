# Last Good Season

Seed libraries, each with its own agentic website, agree who regrows which variety before the stored seed dies.

**Open it:** https://runra111.github.io/pellworth-seed-library/ (no key and no sign-in needed)

**Video:** https://youtu.be/0abutZYjIJQ (1:43)

![Seed trays of the Pellworth library in 2027](submission/shots/1-seed-trays-2027.png)

**The problem.** A seed library keeps old garden varieties as living seed. Stored seed slowly dies, so every variety has a last season in which it can still be regrown. Varieties of one species cross if they flower too close together, and a safe planting needs many plants, so one library with a few plots cannot save everything that is due. Other libraries have free plots, but each has its own records, rules and limits.

**Who it is for.** Volunteers who run seed libraries and seed swaps, and gardens that could lend a plot.

**What it does.** Each library publishes a static site with an agent network. The page forecasts how much of each lot is still alive, shows its plots to scale with the isolation distances, and, after the visitor agrees, asks other libraries what they could grow. The result is one season plan in which every library has checked its own part. In the demo, three libraries alone save 7 of 9 last-chance varieties, and together all 9.

All libraries, places and seed lots in this repository are invented for the demo. No real organisation takes part.

## The sites

| Site | Folder after the build | What it is |
| --- | --- | --- |
| [Pellworth Seed Library](https://runra111.github.io/pellworth-seed-library/) | `dist/pellworth` | the way in |
| [Tansy Quay Seed Library](https://runra111.github.io/tansy-quay-seed-library/) | `dist/tansy-quay` | second library |
| [Orrin Fell Seed Library](https://runra111.github.io/orrin-fell-seed-library/) | `dist/orrin-fell` | third library, keeps its plot positions to itself |
| [Quillon Street Garden](https://runra111.github.io/quillon-street-garden/) | `dist/garden` | not a library: an outside site with its own agents that calls the libraries |

Each library site also has `start.html`: a form that makes a complete agentic site for a new library as a ZIP file, in the browser, and a check of the public files of any agentic site.

## How it works

1. **Ageing.** `src/js/core/viability.js` computes germination with the Ellis and Roberts (1980) viability equation from a lot's last test, moisture and storage temperature. `status.js` marks a variety "last chance" when next season's living seeds are fewer than the smallest safe planting needs, and "due" when germination has fallen to 85% of its first value.
2. **One library's plan.** `planner.js` finds the most valuable set of varieties for a library's plots by exact search. `checkPlan` in the same file is the only judge of a plan.
3. **The season round.** `round.js` first lets every library plan its own varieties. What is left is offered to the others, and one library may make room if another can take what it drops. A change is kept only if the total rises. No model is used.
4. **Between sites.** `src/js/agents/peer-link.js` asks for the visitor's approval, reads the partner's `agent-manifest.json`, compiles and validates its network, connects to its action bridge, and asks three questions: `get_due_list`, `offer_grow_outs`, `check_plan`. The partner answers from its own page, on its own rules.
5. **The agents.** The chat runs the same published network through the reference runtime. Agents may explain and propose. Code computes the numbers and checks the plans.

### What answers in the chat

| Mode | When | Label on the page |
| --- | --- | --- |
| Fixed script, not a language model (`src/js/agents/rule-script.js`) | no key, the first visit | "Live: fixed script, no language model" |
| The visitor's own model, any OpenAI-style service, or a local one | after the settings are filled in | "Live:" and the model's name |
| Recorded replies of a real local model (`src/recordings.json`) | when a recorded question is pressed | "Recorded", with date and model, "Not live" |

In all live modes the tool calls, the approval cards and the calls to other sites are real.

### What the page stores

`localStorage` holds one item, `last-good-season:<library>:book`, and only after the visitor signs the season plan: the season, the time of signing, and the variety ids, names, plots and libraries of the plan. "Erase the signed plan" removes it. The visitor's model address, model name and key are held in page memory and are gone after a reload. A key is never written to storage, a cookie, a URL or the page, and is sent only to the model service the visitor chose. The browser test `the key goes to the chosen service only and is never stored` checks this.

## Conformance to the spec

Spec: [cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web), "MVP Profile 0.2" of 6 November 2026, as of 11 November 2026 (commit `db5661602843f09050b4e20792053d5f69e9b4b6`). The later Profile 0.3 changes only links and wording. File names are those of a built site; `src/js/agents/publish.js` generates the public files.

| Spec | Requirement | Where |
| --- | --- | --- |
| 2.1 | Agent network with a front agent, unique names, instructions, function descriptions | `<name>.network.json`: `seed_librarian`, `collection_keeper`, `plot_planner` |
| 2.2 | Data only, no includes, substitutions or code | the same file, plain JSON |
| 3.1 | Parse and validate before any model call; bounded loop; streaming | `runtime/engine.js`, `runtime/runner.js`, `runtime/generated/validation.gen.mjs` |
| 3.1 | Local site actions with name, purpose, JSON Schema, effect, handler | `js/agents/site-actions.js`, eight actions |
| 3.1 | Ask before an irreversible action, show what will be done | `sign_season_plan`, dialog in `js/ui/asks.js` |
| 3.1 | Report unknown outcomes, do not repeat a write | `runtime/actions.js` |
| 3.2 | Load an exact named peer network after approval and run it in the caller's browser with the caller's router | `runtime/engine.js`, `runtime/runner.js`, `runtime/remote.js`; partners are network URLs in `tools` |
| 3.2 | Reads offered to other origins through an action bridge | `bridge/action-bridge.html`, `bridge/bridge-actions.js` |
| 3.3 | Manifest with `networks[]` (`name`, `front_man`, `hocon`), router, peer policy | `agent-manifest.json` |
| 3.3 | Peer links | `links.json`, and a named slot `guest_library` for an address the visitor types |
| 3.4 | Readable by other origins | static files; the host must send `Access-Control-Allow-Origin: *`, as GitHub Pages does |
| 4 | Pluggable inference, visitor's own key | `llm_router` in the manifest, "AI model settings" on the page, `js/agents/assistant.js` |
| 5 | Peer text is untrusted; explicit destinations; consent before contact | `js/agents/peer-link.js` (strict schema for every reply, plain text only), `js/ui/asks.js` |
| 5 | Partner agents cannot use this page's actions, private context is not passed on | `runtime/runner.js`; the networks declare no `sly_data` rules, so nothing is forwarded |
| 5 | A redirect is a new destination | `runtime/remote.js` refuses redirects |

Two points to read with care:

- The default router in the manifest is the fixed script (`browser://rules`, `mock: true`), because the site pays for no model. The conformance tool accepts this together with a `byok_router`. A visitor with a key runs the network on a model.
- The spec's tool names no rule for how a network names a page action. This project uses `website_<action>` entries, as the reference skill does.

The repository's own conformance tool gives **PASS** for all four published sites (23 December 2026, tool at commit `1dea725`). The output is in [docs/conformance](docs/conformance). The step it skipped is a request to a real hosted model, which needs a key. To repeat it:

```
node conformance/check_site.mjs https://runra111.github.io/pellworth-seed-library/
```

The runtime is a copy of the reference runtime with small changes, listed in [runtime/README.md](runtime/README.md).

## Run and test

Needs Node 22 or later. The site itself has no dependencies and no build step beyond copying and generating files. The browser tests need Python with Playwright and Microsoft Edge.

```
node tools/build.mjs        # writes dist/
node tools/serve.mjs        # http://localhost:8120 to 8123, one origin each
npm test                    # unit tests
python tests/browser/run.py # browser tests; stop serve.mjs first
python tests/browser/run.py --prefix demo/sites
python tests/browser/run.py --one-origin --prefix last-good-season
```

The browser tests cover both widths (390 and 1440), the round with three libraries, refused approval, a partner that is down, never answers, sends broken JSON, replies in the wrong shape, redirects, or puts HTML and commands in its records, a misled model, an endless chain of calls, the handling of the key, and a site made with the starter form joining the round.

## Publish

The addresses are part of the public files, so build for the place where the sites will live:

```
node tools/build.mjs --sites deploy/four-repos.json --out publish
```

- `deploy/four-repos.json`: four repositories, `pellworth-seed-library`, `tansy-quay-seed-library`, `orrin-fell-seed-library` and `quillon-street-garden`. Put the content of `publish/pellworth`, `publish/tansy-quay`, `publish/orrin-fell` and `publish/garden` at the root of each and turn on Pages. This is the closer match to the idea: one library, one site, changed on its own.
- `deploy/one-repo.json`: everything in one repository `last-good-season`. Put the whole content of `publish` on the branch that Pages serves. The start page leads to Pellworth.

Both keep the hidden file `.nojekyll`. In both cases all sites share the origin `runra111.github.io`; the page still asks for approval per site folder. For separate origins, host at least one folder elsewhere and change its address in the file.

## Evaluation

Generated cases with a fixed seed: `node eval/plans.mjs`, then `python eval/optimum.py`. The optimum comes from a separate solver (HiGHS in SciPy) that knows every library's records at once. The greedy rule also knows everything: most urgent first, home first, first plot that fits.

| | 300 cases, 3 libraries | 100 cases, 5 libraries |
| --- | --- | --- |
| Last-chance varieties | 766 | 415 |
| saved alone | 678 | 371 |
| saved by the greedy rule | 758 | 414 |
| saved by the season round | 761 | 414 |
| best possible | 761 | 414 |
| Total value, share of the optimum: alone | 88.4% | 87.8% |
| greedy rule | 99.2% | 99.6% |
| season round without swaps | 99.6% | 99.7% |
| season round | 99.9% | 99.9% |
| Cases where the round reaches the optimum | 284 | 84 |
| Questions asked, mean | 30 | 60 |

Most of the gain comes from sharing at all. The greedy rule is nearly as good in total value, but it needs every library's private records in one place, and the round does not. The round was better than the greedy rule in 260 of 400 cases and worse in 2. With five libraries the round hit its limit of 80 questions in 46 of 100 cases; it then keeps the plan it has.

When one of three libraries stopped answering at a random question (300 cases), every round finished with a valid plan for the libraries left, and never below what they manage alone.

**Language models as planners.** `node eval/proposals.mjs` gave two local models the facts of one library, with all distances already worked out, and passed their plans to the checker (30 cases each):

| Model | Refused by the checker | Accepted | Accepted and best possible |
| --- | --- | --- | --- |
| qwen3-vl:4b-instruct | 15 | 15 | 4 |
| gemma2 (9B) | 9 | 21 | 7 |

The refused plans mostly put two varieties of one species too close together, overfilled a plot or passed a limit. This is why models here explain and propose, and code decides. These are small models and one prompt; larger models may do better.

**Agents.** Five questions were put to the page's agents with qwen3-vl:4b-instruct, including one to a partner library and one full season round. The tools were called as intended and the five recorded answers agree with the tool results. This is a small sample, chosen by hand. Transcripts: `eval/results/conversations.json`.

## Limits

- The forecast is a model with constants per species. Real lots differ, so it does not replace a germination test.
- Seven crops. Space per plant and "seven of ten living seeds become a plant" are assumptions of this project. Isolation distances are the home-use values of one guide; other guides ask for more for some crops.
- Onion and beet need two seasons to give seed. The plan covers only the season in which they are sown.
- The plan is an agreement on one screen. Nothing is written at the other libraries; a person still has to tell them and post the seed.
- A static site is public, so everything in `library.json` can be read by anyone, including positions that the library's agents do not share. Truly private records need a server.
- Libraries in one round must agree on a common point from which positions are measured. Two libraries that both hold a variety under one id cannot plan together.
- The page is written for people who read English. It was tested in Microsoft Edge on Windows, at 390 and 1440 pixels. Firefox, Safari and real phones are untested. Screen readers are untested.

## Credits

Spec and reference runtime: Cognizant AI Labs, Apache License 2.0. Fonts: Sofia Sans and Sofia Sans Condensed, SIL Open Font License. Sources of constants, distances and rules: [docs/SOURCES.md](docs/SOURCES.md).

Everything else is under the MIT licence, see [LICENSE](LICENSE).

## AI use

The code, texts, invented data and tests were made with Claude Code (Anthropic) under the direction of the entrant, Arnur Kuyanov. The recorded conversations come from qwen3-vl:4b-instruct running locally with Ollama, and are labelled in the page. No users were interviewed and no seed library has tested the site.
