"""Private, metadata-only collector. No user supplied network destinations."""

import sqlite3, os, json, time, sys, datetime as dt, concurrent.futures as futures, subprocess, re, statistics, hashlib, unicodedata, urllib.parse as url, email.utils as email, xml.etree.ElementTree as ET, fcntl
from pathlib import Path

if __package__:
    from .jobs import Job
    from . import markets, chinese
else:
    from jobs import Job
    import markets, chinese
root = Path(__file__).resolve().parent
runtime = root.parent / ".runtime"
runtime.mkdir(mode=0o700, exist_ok=True)
sources = [
    dict(zip(("name", "region", "kind", "lang", "mode", "url"), r.split("\t")))
    for r in (root / "sources.tsv").read_text().splitlines()
    if r
]
db = sqlite3.connect(runtime / "world.db", timeout=15)
db.row_factory = sqlite3.Row
db.executescript("""
pragma journal_mode=WAL;
create table if not exists fx(day text primary key, prices text, collected integer);
create table if not exists articles(id text primary key, url text unique, title text, original text, source text, lang text, region text, country text, category text, published integer, collected integer, updated integer, event text, priority integer, tier integer, dateType text);
create table if not exists runs(source text, at integer, status text, received integer, added integer, calls integer, body text, interval text, newest integer, etag text);
create index if not exists bysource on runs(source,at);
create table if not exists config(key text primary key,value text);
create table if not exists events(key text primary key, updated integer, members integer, publishers integer);
""")


def now():
    return int(time.time())


def parse_time(s):
    try:
        return int(dt.datetime.fromisoformat(s).timestamp())
    except ValueError:
        return int(email.parsedate_to_datetime(s).timestamp())


def fetch(u, etag=""):
    args = [
        "curl",
        "-sS",
        "--max-time",
        "12",
        "--max-filesize",
        "5000000",
        "--proto",
        "=https",
        "-D",
        "-",
        "-A",
        "WORLDVIEW/1.0 RSS Reader",
    ]
    if etag:
        args += ["-H", "If-None-Match: " + etag]
    p = subprocess.run(args + [u], capture_output=True, timeout=16)
    if p.returncode:
        if b"403" in p.stderr:
            raise ValueError("网络隧道拒绝 403，源站权限未知")
        raise TimeoutError("网络请求失败 " + str(p.returncode))
    raw = p.stdout
    while True:
        head, _, raw = raw.partition(b"\r\n\r\n")
        if not raw.startswith(b"HTTP/"):
            break
    code = int(head.split()[1])
    if code not in (200, 304):
        if code >= 500:
            raise TimeoutError("HTTP " + str(code))
        raise ValueError("HTTP " + str(code))
    tag = re.search(rb"(?im)^etag: *([^\r\n]+)", head)
    return raw, tag[1].decode() if tag else "", code


def parse(src, raw):
    mode = src["mode"]
    if mode == "usgs":
        for item in json.loads(raw)["features"]:
            p = item["properties"]
            yield p["title"], p["url"], int(p["time"] / 1000), 0, "事件时间", src[
                "lang"
            ]
        return
    if mode == "probe":
        json.loads(raw)
        raise ValueError("已返回数据，仅作权限探测，未入库")
    if mode == "gdelt":
        for x in json.loads(raw)["articles"]:
            yield x["title"], x["url"], parse_time(x["seendate"]), 0, "索引时间", x.get(
                "language", "未知"
            )
        return
    if re.search(rb"<!ENTITY|<!DOCTYPE", raw, re.I):
        raise ValueError("拒绝外部实体")
    tree = ET.fromstring(raw)
    for e in tree.findall(".//{*}item") + tree.findall("{*}entry"):
        try:
            val = lambda key: (e.findtext("{*}" + key) or "").strip()
            link = val("link") or e.find("{*}link").get("href")
            date = val("pubDate") or val("published") or val("date")
            size = len(val("content") or val("encoded") or val("description"))
            yield val("title"), link, parse_time(date or val("updated")), size, (
                "发布时间" if date else "源更新时间"
            ), src["lang"]
        except (AttributeError, ValueError, TypeError, IndexError):
            continue


def probe(src, old):
    calls = 0
    for attempt in range(2):
        try:
            calls += 1
            raw, tag, code = fetch(src["url"], old.get("etag", ""))
            if code == 304:
                return [], "缓存未变", calls, old
            rows = [
                x
                for x in parse(src, raw)
                if x[0]
                and url.urlsplit(x[1]).scheme in ("https", "http")
                and url.urlsplit(x[1]).hostname
                and 0 < x[2] <= now() + 300
            ]
            if not rows:
                raise ValueError("无可验证的标题、日期和链接")
            if src["mode"] == "weekly":
                rows = [r for r in rows if re.search(r"/issue-\d+$", r[1])]
            if not rows:
                raise ValueError("未找到有效期号")
            times = sorted(set(r[2] for r in rows))
            interval = (
                "样本不足"
                if len(times) < 2
                else str(
                    round(
                        statistics.median(b - a for a, b in zip(times, times[1:]))
                        / 3600,
                        2,
                    )
                )
                + " 小时"
            )
            size = max(r[3] for r in rows)
            return (
                rows,
                "成功",
                calls,
                dict(
                    etag=tag,
                    newest=times[-1],
                    body=(
                        "含长内容，完整性未核验"
                        if size > 1000
                        else "短描述" if size else "仅元数据"
                    ),
                    interval=interval,
                ),
            )
        except (TimeoutError, subprocess.TimeoutExpired) as e:
            if attempt == 0:
                time.sleep(1)
                continue
            return [], "超时或服务错误，已重试", calls, old
        except Exception as e:
            return (
                [],
                (
                    str(e)[:110]
                    if type(e) == ValueError
                    else "解析失败 " + type(e).__name__
                ),
                calls,
                old,
            )


def country_of(t):
    for k, v in {
        "中国": "中国|北京|上海|\\bchina\\b",
        "美国": "美国|美联储|united states|\\bu\\.s\\.|washington",
        "日本": "日本|东京|japan",
        "韩国": "韩国|south korea",
        "印度": "印度|\\bindia\\b",
        "巴西": "巴西|brazil",
        "英国": "英国|britain",
        "德国": "德国|germany",
        "法国": "法国|france",
        "新加坡": "新加坡|singapore",
        "以色列": "以色列|israel",
        "南非": "南非|south africa",
        "墨西哥": "墨西哥|mexico",
    }.items():
        if re.search(v, t, re.I):
            return k
    return "未识别"


def classify(t, mode):
    if mode == "usgs":
        return "环境"
    if mode in ("weekly", "node", "code"):
        return "科技"
    for c, x in [
        ("经济", "经济|央行|利率|金融|市场|econom|trade|bank|inflation"),
        ("环境", "气候|自然|环境|climate|energy|weather"),
        ("科技", "科技|人工智能|芯片|computer|tech|\\bai\\b"),
        ("政治", "选举|政府|议会|外交|election|minister|war|politic"),
    ]:
        if re.search(x, t, re.I):
            return c
    return "社会"


def digest(t):
    return hashlib.sha256(t.encode()).hexdigest()[:24]


def store(src, row, issues):
    original, link, date, _, dateType, lang = row
    p = url.urlsplit(link)
    link = url.urlunsplit(
        p._replace(
            fragment="",
            query=url.urlencode(
                [
                    (k, v)
                    for k, v in url.parse_qsl(p.query, keep_blank_values=True)
                    if not k.lower().startswith("utm_")
                ]
            ),
        )
    )
    mode = src["mode"]
    title = original
    if mode == "weekly":
        if not re.search(r"/issue-\d+$", link):
            return 0
        num = link.split("-")[-1]
        title = "科技周刊第" + num + "期 · " + issues.get(num, "本期内容见原文")
    if mode == "code":
        title = "微软代码编辑器发布 " + original + " 版"
    if (
        mode == "node"
        and original == "Node.js 26.15.1 fixes a critical vulnerability in JSON.parse"
    ):
        title = "Node.js 26.15.1 修复 JSON.parse 严重漏洞"
    if mode == "node" and "Security Releases" in original:
        title = "Node.js 安全更新公告 · " + dt.datetime.fromtimestamp(
            date, dt.timezone.utc
        ).strftime("%Y-%m-%d")
    if mode == "node" and re.fullmatch(r"Node.js [\d.a-z-]+ \(.*?\)", title):
        title = (
            title.replace("(Alpha)", "（早期测试版）")
            .replace("(LTS)", "（长期支持版）")
            .replace("(Current)", "（当前版）")
        )
    if mode == "node":
        if original == "Notable V8 changes from Node.js 26 to 27 (Alpha)":
            title = "从 Node.js 26 到 27 测试版，V8 引擎有哪些变化"
        if re.fullmatch(r"Node.js [0-9.]+", original):
            title = original + " 版本发布"
    if mode == "usgs":
        m = re.match(r"M ([0-9.]+) - (.+)", original)
        if m:
            title = m[2] + " 附近发生 " + m[1] + " 级地震"
    if lang in ("en", "English") and title == original:
        title = chinese.translate(original)
    c = classify(title, mode)
    priority = (
        3
        if re.search(
            "停火|地震|利率|critical|security releases|紧急|战争", original, re.I
        )
        else 2 if mode == "weekly" or "LTS" in original else 1
    )
    event = digest(
        re.sub(r"[^\w]", "", unicodedata.normalize("NFKC", original).lower()) or link
    )
    if mode == "node" and re.match(r"Node.js \d+\.\d+\.\d+ ", original):
        event = digest("node:" + original.split()[1])
    uid = digest(link)
    before = db.execute("select * from articles where id=?", (uid,)).fetchone()
    if before and mode == "weekly" and num not in issues:
        return 0
    if before and (before["original"], before["published"], before["title"]) == (
        original,
        date,
        title,
    ):
        return 0
    db.execute(
        "insert or replace into articles values(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        (
            uid,
            link,
            title,
            original,
            src["name"],
            lang,
            src["region"],
            country_of(title),
            c,
            date,
            before["collected"] if before else now(),
            now(),
            event,
            priority,
            min(2, priority),
            dateType,
        ),
    )
    return int(not before)


def last(src):
    return dict(
        db.execute(
            "select * from runs where source=? order by rowid desc limit 1",
            (src["name"],),
        ).fetchone()
        or {}
    )


def config(k, default=""):
    r = db.execute("select value from config where key=?", (k,)).fetchone()
    return r[0] if r else default


def setcfg(k, v):
    db.execute("insert or replace into config values(?,?)", (k, v))


def collect(force=False, only=""):
    lock = open(runtime / "lock", "a")
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        return "已有采集任务进行中"
    pairs = [
        (s, last(s))
        for s in sources
        if config(s["name"]) != "off" and (not only or s["name"] == only)
    ]
    pairs = [
        (s, r)
        for s, r in pairs
        if (
            force
            or not r.get("status", "").startswith("网络隧道")
            or now() - r.get("at", 0) >= 21600
        )
        and now() - r.get("at", 0) >= (60 if force else 900)
    ]
    if not pairs:
        return "未到刷新时间，手动刷新间隔至少一分钟"
    with futures.ThreadPoolExecutor(6) as pool:
        jobs = {pool.submit(probe, s, r): s for s, r in pairs if s["mode"] != "fx"}
        for s, r in pairs:
            if s["mode"] == "fx":
                result = markets.update(db, s, fetch, now)
                future = futures.Future()
                future.set_result(result)
                jobs[future] = s
        for job in futures.as_completed(jobs):
            src = jobs[job]
            rows, status, calls, info = job.result()
            issues = {}
            if src["mode"] == "weekly" and rows:
                calls += 1
                try:
                    issues = dict(
                        re.findall(
                            r"第 (\d+) 期：\[(.*?)\]",
                            fetch(
                                "https://raw.githubusercontent.com/ruanyf/weekly/master/README.md"
                            )[0].decode(),
                        )
                    )
                except Exception:
                    pass
            with db:
                added = sum(store(src, r, issues) for r in rows)
                db.execute(
                    "insert into runs values(?,?,?,?,?,?,?,?,?,?)",
                    (
                        src["name"],
                        now(),
                        status,
                        len(rows),
                        added,
                        calls,
                        info.get("body", "未知"),
                        info.get("interval", "未知"),
                        info.get("newest"),
                        info.get("etag", ""),
                    ),
                )
    with db:
        db.execute("delete from events")
        db.execute(
            "insert into events select event,max(updated),count(*),count(distinct source) from articles group by event"
        )
        db.execute(
            "update articles set tier=case when event in (select key from events where publishers>1) then 3 else min(priority,2) end"
        )
    return "已完成 " + str(len(pairs)) + " 个来源的检查"


if __name__ == "__main__" and sys.argv[1] == "test":
    print(collect(True))
    for s in sources:
        print(s["name"], last(s).get("status"), last(s).get("received"))


def snapshot():
    def rows(query):
        return [dict(r) for r in db.execute(query)]

    start = (now() + 28800) // 86400 * 86400 - 28800
    src = [{**s, **last(s), "enabled": config(s["name"]) != "off"} for s in sources]
    stats = dict(
        db.execute(
            "select count(*) total,sum(collected>=?) today from articles", (start,)
        ).fetchone()
    )
    articles = rows(
        """select a.*,events.publishers,events.members from articles a join events on events.key=a.event order by published desc limit 400"""
    )
    return dict(
        at=now(),
        market=markets.report(db) if config("公开汇率数据") != "off" else {},
        brief=[
            {"date": x[0][6:], "ids": json.loads(x[1])}
            for x in db.execute(
                "select key,value from config where key like 'brief:%' order by key desc limit 30"
            )
        ],
        sources=src,
        articles=articles,
        stats=stats,
        logs=rows(
            "select source,at,status,received,added,calls from runs order by rowid desc limit 100"
        ),
        calls=db.execute("select coalesce(sum(calls),0) from runs").fetchone()[0],
        heartbeat=int(config("heartbeat", "0")),
        hour=config("hour", "08:00"),
        tasks=rows("select key,value from config where key like 'task:%'"),
    )


def action(payload):
    name = payload.get("name", "")
    if name and not any(x["name"] == name for x in sources):
        raise ValueError()
    cmd = payload["cmd"]
    if cmd == "refresh":
        return collect(True, name)
    if cmd == "toggle" and name:
        with db:
            setcfg(name, "off" if config(name) != "off" else "on")
        return "已更改来源设置，停用后保留历史记录"
    if cmd == "time" and re.fullmatch("(?:[01]\\d|2[0-3]):[0-5]\\d", payload["value"]):
        with db:
            setcfg("hour", payload["value"])
        return "北京时间已保存"
    raise ValueError()


def worker():
    while True:
        try:
            with db:
                setcfg("heartbeat", str(now()))
            collect()
            bj = time.gmtime(now() + 28800)
            date = time.strftime("%Y-%m-%d", bj)
            if Job("全球简报", config("hour", "08:00"), enabled=True).due(
                dt.datetime.now(dt.timezone.utc), config("task:每日全球简报")
            ):
                ids = [
                    x[0]
                    for x in db.execute(
                        "select id from articles where published>=? order by priority desc,published desc limit 5",
                        (now() - 86400,),
                    )
                ]
                with db:
                    setcfg("brief:" + date, json.dumps(ids))
                    setcfg("task:每日全球简报", date)
        except Exception as e:
            with db:
                setcfg(
                    "task:最近异常",
                    time.strftime("%F %T", time.gmtime(now() + 28800))
                    + " "
                    + type(e).__name__,
                )
        time.sleep(30)


if __name__ == "__main__" and sys.argv[1] != "test":
    cmd = sys.argv[1]
    if cmd == "worker":
        worker()
    elif cmd == "snapshot":
        print(json.dumps(snapshot(), ensure_ascii=False))
    elif cmd == "action":
        result = action(json.loads(sys.stdin.read()))
        print(json.dumps(dict(snapshot(), message=result), ensure_ascii=False))
