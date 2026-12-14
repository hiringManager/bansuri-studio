#!/usr/bin/env node
/*
 * Build the offline pack so converter/index.html works when opened directly
 * from disk (file://), where fetch() cannot read local files.
 *
 * MusicXML is gzipped, base64-encoded and written into small JS chunk files.
 * A manifests.js file carries the library metadata and points every piece at
 * its chunk. The browser loads chunks with <script> tags on demand.
 *
 *   node converter/scripts/build-offline-pack.mjs
 */
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const LIB = path.join(ROOT, "library");
const OUT = path.join(LIB, "offline");
const CHUNKS = path.join(OUT, "chunks");
const CHUNK_SIZE = 25;

const SOURCES = [
  { key: "curated", file: "curated.json" },
  { key: "christmas", file: "christmas.json" },
  { key: "corpus", file: "manifest.json" },
];

async function main() {
  await rm(OUT, { recursive: true, force: true });
  await mkdir(CHUNKS, { recursive: true });

  const manifests = {};
  const queue = [];
  for (const source of SOURCES) {
    const data = JSON.parse(await readFile(path.join(LIB, source.file), "utf8"));
    manifests[source.key] = {
      name: data.name,
      source: data.source,
      generated: data.generated,
      pieces: data.pieces,
    };
    for (const piece of data.pieces) queue.push(piece);
  }

  let chunkNo = 0;
  let rawBytes = 0;
  let packedBytes = 0;
  for (let i = 0; i < queue.length; i += CHUNK_SIZE) {
    chunkNo++;
    const chunkFile = "library/offline/chunks/chunk-" + String(chunkNo).padStart(4, "0") + ".js";
    const group = queue.slice(i, i + CHUNK_SIZE);
    const lines = [];
    for (const piece of group) {
      piece.offlineChunk = chunkFile;
      const xml = await readFile(path.join(LIB, piece.file), "utf8");
      rawBytes += Buffer.byteLength(xml);
      const gz = zlib.gzipSync(Buffer.from(xml, "utf8"), { level: 9 });
      packedBytes += gz.length;
      lines.push("s[" + JSON.stringify(piece.id) + "]=" + JSON.stringify(gz.toString("base64")) + ";");
    }
    const js = "(function(){var s=window.SARGAM_OFFLINE_XML=window.SARGAM_OFFLINE_XML||{};" +
      lines.join("") + "})();\n";
    await writeFile(path.join(CHUNKS, "chunk-" + String(chunkNo).padStart(4, "0") + ".js"), js, "utf8");
  }

  const payload = {
    generated: new Date().toISOString().slice(0, 10),
    chunkSize: CHUNK_SIZE,
    manifests,
  };
  await writeFile(path.join(OUT, "manifests.js"),
    "window.SARGAM_OFFLINE_MANIFESTS=" + JSON.stringify(payload) + ";\n", "utf8");

  const mb = (n) => (n / 1e6).toFixed(1) + " MB";
  console.log(`Offline pack: ${queue.length} pieces, ${chunkNo} chunks`);
  console.log(`  MusicXML ${mb(rawBytes)} -> gzipped ${mb(packedBytes)} (base64 adds ~33%)`);
  console.log(`  Written to ${OUT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
