"""Audit the real database against the Next.js response without contacting publishers."""

from collect import db, snapshot
import json, sys, urllib.request

with urllib.request.urlopen(
    "http://127.0.0.1:" + str(int(sys.argv[1])) + "/api/news"
) as response:
    data = json.load(response)
assert (
    data["stats"]["total"]
    == db.execute("select count(distinct url) from articles").fetchone()[0]
)
for x in data["articles"]:
    stored = db.execute("select * from articles where id=?", (x["id"],)).fetchone()
    assert all(stored[field] == x[field] for field in stored.keys())
    assert x["url"].startswith(("https://", "http://"))
print("数据库与前端接口一致", data["stats"], len(data["articles"]))
