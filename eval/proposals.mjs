// How often does a language model's own plan pass the checker?
//   node eval/proposals.mjs qwen3-vl:4b-instruct gemma2:latest
// Asks a local model (Ollama) to plan one library's season from the same facts the planner
// has, including the distances already worked out, and gives its answer to checkPlan.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { cropOf } from "../dist/pellworth/js/core/crops.js";
import { bestSet, checkPlan, plotGap, plotRefusal, valueOf } from "../dist/pellworth/js/core/planner.js";
import { dueList } from "../dist/pellworth/js/core/status.js";
import { group } from "../tests/unit/cases.mjs";

const CASES = 30;
const FILE = new URL("results/proposals.json", import.meta.url);

function facts(library, items) {
  const lines = [`Limits: at most ${library.rules.maxGrowOuts} varieties in total, at most ${library.rules.maxGuests} of them guests.`, "Plots:"];
  for (const plot of library.plots) lines.push(`- ${plot.code}: ${plot.areaM2} m2`);
  lines.push("Distances between plots:");
  library.plots.forEach((a, i) => library.plots.slice(i + 1).forEach((b) => lines.push(`- ${a.code} to ${b.code}: ${Math.round(plotGap(a, b))} m`)));
  lines.push("Varieties:");
  for (const item of items) {
    const crop = cropOf(item.species);
    const bad = library.plots.filter((plot) => plotRefusal(library, plot, item.species)).map((plot) => plot.code);
    lines.push(`- ${item.id}: ${crop.name}, ${item.status}, ${item.guest ? "guest" : "own"}, needs ${crop.areaM2} m2, at least ${Math.round(crop.isolationM)} m from any other ${crop.name}${bad.length ? `, not allowed in ${bad.join(", ")}` : ""}`);
  }
  return lines.join("\n");
}

const PROMPT = `Choose which varieties to grow in which plot this season. Rules: the varieties in one plot must fit its area together; two varieties of the same crop must be in plots at least the stated distance apart, so never in the same plot; keep the limits. Grow as many last-chance varieties as you can, then as many due ones as fit. Leave out what does not fit.
Answer with JSON only: {"entries": [{"id": "...", "plot": "..."}]}`;

async function propose(model, text) {
  const response = await fetch("http://localhost:11434/v1/chat/completions", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model, temperature: 0, max_tokens: 700, response_format: { type: "json_object" }, messages: [{ role: "user", content: `${PROMPT}\n\n${text}` }] }),
  });
  if (!response.ok) throw new Error(`${model}: ${response.status} ${await response.text()}`);
  return (await response.json()).choices[0].message.content;
}

const results = {};
for (const model of process.argv.slice(2)) {
  const rows = [];
  for (let n = 1; rows.length < CASES; n += 1) {
    const libraries = group(50000 + n);
    const library = libraries[0];
    const pack = (row, guest) => ({ id: row.id, species: row.species, status: row.status, guest });
    const items = [...dueList(library).map((row) => pack(row, false)), ...dueList(libraries[1]).slice(0, 3).map((row) => pack(row, true))];
    if (items.length < 4) continue;
    const best = bestSet(library, items).value;
    const answer = await propose(model, facts(library, items));
    let row = { n, best };
    try {
      const known = new Map(items.map((item) => [item.id, item]));
      const entries = JSON.parse(answer).entries.map((entry) => {
        if (!known.has(entry.id)) throw new Error(`unknown variety ${entry.id}`);
        return { ...known.get(entry.id), plot: String(entry.plot) };
      });
      const check = checkPlan(library, entries);
      row = { ...row, ok: check.ok, value: check.ok ? entries.reduce((sum, entry) => sum + valueOf(entry), 0) : 0, problems: check.problems.slice(0, 6), entries: entries.map(({ id, plot }) => ({ id, plot })) };
    } catch (error) { row = { ...row, ok: false, value: 0, problems: [`unreadable: ${error.message}`.slice(0, 200)], answer: answer.slice(0, 300) }; }
    rows.push(row);
  }
  const passed = rows.filter((row) => row.ok);
  const kinds = {};
  for (const row of rows) for (const kind of new Set(row.problems.map((text) => (/apart/.test(text) ? "too close" : /needs .* and has/.test(text) ? "plot too full" : /limit is/.test(text) ? "over a limit" : /unreadable/.test(text) ? "unreadable" : /planned twice/.test(text) ? "planned twice" : "plot not allowed")))) kinds[kind] = (kinds[kind] || 0) + 1;
  results[model] = { cases: rows.length, accepted: passed.length, refused: rows.length - passed.length, refusedFor: kinds, acceptedAndBest: passed.filter((row) => row.value === row.best).length, rows };
  console.log(model, { ...results[model], rows: undefined });
}
await mkdir(new URL("results/", import.meta.url), { recursive: true });
let old = {};
try { old = JSON.parse(await readFile(FILE, "utf8")); } catch { /* first run */ }
await writeFile(FILE, `${JSON.stringify({ ...old, ...results }, null, 1)}\n`);
