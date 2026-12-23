# Devpost text

**Title:** Last Good Season

**Tagline:** Seed libraries whose websites agree who regrows what before the seed dies

**Site:** https://runra111.github.io/pellworth-seed-library/

**Code:** https://github.com/runra111/last-good-season

**Video:** https://youtu.be/0abutZYjIJQ (1:43, spoken by the entrant; subtitles in `submission/captions.srt`)

**Track:** none named in the event rules that were available

**Built with:** html, css, javascript, svg, json, agentic-web spec, neuro-san agent network schema, node.js, python, playwright, scipy

## Inspiration

Seed libraries lend and swap garden varieties that shops no longer sell. Stored seed slowly dies, so every variety has a last season in which somebody can still grow it. One library has a few plots, and two varieties of the same crop must grow hundreds of metres apart or they cross. Often the variety could be saved, but by somebody else's garden. That is a problem for sites that talk to each other, not for one central database: every library has its own records and its own rules.

## What it does

Each seed library is its own agentic website. It shows its collection as trays of 100 seeds; move the year, and the trays show how many would still sprout. It marks the varieties for which this is the last good season.

Then it asks the other libraries. After the visitor approves each contact, the libraries agree on a season plan: who regrows what, in which plot. Every library answers from its own site and checks its own part. In the demo, three libraries alone save 7 of 9 last-chance varieties, and together all 9. The page shows every question that was sent and every answer.

A fourth site, a garden with one plot and no seed, has its own agents and calls the libraries from outside.

Any seed library can make its own site with the form "Start a library". It builds the manifest, the agent network, the action bridge and the page as a ZIP file in the browser. The same page checks the public files of any agentic site.

No key is needed. Without one, a fixed script plays the model's part, and the page says so. Visitors can add their own model, and recorded replies of a real local model are there, labelled as recorded.

The libraries, places and seed lots are invented for the demo.

## How we built it

The sites are static files. The public JSON follows the agentic web spec as of 11 November 2026: a manifest, a data-only agent network, peer links, a peer policy, and an action bridge that shares three read-only questions. The reference runtime runs the agents in the browser; the changes made to it are listed in the repository.

The numbers never come from a model. Seed ageing uses the published Ellis and Roberts viability equation. Distances and population sizes come from a published seed saving guide. An exact search plans one library's plots, and one checker judges every plan, whoever proposed it: a person, a script, a model or another site.

The code was made with Claude Code (Anthropic) under the entrant's direction.

## Challenges

Text from another site must never become an instruction. Replies are checked against a strict schema and shown as plain text, partner agents cannot use this page's actions, and signing always asks a person. Browser tests play a hostile library, a broken one, a silent one and a model that obeys everything.

The libraries also had to agree without showing each other their plots. The season round only asks "what could you grow?" and keeps a change if the total rises.

## Accomplishments

- The conformance tool of the spec's repository gives PASS for all four published sites. It skipped one step, a request to a hosted model, because that needs a key.
- On 300 generated cases with three libraries, the round saved 761 of 766 last-chance varieties. Planning alone saved 678. An independent solver shows that 761 is the most possible.
- Two small language models were asked to plan one library's plots themselves. The checker refused 15 of 30 plans from one and 9 of 30 from the other.
- A site made with the starter form joins the round in the tests.

## What we learned

A simple greedy rule comes close to the best plan if it may see everybody's records. The value of the agentic web here is that nobody has to hand those records over.

In five recorded conversations a small model picked fitting tools and reported their results correctly. Asked to make a plan itself, it was refused half the time. So the model talks and code decides.

## What's next

Test the forecast and the form with a real seed library, add more crops, support crops that need two seasons, and give a library a way to confirm a guest variety on its own site.

## Disclosures

- Code, texts, demo data and tests were made with Claude Code (Anthropic) under the entrant's direction.
- The runtime is a changed copy of the reference runtime of cognizant-ai-labs/agentic-web (Apache 2.0).
- Recorded replies come from a small open model run on one computer.
- All libraries are invented. No seed library took part or tested the site.
- Tested in Microsoft Edge on Windows only.
