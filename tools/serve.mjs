// Serves the built sites on this computer, each on its own port and so its own origin.
//   node tools/serve.mjs [--dir dist] [--prefix sub/path] [--one-origin]
// Headers are those GitHub Pages sends: CORS open, framing allowed.
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8", ".md": "text/markdown; charset=utf-8" };

export function serveFolder(folder, port, prefix = "") {
  const root = path.resolve(folder);
  const server = http.createServer(async (request, response) => {
    try {
      let name = decodeURIComponent(new URL(request.url, "http://x").pathname);
      if (prefix) {
        if (!name.startsWith(`${prefix}/`)) { response.writeHead(404).end("Not found"); return; }
        name = name.slice(prefix.length);
      }
      let file = path.resolve(root, `.${name}`);
      if (file !== root && !file.startsWith(root + path.sep)) { response.writeHead(403).end(); return; }
      if ((await stat(file)).isDirectory()) file = path.join(file, "index.html");
      await stat(file);
      response.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream", "Access-Control-Allow-Origin": "*", "Cache-Control": "no-cache" });
      createReadStream(file).pipe(response);
    } catch { response.writeHead(404, { "Content-Type": "text/plain", "Access-Control-Allow-Origin": "*" }).end("Not found"); }
  });
  return new Promise((resolve, reject) => { server.once("error", reject); server.listen(port, "localhost", () => resolve(server)); });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const option = (name, other) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : other; };
  const dir = path.resolve(option("--dir", "dist"));
  const inner = option("--prefix", "").replace(/^\/+|\/+$/g, "");
  const prefix = inner && `/${inner}`;
  if (process.argv.includes("--one-origin")) {
    await serveFolder(dir, 8120, prefix);
    console.log(`all sites: http://localhost:8120${prefix}/`);
  } else for (const [name, port] of [["pellworth", 8120], ["tansy-quay", 8121], ["orrin-fell", 8122], ["garden", 8123]]) {
    await serveFolder(path.join(dir, name), port, prefix);
    console.log(`${name}: http://localhost:${port}${prefix}/`);
  }
}
