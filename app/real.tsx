import { LiveBlind, Rates, readingNote, type Market } from "./evidence";
import { day } from "./coverage";
import { useState, useEffect, useRef } from "react";
import {
  Database,
  RefreshCw,
  ChevronRight,
  ChartNoAxesColumnIncreasing,
  ExternalLink,
} from "lucide-react";
import { WorldMap } from "./map";
export type Article = {
  id: string;
  source: string;
  title: string;
  original: string;
  url: string;
  published: number;
  updated: number;
  collected: number;
  category: string;
  lang: string;
  region: string;
  country: string;
  priority: number;
  event: string;
  tier: number;
  publishers: number;
  members: number;
  dateType: string;
};
type Run = {
  at: number;
  status: string;
  source: string;
  received: number;
  added: number;
  calls: number;
};
type Source = Run & {
  name: string;
  url: string;
  region: string;
  kind: string;
  body: string;
  interval: string;
  enabled: boolean;
  newest: number;
};
export type Data = {
  market: Market;
  at: number;
  articles: Article[];
  sources: Source[];
  stats: { today: number; total: number };
  logs: Run[];
  calls: number;
  heartbeat: number;
  hour: string;
  message?: string;
  tasks: { key: string; value: string }[];
};
declare global {
  interface Window {
    WORLDVIEW_SNAPSHOT?: Data;
  }
}
export const personal = {
  books: [] as string[],
  journal: {} as Record<number, string[]>,
  checklist: {} as Record<number, { ids: string[]; done: string[] }>,
  tracking: [] as string[],
  visits: {} as Record<string, number>,
  library: {} as Record<string, Article>,
};
const date = (t: number) =>
  t
    ? new Date((t + 28800) * 1000).toISOString().slice(0, 16).replace("T", " ")
    : "未知";
const good = (s: Source) =>
  s.enabled && ["成功", "缓存未变"].includes(s.status);
const regions = (items: Article[]) =>
  Array.from(
    new Set(items.map((x) => (x.country === "未识别" ? x.region : x.country))),
  );
export function useNews() {
  const [data, set] = useState<Data>(),
    [message, msg] = useState(""),
    [busy, working] = useState(false),
    [offline, offlineSet] = useState(false);
  const locked = useRef(false);
  async function load(cmd = "", name = "", value = "") {
    if (window.WORLDVIEW_SNAPSHOT) {
      set(window.WORLDVIEW_SNAPSHOT);
      offlineSet(true);
      return;
    }
    if (locked.current) return;
    locked.current = true;
    working(true);
    try {
      const r = await fetch("/api/news", {
        cache: "no-store",
        ...(cmd
          ? {
              method: "POST",
              headers: { "x-worldview": "local" },
              body: JSON.stringify({ cmd, name, value }),
            }
          : {}),
      });
      if (!r.ok) throw Error();
      const d: Data = await r.json();
      set(d);
      msg(d.message || "");
    } catch {
      msg("无法连接采集服务，未更新数据。请检查本机后台。");
    } finally {
      locked.current = false;
      working(false);
    }
  }
  useEffect(() => {
    load();
    const timer = setInterval(() => load(), 60000);
    return () => clearInterval(timer);
  }, []);
  return { data, message, busy, offline, load };
}
export type Props = {
  live: boolean;
  news: ReturnType<typeof useNews>;
  go: (x: string) => void;
  mode: string;
  param?: string;
  choice: string;
  pick: (x: string) => void;
  user: typeof personal & {
    record: boolean;
    industry: { names: string[]; selected: string };
  };
  save: (data: Partial<typeof personal>) => void;
  demo: () => void;
};
export function Real({
  live,
  news,
  go,
  mode,
  param = "",
  choice,
  pick,
  user,
  save,
  demo,
}: Props) {
  const { data: d, offline, message, busy, load } = news;
  const [time, setTime] = useState("");
  const [industry, select] = useState(user.industry.selected);
  const all = d?.articles || [],
    a = all.find((x) => x.id === param) || user.library[param];
  const now = d?.at || 0;
  const recent = all.filter(
    (x) =>
      x.published > now - 30 * 86400 &&
      d?.sources.some((s) => s.name === x.source && s.enabled),
  );
  const sorted = recent
    .slice()
    .sort((a, b) => b.priority - a.priority || b.published - a.published);
  const ranked = sorted.filter(
    (x, i) => sorted.findIndex((y) => y.event === x.event) === i,
  );
  const opened = useRef("");
  useEffect(() => {
    if (mode === "article" && a && user.record && opened.current !== a.id) {
      opened.current = a.id;
      save({
        visits: { ...user.visits, [a.id]: Date.now() },
        journal: {
          ...user.journal,
          [day()]: Array.from(new Set([...(user.journal[day()] || []), a.id])),
        },
        library: { ...user.library, [a.id]: a },
      });
    }
  }, [mode, a?.id, user.record]);
  const manage = () => go("sources");
  const open = (x: Article) => go("article/" + x.id);
  const notice = (
    <small>
      {offline ? "离线快照 · " : ""}
      {date(now)} 北京时间 · {d?.sources.filter(good).length} 个来源可用
    </small>
  );
  const none = (text: string) => (
    <div className="box empty">
      {text}
      <button onClick={manage}>查看数据源 ›</button>
    </div>
  );
  const list = (items: Article[], empty = "当前采集范围暂无匹配报道") =>
    items.length ? (
      <section className="box actual">
        {items.map((x) => (
          <button className="line" key={x.id} onClick={() => open(x)}>
            <div>
              {x.title}
              <small>
                {x.source} · {date(x.published).slice(0, 10)} · {x.category}
              </small>
            </div>
            <ChevronRight />
          </button>
        ))}
      </section>
    ) : (
      none(empty)
    );
  const chips = (values: string[], selected: string, fn = pick) => (
    <div className="switches">
      {values.map((x) => (
        <button key={x} aria-pressed={x === selected} onClick={() => fn(x)}>
          {x}
        </button>
      ))}
    </div>
  );
  if (mode === "entry")
    return (
      <button className="line" onClick={manage}>
        <i>
          <Database />
        </i>
        数据源管理{" "}
        <small>
          {d
            ? d.sources.filter(good).length + "/" + d.sources.length
            : "未连接"}
        </small>
        <ChevronRight />
      </button>
    );
  if (!d && mode !== "sources")
    return <small>{message || "正在读取数据库…"}</small>;
  if (!d)
    return (
      <div className="box notes">
        {message || "正在读取本机数据库…"}
        <button className="back" onClick={() => load()}>
          重新连接
        </button>
        <button className="back" onClick={demo}>
          查看演示版本
        </button>
      </div>
    );
  const ok = d.sources.filter(good);
  const stale = recent.some((x) => !ok.some((s) => s.name === x.source));
  const failed = d.sources.filter((x) => x.enabled && !good(x));
  if (mode === "sources")
    return (
      <div className="real">
        <section className="box notes">
          <h2>采集状态</h2>
          <small>
            最近检查 {date(Math.max(...d.sources.map((s) => s.at || 0)))} ·
            北京时间
          </small>
          {notice}
          <div className="stats">
            {[
              ["来源", d.sources.length],
              ["可用", ok.length],
              ["失败", failed.length],
              ["今日入库", d.stats.today || 0],
              ["累计入库", d.stats.total],
              ["请求次数", d.calls],
            ].map(([k, n]) => (
              <div key={k}>
                <b>{n}</b>
                {k}
              </div>
            ))}
          </div>
          <p>
            今日入库含历史数据。请求次数含重试和目录读取。AI 处理 0 篇，模型调用
            0 次，接口费用约 0 元。
          </p>
          <strong>
            {offline
              ? "离线预览，不能发起采集"
              : now - d.heartbeat < 100
                ? "采集进程在线 · 目标每 15 分钟"
                : "未检测到采集进程"}
          </strong>
          <p>网络受限的来源每六小时复查一次，可手动重试。关闭来源保留历史数据。</p>
          {!offline && (
            <button
              disabled={busy}
              className="pill chosen"
              onClick={() => load("refresh")}
            >
              <RefreshCw />
              {busy ? "检查中…" : "手动刷新全部来源"}
            </button>
          )}
          <div role="status">{message}</div>
        </section>
        <section className="box notes">
          <h2>地区覆盖与来源</h2>
          <p>
            按来源配置分区，括号内为可用数与总数。未核实转载许可，仅保存标题和链接等元数据。
          </p>
          {Array.from(new Set(d.sources.map((s) => s.region))).map((r) => (
            <details key={r}>
              <summary>
                {r}（{ok.filter((s) => s.region === r).length}/
                {d.sources.filter((s) => s.region === r).length}）
              </summary>
              {d.sources
                .filter((s) => s.region === r)
                .map((s) => (
                  <div className="source" key={s.name}>
                    <a target="_blank" rel="noreferrer" href={s.url}>
                      {s.name} ↗
                    </a>{" "}
                    · {s.kind}
                    <p>
                      {s.enabled ? "" : "已停用 · "}
                      {s.status || "尚未检查"}
                      <br />
                      {date(s.at)} · 最近返回 {s.received || 0} 条<br />
                      最新条目 {date(s.newest)}
                      <br />
                      样本发布间隔中位数 {s.interval} · {s.body}
                    </p>
                    {!offline && (
                      <div className="switches">
                        <button
                          disabled={busy}
                          onClick={() => load("toggle", s.name)}
                        >
                          {s.enabled ? "停用" : "启用"}
                        </button>
                        {s.enabled && (
                          <button
                            disabled={busy}
                            onClick={() => load("refresh", s.name)}
                          >
                            重试
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
            </details>
          ))}
        </section>
        <section className="box notes">
          <h2>任务与更新记录</h2>
          <p>
            每日全球简报索引 · 北京时间 {d.hour}，仅收录过去 24 小时的条目。
          </p>
          {!offline && (
            <div className="line">
              <input
                aria-label="北京时间"
                type="time"
                value={time || d.hour}
                onChange={(e) => setTime(e.target.value)}
              />
              <button
                disabled={!time || busy}
                className="pill"
                onClick={() => load("time", "", time)}
              >
                保存时间
              </button>
            </div>
          )}
          {d.tasks.map((t) => (
            <small key={t.key}>
              {t.key.slice(5)} · {t.value}
            </small>
          ))}
          <p>行业日报、行业周报、认知周报推送与事件通知尚未启动。</p>
          <details>
            <summary>最近采集记录</summary>
            {d.logs.map((x, i) => (
              <p key={i}>
                {date(x.at)} · {x.source}
                <br />
                {x.status} · 新增 {x.added}
              </p>
            ))}
          </details>
        </section>
        <button className="pill" onClick={demo}>
          {live ? "切换至原版演示数据" : "恢复真实数据版"}
        </button>
      </div>
    );
  if (mode === "banner")
    return (
      <button className="liveStatus" onClick={manage}>
        {message || (offline ? "真实快照" : "实采")} · {ok.length}/
        {d.sources.length} 源可用 ›
      </button>
    );
  if (mode === "map") return <WorldMap visible={regions(recent)} />;
  if (mode === "worldmap")
    return (
      <WorldMap visible={regions(recent)} choose={(c) => go("country/" + c)} />
    );
  if (mode === "ranking" || mode === "home") {
    const hot = choice === "全球热搜榜";
    return (
      <section
        className={
          "box focus actual " + (mode === "home" ? "five" : "complete")
        }
      >
        <div className="rankbar">
          {mode === "home" && (
            <h2>
              <ChartNoAxesColumnIncreasing />
              全球焦点榜
            </h2>
          )}
          <div>
            {["影响力榜", "全球热搜榜"].map((x) => (
              <button
                key={x}
                aria-pressed={hot === (x === "全球热搜榜")}
                onClick={() => pick(x)}
              >
                {x}
              </button>
            ))}
          </div>
        </div>
        {stale && <small>部分来源请求失败，保留已入库内容。</small>}
        {mode === "ranking" && (
          <p>
            近 30
            天可用源，按标题关键词、公告类型与时间初筛，同一事件合并。覆盖有限，非全球统计。
            {notice}
          </p>
        )}
        {hot || !ranked.length ? (
          <div className="empty">
            {hot ? "跨媒体报道量不足，暂不计算热度。" : "近期没有可用条目。"}
            <button onClick={manage}>查看来源状态 ›</button>
          </div>
        ) : (
          ranked.slice(0, mode === "home" ? 5 : 30).map((x, i) => (
            <button className="rankrow" key={x.id} onClick={() => open(x)}>
              <b>{i + 1}</b>
              <strong>{x.title}</strong>
              <small>{x.category}</small>
              <output>{date(x.published).slice(5, 10)}</output>
            </button>
          ))
        )}
        {mode === "home" && (
          <button className="allranks" onClick={() => go("ranking")}>
            查看完整榜单
            <ChevronRight />
          </button>
        )}
      </section>
    );
  }
  if (mode === "article") {
    if (!a) return none("条目不在当前数据窗口");
    const group = all.filter((x) => x.event === a.event);
    const note = readingNote(a);
    const verified =
      a.url ===
        "https://nodejs.org/en/blog/vulnerability/december-2026-json-parse-vulnerability" ||
      a.url === "https://nodejs.org/en/blog/release/v26.15.1";
    function flip(field: "tracking" | "books", key: string) {
      if (a)
        save({
          [field]: user[field].includes(key)
            ? user[field].filter((i) => i !== key)
            : [key, ...user[field]],
          library: { ...user.library, [a.id]: a },
        });
    }
    return (
      <article className="box notes real">
        <small>
          {a.source} · {a.category} · {a.dateType} {date(a.published)}
        </small>
        <h1>{a.title}</h1>
        <div className="switches">
          <button onClick={() => flip("books", a.id)}>
            {user.books.includes(a.id) ? "取消收藏" : "收藏"}
          </button>
          <button onClick={() => flip("tracking", a.event)}>
            {user.tracking.includes(a.event) ? "取消追踪" : "追踪事件"}
          </button>
        </div>
        <h2>原始标题</h2>
        <p>{a.original}</p>
        <a href={a.url} target="_blank" rel="noreferrer">
          打开原文 <ExternalLink className="inline" />
        </a>
        <p>
          {a.lang === "zh" ? "中文" : a.lang === "en" ? "英文" : a.lang} ·
          来源地区 {a.region} · 事件国家 {a.country}
          <br />
          采集 {date(a.collected)} · 更新 {date(a.updated)}
          <br />
          时间按北京时间显示
        </p>
        {note ? (
          <>
            <small>编辑解读 · 单一来源，原文观点未经独立证实</small>
            {note.map(([k, v]) => (
              <div key={k}>
                <h2>{k}</h2>
                <p>{v}</p>
              </div>
            ))}
          </>
        ) : verified ? (
          <>
            <h2>核心事件与已确认信息</h2>
            <p>
              据项目方公告，26.15.1 将上游已完成的修复带入 26
              系列。公告称，问题影响此前的 26 系列版本，24 和 22
              系列不在此次影响范围内。
            </p>
            <h2>背景与原因</h2>
            <p>
              应用处理结构化数据时依赖底层引擎。引擎完成修复后，仍需由各个运行环境维护者纳入发行版。
            </p>
            <h2>数据与证据边界</h2>
            <p>
              版本说明与公告均来自项目方。现有材料没有给出受影响用户数量，不能据此断言用户数据已经泄露。
            </p>
            <h2>可能的影响 · 编辑分析</h2>
            <p>
              短期，软件团队需要核对在用版本。中期，云服务商和应用开发者可能安排兼容性验证。长期，依赖组件的更新速度会影响维护成本。普通用户可留意所用服务的官方通知。
            </p>
            <h2>下一步观察</h2>
            <p>
              关注项目维护公告和云平台更新说明。以上为基于官方资料的中文解读，未调用外部模型。
            </p>
          </>
        ) : (
          <p>
            本条仅展示来源元数据。标题可能经过规则整理，未生成摘要或深度解读。
          </p>
        )}
        <h2>相关报道与多元视角</h2>
        <p>
          {a.publishers === 1
            ? "仅有一个来源，不能作独立交叉验证。"
            : "以下为同一事件的候选报道，尚未核对观点。"}
        </p>
        {group.map((x) => (
          <div key={x.id}>
            <a href={x.url} target="_blank" rel="noreferrer">
              {x.source} · {x.original} ↗
            </a>
          </div>
        ))}
      </article>
    );
  }
  if (mode === "shelf") {
    const ids =
      param === "0"
        ? user.books
        : Object.keys(user.visits).sort(
            (a, b) => user.visits[b] - user.visits[a],
          );
    return (
      <>
        <h2>真实来源</h2>
        {ids.length ? (
          list(
            ids
              .map((i) => all.find((x) => x.id === i) || user.library[i])
              .filter(Boolean),
          )
        ) : (
          <small>暂无记录</small>
        )}
      </>
    );
  }
  if (mode === "archive") {
    const byEvent = Array.from(
      new Map(
        [...Object.values(user.library), ...all].map((x) => [x.id, x]),
      ).values(),
    ).filter((x) => user.tracking.includes(x.event));
    return (
      <>
        <h2>追踪中的真实事件</h2>
        {byEvent.length ? list(byEvent) : <p>暂无追踪记录</p>}
        <h2>按日期回看真实来源</h2>
        <select
          aria-label="档案日期"
          value={choice}
          onChange={(e) => pick(e.target.value)}
        >
          <option>全部</option>
          {[...new Set(all.map((x) => date(x.published).slice(0, 10)))].map(
            (v) => (
              <option key={v}>{v}</option>
            ),
          )}
        </select>
        {list(
          all
            .filter(
              (x) => choice === "全部" || date(x.published).startsWith(choice),
            )
            .slice(0, 30),
        )}
      </>
    );
  }
  if (mode === "blind" || mode === "report")
    return (
      <LiveBlind
        {...{ live, news, go, mode, param, choice, pick, user, save, demo }}
        items={ranked}
      />
    );
  if (mode === "market")
    return (
      <>
        <Rates market={d.market} />
        <h2>商业线索 · 仅供研究</h2>
        <p>以下为行业阅读材料，无法据此确认市场需求。</p>
        {list(recent.filter((x) => readingNote(x) !== null))}
      </>
    );
  if (mode === "scenarios")
    return (
      <>
        <small>仅展示有资料支持的观察与潜在影响，不生成无依据的预测。</small>
        {list(
          ranked.filter(
            (x) =>
              readingNote(x) ||
              x.url.endsWith("december-2026-json-parse-vulnerability"),
          ),
        )}
      </>
    );
  if (["column", "sector", "weekly"].includes(mode)) {
    const selected = user.industry.names.includes(industry)
      ? industry
      : user.industry.names[0];
    const terms: Record<string, RegExp> = {
      人工智能: /\bAI\b|人工智能|机器学习|Anthropic/i,
      新能源: /储能|光伏|新能源|solar/i,
      金融科技: /支付|金融科技|fintech/i,
      软件: /Node\.js|编辑器/i,
    };
    const span = mode === "weekly" ? 7 : mode === "sector" ? 1 : 30;
    const matches = selected
      ? recent
          .filter((x) => now - x.published < span * 86400)
          .filter(
            (x) => terms[selected]?.test(x.title) || x.title.includes(selected),
          )
      : [];
    return (
      <section className="box notes real">
        <h2>行业简报 · 近 {span} 天</h2>
        {mode === "column" && (
          <div className="switches">
            <button onClick={() => go("sector")}>每日报告 ›</button>
            <button onClick={() => go("weekly")}>每周报告 ›</button>
          </div>
        )}
        {chips(user.industry.names, selected, select)}
        <small>标题匹配 · 仅供查阅，材料不足时保留空白。</small>
        {matches.slice(0, 5).map((x) => (
          <button key={x.id} className="line" onClick={() => open(x)}>
            {x.title}
            <ChevronRight />
          </button>
        ))}
        {!matches.length && (
          <p>{selected ? "未找到匹配条目。" : "请先选择行业。"}</p>
        )}
        <button className="back" onClick={() => go("preferences")}>
          管理行业 ›
        </button>
      </section>
    );
  }
  const filtered =
    mode === "country"
      ? recent.filter((x) => x.country === param || x.region === param)
      : recent;
  if (mode === "all" || mode === "world" || mode === "country") {
    const categories = [
      "全部",
      ...Array.from(new Set(filtered.map((x) => x.category))),
    ];
    return (
      <>
        {mode === "world" && (
          <>
            <small>以下按来源地区或标题中的国家关键词归类。</small>
            <div className="countries">
              {regions(recent).map((x) => (
                <button key={x} onClick={() => go("country/" + x)}>
                  {x}
                  <ChevronRight />
                </button>
              ))}
            </div>
          </>
        )}
        {chips(categories, choice)}
        {notice}
        {list(
          filtered.filter((x) => choice === "全部" || x.category === choice),
        )}
      </>
    );
  }
  if (mode === "feature")
    return (
      <button className="box line" onClick={manage}>
        <Database />
        实采数据 · {ok.length} 个可用源，{failed.length} 个受限或失败
        <ChevronRight />
      </button>
    );
  const category = mode === "views" ? "2" : mode === "radar" ? "4" : param;
  if (category === "4") {
    const n = choice === "90天" ? 90 : choice === "30天" ? 30 : 7;
    const items = all.filter((x) => now - x.published < 86400 * n);
    return (
      <section className="box notes real">
        <h2>真实样本 · 发布量</h2>
        {chips(["7天", "30天", "90天"], n + "天")}
        <small>不代表全球趋势。仅统计当前数据窗口。</small>
        {ok
          .filter((s) => s.name !== "公开汇率数据")
          .map((s) => (
            <p key={s.name}>
              {s.name} · {items.filter((x) => x.source === s.name).length} 条
            </p>
          ))}
        <Rates market={d.market} />
      </section>
    );
  }
  const items =
    [
      recent.filter((x) => x.category === "经济"),
      recent.filter((x) => x.category === "科技"),
      ranked.filter((x) => x.publishers > 1),
      ranked.filter((x) => x.members > 1 || !!readingNote(x)),
      recent,
      ranked.filter((x) => x.publishers === 1 && x.priority >= 2),
    ][+category] || [];
  return (
    <>
      {category === "0" && <Rates market={d.market} />}
      <h2>真实来源 · 近 30 天</h2>
      {category === "5" && <p>单一来源的重点候选，不等于被全球媒体忽略。</p>}
      {list(
        items,
        category === "2"
          ? "暂无来自不同媒体的同一事件。"
          : "当前来源没有该类报道。",
      )}
    </>
  );
}
