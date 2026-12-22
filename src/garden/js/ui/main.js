import { page } from "../agents/page-season.js";
import { cropOf } from "../core/crops.js";
import { Asks } from "./asks.js";
import { Chat } from "./chat.js";
import { $, el } from "./dom.js";
import { seedMarkup } from "./seeds.js";

const QUESTIONS = ["Is there a variety that needs a place we could give?", "Could our plot take a squash?"];

function show(garden) {
  const box = $("#found");
  const { found } = garden;
  if (!found) return;
  const rows = found.waiting.map((row) => {
    const icon = el("span", { class: "bead saved" });
    icon.innerHTML = `<svg viewBox="-7 -7 14 14" aria-hidden="true">${seedMarkup(cropOf(row.species).shape, { scale: 1.1 })}</svg>`;
    return el("li", {}, icon, el("span", {}, el("strong", {}, row.name), ` from ${row.library}, ${row.status === "last-chance" ? "last chance" : "due"}. There: ${row.why_not_there}. Here: ${row.here}.`));
  });
  box.replaceChildren(
    el("p", { class: "big" }, found.we_could_grow ? `We could grow ${found.we_could_grow.name} for ${found.we_could_grow.library}, in plot ${found.we_could_grow.plot}.` : "Our plot fits none of the varieties that need a place."),
    el("ul", { class: "waiting" }, rows),
    ...found.not_reached.map((row) => el("p", {}, `${row.library} did not take part: ${row.reason}.`)));
}

async function start() {
  const garden = await page();
  const chat = new Chat(garden, new Asks(garden).hooks(), QUESTIONS);
  $("#garden-name").textContent = garden.library.name;
  garden.listeners.add((what, call) => {
    if (what === "start") { $("#calls").replaceChildren(); $("#garden-status").textContent = "Waiting for your answer."; }
    if (what === "call") {
      $("#calls").append(el("li", {}, el("div", { class: "line" },
        el("span", {}, call.question === "open" ? `Opened the agent files and action bridge of ${call.name}` : `Asked ${call.name}: ${call.question}`),
        el("span", {}, call.error ? `failed: ${call.error}` : `${Math.max(1, Math.round(call.ms))} ms`))));
      $("#calls-box").hidden = false;
    }
    if (what === "end") { $("#garden-status").textContent = ""; show(garden); }
  });
  $("#find").addEventListener("click", async () => {
    $("#find").disabled = true;
    try { await garden.findSeed(); } catch (error) { $("#garden-status").textContent = error.message; }
    $("#find").disabled = false;
  });
  window.lastGoodSeason = { season: garden, chat };
  try { await chat.start(); } catch (error) { $("#mode").textContent = `The agent runtime could not start: ${error.message}`; $("#find").disabled = true; }
  document.documentElement.dataset.ready = "yes";
}

start();
