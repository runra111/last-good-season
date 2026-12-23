// Builds one folder per site from src/, runtime/ and libraries/. No dependencies.
//
//   node tools/build.mjs                          local addresses, into dist/
//   node tools/build.mjs --sites deploy.json --out publish
//
// The sites file maps each site to its public folder address:
//   { "pellworth": "https://example.org/pellworth", ... }
import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { publishedFiles } from "../src/js/agents/publish.js";
import { GARDEN, gardenFiles } from "../src/garden/publish-garden.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const LOCAL_SITES = {
  pellworth: "http://localhost:8120",
  "tansy-quay": "http://localhost:8121",
  "orrin-fell": "http://localhost:8122",
  garden: "http://localhost:8123",
};
const ORDER = ["pellworth", "tansy-quay", "orrin-fell"];

async function write(folder, files) {
  for (const [name, text] of Object.entries(files)) {
    const target = path.join(folder, name);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, text);
  }
}

/** Every file a library site needs besides the generated ones, for the starter kit page. */
async function kitList(folder, generated) {
  const names = [];
  const walk = async (dir) => {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) await walk(full);
      else names.push(path.relative(folder, full).split(path.sep).join("/"));
    }
  };
  await walk(folder);
  return names.filter((name) => !generated.has(name) && name !== "recordings.json" && name !== "kit.json").sort();
}

export async function build({ sites = LOCAL_SITES, out = path.join(ROOT, "dist") } = {}) {
  for (const key of [...ORDER, "garden"]) {
    const url = new URL(sites[key]);
    if (url.search || url.hash) throw new Error(`The address of ${key} must be a plain folder address.`);
  }
  const base = (key) => sites[key].replace(/\/+$/, "");
  await rm(out, { recursive: true, force: true });
  const libraries = new Map();
  for (const key of ORDER) libraries.set(key, JSON.parse(await readFile(path.join(ROOT, "libraries", `${key}.json`), "utf8")));
  const address = (key) => ({ name: libraries.get(key).name, url: `${base(key)}/${libraries.get(key).network}` });
  for (const key of ORDER) {
    const folder = path.join(out, key);
    await cp(path.join(ROOT, "src"), folder, { recursive: true, filter: (from) => !/[\\/]src[\\/]garden([\\/]|$)/.test(from) });
    await cp(path.join(ROOT, "runtime"), path.join(folder, "runtime"), { recursive: true });
    const files = publishedFiles(libraries.get(key), ORDER.filter((other) => other !== key).map(address));
    await write(folder, files);
    await write(folder, { ".nojekyll": "" });
    // The recorded conversations were held on the first site's page, so only it plays them.
    if (key !== ORDER[0]) await write(folder, { "recordings.json": '{"conversations": []}\n' });
    const list = await kitList(folder, new Set([...Object.keys(files), ".nojekyll"]));
    await write(folder, { "kit.json": `${JSON.stringify({ files: [...list, "kit.json"], libraries: ORDER.map(address), garden: { name: GARDEN.name, url: `${base("garden")}/` } }, null, 1)}\n` });
  }
  // The garden shares the runtime, the chat and the peer link, and has its own page and actions.
  const garden = path.join(out, "garden");
  await cp(path.join(ROOT, "src"), garden, { recursive: true, filter: (from) => !/[\\/]src[\\/](garden|bridge|start\.html|recordings\.json|js[\\/]kit|js[\\/]agents[\\/]season\.js|js[\\/]ui[\\/](fields|trays|start)\.js)([\\/]|$)/.test(from) });
  await cp(path.join(ROOT, "src", "garden"), garden, { recursive: true, filter: (from) => !from.endsWith("publish-garden.js") });
  await cp(path.join(ROOT, "runtime"), path.join(garden, "runtime"), { recursive: true });
  await write(garden, { ...gardenFiles(ORDER.map(address)), ".nojekyll": "" });
  // Only used when the whole output is published as one site: the way in is the first library.
  await write(out, { ".nojekyll": "", "index.html": `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Last Good Season</title><meta http-equiv="refresh" content="0; url=./${ORDER[0]}/"></head><body><p><a href="./${ORDER[0]}/">Last Good Season</a></p></body></html>\n` });
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const option = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
  const file = option("--sites");
  const sites = file ? JSON.parse(await readFile(file, "utf8")) : LOCAL_SITES;
  const out = path.resolve(option("--out") || path.join(ROOT, "dist"));
  if (out === ROOT || ROOT.startsWith(out + path.sep)) throw new Error("--out must be a folder of its own.");
  await build({ sites, out });
  console.log(`Built ${Object.keys(sites).length} sites in ${out}`);
}
