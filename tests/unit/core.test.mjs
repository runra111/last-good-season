import assert from "node:assert/strict";
import test from "node:test";
import { cropOf, seedsNeeded } from "../../dist/pellworth/js/core/crops.js";
import { SCHEMAS, SeedDesk } from "../../dist/pellworth/js/core/desk.js";
import { bestSet, checkPlan, plotGap, valueOf } from "../../dist/pellworth/js/core/planner.js";
import { seasonRound } from "../../dist/pellworth/js/core/round.js";
import { assess, dueList } from "../../dist/pellworth/js/core/status.js";
import { germinationOn, sigmaDays } from "../../dist/pellworth/js/core/viability.js";
import { validateData } from "../../dist/pellworth/runtime/actions.js";
import { group } from "./cases.mjs";

const lot = (values = {}) => ({ id: "a", name: "A", species: "Lactuca sativa", seeds: 1000, initial: 0.95, test: { date: "2025-01-01", germination: 0.9 }, store: { moisture: 5, celsius: 20 }, ...values });

test("sigma follows the published equation for lettuce at 5% moisture and 20 C", () => {
  // log10 sigma = 7.938 - 5.25*log10(5) - 0.0329*20 - 0.000478*400 = 7.938 - 3.66959 - 0.658 - 0.1912 = 3.41921
  assert.ok(Math.abs(Math.log10(sigmaDays(cropOf("Lactuca sativa"), 5, 20)) - 3.41921) < 1e-4);
});

test("germination after exactly one sigma falls by one probit", () => {
  const crop = cropOf("Lactuca sativa");
  const days = Math.round(sigmaDays(crop, 5, 20));
  const later = new Date(Date.UTC(2025, 0, 1) + days * 86400000).toISOString().slice(0, 10);
  // probit(0.9) = 1.28155, and the normal integral at 0.28155 is 0.61086
  assert.ok(Math.abs(germinationOn(lot(), crop, later) - 0.6109) < 0.001);
});

test("germination on the test day is the test result, and never rises later", () => {
  const crop = cropOf("Lactuca sativa");
  assert.ok(Math.abs(germinationOn(lot(), crop, "2025-01-01") - 0.9) < 1e-6);
  let last = 1;
  for (let year = 2025; year < 2060; year += 1) {
    const now = germinationOn(lot(), crop, `${year}-04-01`);
    assert.ok(now <= last);
    last = now;
  }
});

test("wetter and warmer seed dies sooner", () => {
  const crop = cropOf("Zea mays");
  assert.ok(sigmaDays(crop, 12, 20) < sigmaDays(crop, 10, 20));
  assert.ok(sigmaDays(crop, 10, 25) < sigmaDays(crop, 10, 20));
});

test("status changes from can wait to due to last chance to too late as years pass", () => {
  const order = ["can-wait", "due", "last-chance", "too-late"];
  let at = 0;
  for (let year = 2026; year < 2085; year += 1) {
    const now = order.indexOf(assess(lot({ seeds: 200 }), year).status);
    assert.ok(now >= at, `${year}`);
    at = now;
  }
  assert.equal(at, 3);
  assert.equal(seedsNeeded("Lactuca sativa"), 29);
});

/** Every way to place the items, tried one by one. */
function bruteForce(library, items) {
  let best = 0;
  const walk = (i, entries, value) => {
    if (i === items.length) { if (value > best && checkPlan(library, entries).ok) best = value; return; }
    walk(i + 1, entries, value);
    for (const plot of library.plots) walk(i + 1, [...entries, { ...items[i], plot: plot.code }], value + valueOf(items[i]));
  };
  walk(0, [], 0);
  return best;
}

test("the planner finds the same best value as trying everything, on 150 generated libraries", () => {
  let checked = 0;
  for (let seed = 1; seed <= 50; seed += 1) {
    const libraries = group(seed, { plots: [2, 3], lots: [2, 4] });
    for (const library of libraries) {
      const own = dueList(library).map((row) => ({ id: row.id, species: row.species, status: row.status, guest: false }));
      const other = dueList(libraries[(libraries.indexOf(library) + 1) % 3]).slice(0, 3).map((row) => ({ id: row.id, species: row.species, status: row.status, guest: true }));
      const items = [...own, ...other];
      const found = bestSet(library, items);
      assert.equal(found.value, bruteForce(library, items));
      assert.ok(checkPlan(library, found.entries).ok);
      checked += 1;
    }
  }
  assert.equal(checked, 150);
});

test("the checker refuses each kind of bad plan", () => {
  const library = {
    name: "T", rules: { maxGrowOuts: 2, maxGuests: 1, refuses: ["Allium cepa"] }, outside: [{ species: "Beta vulgaris", x: 0, y: 300, note: "beet nearby" }],
    plots: [{ code: "A", x: 0, y: 0, areaM2: 50 }, { code: "B", x: 100, y: 0, areaM2: 40 }], collection: [],
  };
  const plan = (...entries) => checkPlan(library, entries.map(([id, species, plot, guest]) => ({ id, species, plot, guest })));
  assert.ok(plan(["a", "Zea mays", "A"]).ok);
  assert.match(plan(["a", "Zea mays", "A"], ["b", "Zea mays", "B"]).problems[0], /apart, 488 m needed/);
  assert.match(plan(["a", "Zea mays", "A"], ["b", "Cucurbita pepo", "A"]).problems[0], /plot A needs 56 m²/);
  assert.match(plan(["a", "Allium cepa", "A"]).problems[0], /does not take onion/);
  assert.match(plan(["a", "Beta vulgaris", "A"]).problems[0], /beet nearby is/);
  assert.match(plan(["a", "Zea mays", "Z"]).problems[0], /there is no plot/);
  assert.match(plan(["a", "Lactuca sativa", "A"], ["a", "Lactuca sativa", "B"]).problems[0], /planned twice/);
  assert.match(plan(["a", "Lactuca sativa", "A", true], ["b", "Phaseolus vulgaris", "B", true]).problems[0], /guests planned/);
  assert.match(plan(["a", "made up", "A"]).problems[0], /No published constants/);
});

test("distance between plots is measured edge to edge", () => {
  const area = Math.PI * 100; // radius 10 m
  assert.ok(Math.abs(plotGap({ code: "A", x: 0, y: 0, areaM2: area }, { code: "B", x: 300, y: 400, areaM2: area }) - 480) < 1e-9);
});

const peer = (library, key = library.slug) => {
  const desk = new SeedDesk(library);
  const checked = (question, args) => {
    validateData(SCHEMAS[question].input, args);
    const reply = desk[question](args);
    validateData(SCHEMAS[question].output, JSON.parse(JSON.stringify(reply)));
    return reply;
  };
  return { key, due_list: async () => checked("get_due_list", {}), offer: async (args) => checked("offer_grow_outs", args), check: async (args) => checked("check_plan", args) };
};

test("a season round is never worse than planning alone, and every library's rules hold", async () => {
  for (let seed = 1; seed <= 120; seed += 1) {
    const libraries = group(seed);
    let alone = 0;
    const result = await seasonRound(libraries.map((library) => peer(library)), { onStep: (step) => { if (step.type === "alone-total") alone = step.value; } });
    assert.ok(result.value >= alone, `case ${seed}`);
    assert.equal(result.failed.length, 0);
    const ids = result.placed.map((row) => row.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const library of libraries) {
      const own = new Set(library.collection.map((row) => row.id));
      const check = checkPlan(library, result.plan[library.slug].map((entry) => ({ ...entry, guest: !own.has(entry.id) })));
      assert.ok(check.ok, check.problems.join());
    }
  }
});

test("a library that fails, lies or repeats an id is left out, and the others still agree", async () => {
  const libraries = group(7);
  const good = libraries.map((library) => peer(library));
  const faults = {
    "stops answering": { ...good[1], offer: async () => { throw new Error("no answer"); } },
    "claims an id of another library": { ...good[1], due_list: async () => ({ ...(await good[1].due_list()), varieties: (await good[0].due_list()).varieties }) },
    "answers about something it was not asked": { ...good[1], offer: async (args) => { const reply = await good[1].offer(args); return { ...reply, entries: [...reply.entries, { id: "made-up", species: "Zea mays", plot: "P1", guest: true }] }; } },
    "changes a species": { ...good[1], offer: async (args) => { const reply = await good[1].offer(args); return { ...reply, entries: reply.entries.map((entry) => ({ ...entry, species: entry.species === "Zea mays" ? "Beta vulgaris" : "Zea mays" })) }; } },
  };
  for (const [name, bad] of Object.entries(faults)) {
    const result = await seasonRound([good[0], bad, good[2]]);
    assert.deepEqual(result.failed.map((row) => row.key), ["lib1"], name);
    assert.deepEqual(Object.keys(result.plan).sort(), ["lib0", "lib2"], name);
  }
});

test("a library decides itself who is a guest and what is urgent", () => {
  const [library] = group(3);
  const desk = new SeedDesk(library);
  const own = library.collection[0];
  const other = own.species === "Zea mays" ? "Beta vulgaris" : "Zea mays";
  const reply = desk.offer_grow_outs({ requests: [{ id: own.id, species: other, status: "last-chance" }] });
  assert.ok(!reply.entries.some((entry) => entry.id === own.id && entry.species === other));
});
