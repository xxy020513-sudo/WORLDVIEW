import { useState } from "react";
import { ChevronRight, Check } from "lucide-react";
import { day, monday, stamp } from "./coverage";
import type { Article, Data, Props } from "./real";
export type Market = {
  day: string;
  names: Record<string, string>;
  samples: Record<string, Record<string, number>>;
  url: string;
};
export function Rates({ market: m }: { market: Market }) {
  const [gap, set] = useState(7),
    [currency, select] = useState("cny");
  if (!m?.day) return <p>未取得可验证的汇率数据。</p>;
  const compare = new Date(Date.parse(m.day) - gap * 86400000)
    .toISOString()
    .slice(0, 10);
  const prev = m.samples[compare],
    curr = m.samples[m.day];
  const value = (k: string) => 100 * (curr[k] / prev[k] - 1);
  return (
    <section className="box notes real">
      <h2>全球经济 · 汇率观察</h2>
      <small>{m.day} · 每美元可兑换的本币数量</small>
      <div className="switches">
        {[1, 7, 30, 90].map((x) => (
          <button key={x} aria-pressed={x === gap} onClick={() => set(x)}>
            {x}天
          </button>
        ))}
      </div>
      <label>
        查看货币{" "}
        <select value={currency} onChange={(e) => select(e.target.value)}>
          {Object.keys(curr).map((k) => (
            <option key={k} value={k}>
              {m.names[k]}
            </option>
          ))}
        </select>
      </label>
      {prev ? (
        <>
          <p>
            {compare} 至 {m.day}，每美元可兑换的{m.names[currency]}从{" "}
            {prev[currency].toFixed(4)} 变为 {curr[currency].toFixed(4)}，
            {value(currency) >= 0 ? "增加" : "减少"}{" "}
            {Math.abs(value(currency)).toFixed(3)}%。
          </p>
          <details open>
            <summary>解读 · 根据两个日期计算</summary>
            <p>
              一笔 1,000 美元的固定货款，以{m.names[currency]}
              结算，按参考价折算比期初{value(currency) >= 0 ? "多付" : "少付"}{" "}
              {Math.abs((curr[currency] - prev[currency]) * 1000).toFixed(2)}
              。收取美元的一方则会{value(currency) >= 0 ? "多收到" : "少收到"}
              同等金额。实际成本还取决于结算日期、汇差和手续费。
            </p>
            <small>
              只有两个观测值，不能据此判断期间波动、变动原因或未来方向。
            </small>
          </details>
        </>
      ) : (
        <p>该日缺少可比数据。</p>
      )}
      <details>
        <summary>比较全部货币</summary>
        {Object.keys(curr).map((k) => (
          <button className="line" key={k} onClick={() => select(k)}>
            {m.names[k]} · {curr[k].toFixed(4)}
            <span>{prev ? value(k).toFixed(2) + "%" : "—"}</span>
          </button>
        ))}
      </details>
      <a href={m.url} target="_blank" rel="noreferrer">
        公开汇率数据 ↗
      </a>
      {prev && (
        <a
          href={m.url.replace(m.day, compare)}
          target="_blank"
          rel="noreferrer"
        >
          　对照日 ↗
        </a>
      )}
      <small>第三方数据，非央行定盘价，不计为新闻。</small>
    </section>
  );
}
export function readingNote(a: Article) {
  if (a.url.endsWith("/weekly/releases/tag/issue-424"))
    return [
      [
        "作者观点",
        "作者观察到，工具生成速度加快后，单靠收集链接更难为读者节省时间。他希望周刊增加自己的使用经验与判断。",
      ],
      [
        "不同解释",
        "工具数量增长也可能提高筛选价值。关键在于读者需要的是完整目录，还是经过测试的少量选择。单个作者的体验无法证明所有目录都失去价值。",
      ],
      [
        "值得验证",
        "对内容团队而言，可以比较纯链接列表与带测试过程的短评，观察读者能否更快找到合适的工具，而非只看点击量。",
      ],
    ];
  if (a.url.endsWith("/weekly/releases/tag/issue-422"))
    return [
      [
        "核心内容",
        "周刊转述一名人工智能公司员工的访谈，讨论技术进展、就业变化与安全管理。",
      ],
      [
        "证据边界",
        "受访者对时间表和就业的判断属于个人预测。二次转述不能当作公司承诺，也不能用来判断某种职业必然消失。",
      ],
      [
        "后续观察",
        "可比较岗位招聘、任务构成与实际部署成本的变化。只看模型测试成绩，无法判断企业何时改变招聘计划。",
      ],
    ];
  if (a.url.endsWith("/weekly/releases/tag/issue-425"))
    return [
      [
        "阅读提示",
        "这是一篇观点文章，讨论机器辅助证明与数学研究。原文转述的解题数量和重大结论尚未独立核验。",
      ],
      [
        "如何判断",
        "应区分模型提出候选证明、研究者逐步核验和形成学术共识。不能用网页上的进度数推断整个学科的发展。",
      ],
    ];
  return null;
}
export function LiveBlind({
  user,
  go,
  save,
  choice,
  pick,
  mode,
  items,
}: Props & { items: Article[] }) {
  const today = day(),
    week = monday(today),
    report = mode === "report";
  const periods = ["本周", "近30天", "近90天"];
  const log = user.journal;
  const weeks = Array.from(
    new Set([week, ...Object.keys(log).map((x) => monday(+x))]),
  ).sort((a, b) => b - a);
  const start = report
    ? weeks.includes(+choice)
      ? +choice
      : week
    : choice === "近30天"
      ? today - 29
      : choice === "近90天"
        ? today - 89
        : week;
  const end = report ? Math.min(start + 7, today + 1) : today + 1;
  const reads = (a: number, b: number) =>
    [
      ...new Set(
        Object.entries(log)
          .filter(([n]) => +n >= a && +n < b)
          .flatMap(([, ids]) => ids),
      ),
    ]
      .map((k) => user.library[k])
      .filter(Boolean);
  const read = reads(start, end),
    len = start === week || report ? 7 : end - start,
    prior = reads(start - len, start);
  const count = (items: Article[], k: "source" | "category" | "region") =>
    new Set(items.map((x) => x[k])).size;
  const ordered = items
    .filter((x) => !user.visits[x.id])
    .sort(
      (a, b) =>
        read.filter((r) => r.source === a.source).length -
        read.filter((r) => r.source === b.source).length,
    );
  const plan = user.checklist[today] || {
    ids: items
      .slice()
      .sort(
        (a, b) =>
          reads(today - 90, today).filter((r) => r.source === a.source).length -
          reads(today - 90, today).filter((r) => r.source === b.source).length,
      )
      .filter((x) => !user.visits[x.id] || day(user.visits[x.id]) === today)
      .slice(0, 3)
      .map((x) => x.id),
    done: [] as string[],
  };
  const row = (x: Article) => (
    <button
      key={x.id}
      className="readlink"
      onClick={() => go("article/" + x.id)}
    >
      <span>
        {x.title}
        <small>
          {x.source} · {x.category}
        </small>
      </span>
      <ChevronRight />
    </button>
  );
  return (
    <div className="coverage">
      <p>看见你尚未看见的世界。</p>
      {!user.record && (
        <button className="back" onClick={() => go("menu/3")}>
          记录暂停 · 设置 ›
        </button>
      )}
      <section className="box gauge">
        {report ? (
          <select
            aria-label="历史周报"
            value={start}
            onChange={(e) => pick(e.target.value)}
          >
            {weeks.map((x) => (
              <option key={x} value={x}>
                {stamp(x)} 起
              </option>
            ))}
          </select>
        ) : (
          <div className="periods">
            {periods.map((v) => (
              <button
                key={v}
                onClick={() => pick(v)}
                aria-pressed={
                  choice === v || (!periods.includes(choice) && v === "本周")
                }
              >
                {v}
              </button>
            ))}
          </div>
        )}
        <h2 className="mt-4">真实阅读记录</h2>
        <p>
          {stamp(start)} 至 {stamp(end - 1)} · 打开 {read.length} 篇，上一周期{" "}
          {prior.length} 篇。
        </p>
        <small>
          仅统计本机打开的不同文章。来源覆盖有限，暂不推算全球盲区得分。
        </small>
        {(["region", "category", "source"] as const).map((k, i) => (
          <details key={k}>
            <summary>
              {["来源地区", "领域", "信息来源"][i]} · {count(read, k)} 类
            </summary>
            {Array.from(new Set(read.map((x) => x[k]))).map((v) => (
              <div key={v} className="bar">
                {v}
                <progress
                  max={read.length}
                  value={read.filter((x) => x[k] === v).length}
                />
                {read.filter((x) => x[k] === v).length}
              </div>
            ))}
          </details>
        ))}
        <small>媒体立场与长期趋势证据不足，未评分。</small>
      </section>
      <section className="box">
        <h2>{report ? "下周可补充阅读" : "你可能错过的重要事件"}</h2>
        <small>优先展示当前记录中较少打开的来源。</small>
        {ordered.slice(0, 3).map(row)}
        {!ordered.length && <p>暂无未读候选。</p>}
      </section>
      {!report && (
        <>
          <section className="box">
            <h2>
              今日认知补充计划{" "}
              <small>
                {plan.done.length}/{plan.ids.length}
              </small>
            </h2>
            {plan.ids.map((id) => {
              const x = items.find((a) => a.id === id) || user.library[id];
              if (!x) return null;
              const on = plan.done.includes(id);
              return (
                <div className="task" key={id}>
                  <button
                    aria-label={"完成" + x.title}
                    aria-pressed={on}
                    onClick={() =>
                      save({
                        checklist: {
                          ...user.checklist,
                          [today]: {
                            ...plan,
                            done: on
                              ? plan.done.filter((a) => a !== id)
                              : [...plan.done, id],
                          },
                        },
                      })
                    }
                  >
                    {on && <Check />}
                  </button>
                  {row(x)}
                </div>
              );
            })}
          </section>
          <button className="box line" onClick={() => go("report")}>
            每周认知报告 · 查看历史
            <ChevronRight />
          </button>
        </>
      )}
    </div>
  );
}
