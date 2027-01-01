"use client";
import { useEffect, useState } from "react";
import {
  House,
  Earth,
  Compass,
  UserRound,
  Bookmark,
  ArrowUpRight,
  ChevronRight,
  ArrowLeft,
  CalendarDays,
  Globe,
  ChartNoAxesCombined,
  Cpu,
  Layers,
  Telescope,
  Orbit,
  BookOpen,
  History,
  Settings2,
  Heart,
  Plus,
  Minus,
  Check,
  Pencil,
  ChevronDown,
} from "lucide-react";
import { stories, categories } from "./data";
import { WorldMap } from "./map";

import { ScanEye } from "lucide-react";
import { Blind } from "./blind";
import { tracking, mark, migrate } from "./coverage";
const nav = [
  ["home", "首页", House],
  ["world", "世界", Earth],
  ["blind", "盲区", ScanEye],
  ["explore", "探索", Compass],
  ["me", "我的", UserRound],
] as const;
type Story = (typeof stories)[number];
function photo(s: Story) {
  return (
    <img src={"/" + (s.id % 9) + ".webp"} alt="" className="object-cover" />
  );
}
function meta(s: Story) {
  return (
    <div className="meta">
      <span>{s.country}</span> · {s.category} ·{" "}
      {String(12 - s.id).padStart(2, "0")}:00
    </div>
  );
}
const topics = [
  ["全球经济", ChartNoAxesCombined, [1, 6], "航运与利率"],
  ["科技与人工智能", Cpu, [2, 7, 8], "创新与应用"],
  ["多元视角", Layers, [0, 4], "同一事件，不同立场"],
  ["深度事件", BookOpen, [0, 5], "从背景到长期影响"],
  ["全球趋势", Orbit, [3, 4, 7], "能源、出行与工作"],
  ["被忽略的重要新闻", Telescope, [5, 9], "聚光灯之外"],
] as const;
const countries = ["中国", "美国", "日本", "德国", "瑞士", "巴西"];
const menus = [
  ["收藏", Bookmark],
  ["阅读历史", History],
  ["关注", Heart],
  ["设置", Settings2],
] as const;
import { Column } from "./column";
import { initialPrefs, issue } from "./industry";
import { BriefcaseBusiness } from "lucide-react";
import { Focus, MoreNews, Perspectives } from "./focus";
import { Lab, Hub, labels, cognitive } from "./lab";
import { useNews, Real, personal } from "./real";
const defaults = {
  ...personal,
  ...cognitive,
  ...tracking,
  industry: initialPrefs,
  saved: [] as number[],
  read: [] as number[],
  following: [] as string[],
  name: "世界观察者",
  record: true,
  large: false,
};
type Entry = { path: string; y: number; cat: string };
const initial = { path: "home", y: 0, cat: "全部" };
export default function Page() {
  const [stack, setStack] = useState<Entry[]>([initial]),
    [user, setUser] = useState(defaults),
    [date, setDate] = useState(""),
    [zoom, setZoom] = useState(1),
    [notice, setNotice] = useState(""),
    [ready, setReady] = useState(false);
  const current = stack[stack.length - 1],
    [page, key] = current.path.split("/"),
    id = Number(key),
    s = stories[id];
  const news = useNews();
  const [live, setLive] = useState(true);
  const real = (mode: string) => (
    <Real
      key={"real-" + mode}
      mode={mode}
      live={live}
      param={key}
      news={news}
      user={user}
      save={(patch) => setUser((u) => ({ ...u, ...patch }))}
      go={go}
      choice={current.cat}
      pick={(cat) => {
        const next = [...stack.slice(0, -1), { ...current, cat }];
        setStack(next);
        try {
          history.replaceState({ ...history.state, wvStack: next }, "");
        } catch {}
      }}
      demo={() => {
        setLive(!live);
        go("home", true);
      }}
    />
  );
  const prefs = user.industry;
  const column = (
    <Column
      page={page}
      prefs={prefs}
      save={(industry) => setUser({ ...user, industry })}
      go={go}
    />
  );
  function change(i: number) {
    setUser((u) => ({
      ...u,
      tracked: u.tracked.includes(i)
        ? u.tracked.filter((x) => x !== i)
        : [i, ...u.tracked],
    }));
  }
  const active =
    [...stack].reverse().find((a) => nav.some((n) => n[0] === a.path))?.path ||
    "home";
  useEffect(() => {
    setDate(
      new Date().toLocaleDateString("zh-CN", {
        month: "long",
        day: "numeric",
        weekday: "short",
      }),
    );
    try {
      const past = JSON.parse(localStorage.getItem("worldview2") || "{}");
      setUser({
        ...defaults,
        saved: JSON.parse(localStorage.getItem("wv") || "[]"),
        ...past,
        journal:
          past.journal ??
          Object.entries(past.visits || {}).reduce<Record<number, string[]>>(
            (m, [k, v]) => {
              const d = Math.floor((Number(v) + 28800000) / 86400000);
              (m[d] ??= []).push(k);
              return m;
            },
            {},
          ),
        opened: past.opened ?? migrate(past.dates || {}),
      });
    } catch {
      setNotice("预览环境限制存储，资料仅在本次浏览有效。");
    }
    if (history.state?.wvStack) setStack(history.state.wvStack);
    else
      try {
        history.replaceState({ ...history.state, wvStack: [initial] }, "");
      } catch {}
    function pop(e: PopStateEvent) {
      setStack(e.state?.wvStack || [initial]);
    }
    window.addEventListener("popstate", pop);
    setReady(true);
    return () => window.removeEventListener("popstate", pop);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem("worldview2", JSON.stringify(user));
      } catch {
        setNotice("当前预览仅在本次浏览期间保留资料。");
      }
  }, [user, ready]);
  useEffect(() => {
    window.scrollTo(0, current.y);
    if (ready && page === "sector")
      setUser((u) => ({ ...u, industry: { ...u.industry, seen: issue } }));
    if (page === "focusnews" && ready)
      setUser((u) => (u.record ? { ...u, opened: mark(u.opened, id) } : u));
    if (page === "news" && s && ready)
      setUser((u) =>
        u.record
          ? {
              ...u,
              opened: mark(u.opened, id),
              dates: { ...u.dates, [id]: Date.now() },
              read: [id, ...u.read.filter((x) => x !== id)],
            }
          : u,
      );
  }, [current.path, ready]);
  const hot = current.cat === "全球热搜榜";
  function toggle(v: boolean) {
    const changed = [
      ...stack.slice(0, -1),
      { ...current, cat: v ? "全球热搜榜" : "影响力榜" },
    ];
    setStack(changed);
    try {
      history.replaceState({ ...history.state, wvStack: changed }, "");
    } catch {}
  }
  function go(path: string, root = false) {
    const previous = [...stack.slice(0, -1), { ...current, y: window.scrollY }];
    const next = [
      ...(root ? [] : previous),
      { ...initial, path, cat: path === "ranking" ? current.cat : initial.cat },
    ];
    setStack(next);
    window.scrollTo(0, 0);
    if (root) setZoom(1);
    try {
      history.replaceState({ ...history.state, wvStack: previous }, "");
      history.pushState({ wvStack: next }, "", "#" + path);
    } catch {}
  }
  function back() {
    const next = stack.slice(0, -1);
    setStack(next.length ? next : [initial]);
    if (history.state?.wvStack?.length === stack.length && stack.length > 1)
      history.back();
  }
  function follow(c: string) {
    const on = user.following.includes(c);
    return (
      <button
        className={"pill " + (on ? "chosen" : "")}
        onClick={() =>
          setUser({
            ...user,
            following: on
              ? user.following.filter((x) => x !== c)
              : [c, ...user.following],
          })
        }
      >
        {on ? <Check /> : <Plus />}
        {on ? "已关注" : "关注"}
      </button>
    );
  }
  function list(items: Story[], tabs = false) {
    const filtered = items.filter(
      (x) => !tabs || current.cat === "全部" || x.category === current.cat,
    );
    return (
      <>
        {tabs && (
          <div className="tabs">
            {categories.map((c) => (
              <button
                key={c}
                className={c === current.cat ? "chosen" : ""}
                onClick={() =>
                  setStack([...stack.slice(0, -1), { ...current, cat: c }])
                }
              >
                {c}
              </button>
            ))}
          </div>
        )}
        <div className="box">
          {filtered.map((x) => (
            <button
              className="story line"
              key={x.id}
              onClick={() => go("news/" + x.id)}
            >
              {photo(x)}
              <div>
                {x.title}
                {meta(x)}
              </div>
              <ChevronRight />
            </button>
          ))}
          {!filtered.length && (
            <p className="empty">
              {tabs ? "暂无该分类的演示新闻" : "这里还没有记录"}
              <button onClick={() => go("all")}>浏览全球新闻 →</button>
            </p>
          )}
        </div>
      </>
    );
  }
  function shortcuts(count: number) {
    return (
      <div className={"topics t" + count}>
        {topics.slice(0, count).map(([label, Icon, , hint], i) => (
          <button
            key={label}
            onClick={() => go(i === 2 ? "views" : "topic/" + i)}
          >
            <i>
              <Icon />
            </i>
            <strong>
              {count === 4
                ? ["全球经济", "科技前沿", "多元视角", "深度事件"][i]
                : label}
            </strong>
            {count === 6 && <small>{hint}</small>}
          </button>
        ))}
      </div>
    );
  }
  const saved = user.saved.includes(id);
  const country = (c: string) => go("country/" + c);
  const legend = live ? (
    <small>蓝点为可用来源地区</small>
  ) : (
    <div className="legend">
      <i />
      重大事件
      <i />
      一般新闻
    </div>
  );
  return (
    <>
      <header>
        <div className="wrap">
          <button className="brand" onClick={() => go("home", true)}>
            <Globe />
            WORLDVIEW
          </button>
          <span className="date">{date}</span>
          <button
            className="avatar"
            aria-label="个人资料"
            onClick={() => go("me", true)}
          >
            <UserRound />
          </button>
        </div>
      </header>
      <nav>
        {nav.map(([route, title, Icon]) => (
          <button
            key={route}
            aria-current={active === route ? "page" : undefined}
            onClick={() => go(route, true)}
          >
            <Icon />
            {title}
          </button>
        ))}
      </nav>
      <main className={"wrap " + page + (user.large ? " large" : "")}>
        {live && news.message && page !== "sources" && (
          <small>{news.message}</small>
        )}
        {notice && <small>{notice}</small>}
        {stack.length > 1 && (
          <button className="back" onClick={back}>
            <ArrowLeft />
            返回
          </button>
        )}
        {page === "home" && (
          <>
            <div className="hero">
              <div>
                <h1>
                  每日全球简报
                  {live ? (
                    <small className="demoFlag">
                      {news.offline ? "快照" : "实采"}
                    </small>
                  ) : (
                    <small className="demoFlag">演示</small>
                  )}
                </h1>
                <p>拒绝算法投喂，打破信息茧房。</p>
              </div>
              <Globe />
              <button className="brief" onClick={() => go("column")}>
                <strong>我的行业简报 ›</strong>
                <small>{live ? "查看实采条目" : "06/12 · 演示"}</small>
              </button>
            </div>
            <div className="dashboard">
              {live ? (
                real("home")
              ) : (
                <Focus hot={hot} toggle={toggle} go={go} />
              )}
              <section className="box mini">
                <h2>
                  <Earth />
                  {live ? "来源分布" : "今日世界地图"}
                  {live && (
                    <small className="availability">
                      {news.data?.sources.filter(
                        (s) =>
                          s.enabled && ["成功", "缓存未变"].includes(s.status),
                      ).length ?? 0}
                      /{news.data?.sources.length ?? 0} 源可用
                    </small>
                  )}
                  <span>
                    查看大图 <ArrowUpRight />
                  </span>
                </h2>
                {live ? real("map") : <WorldMap />}
                {legend}
                <button aria-label="打开完整地图" onClick={() => go("world")} />
              </section>
            </div>
            {shortcuts(4)}
          </>
        )}
        {page !== "home" && (
          <div className="heading">
            <h1>
              {
                (
                  {
                    ...labels,
                    article: "新闻详情",
                    sources: "数据源管理",
                    report: "每周认知报告",
                    ranking: "全球焦点榜",
                    focusnews: "新闻详情",
                    world: "世界地图",
                    explore: "探索",
                    me: "我的",
                    all: "全球新闻",
                    news: "新闻详情",
                    country: key,
                    topic: topics[id]?.[0],
                    menu: menus[id]?.[0],
                    profile: "个人资料",
                    preferences: "我的行业",
                    column: "我的行业简报",
                    sector: "每日行业简报",
                    weekly: "每周行业深度报告",
                  } as Record<string, string>
                )[page]
              }
            </h1>
            <em>
              {["blind", "report", "me", "profile", "preferences"].includes(
                page,
              )
                ? "本机记录"
                : page === "sources"
                  ? "采集状态"
                  : page === "article" ||
                      (live &&
                        [
                          "world",
                          "country",
                          "ranking",
                          "all",
                          "topic",
                        ].includes(page))
                    ? "实采数据"
                    : live &&
                        ![
                          "news",
                          "focusnews",
                          "track",
                          "forecast",
                          "idea",
                          "trend",
                        ].includes(page)
                      ? "实采版"
                      : "演示数据"}
            </em>
          </div>
        )}
        {(page === "article" || page === "sources") && real(page)}
        {live &&
          [
            "views",
            "market",
            "scenarios",
            "sector",
            "weekly",
            "archive",
            "radar",
            "blind",
            "report",
            "column",
            "topic",
          ].includes(page) &&
          real(page)}

        {page === "ranking" &&
          (live ? (
            real("ranking")
          ) : (
            <Focus full hot={hot} toggle={toggle} go={go} />
          ))}
        {page === "focusnews" && <MoreNews id={id} />}
        {!live && ready && (page === "blind" || page === "report") && (
          <Blind
            key={page}
            user={user}
            report={page === "report"}
            choice={current.cat}
            go={go}
            save={(plans) => setUser((u) => ({ ...u, plans }))}
            pick={(cat) => {
              const next = [...stack.slice(0, -1), { ...current, cat }];
              setStack(next);
              try {
                history.replaceState({ ...history.state, wvStack: next }, "");
              } catch {}
            }}
          />
        )}
        {!live && page !== "blind" && labels[page] && (
          <Lab
            page={page}
            path={current.path}
            choice={current.cat}
            pick={(cat) =>
              setStack([...stack.slice(0, -1), { ...current, cat }])
            }
            user={user}
            change={change}
            industries={prefs.names}
            go={go}
          />
        )}
        {page === "world" && (
          <>
            <section className="box bigmap">
              <div className="line">
                {legend}
                <div className="controls">
                  {[1, -1].map((n) => (
                    <button
                      key={n}
                      aria-label={n === 1 ? "放大" : "缩小"}
                      disabled={n === 1 ? zoom === 3 : zoom === 1}
                      onClick={() => setZoom(zoom + n)}
                    >
                      {n === 1 ? <Plus /> : <Minus />}
                    </button>
                  ))}
                </div>
              </div>
              <div className="pan">
                <div style={{ width: zoom * 100 + "%" }}>
                  {live ? real("worldmap") : <WorldMap choose={country} />}
                </div>
              </div>
              <small>轻点国家查看新闻 · 放大后可滑动地图</small>
            </section>
            <h2>选择国家</h2>
            {live ? (
              real("world")
            ) : (
              <>
                {" "}
                <div className="countries">
                  {countries.map((c) => (
                    <button key={c} onClick={() => country(c)}>
                      {c}
                      <ChevronRight />
                    </button>
                  ))}
                </div>
                <h2>全球要闻</h2>
                {list(stories, true)}
              </>
            )}
          </>
        )}
        {page === "country" && (
          <>
            <div className="line">
              <h2>本地要闻</h2>
              {follow(key)}
            </div>
            {live
              ? real("country")
              : list(
                  stories.filter((x) => x.country === key),
                  true,
                )}
          </>
        )}
        {(page === "preferences" ||
          (!live && ["column", "sector", "weekly"].includes(page))) &&
          column}
        {page === "explore" && (
          <>
            <Hub go={go} />
            {live ? (
              real("feature")
            ) : (
              <button className="feature" onClick={() => go("news/5")}>
                <small>今日精选 · 巴西</small>
                <strong>亚马孙雨林如何重连破碎的森林？</strong>
                <span>
                  阅读深度事件 <ArrowUpRight />
                </span>
              </button>
            )}
            {live ? real("column") : column}
            {shortcuts(6)}
            <button className="box line" onClick={() => go("all")}>
              <Earth />
              全部全球新闻
              <ChevronRight />
            </button>
          </>
        )}
        {page === "all" && (live ? real("all") : list(stories, true))}
        {!live && page === "topic" && (
          <>
            {id === 2 && (
              <section className="box notes">
                <h2>气候资金该优先投向哪里？</h2>
                <p>
                  沿海城市希望先修堤坝，保护低洼社区。农业地区更看重灌溉设施，避免下一次干旱造成粮食减产。
                </p>
                <p>如果资金只够支持一项工程，你会如何比较两地的风险？</p>
              </section>
            )}
            {list(topics[id][2].map((i) => stories[i]))}
          </>
        )}
        {page === "me" && (
          <>
            <button className="hero" onClick={() => go("profile")}>
              <i>
                <UserRound />
              </i>
              <div>
                <h2>{user.name}</h2>
                <p>编辑个人资料</p>
              </div>
              <Pencil />
            </button>
            <div className="stats box">
              {[
                live ? user.books.length : user.saved.length,
                live ? Object.keys(user.visits).length : user.read.length,
                user.following.length,
              ].map((n, i) => (
                <button key={i} onClick={() => go("menu/" + i)}>
                  <b>{n}</b>
                  {menus[i][0]}
                </button>
              ))}
            </div>
            <div className="box">
              {real("entry")}
              <button className="line" onClick={() => go("preferences")}>
                <i>
                  <BriefcaseBusiness />
                </i>
                我的行业 <small>已关注 {prefs.names.length} 项</small>
                <ChevronRight />
              </button>
              <button className="line" onClick={() => go("blind")}>
                <i>
                  <Telescope />
                </i>
                我的信息盲区 <small>每周认知报告</small>
                <ChevronRight />
              </button>
              <button className="line" onClick={() => go("archive")}>
                <i>
                  <BookOpen />
                </i>
                世界认知档案{" "}
                <small>
                  追踪 {live ? user.tracking.length : user.tracked.length} 项
                </small>
                <ChevronRight />
              </button>
              {menus.map(([label, Icon], i) => (
                <button
                  key={label}
                  className="line"
                  onClick={() => go("menu/" + i)}
                >
                  <i>
                    <Icon />
                  </i>
                  我的{label}
                  <ChevronRight />
                </button>
              ))}
            </div>
            <p className="empty">资料与记录仅保存在当前浏览器中</p>
          </>
        )}
        {page === "profile" && (
          <form
            className="box notes"
            onSubmit={(e) => {
              e.preventDefault();
              const name = String(
                new FormData(e.currentTarget).get("name"),
              ).trim();
              if (name) {
                setUser({ ...user, name });
                back();
              }
            }}
          >
            <label>
              昵称
              <input
                required
                pattern=".*\S.*"
                name="name"
                maxLength={12}
                defaultValue={user.name}
              />
            </label>
            <button className="pill chosen">保存资料</button>
          </form>
        )}
        {live && page === "menu" && id < 2 && real("shelf")}
        {page === "menu" &&
          (!live || id >= 2) &&
          (id < 2 ? (
            list((id === 0 ? user.saved : user.read).map((i) => stories[i]))
          ) : id === 2 ? (
            <div className="box">
              {Array.from(new Set([...user.following, ...countries])).map(
                (c) => (
                  <div className="line" key={c}>
                    <button onClick={() => country(c)}>{c} ›</button>
                    {follow(c)}
                  </div>
                ),
              )}
            </div>
          ) : (
            <div className="box">
              {(["record", "large"] as const).map((k, i) => (
                <button
                  className="line"
                  key={k}
                  role="switch"
                  aria-checked={user[k]}
                  onClick={() => setUser({ ...user, [k]: !user[k] })}
                >
                  {i ? "放大新闻正文" : "记录阅读历史"}
                  <span>{user[k] ? "已开启" : "已关闭"}</span>
                </button>
              ))}
            </div>
          ))}
        {page === "news" && s && (
          <article className="box notes">
            <div className="line">
              <button onClick={() => country(s.country)}>{meta(s)}</button>
              <button
                className="pill"
                onClick={() =>
                  setUser({
                    ...user,
                    saved: saved
                      ? user.saved.filter((i) => i !== id)
                      : [id, ...user.saved],
                  })
                }
              >
                <Bookmark fill={saved ? "currentColor" : "none"} />
                {saved ? "取消收藏" : "收藏"}
              </button>
            </div>
            <h1>{s.title}</h1>
            <div className="switches">
              {id < 5 && (
                <button
                  aria-pressed="true"
                  onClick={() => go("forecast/" + id)}
                >
                  AI 未来推演 ›
                </button>
              )}
              <button onClick={() => change(id)}>
                {user.tracked.includes(id) ? "取消追踪" : "追踪事件"}
              </button>
              {user.tracked.includes(id) && (
                <button onClick={() => go("track/" + id)}>查看追踪 ›</button>
              )}
            </div>
            {photo(s)}
            {[
              ["事件摘要", s.summary],
              ["事件背景", s.background],
              ["为何值得关注与长期影响", s.impact],
              ["新闻来源", "模拟新闻没有真实原文，以下机构网站仅供了解背景。"],
            ].map(([label, body]) => (
              <div key={label}>
                <h2>{label}</h2>
                <p>{body}</p>
              </div>
            ))}
            <a
              onClick={() =>
                setUser((u) =>
                  u.record ? { ...u, links: mark(u.links, id) } : u,
                )
              }
              href={s.url}
              target="_blank"
              rel="noreferrer"
            >
              {s.source} ↗
            </a>
            <Perspectives id={id} />
          </article>
        )}
      </main>
    </>
  );
}
