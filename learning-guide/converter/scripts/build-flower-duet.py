#!/usr/bin/env python3
"""
Build the full Flower Duet MusicXML from the public-domain MIDI transcription
kept in sources/flower-duet.mid.

The MIDI is a complete orchestral reading of the duet.  Its first tracks are
title/metadata tracks that duplicate the instrumental lines, so they are
dropped and the remaining parts are renamed to the instruments they play.

    py converter/scripts/build-flower-duet.py
"""
from __future__ import annotations

from pathlib import Path

from music21 import converter, metadata

HERE = Path(__file__).resolve().parent
SRC = HERE / "sources" / "flower-duet.mid"
DEST = HERE / "sources" / "flower-duet.musicxml"

# MIDI track index -> orchestral part name.  Tracks 0-2 are title text tracks
# and track 4 repeats the viola line; none of them add any music.
PART_NAMES = {
    3: "Clarinet",
    5: "Horn 1",
    6: "Horn 2",
    7: "Violin I",
    8: "Violin II",
    9: "Viola",
    10: "Cello",
    11: "Contrabass",
}


def main() -> None:
    score = converter.parse(SRC)
    kept = []
    for index, part in enumerate(score.parts):
        if index not in PART_NAMES:
            continue
        part.partName = PART_NAMES[index]
        kept.append(part)

    full = score.__class__()
    if full.metadata is None:
        full.metadata = metadata.Metadata()
    full.metadata.title = "Flower Duet (Lakmé)"
    full.metadata.composer = "Léo Delibes"
    for part in kept:
        full.insert(len(full.parts), part)

    if not full.parts[0].getElementsByClass("Measure").first():
        full.makeMeasures(inPlace=True)
    full.write("musicxml", fp=str(DEST))
    print(f"Wrote {DEST} with {len(kept)} parts, {len(full.flatten().notes)} notes, "
          f"{full.highestTime:.0f} beats")


if __name__ == "__main__":
    main()
