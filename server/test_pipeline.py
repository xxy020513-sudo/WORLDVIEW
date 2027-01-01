"""Run with python3 server/test_pipeline.py. No network or live database writes."""

import tempfile, shutil, importlib.util, datetime as dt
from unittest.mock import patch
from pathlib import Path
from jobs import Job, pending
from models import DeepSeek

with tempfile.TemporaryDirectory() as tmp:
    dest = Path(tmp) / "server"
    dest.mkdir()
    for name in ["collect.py", "sources.tsv", "markets.py", "chinese.py"]:
        shutil.copy(Path(__file__).parent / name, dest / name)
    spec = importlib.util.spec_from_file_location(
        "sandbox_collector", dest / "collect.py"
    )
    c = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(c)
    raw = b"<rss><channel><item><title>China economic policy</title><link>https://example.org/a?utm_source=test</link><pubDate>Sun, 21 Jan 2024 10:00:00 GMT</pubDate></item></channel></rss>"
    with patch.object(
        c, "fetch", side_effect=[TimeoutError(), (raw, "E", 200)]
    ), patch.object(c.time, "sleep"):
        rows, status, calls, meta = c.probe(c.sources[0], {})
        assert calls == 2 and len(rows) == 1
    with patch.object(c, "fetch", return_value=(b"", "", 304)):
        assert c.probe(c.sources[0], meta)[1] == "缓存未变"
    with patch.object(c, "fetch", return_value=(b"<!DOCTYPE x>", "", 200)):
        assert c.probe(c.sources[0], {})[0] == []
    with patch.object(c, "fetch", return_value=(raw, "E", 200)):
        c.collect(True, c.sources[0]["name"])
        assert c.store(c.sources[0], rows[0], {}) == 0
    with patch.object(c, "fetch", return_value=(raw.replace(b"/a?", b"/b?"), "", 200)):
        c.collect(True, c.sources[5]["name"])
    snap = c.snapshot()
    assert snap["stats"]["total"] == 2
    for a in snap["articles"]:
        assert (
            a["tier"] == 3
            and a["publishers"] == 2
            and a["category"] == "经济"
            and a["country"] == "中国"
        )
    assert "未到" in c.collect(False, c.sources[0]["name"])
    t = dt.datetime(2026, 1, 1, 0, 0, tzinfo=dt.timezone.utc)
    j = Job("全球简报", "08:00", enabled=True)
    assert (
        j.due(t, "")
        and not j.due(t, "2026-01-01")
        and not j.due(t - dt.timedelta(seconds=1), "")
    )
    assert not any(job.due(t, "") for job in pending)
    try:
        DeepSeek().generate([{}], 2)
    except ValueError:
        pass
    else:
        raise AssertionError()
    c.db.close()
    print(
        "隔离测试通过：重试、缓存、XML 防护、去重、聚合、国家、分类、分级、15 分钟窗口、北京时间、未授权模型拦截"
    )
from markets import decode, CURRENCIES
import json

rates = {k: 1 for k in CURRENCIES}
assert decode(json.dumps(dict(date="2020-02-02", usd=rates)))[1] == rates
try:
    decode(json.dumps(dict(date="2020-02-02", usd={**rates, "cny": -1})))
except ValueError:
    pass
else:
    raise AssertionError("Invalid quote accepted")
from chinese import translate

assert translate("Node.js v12 to v14") == "Node.js v12 升级至 v14"
assert translate("Node.js 22 is now available!") == "Node.js 22 现已发布"
print("汇率校验、标题翻译测试通过")
