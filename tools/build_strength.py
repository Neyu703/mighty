"""Writes src/data/strength.json from an OpenPowerlifting export (public domain).

Download https://openpowerlifting.gitlab.io/opl-csv/files/openpowerlifting-latest.zip, then run:
    python tools/build_strength.py path/to/openpowerlifting-latest.zip
"""

import csv
import io
import json
import sys
import zipfile
from bisect import bisect_right
from pathlib import Path
from statistics import median, quantiles
from typing import TypedDict

LIFTS = {"squat": "Best3SquatKg", "bench": "Best3BenchKg", "deadlift": "Best3DeadliftKg"}
SEXES = {"M": "male", "F": "female"}
# Upper edges of the body weight groups in kg; the last group is open
EDGES = {"male": list(range(60, 141, 5)), "female": list(range(50, 111, 5))}
PERCENTILES = [1, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 99]
MIN_AGE = 18
# No lift counts for these placings
DISQUALIFIED = {"DD", "DQ", "NS"}


class Group(TypedDict):
    bodyKg: float
    lifters: int
    squat: list[float]
    bench: list[float]
    deadlift: list[float]


# (sex, group, lift) -> name -> (best lift, body weight it was done at)
Best = dict[tuple[str, int, str], dict[str, tuple[float, float]]]


def number(text: str) -> float:
    return float(text) if text else 0.0


def read(path: Path) -> tuple[Best, str]:
    """The best raw lift of every adult lifter per body weight group, and the date of the export."""
    best: Best = {}
    with zipfile.ZipFile(path) as archive:
        name = next(entry for entry in archive.namelist() if entry.endswith(".csv"))
        date = name.split("/")[0].removeprefix("openpowerlifting-")
        with archive.open(name) as raw:
            for row in csv.DictReader(io.TextIOWrapper(raw, encoding="utf-8", newline="")):
                sex = SEXES.get(row["Sex"])
                body = number(row["BodyweightKg"])
                if sex is None or body <= 0 or row["Equipment"] != "Raw" or row["Place"] in DISQUALIFIED:
                    continue
                if 0 < number(row["Age"]) < MIN_AGE:
                    continue
                group = bisect_right(EDGES[sex], body)
                for lift, column in LIFTS.items():
                    value = number(row[column])
                    lifters = best.setdefault((sex, group, lift), {})
                    if value > lifters.get(row["Name"], (0.0, 0.0))[0]:
                        lifters[row["Name"]] = (value, body)
    return best, date


def table(best: Best) -> dict[str, list[Group]]:
    result: dict[str, list[Group]] = {}
    for sex, edges in EDGES.items():
        groups: list[Group] = []
        for group in range(len(edges) + 1):
            points: dict[str, list[float]] = {}
            for lift in LIFTS:
                values = [value for value, _ in best[sex, group, lift].values()]
                cuts = quantiles(values, n=100, method="inclusive")
                points[lift] = [round(cuts[percentile - 1], 1) for percentile in PERCENTILES]
            everyone = [body for lift in LIFTS for _, body in best[sex, group, lift].values()]
            groups.append(
                {
                    "bodyKg": round(median(everyone), 1),
                    "lifters": max(len(best[sex, group, lift]) for lift in LIFTS),
                    "squat": points["squat"],
                    "bench": points["bench"],
                    "deadlift": points["deadlift"],
                }
            )
        result[sex] = groups
    return result


def main() -> None:
    best, date = read(Path(sys.argv[1]))
    data = {"source": "OpenPowerlifting", "date": date, "percentiles": PERCENTILES, "groups": table(best)}
    target = Path(__file__).resolve().parent.parent / "src" / "data" / "strength.json"
    target.write_text(json.dumps(data, separators=(",", ":")) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
