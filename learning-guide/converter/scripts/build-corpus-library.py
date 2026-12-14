#!/usr/bin/env python3
"""
Build a public-domain MusicXML library from the music21 corpus.

The music21 package ships a large corpus of public-domain scores
(Bach chorales, Palestrina motets, folk-tune books, Mozart, Beethoven ...).
This script parses them, filters out very large / very short fragments and
writes one plain MusicXML file per piece plus library/manifest.json.

Usage (from anywhere):
    py -m pip install music21
    py converter/scripts/build-corpus-library.py

Options:
    --limit 1000      stop after this many pieces (default 1000)
    --notes 1200      skip pieces with more notes than this
    --force           rebuild even if manifest.json already exists
"""

from __future__ import annotations

import argparse
import json
import re
import time
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

import xml.etree.ElementTree as ET

from music21 import converter, corpus, key, meter, stream, tempo

# --------------------------------------------------------------------------- #
# Configuration
# --------------------------------------------------------------------------- #

ROOT = Path(__file__).resolve().parents[1]          # converter/
LIB = ROOT / "library"
SCORES = LIB / "scores"

MAX_PARTS = 8
MIN_NOTES = 8
MAX_BEATS = 1600

# Directory name in the music21 corpus -> display composer + tags.
COLLECTIONS = {
    "bach": ("J. S. Bach", ["baroque", "chorale", "sacred", "choral"]),
    "palestrina": ("G. P. da Palestrina", ["renaissance", "sacred", "motet", "choral"]),
    "monteverdi": ("Claudio Monteverdi", ["renaissance", "madrigal", "vocal"]),
    "trecento": ("Anonymous (Trecento)", ["medieval", "sacred", "vocal"]),
    "josquin": ("Josquin des Prez", ["renaissance", "sacred", "choral"]),
    "ryansMammoth": ("Traditional (Irish)", ["folk", "irish", "dance"]),
    "oneills1850": ("Traditional (Irish)", ["folk", "irish", "dance"]),
    "airdsAirs": ("Traditional (Scottish)", ["folk", "scottish", "air"]),
    "essenFolksong": ("Traditional (German)", ["folk", "german", "song"]),
    "miscFolk": ("Traditional", ["folk"]),
    "choraleAnalyses": ("J. S. Bach", ["baroque", "chorale", "analysis"]),
    "joplin": ("Scott Joplin", ["ragtime", "jazz", "piano"]),
    "johnson_j_r": ("James P. Johnson", ["jazz", "stride", "piano"]),
    "leadSheet": ("Irving Berlin / Stephen Foster", ["pop", "standard", "jazz", "vocal"]),
    "liliuokalani": ("Queen Liliʻuokalani", ["pop", "hawaiian", "song"]),
    "ciconia": ("Johannes Ciconia", ["medieval", "sacred"]),
    "lusitano": ("Vicente Lusitano", ["renaissance"]),
    "luca": ("Luca Marenzio", ["renaissance", "madrigal"]),
    "cpebach": ("C. P. E. Bach", ["classical"]),
    "opus19": ("Arnold Schoenberg", ["modernist", "second viennese school", "piano"]),
    "opus18no1": ("L. van Beethoven", ["classical", "chamber", "string quartet"]),
    "opus41no1": ("Robert Schumann", ["romantic", "chamber", "string quartet"]),
    "opus59no1": ("L. van Beethoven", ["classical", "chamber", "string quartet"]),
    "opus59no2": ("L. van Beethoven", ["classical", "chamber", "string quartet"]),
    "opus59no3": ("L. van Beethoven", ["classical", "chamber", "string quartet"]),
    "opus74no1": ("L. van Beethoven", ["classical", "chamber", "string quartet"]),
    "opus3no1": ("L. van Beethoven", ["classical", "chamber"]),
    "nottingham-dataset": ("Traditional", ["folk", "dance"]),
    "theoryExercises": ("Music theory", ["exercise"]),
    "demos": ("music21 demos", ["demo"]),
    "beach": ("Amy Beach", ["romantic", "piano"]),
    "schumann_robert": ("Robert Schumann", ["romantic"]),
    "schumann_clara": ("Clara Schumann", ["romantic", "piano"]),
    "weber": ("Carl Maria von Weber", ["romantic"]),
    "webern": ("Anton Webern", ["modern", "lied"]),
    "verdi": ("Giuseppe Verdi", ["opera", "romantic"]),
    "mozart": ("W. A. Mozart", ["classical"]),
    "beethoven": ("L. van Beethoven", ["classical", "chamber"]),
    "haydn": ("J. Haydn", ["classical"]),
    "schubert": ("F. Schubert", ["romantic", "lied"]),
    "chopin": ("F. Chopin", ["romantic", "piano"]),
    "liszt": ("F. Liszt", ["romantic", "piano"]),
    "handel": ("G. F. Handel", ["baroque"]),
    "purcell": ("H. Purcell", ["baroque"]),
    "telemann": ("G. P. Telemann", ["baroque"]),
}

# Parsing order with a per-collection cap keeps the library varied instead of
# being 1000 Palestrina motets.  None = unlimited until the global limit.
PLAN = [
    ("bach", 371),
    ("palestrina", 110),
    ("monteverdi", 40),
    ("trecento", 40),
    ("josquin", 8),
    ("beethoven", 60),
    ("mozart", 60),
    ("schumann_robert", 30),
    ("schumann_clara", 20),
    ("beach", 20),
    ("weber", 20),
    ("webern", 20),
    ("verdi", 20),
    ("ryansMammoth", 260),
    ("oneills1850", 120),
    ("airdsAirs", 120),
    ("essenFolksong", 60),
    ("choraleAnalyses", 20),
]

SLUG_RE = re.compile(r"[^a-z0-9]+")


def slugify(text: str, fallback: str = "piece") -> str:
    text = unicodedata.normalize("NFKD", text)
    text = text.encode("ascii", "ignore").decode("ascii").lower()
    text = SLUG_RE.sub("-", text).strip("-")
    return (text or fallback)[:60]


def clean_title(text: str | None) -> str:
    if not text:
        return ""
    text = re.sub(r"\s+", " ", str(text)).strip()
    text = re.sub(r"\.(mxl|xml|krn|abc|musicxml)$", "", text, flags=re.I)
    text = text.replace("_", " ")
    text = re.sub(r"^\d+[\.\)]\s*", "", text)           # "12. Foo"
    return text.strip()


def collection_of(path: Path) -> str:
    for parent in path.parents:
        if parent.name in COLLECTIONS:
            return parent.name
    return path.parent.name


def composer_and_tags(collection: str, metadata_composer: str | None):
    if collection in COLLECTIONS:
        composer, tags = COLLECTIONS[collection]
        if collection == "mozart" or collection.startswith("k"):
            composer = "W. A. Mozart"
        return composer, list(tags)
    if metadata_composer:
        return metadata_composer, []
    # corpus folders such as "k156" / "opus18no1" belong to a composer above them
    return "Traditional", []


def first_of(score: stream.Score, cls):
    try:
        return next(score.recurse().getElementsByClass(cls))
    except StopIteration:
        return None


# Elements that carry only engraving information.  The app needs pitch,
# rhythm, voices, key/time and tempo; dropping the rest cuts a typical file
# from ~150 KB to ~50 KB without losing any musical content.
DROP_TAGS = {
    "print", "credit", "defaults", "lyric", "stem", "beam", "notations",
    "accidental", "staff-details", "part-abbreviation", "midi-device",
    "midi-instrument", "virtual-instrument", "instrument-sound", "words",
    "direction-type", "wedge", "dynamics", "rehearsal", "slur", "tied",
}


def sanitize(path: Path, title: str, composer: str) -> None:
    """Strip engraving/layout cruft and give the file proper metadata."""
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
                    s = ET.SubElement(parent, "sound", {"tempo": tempo_attr})
                continue
            if child.tag == "note":
                child.attrib.clear()
            clean(child)
        parent.text = None if parent.text and not parent.text.strip() else parent.text
        for child in parent:
            child.tail = None

    clean(root)

    # metadata
    ident = root.find("identification")
    if ident is None:
        ident = ET.Element("identification")
        root.insert(1, ident)
    for child in list(ident):
        if child.tag in ("encoding",):
            ident.remove(child)
    for creator in ident.findall("creator"):
        ident.remove(creator)
    ET.SubElement(ident, "creator", {"type": "composer"}).text = composer

    mt = root.find("movement-title")
    if mt is None:
        mt = ET.Element("movement-title")
        root.insert(0, mt)
    mt.text = title

    body = ET.tostring(root, encoding="unicode")
    path.write_text('<?xml version="1.0" encoding="utf-8"?>\n' + body, encoding="utf-8")


def nice_key(fifths: int, mode: str) -> str:
    major_tonics = ["Cb", "Gb", "Db", "Ab", "Eb", "Bb", "F", "C", "G", "D", "A", "E", "B", "F#", "C#"]
    minor_tonics = ["Ab", "Eb", "Bb", "F", "C", "G", "D", "A", "E", "B", "F#", "C#", "G#", "D#", "A#"]
    idx = max(-7, min(7, fifths)) + 7
    if mode == "minor":
        return f"{minor_tonics[idx]} minor"
    return f"{major_tonics[idx]} major"


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=1000)
    ap.add_argument("--notes", type=int, default=1200)
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--no-caps", action="store_true", help="ignore the per-collection caps and take everything")
    ap.add_argument("--append", action="store_true", help="add collections that are not in the existing manifest yet")
    args = ap.parse_args()

    manifest_path = LIB / "manifest.json"
    if manifest_path.exists() and not args.force and not args.append:
        print(f"{manifest_path} already exists - use --force to rebuild.")
        return

    LIB.mkdir(parents=True, exist_ok=True)
    SCORES.mkdir(parents=True, exist_ok=True)

    all_paths = corpus.getCorePaths()
    by_collection: dict[str, list[Path]] = defaultdict(list)
    for p in all_paths:
        by_collection[collection_of(p)].append(p)

    # Anything not named in PLAN is parsed after it, in corpus order.
    planned = {name for name, _ in PLAN}
    ordered: list[tuple[str, int | None]] = list(PLAN)
    for name in sorted(by_collection):
        if name not in planned:
            ordered.append((name, None))

    entries: list[dict] = []
    seen_titles: set[tuple[str, str]] = set()
    title_counts: Counter = Counter()
    taken_files: set[str] = set()
    existing_collections: set[str] = set()

    if args.append and manifest_path.exists():
        old = json.loads(manifest_path.read_text(encoding="utf-8"))
        entries = old.get("pieces", [])
        for entry in entries:
            base = re.sub(r" \(\d+\)$", "", entry["title"])
            seen_titles.add((base.lower(), entry["composer"].lower()))
            title_counts[base] += 1
            taken_files.add(Path(entry["file"]).name)
            existing_collections.add(entry["collection"])
        print(f"Appending to {len(entries)} existing pieces "
              f"({len(existing_collections)} collections already present)")

    started = time.time()

    def add_piece(score: stream.Score, collection: str, source: Path) -> bool:
        nonlocal entries
        if len(entries) >= args.limit:
            return False
        try:
            notes = list(score.recurse().notes)
        except Exception:
            return True
        if not (MIN_NOTES <= len(notes) <= args.notes):
            return True
        parts = list(score.parts)
        if not parts or len(parts) > MAX_PARTS:
            return True
        beats = float(score.highestTime or 0)
        if beats <= 0 or beats > MAX_BEATS:
            return True
        if not any(m for m in score.recurse().getElementsByClass(meter.TimeSignature)):
            # still fine, but a piece with no measures at all is not useful
            if not list(score.recurse().getElementsByClass(stream.Measure)):
                return True

        md = score.metadata
        raw_title = clean_title(
            (md.title if md else None)
            or (md.movementName if md else None)
            or getattr(score, "movementName", None)
            or source.stem.replace("_", " ").replace("-", " ")
        )
        if not raw_title:
            raw_title = source.stem
        composer, tags = composer_and_tags(collection, md.composer if md else None)
        if re.fullmatch(r"\d+", raw_title) and "Mozart" in composer:
            raw_title = "K. " + raw_title
        if raw_title and raw_title == raw_title.lower():
            raw_title = raw_title[0].upper() + raw_title[1:]

        # Bach chorales get a proper catalogue title.
        if collection in ("bach", "choraleAnalyses"):
            m = re.search(r"bwv\s*([0-9]+)\.?([0-9]*)", source.stem, re.I)
            if m:
                raw_title = f"Chorale BWV {m.group(1)}" + (f".{m.group(2)}" if m.group(2) else "")
            raw_title = raw_title if raw_title.lower().startswith("chorale") else f"Chorale - {raw_title}"

        title_key = (raw_title.lower(), composer.lower())
        if title_key in seen_titles:
            return True
        seen_titles.add(title_key)
        title_counts[raw_title] += 1
        title = raw_title
        if title_counts[raw_title] > 1:
            title = f"{raw_title} ({title_counts[raw_title]})"

        key_sig = first_of(score, key.KeySignature)
        fifths = int(key_sig.sharps) if key_sig is not None else 0
        if key_sig is None:
            mode = "major"
        elif isinstance(key_sig, key.Key):
            mode = key_sig.mode or "major"
        else:
            mode = "major"
        ts = first_of(score, meter.TimeSignature)
        time_sig = ts.ratioString if ts is not None else "4/4"
        mm = first_of(score, tempo.MetronomeMark)
        bpm = int(round(mm.number)) if mm is not None and mm.number else 100
        bpm = max(40, min(220, bpm))
        if collection in ("bach", "choraleAnalyses"):
            bpm = min(bpm, 84)
        elif collection in ("palestrina", "monteverdi", "josquin", "trecento"):
            bpm = min(bpm, 84) if bpm > 100 else bpm

        if collection in ("bach", "choraleAnalyses") and len(parts) == 4:
            for name, part in zip(("Soprano", "Alto", "Tenor", "Bass"), parts):
                part.partName = name

        voices = 0
        for part in parts:
            voices += len({v.id for v in part.recurse().getElementsByClass(stream.Voice)}) or 1
        part_names = []
        for part in parts:
            name = (part.partName or "").strip()
            part_names.append(name or f"Part {len(part_names) + 1}")

        level = 1
        if len(notes) > 120 or len(parts) > 1:
            level = 2
        if len(notes) > 400 or voices > 4:
            level = 3
        if len(notes) > 800:
            level = 4

        idx = len(entries) + 1
        ident = f"c{idx:04d}"
        base = f"{ident}-{slugify(raw_title, source.stem)}"
        fname = base + ".musicxml"
        n = 2
        while fname in taken_files:
            fname = f"{base}-{n}.musicxml"
            n += 1
        taken_files.add(fname)
        dest_dir = SCORES / collection
        dest_dir.mkdir(parents=True, exist_ok=True)
        dest = dest_dir / fname

        try:
            score.write("musicxml", fp=str(dest))
        except Exception as exc:  # noqa: BLE001 - corpus has a few broken files
            print(f"  write failed for {source.name}: {exc}")
            return True
        sanitize(dest, title, composer)
        if not dest.exists() or dest.stat().st_size < 300:
            return True

        entry_tags = sorted(set(tags + [collection]))
        entries.append({
            "id": ident,
            "title": title,
            "composer": composer,
            "collection": collection,
            "key": nice_key(fifths, mode),
            "fifths": fifths,
            "mode": mode,
            "time": time_sig,
            "tempo": bpm,
            "parts": part_names[:8],
            "partCount": len(parts),
            "voiceCount": voices,
            "notes": len(notes),
            "beats": round(beats, 2),
            "level": level,
            "tags": entry_tags,
            "file": f"scores/{collection}/{fname}",
        })
        if len(entries) % 50 == 0:
            print(f"  {len(entries):4d} pieces  ({time.time() - started:5.1f}s)")
        return True

    for collection, cap in ordered:
        paths = by_collection.get(collection, [])
        if not paths:
            continue
        # In append mode only process collections that are new.
        if args.append and collection in existing_collections:
            continue
        taken_here = 0
        print(f"-- {collection} ({len(paths)} source files, cap {cap or 'none'})")
        for path in paths:
            if len(entries) >= args.limit or (not args.no_caps and cap is not None and taken_here >= cap):
                break
            try:
                parsed = converter.parse(path)
            except Exception as exc:  # noqa: BLE001
                print(f"   skip {path.name}: {type(exc).__name__}")
                continue
            pieces = list(parsed.scores) if isinstance(parsed, stream.Opus) else [parsed]
            for score in pieces:
                if len(entries) >= args.limit or (not args.no_caps and cap is not None and taken_here >= cap):
                    break
                if not isinstance(score, stream.Score):
                    if isinstance(score, stream.Stream):
                        wrapped = stream.Score()
                        wrapped.insert(0, score)
                        score = wrapped
                    else:
                        continue
                before = len(entries)
                add_piece(score, collection, path)
                if len(entries) > before:
                    taken_here += 1
            # progress even when a book yields nothing usable
        print(f"   kept {taken_here}")

    # Fill remaining slots from collections that were not in PLAN yet.
    if len(entries) < args.limit:
        used = {e["collection"] for e in entries}
        for collection, paths in by_collection.items():
            if collection in planned:
                continue
            for path in paths:
                if len(entries) >= args.limit:
                    break
                try:
                    parsed = converter.parse(path)
                except Exception:  # noqa: BLE001
                    continue
                pieces = list(parsed.scores) if isinstance(parsed, stream.Opus) else [parsed]
                for score in pieces:
                    if len(entries) >= args.limit:
                        break
                    if isinstance(score, stream.Score):
                        add_piece(score, collection, path)

    # Sort the manifest alphabetically for a pleasant library order while
    # keeping ids stable.
    entries.sort(key=lambda e: (e["composer"].lower(), e["title"].lower()))
    for i, entry in enumerate(entries, 1):
        entry["id"] = f"c{i:04d}"

    manifest_path.write_text(
        json.dumps({
            "name": "Public-domain corpus",
            "source": "music21 corpus (public domain)",
            "count": len(entries),
            "generated": time.strftime("%Y-%m-%d"),
            "pieces": entries,
        }, indent=1, ensure_ascii=False),
        encoding="utf-8",
    )
    total_mb = sum(f.stat().st_size for f in SCORES.rglob("*.musicxml")) / 1e6
    print(f"\nWrote {len(entries)} pieces, {total_mb:.1f} MB of MusicXML, in {time.time() - started:.1f}s")
    print(f"Manifest: {manifest_path}")


if __name__ == "__main__":
    main()
