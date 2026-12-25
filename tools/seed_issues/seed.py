"""One-off: create labels and issues from issues.json, skipping titles that exist."""

import json
import os
import subprocess
from pathlib import Path

REPO: str = os.environ["GITHUB_REPOSITORY"]
COLOURS: dict[str, str] = {"area": "1d76db", "priority": "d93f0b", "effort": "c5def5"}


def api(*args: str, payload: object = None) -> str:
    command = ["gh", "api", *args]
    if payload is not None:
        command += ["--input", "-"]
    result = subprocess.run(command, input=json.dumps(payload), capture_output=True, text=True, check=True)
    return result.stdout


issues: list[dict] = json.loads((Path(__file__).parent / "issues.json").read_text())
have_labels = set(api(f"repos/{REPO}/labels?per_page=100", "--jq", ".[].name").splitlines())
for label in sorted({name for issue in issues for name in issue["labels"]} - have_labels):
    colour = COLOURS.get(label.split(":")[0], "ededed")
    api(f"repos/{REPO}/labels", payload={"name": label, "color": colour})

listing = api(f"repos/{REPO}/issues?state=all&per_page=100", "--jq", ".[] | [.number, .title] | @tsv")
existing = {title: number for number, title in (line.split("\t", 1) for line in listing.splitlines())}
numbers: dict[str, str] = {}
for issue in issues:
    body = issue["body"]
    for key, number in numbers.items():
        body = body.replace("{{%s}}" % key, f"#{number}")
    number = existing.get(issue["title"])
    if number is None:
        payload = {"title": issue["title"], "body": body, "labels": issue["labels"]}
        number = str(json.loads(api(f"repos/{REPO}/issues", payload=payload))["number"])
    numbers[issue["key"]] = number
    print(number, issue["title"])
