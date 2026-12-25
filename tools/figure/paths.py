"""Where the figure pipeline reads the repo and keeps its work files (outside the repo)."""
import os
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
WORK = Path(os.environ.get("FIGURE_WORK") or "E:/Projects/mighty-figure").resolve()
OUT = WORK / "v3"
OUT.mkdir(parents=True, exist_ok=True)
