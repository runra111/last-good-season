// Random libraries for tests and for the evaluation. Seeded, so every run is the same.
import { CROPS, SPECIES, seedsNeeded } from "../../dist/pellworth/js/core/crops.js";

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A group of libraries that know nothing of each other. */
export function group(seed, { libraries = 3, plots = [2, 4], lots = [3, 7] } = {}) {
  const random = rng(seed);
  const pick = (list) => list[Math.floor(random() * list.length)];
  const between = ([low, high]) => low + Math.floor(random() * (high - low + 1));
  return Array.from({ length: libraries }, (_, n) => {
    const slug = `lib${n}`;
    return {
      slug, network: `${slug}_seed_library`, name: `Library ${n}`, place: "generated", season: 2027,
      position: { eastKm: n * 12, northKm: Math.round(random() * 80) / 10 },
      sharesPlotPositions: true,
      rules: { maxGrowOuts: between([2, 5]), maxGuests: between([1, 3]), refuses: random() < 0.25 ? [pick(SPECIES)] : [] },
      plots: Array.from({ length: between(plots) }, (_unused, i) => ({ code: `P${i + 1}`, x: Math.round((random() - 0.5) * 1500), y: Math.round((random() - 0.5) * 1500), areaM2: Math.round(8 + random() * 70), note: "" })),
      outside: random() < 0.35 ? [{ species: pick(SPECIES), x: Math.round((random() - 0.5) * 2000), y: Math.round((random() - 0.5) * 2000), note: "a field nearby" }] : [],
      collection: Array.from({ length: between(lots) }, (_unused, i) => {
        const species = pick(SPECIES);
        // Tuned so that most lots are last-chance or due. The status is always computed.
        const germination = 0.62 + random() * 0.2;
        const urgent = random() < 0.55;
        return {
          id: `${slug}-${i}`, name: `Variety ${n}.${i}`, species,
          seeds: Math.ceil(seedsNeeded(species) * (urgent ? 1.03 + random() * 0.06 : 4) / (germination - 0.04)),
          initial: 0.95,
          test: { date: "2026-11-01", germination },
          store: { moisture: 9 + random() * 1.5, celsius: 14 + random() * 5 },
        };
      }),
    };
  });
}

export { CROPS, SPECIES };
