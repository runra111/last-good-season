// The garden's page state. It asks each library the same shared questions any site may ask.
import { SeedDesk } from "../core/desk.js";
import { cropOf } from "../core/crops.js";
import { plotRefusal } from "../core/planner.js";
import { checkBetween } from "../core/round.js";
import { PeerLink } from "./peer-link.js";

export function siteBase() {
  return new URL("../../", import.meta.url).href.replace(/\/$/, "");
}

export class Garden {
  constructor(library, partners) {
    this.library = library;
    this.desk = new SeedDesk(library);
    this.partners = partners;
    this.engine = null;
    this.running = null;
    this.calls = [];
    this.found = null;
    this.listeners = new Set();
  }

  changed(what, detail) { for (const listener of this.listeners) listener(what, detail); }

  checkPlot(species) {
    const plot = this.library.plots[0];
    const reason = plotRefusal(this.library, plot, species);
    return { ok: !reason, species, crop: cropOf(species).name, plot: plot.code, reason: reason || `plot ${plot.code} has the space, and nothing of the species is known nearby` };
  }

  async findSeed() {
    if (this.running) return this.running;
    this.running = this.search();
    try { return await this.running; } finally { this.running = null; this.changed("end"); }
  }

  /** Which varieties have no place at their own library, and which one our plot can take. */
  async search() {
    if (!this.engine) throw new Error("The agent runtime has not started.");
    this.calls = [];
    this.changed("start");
    const waiting = [];
    const missing = [];
    const cards = new Map([["garden", this.desk.get_due_list()]]);
    const plans = new Map([["garden", []]]);
    for (const partner of this.partners) {
      const link = new PeerLink({ engine: this.engine, url: partner.url, label: partner.name, onCall: (call) => { this.calls.push({ ...call, name: partner.name }); this.changed("call", { ...call, name: partner.name }); } });
      try {
        await link.open("Read its agent files, ask which varieties it must regrow and which of them it has no room for. Nothing about you is sent, and no model is used.");
        const due = await link.due_list();
        const own = await link.offer({ requests: [] });
        cards.set(link.key, due);
        plans.set(link.key, own.entries);
        for (const row of due.varieties) {
          const refusal = own.declined.find((item) => item.id === row.id);
          if (refusal) waiting.push({ ...row, library: partner.name, why_not_there: refusal.reason });
        }
      } catch (error) {
        missing.push({ library: partner.name, reason: error.message });
      } finally { link.close(); }
    }
    const offer = this.desk.offer_grow_outs({ requests: waiting.map(({ id, species, status }) => ({ id, species, status })) });
    let chosen = null;
    for (const entry of offer.entries) {
      plans.set("garden", [entry]);
      const clash = checkBetween(plans, cards).problems.length;
      if (!clash) chosen = { ...waiting.find((row) => row.id === entry.id), plot: entry.plot };
    }
    this.found = {
      waiting: waiting.map((row) => ({ id: row.id, name: row.name, species: row.species, status: row.status, library: row.library, why_not_there: row.why_not_there, here: row.id === chosen?.id ? "fits" : (offer.declined.find((item) => item.id === row.id)?.reason || "too close to a library's own planting") })),
      we_could_grow: chosen ? { id: chosen.id, name: chosen.name, library: chosen.library, plot: chosen.plot } : null,
      not_reached: missing,
    };
    return this.found;
  }
}

let loading = null;
export function page() {
  loading ||= (async () => {
    const read = async (name) => {
      const response = await fetch(`${siteBase()}/${name}`);
      if (!response.ok) throw new Error(`${name} could not be read (${response.status}).`);
      return response.json();
    };
    return new Garden(await read("library.json"), await read("partners.json"));
  })();
  return loading;
}
