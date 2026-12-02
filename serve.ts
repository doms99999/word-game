// A tiny static server for local play: `node serve.ts` serves game/ on
// http://localhost:8080 with the MIME types a browser game needs, and
// refuses any path that climbs out of game/. Development convenience
// only; the entry itself is the static files under game/.

import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const gameRoot = resolve(fileURLToPath(new URL("./game", import.meta.url)));
const portArg = process.argv.indexOf("--port");
const port = portArg === -1 ? 8080 : Number(process.argv[portArg + 1]) || 8080;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

const server = createServer((req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url || "/", "http://localhost").pathname);
  const rel = normalize(urlPath === "/" ? "index.html" : urlPath.replace(/^\//, ""));
  const filePath = resolve(join(gameRoot, rel));
  if (!filePath.startsWith(gameRoot + sep) && filePath !== join(gameRoot, "index.html")) {
    res.writeHead(403).end("forbidden");
    return;
  }
  try {
    const stat = statSync(filePath);
    if (!stat.isFile()) throw new Error("not a file");
    res.writeHead(200, {
      "content-type": MIME[extname(filePath)] || "application/octet-stream",
      "content-length": stat.size,
      "cache-control": "no-store",
    });
    createReadStream(filePath).pipe(res);
  } catch {
    res.writeHead(404).end("not found");
  }
});

server.listen(port, () => {
  console.log(`BANNED! at http://localhost:${port} (serving game/)`);
});
