"""Copies the exercise animations of TalktoFit into the app, packed and pinned to one commit.

Usage: python tools/motion/build.py <checkout of talktofit-3d-exercises>

Reads `exercises.txt` (our exercise id, their exercise id) and writes
  public/motion-<VERSION>/   every part as one gzip file: clips, rigs, equipment; the skins as they are
  src/data/motion.json       our exercise id -> clip and the share of each trained muscle

The app needs nothing from the other project afterwards. Raise VERSION when the files change: the folder
name is also the name of the cache that keeps them on the device.
"""

from __future__ import annotations

import gzip
import json
import shutil
import struct
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from typing import Any

VERSION = 1
COMMIT = "bb23e63eb1ffb52d192842584e12abadb783ffe4"
MAGIC = b"TTF1"
SEXES = ("male", "female")
ROOT = Path(__file__).resolve().parents[2]
TARGET = ROOT / "public" / f"motion-{VERSION}"


def read_header(clip: bytes) -> dict[str, Any]:
  if clip[:4] != MAGIC:
    raise ValueError("Not a TTF1 clip")
  start = struct.unpack("<I", clip[4:8])[0]
  header: dict[str, Any] = json.loads(clip[8:start])
  return header


def joined(header: bytes, payload: bytes) -> bytes:
  """Rigs and equipment come as .json and .bin; one file in the layout of a clip saves a request."""
  text = json.dumps(json.loads(header), separators=(",", ":")).encode()
  start = -(-(8 + len(text)) // 16) * 16
  return MAGIC + struct.pack("<I", start) + text.ljust(start - 8) + payload


def pack(job: tuple[Path, str]) -> int:
  source, name = job
  if source.with_suffix(".json").exists():
    content = joined(source.with_suffix(".json").read_bytes(), source.read_bytes())
  else:
    content = source.read_bytes()
  # mtime 0: the same input always gives the same file
  packed = gzip.compress(content, 9, mtime=0)
  target = TARGET / name
  target.parent.mkdir(parents=True, exist_ok=True)
  target.write_bytes(packed)
  return len(packed)


def parts_of(header: dict[str, Any]) -> set[str]:
  names = [header.get("prop"), header.get("stationary"), *(header.get("rigid") or [])]
  names += [piece[0] for piece in header.get("pieces") or []]
  return {f"rigs/{header['rig']}", *(f"equipment/{name}" for name in names if name)}


def main(checkout: Path) -> None:
  commit = subprocess.run(
    ["git", "-C", str(checkout), "rev-parse", "HEAD"], capture_output=True, text=True, check=True
  ).stdout.strip()
  if commit != COMMIT:
    raise SystemExit(f"Expected commit {COMMIT}, found {commit}")
  data = checkout / "data"
  catalogue = {entry["id"]: entry for entry in json.loads((data / "catalog.json").read_text("utf-8"))}
  own = {entry["id"] for entry in json.loads((ROOT / "src/data/exercises.json").read_text("utf-8"))}
  lines = (Path(__file__).parent / "exercises.txt").read_text("utf-8").splitlines()
  pairs = dict(sorted(line.split() for line in lines if line.strip()))
  unknown = [f"{ours} {theirs}" for ours, theirs in pairs.items() if ours not in own or theirs not in catalogue]
  if unknown:
    raise SystemExit(f"Unknown exercises: {', '.join(unknown)}")

  names: set[str] = set()
  for clip in set(pairs.values()):
    for sex in SEXES:
      name = f"clips/{clip}-{sex}"
      names |= {name, *parts_of(read_header((data / f"{name}.bin").read_bytes()))}

  if TARGET.exists():
    shutil.rmtree(TARGET)
  with ProcessPoolExecutor() as pool:
    sizes = list(pool.map(pack, [(data / f"{name}.bin", f"{name}.bin") for name in sorted(names)], chunksize=8))
  (TARGET / "skins").mkdir()
  for sex in SEXES:
    shutil.copyfile(data / f"skins/{sex}.jpg", TARGET / f"skins/{sex}.jpg")
  notice = (checkout / "LICENSE").read_text("utf-8").strip()
  machines = (data / "equipment/gym3d-LICENSE.txt").read_text("utf-8").strip()
  (TARGET / "LICENSE.txt").write_text(
    "Exercise animations and body models: TalktoFit 3D Exercises\n"
    f"https://github.com/cihataykas/talktofit-3d-exercises, commit {COMMIT}\n\n{notice}\n\n\n"
    f"Gym machines and benches (equipment/gym-*): gym3d\nhttps://github.com/devteamdrew/gym3d\n\n{machines}\n",
    "utf-8",
    newline="\n",
  )
  motions = {
    ours: {"clip": theirs, "shares": [muscle["share"] for muscle in catalogue[theirs]["muscles"]]}
    for ours, theirs in pairs.items()
  }
  body = ",\n".join(f"  {json.dumps(key)}: {json.dumps(value)}" for key, value in motions.items())
  (ROOT / "src/data/motion.json").write_text(f"{{\n{body}\n}}\n", "utf-8", newline="\n")
  print(f"{len(pairs)} exercises, {len(names)} files, {sum(sizes) / 1e6:.1f} MB")


if __name__ == "__main__":
  if len(sys.argv) != 2:
    raise SystemExit(__doc__)
  main(Path(sys.argv[1]))
