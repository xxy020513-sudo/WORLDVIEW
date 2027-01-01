import { useEffect, useState } from "react";
import {
  ScanEye,
  Check,
  ChevronRight,
  Compass,
  BookOpen,
  CalendarDays,
  ChartPie,
} from "lucide-react";
import { entries, rank, sample } from "./focus";
import {
  day,
  monday,
  stamp,
  Tracking,
  names,
  analyze,
  suggest,
  during,
} from "./coverage";
type Props = {
  user: Tracking & { record: boolean; read: number[] };
  go: (s: string) => void;
  save: (plans: Tracking["plans"]) => void;
  choice: string;
  pick: (v: string) => void;
  report: boolean;
};
export function Blind({ user, go, save, choice, pick, report }: Props) {
  const [today, setToday] = useState(day());
  useEffect(() => {
    const t = setInterval(() => setToday(day()), 30000);
    return () => clearInterval(t);
  }, []);
  const week = monday(today),
    periods = ["本周", "近30天", "近90天"];
  const weeks = Array.from(
    new Set([week, ...Object.keys(user.opened).map((n) => monday(+n))]),
  ).sort((a, b) => b - a);
  const start = report
    ? weeks.includes(+choice)
      ? +choice
      : week
    : choice === periods[1]
      ? today - 29
      : choice === periods[2]
        ? today - 89
        : week;
  const end = report ? Math.min(today + 1, start + 7) : today + 1;
  const length = report || start === week ? 7 : end - start;
  const { ids, axes, score } = analyze(user, start, end);
  const prior = analyze(user, start - length, start);
  const delta =
    score !== null && prior.score !== null ? score - prior.score : null;
  const plan = user.plans[today] || {
    ids: suggest(user, today + 1, today),
    done: [],
  };
  useEffect(() => {
    if (!report && !user.plans[today]) save({ ...user.plans, [today]: plan });
  }, [today, report]);
  const seen = new Set([...user.read, ...during(user.opened, 0, today + 1)]);
  const missed = rank(sample, false)
    .filter((x) => !seen.has(x.id) && x.score >= 75)
    .slice(0, 3);
  const story = (i: number, why = false) => (
    <button
      className="readlink"
      onClick={() => go((i < 10 ? "news/" : "focusnews/") + i)}
    >
      <span>
        {entries[i].short}
        {why && <small>{entries[i].impact}</small>}
      </span>
      <ChevronRight />
    </button>
  );
  const gaps = axes.map((x) => x.missing[0]).filter(Boolean);
  return (
    <div className="coverage">
      {!report && <p className="tagline">看见你尚未看见的世界。</p>}
      {!user.record && (
        <button className="back" onClick={() => go("menu/3")}>
          阅读记录已暂停 · 前往设置 ›
        </button>
      )}
      <section className="box gauge">
        {report ? (
          <label>
            查看历史报告
            <select value={start} onChange={(e) => pick(e.target.value)}>
              {weeks.map((w) => (
                <option key={w} value={w}>
                  {w === week ? "本周" : stamp(w) + " 起"}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <div className="periods">
            {periods.map((p, i) => (
              <button
                key={p}
                aria-pressed={
                  choice === p || (i === 0 && !periods.includes(choice))
                }
                onClick={() => pick(p)}
              >
                {p}
              </button>
            ))}
          </div>
        )}
        <div className="measure">
          <div
            className="donut"
            style={{
              background:
                "conic-gradient(#1765ff " + (score || 0) + "%,#e2ecff 0)",
            }}
          >
            <div>
              {score === null ? <ScanEye /> : score + "%"}
              <small>信息覆盖度</small>
            </div>
          </div>
          <div>
            <strong>
              {score === null
                ? "正在建立你的信息画像"
                : delta === null
                  ? "暂无可比周期"
                  : delta === 0
                    ? "与上一周期持平"
                    : (delta > 0 ? "较上期增加 " : "较上期减少 ") +
                      Math.abs(delta) +
                      " 个百分点"}
            </strong>
            <p>
              {stamp(start).slice(5)} 至 {stamp(end - 1).slice(5)} · 打开{" "}
              {ids.length} 篇
            </p>
            <small>
              {score === null
                ? "至少打开 3 篇不同新闻后再统计。"
                : "上一周期打开 " +
                  prior.ids.length +
                  " 篇" +
                  (prior.score === null
                    ? "，记录不足。"
                    : "，覆盖度 " + prior.score + "%。")}
            </small>
          </div>
        </div>
        <details>
          <summary>评分依据与数据范围</summary>
          <p>
            覆盖度不等于认知能力。只统计本机打开的全球新闻详情，同篇去重，不代表读完。五项各占
            20%，按触及的标签数除以该项标签总数计算。前四项来自 30
            条演示新闻，观点按报道中涉及的利益方分类。来源只计算点击过的背景机构链接，不能证明已阅读原文。
          </p>
          <p>
            按北京时间划分，本周从周一开始，对比上一完整周。其余周期对比此前相同天数。旧版仅保留最近一次可确认的打开日期。
          </p>
        </details>
      </section>
      <p className="scope">本机实际打开记录 · 新闻及分类均为演示</p>
      {report && (
        <section className="box">
          <h2>
            <ChartPie />
            本周阅读结构
          </h2>
          {[1, 0].map((i) => (
            <p key={i}>
              {i ? "领域" : "地区"} ·{" "}
              {axes[i].covered
                .map(([k, n]) => k + " " + n + " 篇")
                .join("、") || "暂无记录"}
            </p>
          ))}
          <p>
            {score === null
              ? "样本不足，暂不判断盲区。"
              : gaps.length
                ? "本期未涉及的标签包括" + gaps.join("、") + "。"
                : "本期已覆盖全部示例标签。"}
          </p>
          <small>仅列出有记录的历史周，报告按本机记录生成。</small>
        </section>
      )}
      <section className="box">
        <h2>
          <ScanEye />
          五维盲区分析
        </h2>
        {axes.map((x, i) => (
          <details className="axis" key={i}>
            <summary>
              <span>{names[i]}</span>
              <span className="meter">
                <i
                  style={{ width: score === null ? "0%" : x.ratio * 100 + "%" }}
                />
              </span>
              <small>
                {score === null ? "待建档" : Math.round(x.ratio * 100) + "%"}
              </small>
              <ChevronRight />
            </summary>
            <p>
              {x.covered.length
                ? "已有记录：" +
                  x.covered.map(([k, n]) => k + "（" + n + "）").join("、")
                : "暂无相关记录。"}
            </p>
            {score !== null && x.missing.length > 0 && (
              <p>可进一步了解：{x.missing.slice(0, 3).join("、")}</p>
            )}
          </details>
        ))}
      </section>
      {report ? (
        <section className="box">
          <h2>
            <BookOpen />
            下一周补充建议
          </h2>
          {suggest(user, end, start).map((i) => (
            <div key={i}>{story(i, true)}</div>
          ))}
        </section>
      ) : (
        <>
          <section className="box">
            <h2>
              <Compass />
              你可能错过的重要事件
            </h2>
            <small>从影响力榜选取本机没有打开记录的演示事件。</small>
            {missed.map(({ id }) => (
              <div key={id}>{story(id, true)}</div>
            ))}
            {!missed.length && <p>重要事件均已有打开记录。</p>}
          </section>
          <section className="box">
            <h2>
              <BookOpen />
              今日认知补充计划 <small>{plan.done.length} / 3</small>
            </h2>
            <div className="meter">
              <i style={{ width: (plan.done.length / 3) * 100 + "%" }} />
            </div>
            <small>按兴趣选读，点圆圈标记或取消完成。</small>
            {plan.ids.map((i) => (
              <div key={i} className="task">
                <button
                  aria-label={"完成" + entries[i].short}
                  aria-pressed={plan.done.includes(i)}
                  onClick={() =>
                    save({
                      ...user.plans,
                      [today]: {
                        ...plan,
                        done: plan.done.includes(i)
                          ? plan.done.filter((x) => x !== i)
                          : [...plan.done, i],
                      },
                    })
                  }
                >
                  {plan.done.includes(i) && <Check />}
                </button>
                {story(i)}
              </div>
            ))}
          </section>
          <button className="box line" onClick={() => go("report")}>
            <CalendarDays />
            每周认知报告 · 查看历史
            <ChevronRight />
          </button>
          <button className="box line" onClick={() => go("views")}>
            <Compass />
            对比不同报道角度
            <ChevronRight />
          </button>
        </>
      )}
    </div>
  );
}
