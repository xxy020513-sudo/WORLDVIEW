"""Build a restricted host proposal only. Does not modify cloud settings."""

from pathlib import Path
import json, urllib.parse

root = Path(__file__).resolve().parent
hosts = sorted(
    {
        urllib.parse.urlsplit(row.split("\t")[-1]).hostname
        for row in (root / "sources.tsv").read_text().splitlines()
    }
    - {"github.com", "cdn.jsdelivr.net", "nodejs.org"}
    | {"argos-net.com"}
)
proposal = {
    "network_policy": {
        "type": "restricted",
        "presets": ["package_managers"],
        "egress_rules": [{"host": h} for h in hosts],
    }
}
(root.parent / "network-draft.json").write_text(json.dumps(proposal, indent=2))
print(len(hosts))
