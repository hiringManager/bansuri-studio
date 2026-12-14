#!/usr/bin/env node
/*
 * Refresh metadata in the library manifests from the MusicXML files
 * themselves, so the sidebar matches what the app actually loads.
 *
 * Currently recomputes voiceCount: the number of distinct <voice> ids per
 * part, summed over parts (the same rule the app's voice selector uses).
 *
 *   node converter/scripts/refresh-manifest-metadata.mjs
 *   node converter/scripts/build-offline-pack.mjs   # rebuild the file:// pack
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const LIB = path.join(ROOT, "library");

const MANIFESTS = ["curated.json", "christmas.json", "manifest.json"];

function countVoices(xml) {
  const parts = xml.split(/<part\s+id=/).slice(1);
  let total = 0;
  for (const part of parts) {
    const ids = new Set();
    for (const match of part.matchAll(/<voice>([^<]+)<\/voice>/g)) ids.add(match[1]);
    total += Math.max(1, ids.size);
  }
  return Math.max(1, total);
}

async function main() {
  let changed = 0;
  let checked = 0;
  for (const manifest of MANIFESTS) {
    const file = path.join(LIB, manifest);
    const data = JSON.parse(await readFile(file, "utf8"));
    for (const piece of data.pieces) {
      try {
        const xml = await readFile(path.join(LIB, piece.file), "utf8");
        const voices = countVoices(xml);
        checked++;
        if (piece.voiceCount !== voices) {
          piece.voiceCount = voices;
          changed++;
        }
      } catch (err) {
        console.warn("  skip", piece.file, err.message);
      }
    }
    await writeFile(file, JSON.stringify(data, null, 1), "utf8");
  }
  console.log(`Checked ${checked} pieces, updated voiceCount on ${changed}.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
