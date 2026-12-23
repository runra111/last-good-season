// Compares ways to plan a season on generated groups of libraries.
//   node tools/build.mjs && node eval/plans.mjs && python eval/optimum.py
import { mkdir, writeFile } from "node:fs/promises";
import { cropOf } from "../dist/pellworth/js/core/crops.js";
import { SeedDesk } from "../dist/pellworth/js/core/desk.js";
import { checkPlan, plotGap, plotRefusal, valueOf } from "../dist/pellworth/js/core/planner.js";
import { seasonRound } from "../dist/pellworth/js/core/round.js";
import { dueList } from "../dist/pellworth/js/core/status.js";
import { group, rng } from "../tests/unit/cases.mjs";

const peer = (library) => {
  const desk = new SeedDesk(library);
  return { key: library.slug, due_list: async () => desk.get_due_list(), offer: async (args) => desk.offer_grow_outs(args), check: async (args) => desk.check_plan(args) };
};
const last = (ids, items) => ids.filter((id) => items.get(id).status === "last-chance").length;

/** Greedy with every library's records and plots in one place: most urgent first, home first, first plot that fits. */
function greedy(libraries, items) {
  const plan = new Map(libraries.map((library) => [library.slug, []]));
  let value = 0;
  const placed = [];
  for (const item of [...items.values()].sort((a, b) => valueOf(b) - valueOf(a) || (a.id < b.id ? -1 : 1))) {
    const order = [...libraries].sort((a, b) => (b.slug === item.owner) - (a.slug === item.owner));
    found: for (const library of order) {
      for (const plot of library.plots) {
        const guest = library.slug !== item.owner;
        const next = [...plan.get(library.slug), { id: item.id, species: item.species, plot: plot.code, guest }];
        if (!checkPlan(library, next).ok) continue;
        plan.set(library.slug, next);
        value += valueOf({ status: item.status, guest });
        placed.push(item.id);
        break found;
      }
    }
  }
  return { value, placed };
}

const rows = [];
const problems = [];
let dropped = { cases: 0, finished: 0, valid: 0, notBelowAlone: 0 };
for (const [size, count] of [[3, 300], [5, 100]]) {
  for (let n = 1; n <= count; n += 1) {
    const libraries = group(size * 10000 + n, { libraries: size });
    const items = new Map(libraries.flatMap((library) => dueList(library).map((row) => [row.id, { ...row, owner: library.slug }])));
    let alone = 0;
    const started = performance.now();
    const round = await seasonRound(libraries.map(peer), { onStep: (step) => { if (step.type === "alone-total") alone = step.value; } });
    const ms = performance.now() - started;
    const plain = await seasonRound(libraries.map(peer), { swaps: false });
    const quick = greedy(libraries, items);
    rows.push({
      size, n, varieties: items.size, lastChance: last([...items.keys()], items),
      alone: { value: alone, last: last(round.aloneIds, items) },
      greedy: { value: quick.value, last: last(quick.placed, items) },
      noSwaps: { value: plain.value, last: last(plain.placed.map((row) => row.id), items), questions: plain.questions },
      round: { value: round.value, last: last(round.placed.map((row) => row.id), items), questions: round.questions, ms: Math.round(ms * 10) / 10, stopped: !!round.stopped },
    });
    // The same case as plain numbers for an independent solver.
    problems.push({
      size, n,
      items: [...items.values()].map((item) => ({ owner: item.owner, species: item.species, status: item.status })),
      libraries: libraries.map((library) => ({
        key: library.slug, maxGrowOuts: library.rules.maxGrowOuts, maxGuests: library.rules.maxGuests,
        plots: library.plots.map((plot) => ({ area: plot.areaM2, refuses: [...new Set([...items.values()].map((item) => item.species))].filter((species) => plotRefusal(library, plot, species)) })),
        gaps: library.plots.map((a) => library.plots.map((b) => plotGap(a, b))),
      })),
      crops: Object.fromEntries([...new Set([...items.values()].map((item) => item.species))].map((species) => [species, { area: cropOf(species).areaM2, isolation: cropOf(species).isolationM }])),
    });
    if (size !== 3) continue;
    // One library stops answering at a random question.
    const random = rng(n);
    const quitter = libraries[1 + Math.floor(random() * 2)].slug;
    let left = Math.floor(random() * 8);
    const flaky = libraries.map(peer).map((one) => (one.key !== quitter ? one : Object.fromEntries(Object.entries(one).map(([key, value]) => [key, typeof value !== "function" ? value : async (args) => { if (left <= 0) throw new Error("no answer"); left -= 1; return value(args); }]))));
    const result = await seasonRound(flaky);
    const rest = libraries.filter((library) => result.plan[library.slug]);
    const aloneRest = rest.reduce((sum, library) => sum + new SeedDesk(library).offer_grow_outs({ requests: [] }).entries.reduce((total, entry) => total + valueOf({ status: items.get(entry.id).status, guest: false }), 0), 0);
    dropped.cases += 1;
    dropped.finished += 1;
    dropped.valid += rest.every((library) => checkPlan(library, result.plan[library.slug].map((entry) => ({ ...entry, guest: items.get(entry.id).owner !== library.slug }))).ok) ? 1 : 0;
    dropped.notBelowAlone += result.value >= aloneRest ? 1 : 0;
  }
}
await mkdir(new URL("results/", import.meta.url), { recursive: true });
await mkdir(new URL("../tmp/", import.meta.url), { recursive: true });
await writeFile(new URL("results/plans.json", import.meta.url), `${JSON.stringify({ dropped, rows })}\n`);
await writeFile(new URL("../tmp/problems.json", import.meta.url), JSON.stringify(problems));
console.log(`${rows.length} cases`, dropped);
