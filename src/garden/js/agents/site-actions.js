import { SPECIES } from "../core/crops.js";
import { page } from "./page-season.js";

export async function registerActions(actions) {
  const garden = await page();
  actions.register({
    name: "find_seed_to_grow",
    description: "Asks the seed libraries which varieties have no place this season, and works out which one the garden's plot could take. The visitor is asked before each library is contacted. Call it only when the visitor asks for it.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    effect: "write",
    execute: () => garden.findSeed(),
  });
  actions.register({
    name: "check_our_plot",
    description: "Checks whether one species could grow for seed in the garden's plot: space for the smallest safe population, and distance from plantings nearby. Changes nothing.",
    inputSchema: { type: "object", additionalProperties: false, required: ["species"], properties: { species: { type: "string", enum: SPECIES, description: "Scientific name." } } },
    effect: "read",
    execute: ({ species }) => garden.checkPlot(species),
  });
}
