"""Extract the first character tab. Read cell values only, never run macros or formulas."""
import argparse
import json
from pathlib import Path
from posixpath import normpath
import re
import xml.etree.ElementTree as xml
from zipfile import ZipFile

DEFAULT = Path(__file__).resolve().parents[1] / "World/quarry/cast.json"
FIELDS = ("name", "role", "history", "voice", "ambition", "taste", "boundaries",
          "relationships", "arc", "seed", "conflict", "vulnerability", "callback")


def import_cast(path):
    with ZipFile(path) as archive:
        def read(name):
            return xml.fromstring(archive.read(name))
        sheet = read("xl/workbook.xml").find("{*}sheets/{*}sheet")
        rel_id = next(v for k, v in sheet.attrib.items() if k.endswith("}id"))
        relations = read("xl/_rels/workbook.xml.rels")
        target = next(rel.attrib["Target"] for rel in relations if rel.get("Id") == rel_id)
        worksheet = read(normpath("xl/" + target) if not target.startswith("/") else target[1:])
        def rich(node):
            return "".join(part.text or "" for part in node.iterfind(".//{*}t"))
        strings = [rich(node) for node in read("xl/sharedStrings.xml")] if "xl/sharedStrings.xml" in archive.namelist() else []
        cells = {}
        for cell in worksheet.findall(".//{*}c"):
            value = cell.findtext("{*}v") or rich(cell)
            if cell.get("t") == "s" and value:
                value = strings[int(value)]
            if value:
                cells[cell.get("r")] = value.strip()
        if cells.get("B6") != "Name" or cells.get("B7") != "Role":
            raise ValueError("First tab needs character columns starting on row 6")
        cast = {}
        for pos, value in cells.items():
            match = re.fullmatch(r"([A-Z]+)6", pos)
            if not match or match[1] in ("A", "B", "C"):
                continue
            column = match[1]
            record = {field: cells.get(column + str(row), "") for row, field in enumerate(FIELDS, 6)}
            key = re.sub("[^a-z0-9]+", "-", value.casefold()).strip("-")
            if not key or key in cast or not record["role"]:
                raise ValueError(f"Check character ID and role in column {column}")
            cast[key] = record
        if not any(record["role"] == "Player" for record in cast.values()):
            raise ValueError("The first tab needs a player column")
        return cast


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("workbook", type=Path)
    parser.add_argument("--out", type=Path, default=DEFAULT)
    args = parser.parse_args()
    cast = import_cast(args.workbook)
    args.out.write_text(json.dumps(cast, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(cast)} character columns from first tab → {args.out}")
