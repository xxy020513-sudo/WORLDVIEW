"""Public reference data, separate from reported events and article counts."""

import json, datetime as dt, math

BASE = "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@{}/v1/currencies/usd.min.json"
CURRENCIES = {
    "cny": "人民币",
    "eur": "欧元",
    "jpy": "日元",
    "krw": "韩元",
    "sgd": "新加坡元",
    "inr": "印度卢比",
    "aed": "阿联酋迪拉姆",
    "zar": "南非兰特",
    "brl": "巴西雷亚尔",
    "aud": "澳元",
}


def decode(raw):
    data = json.loads(raw)
    day = dt.date.fromisoformat(data["date"])
    if day > dt.datetime.now(dt.timezone.utc).date():
        raise ValueError("汇率日期异常")
    values = {k: float(data["usd"][k]) for k in CURRENCIES}
    if any(not math.isfinite(v) or v <= 0 for v in values.values()):
        raise ValueError("汇率未通过校验")
    return day, values


def update(db, src, fetch, now):
    calls = 1
    try:
        day, values = decode(fetch(src["url"])[0])
        samples = [(day, values)]
        for gap in [1, 7, 30, 90]:
            date = day - dt.timedelta(days=gap)
            if db.execute(
                "select 1 from fx where day=?", (date.isoformat(),)
            ).fetchone():
                continue
            calls += 1
            try:
                old = decode(fetch(BASE.format(date.isoformat()))[0])
                if old[0] == date:
                    samples.append(old)
            except Exception:
                pass
        with db:
            for stamp, prices in samples:
                db.execute(
                    "insert or replace into fx values(?,?,?)",
                    (stamp.isoformat(), json.dumps(prices), now()),
                )
        return (
            [],
            "成功",
            calls,
            dict(
                body="结构化汇率，不计为新闻",
                interval="按日标注",
                newest=int(
                    dt.datetime.combine(day, dt.time(), dt.timezone.utc).timestamp()
                ),
            ),
        )
    except Exception as e:
        return [], "汇率读取失败：" + str(e)[:80], calls, {}


def report(db):
    records = {
        r[0]: json.loads(r[1])
        for r in db.execute("select day,prices from fx order by day desc limit 100")
    }
    if not records:
        return {}
    latest = next(iter(records))
    return {
        "day": latest,
        "names": CURRENCIES,
        "samples": records,
        "url": BASE.format(latest),
    }
