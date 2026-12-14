/* Read compressed MusicXML (.mxl): a ZIP container holding a MusicXML file.
 * Uses the browser's DecompressionStream, so there is no dependency.
 */
(function () {
  "use strict";
  const SG = (window.SG = window.SG || {});

  const u16 = (view, offset) => view.getUint16(offset, true);
  const u32 = (view, offset) => view.getUint32(offset, true);

  function decode(bytes) {
    if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
    if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);
    return new TextDecoder("utf-8").decode(bytes);
  }

  async function inflateRaw(bytes) {
    if (typeof DecompressionStream === "undefined") {
      throw new Error("This browser cannot unzip .mxl files - import the inner MusicXML instead.");
    }
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  function readEntries(buffer) {
    const view = new DataView(buffer);
    const bytes = new Uint8Array(buffer);
    let eocd = -1;
    const stop = Math.max(0, bytes.length - 22 - 0xffff);
    for (let i = bytes.length - 22; i >= stop; i--) {
      if (u32(view, i) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error("Not a valid .mxl file (no ZIP directory).");
    const count = u16(view, eocd + 10);
    let offset = u32(view, eocd + 16);
    const entries = new Map();
    for (let i = 0; i < count; i++) {
      if (offset + 46 > bytes.length || u32(view, offset) !== 0x02014b50) break;
      const method = u16(view, offset + 10);
      const compSize = u32(view, offset + 20);
      const nameLen = u16(view, offset + 28);
      const extraLen = u16(view, offset + 30);
      const commentLen = u16(view, offset + 32);
      const localOffset = u32(view, offset + 42);
      const name = decode(bytes.subarray(offset + 46, offset + 46 + nameLen));
      entries.set(name, { method, compSize, localOffset });
      offset += 46 + nameLen + extraLen + commentLen;
    }
    return entries;
  }

  async function extract(buffer, entry) {
    if (!entry) return null;
    const view = new DataView(buffer);
    const bytes = new Uint8Array(buffer);
    if (u32(view, entry.localOffset) !== 0x04034b50) throw new Error("Corrupt ZIP entry.");
    const nameLen = u16(view, entry.localOffset + 26);
    const extraLen = u16(view, entry.localOffset + 28);
    const start = entry.localOffset + 30 + nameLen + extraLen;
    const raw = bytes.subarray(start, start + entry.compSize);
    const data = entry.method === 0 ? raw : await inflateRaw(raw);
    return decode(data);
  }

  SG.readMXL = async function (arrayBuffer) {
    const buffer = arrayBuffer instanceof ArrayBuffer ? arrayBuffer : arrayBuffer.buffer;
    const entries = readEntries(buffer);

    let rootPath = null;
    const container = await extract(buffer, entries.get("META-INF/container.xml"));
    if (container) {
      const match = /full-path="([^"]+)"/.exec(container);
      if (match) rootPath = match[1];
    }
    if (!rootPath || !entries.has(rootPath)) {
      rootPath = Array.from(entries.keys()).find((name) =>
        /\.(musicxml|xml)$/i.test(name) && !name.toUpperCase().startsWith("META-INF/"));
    }
    if (!rootPath) throw new Error("No MusicXML found inside the .mxl file.");
    const xml = await extract(buffer, entries.get(rootPath));
    return { xml, name: rootPath.split("/").pop() };
  };
})();
