/* Local preview:  node tools/serve.mjs  then open http://localhost:4600 */
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), port = 4600;
const type = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".jpg": "image/jpeg", ".m3u8": "application/vnd.apple.mpegurl", ".m4s": "video/iso.segment", ".mp4": "video/mp4", ".m4a": "audio/mp4", ".woff2": "font/woff2", ".xml": "application/xml", ".txt": "text/plain" };
http.createServer((q, r) => {
  let f = path.join(root, decodeURIComponent(new URL(q.url, "http://x").pathname)); if (!f.startsWith(root)) { r.writeHead(403).end(); return; }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
  let code = 200; if (!fs.existsSync(f)) { f = path.join(root, "404.html"); code = 404; }
  const size = fs.statSync(f).size, h = { "Content-Type": type[path.extname(f)] || "application/octet-stream", "Accept-Ranges": "bytes", "Cache-Control": "no-cache" }, m = /bytes=(\d*)-(\d*)/.exec(q.headers.range || "");
  let s; if (m && code === 200) { const a = m[1] ? +m[1] : size - +m[2], b = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1; r.writeHead(206, { ...h, "Content-Range": `bytes ${a}-${b}/${size}`, "Content-Length": b - a + 1 }); s = fs.createReadStream(f, { start: a, end: b }); }
  else { r.writeHead(code, { ...h, "Content-Length": size }); s = fs.createReadStream(f); }
  s.on("error", () => r.destroy()); r.on("close", () => s.destroy()); s.pipe(r);
}).listen(port, "127.0.0.1", () => console.log(`http://localhost:${port}`));
