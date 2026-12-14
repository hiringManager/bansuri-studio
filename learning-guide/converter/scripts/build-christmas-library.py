#!/usr/bin/env python3
"""
Convert the public-domain Christmas carols from the Open Hymnal Project
(ABC sources in scripts/sources/christmas) into plain MusicXML for the studio
library, and write library/christmas.json.

Only verse-1 voices are kept, lyrics are dropped, and engraving-only elements
are stripped.  Requires music21:

    py -m pip install music21
    py converter/scripts/build-christmas-library.py
"""
from __future__ import annotations

import json
import re
import tempfile
import time
import unicodedata
import xml.etree.ElementTree as ET
from pathlib import Path

from music21 import converter, key, metadata, meter, stream, tempo

ROOT = Path(__file__).resolve().parents[1]
SRC = Path(__file__).resolve().parent / "sources" / "christmas"
OUT = ROOT / "library" / "christmas"
MANIFEST = ROOT / "library" / "christmas.json"

# Composer / source of the tune, where it is well established.
COMPOSERS = [
    ("silent night", "Franz Xaver Gruber"),
    ("hark", "Felix Mendelssohn"),
    ("joy to the world", "Lowell Mason (after Handel)"),
    ("o come all ye faithful", "John Francis Wade"),
    ("o come, all ye faithful", "John Francis Wade"),
    ("o little town", "Lewis H. Redner"),
    ("angels we have heard", "Traditional French"),
    ("angels from the realms", "Henry Smart"),
    ("away in a manger", "James R. Murray"),
    ("god rest ye", "Traditional English"),
    ("the first noel", "Traditional English"),
    ("what child is this", "Traditional English (Greensleeves)"),
    ("it came upon", "Richard Storrs Willis"),
    ("in the bleak midwinter", "Gustav Holst (Cranham)"),
    ("i heard the bells", "John Baptiste Calkin (Waltham)"),
    ("lo, how a rose", "Michael Praetorius (harm. of an old melody)"),
    ("of the fathers love", "Plainchant (Divinum Mysterium)"),
    ("of the fathers, love", "Plainchant (Divinum Mysterium)"),
    ("see amid the winter", "John Goss"),
    ("twas in the moon", "Traditional Huron carol"),
    ("from heaven above", "Martin Luther"),
    ("gentle mary", "Traditional Dutch (Tempus adest floridum)"),
    ("now praise we christ", "Christum wir sollen loben schon"),
    ("let our gladness", "Traditional Czech (Narodil se Kristus Pán)"),
    ("come your heart", "Michael Praetorius (Quem pastores)"),
    ("there came a message", "Traditional Danish (Esbjerg)"),
    ("to shepherds", "Martin Luther (Vom Himmel hoch)"),
    ("sing o sing", "Traditional (Nativity)"),
    ("o blessed jesus", "Traditional (Down Ampney)"),
    ("far far away", "John Menzies Macfarlane"),
]

DROP_TAGS = {
    "print", "credit", "defaults", "lyric", "stem", "beam", "notations",
    "accidental", "staff-details", "part-abbreviation", "midi-device",
    "midi-instrument", "virtual-instrument", "instrument-sound", "words",
    "direction-type", "wedge", "dynamics", "rehearsal", "slur", "tied",
}


def slugify(text: str) -> str:
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:60] or "carol"


def composer_for(title: str) -> str:
    low = title.lower()
    for needle, composer in COMPOSERS:
        if needle in low:
            return composer
    return "Traditional"


MAJOR_FIFTHS = {
    "C": 0, "G": 1, "D": 2, "A": 3, "E": 4, "B": 5, "F#": 6, "C#": 7,
    "F": -1, "Bb": -2, "Eb": -3, "Ab": -4, "Db": -5, "Gb": -6, "Cb": -7,
}


def key_from_abc(text: str):
    match = re.search(r"^K:\s*([A-Ga-g][#b]?)\s*(\S*)", text, re.M)
    if not match:
        return 0, "major", "C major"
    tonic = match.group(1)[0].upper() + match.group(1)[1:]
    suffix = (match.group(2) or "").lower()
    minor = (suffix.startswith("m") and not suffix.startswith("mix")) or "min" in suffix
    base = MAJOR_FIFTHS.get(tonic, 0)
    if minor:
        return base - 3, "minor", tonic + " minor"
    return base, "major", tonic + " major"


def filter_abc(text: str) -> str:
    """Keep only the first-verse voices and drop lyric/format lines."""
    text = re.sub(r"![^!\n]*!", "", text)  # ABC decorations music21 cannot parse
    lines = text.splitlines()
    ids = []
    for line in lines:
        match = re.match(r"\s*\[?V:\s*([^\]\s]+)", line)
        if match:
            ids.append(match.group(1))
    keep = set(ids)
    verse1 = {v for v in ids if v.upper().endswith("V1")}
    if verse1:
        keep = verse1

    out = []
    current = None
    for line in lines:
        match = re.match(r"\s*\[?V:\s*([^\]\s]+)", line)
        if match:
            current = match.group(1)
            if current not in keep:
                continue
        stripped = line.strip()
        if stripped.startswith("w:") or stripped.startswith("%%"):
            continue
        if current is None and not re.match(r"^[A-Za-z]:", line) and not stripped.startswith("%"):
            continue  # PostScript / layout junk in the ABC header
        if current is not None and current not in keep:
            continue
        out.append(line)
    return "\n".join(out)


def sanitize(path: Path, title: str, composer: str, fifths: int, mode: str, bpm: int) -> None:
    try:
        tree = ET.parse(path)
    except ET.ParseError:
        return
    root = tree.getroot()

    def clean(parent: ET.Element) -> None:
        for child in list(parent):
            if child.tag in DROP_TAGS:
                parent.remove(child)
                continue
            if child.tag == "direction":
                sound = child.find("sound")
                tempo_attr = sound.get("tempo") if sound is not None else None
                parent.remove(child)
                if tempo_attr:
                    ET.SubElement(parent, "sound", {"tempo": tempo_attr})
                continue
            if child.tag == "note":
                child.attrib.clear()
            clean(child)

    clean(root)

    # Make sure every part carries the key signature and a tempo, even when
    # music21's ABC reader did not create them.
    for part in root.findall("part"):
        measure = part.find("measure")
        if measure is None:
            continue
        attrs = measure.find("attributes")
        if attrs is None:
            attrs = ET.Element("attributes")
            measure.insert(0, attrs)
        key_el = attrs.find("key")
        if key_el is None:
            key_el = ET.Element("key")
            divisions = attrs.find("divisions")
            pos = list(attrs).index(divisions) + 1 if divisions is not None else 0
            attrs.insert(pos, key_el)
        for child in list(key_el):
            key_el.remove(child)
        ET.SubElement(key_el, "fifths").text = str(fifths)
        ET.SubElement(key_el, "mode").text = mode

        sound = measure.find("sound")
        if sound is None:
            sound = ET.Element("sound")
        else:
            measure.remove(sound)
        children = list(measure)
        pos = children.index(attrs) + 1 if attrs in children else 0
        measure.insert(pos, sound)
        sound.set("tempo", str(bpm))

    ident = root.find("identification")
    if ident is None:
        ident = ET.Element("identification")
        root.insert(1, ident)
    for child in list(ident):
        if child.tag == "encoding":
            ident.remove(child)
    for creator in ident.findall("creator"):
        ident.remove(creator)
    ET.SubElement(ident, "creator", {"type": "composer"}).text = composer

    mt = root.find("movement-title")
    if mt is None:
        mt = ET.Element("movement-title")
        root.insert(0, mt)
    mt.text = title

    path.write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n' + ET.tostring(root, encoding="unicode"),
        encoding="utf-8",
    )


def get_first(stream_obj, cls):
    try:
        return next(stream_obj.recurse().getElementsByClass(cls))
    except StopIteration:
        return None


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    files = sorted(SRC.glob("*.abc"))
    if not files:
        raise SystemExit(f"No ABC sources in {SRC}")

    entries = []
    seen_titles = {}
    skipped = []
    for abc in files:
        text = abc.read_text(encoding="latin-1")
        copyright_lines = [ln for ln in text.splitlines() if ln.strip().upper().startswith("C:") and "copyright" in ln.lower()]
        if not any("public domain" in ln.lower() for ln in copyright_lines):
            skipped.append((abc.name, copyright_lines[:1]))
            continue

        title_match = re.search(r"^T:\s*(.+)$", text, re.M)
        title = re.sub(r"\s+", " ", title_match.group(1)).strip() if title_match else abc.stem
        composer = composer_for(title)

        filtered = filter_abc(text)
        with tempfile.NamedTemporaryFile("w", suffix=".abc", encoding="utf-8", delete=False) as tmp:
            tmp.write(filtered)
            tmp_path = Path(tmp.name)
        try:
            score = converter.parse(tmp_path)
        except Exception as exc:  # noqa: BLE001 - a few ABC files use unsupported syntax
            skipped.append((abc.name, [type(exc).__name__ + ": " + str(exc).splitlines()[0]]))
            continue
        finally:
            try:
                tmp_path.unlink(missing_ok=True)
            except OSError:
                pass
        if not isinstance(score, stream.Score):
            score = score if isinstance(score, stream.Score) else converter.parseData(filtered, format="abc")

        key_sig = get_first(score, key.KeySignature)
        fifths, mode, key_label = key_from_abc(text)
        if key_sig is not None and isinstance(key_sig, key.Key) and key_sig.mode == "minor":
            mode = "minor"

        ts = get_first(score, meter.TimeSignature)
        time_sig = ts.ratioString if ts else "4/4"
        mark = get_first(score, tempo.MetronomeMark)
        bpm = int(round(mark.number)) if mark is not None and mark.number else 90
        bpm = max(40, min(200, bpm))

        if mark is None:
            score.insert(0, tempo.MetronomeMark(number=bpm))
        if score.metadata is None:
            score.metadata = metadata.Metadata()
        score.metadata.title = title
        score.metadata.composer = composer
        for part in score.parts:
            part.partName = part.partName or "Choir"

        count = seen_titles.get(title, 0) + 1
        seen_titles[title] = count
        display_title = title if count == 1 else f"{title} ({count})"
        slug = slugify(title) + ("" if count == 1 else f"-{count}")
        filename = slug + ".musicxml"
        dest = OUT / filename
        score.write("musicxml", fp=str(dest))
        sanitize(dest, display_title, composer, fifths, mode, bpm)

        notes = len(score.flatten().notes)
        parts = [p.partName for p in score.parts] or ["Choir"]
        voices = 0
        for part in score.parts:
            voices += len({v.id for v in part.recurse().getElementsByClass(stream.Voice)}) or 1
        beats = float(score.highestTime or 0)
        level = 1 if notes <= 120 else 2 if notes <= 400 else 3

        entries.append({
            "id": "christmas-" + slug,
            "title": display_title,
            "composer": composer,
            "collection": "Christmas carols",
            "key": key_label,
            "fifths": fifths,
            "mode": mode,
            "time": time_sig,
            "tempo": bpm,
            "parts": parts[:8],
            "partCount": len(parts),
            "voiceCount": voices,
            "notes": notes,
            "beats": round(beats, 2),
            "level": level,
            "tags": ["christmas", "carol", "hymn", "choral", "curated"],
            "file": "christmas/" + filename,
        })
        print(f"  {display_title:45s} {notes:4d} notes  {beats:6.1f} beats  [{key_label}, {time_sig}]")

    entries.sort(key=lambda e: e["title"].lower())
    MANIFEST.write_text(json.dumps({
        "name": "Christmas carols",
        "source": "Open Hymnal Project (public domain)",
        "count": len(entries),
        "generated": time.strftime("%Y-%m-%d"),
        "pieces": entries,
    }, indent=1, ensure_ascii=False), encoding="utf-8")
    print(f"\nWrote {len(entries)} carols and {MANIFEST}")
    if skipped:
        print("Skipped:")
        for name, why in skipped:
            print("  ", name, why)


if __name__ == "__main__":
    main()
