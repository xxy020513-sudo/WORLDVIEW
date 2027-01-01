import {
  Radar,
  Lightbulb,
  Layers,
  Archive,
  ChevronRight,
  ScanEye,
  GitBranch,
} from "lucide-react";
import { stories } from "./data";
import { demo, presets } from "./industry";
import {
  trends,
  markets,
  comparisons,
  futures,
  editions,
  judgments,
} from "./insights";
export const labels: Record<string, string> = {
  radar: "全球趋势雷达",
  trend: "趋势详情",
  market: "AI 商业机会雷达",
  idea: "机会验证",
  views: "世界多元视角",
  blind: "我的信息盲区",
  forecast: "AI 未来推演",
  archive: "世界认知档案",
  track: "事件追踪",
  scenarios: "重大事件推演",
};
type Go = (path: string) => void;
export function Hub({ go }: { go: Go }) {
  return (
    <div className="hub">
      {(
        [
          ["radar", Radar],
          ["market", Lightbulb],
          ["views", Layers],
          ["scenarios", GitBranch],
          ["archive", Archive],
          ["blind", ScanEye],
        ] as const
      ).map(([k, Icon]) => (
        <button key={k} onClick={() => go(k)}>
          <Icon />
          {labels[k]}
        </button>
      ))}
    </div>
  );
}
export const cognitive = {
  tracked: [] as number[],
  dates: {} as Record<number, number>,
};
type Props = {
  page: string;
  path: string;
  go: Go;
  choice: string;
  pick: (v: string) => void;
  industries: string[];
  change: (i: number) => void;
  user: typeof cognitive & { read: number[]; record: boolean };
};
function chart(data: number[], days: string) {
  const values = data.slice(days === "7天" ? -5 : days === "30天" ? -9 : 0);
  const points = values.map((v, i) => [
    (i * 140) / (values.length - 1),
    48 - v * 0.46,
  ]);
  return (
    <svg
      className="spark"
      viewBox="0 0 144 50"
      aria-label={days + "示意指数 " + values.join("、")}
    >
      <polygon points={"0,50 " + points.join(" ") + " 140,50"} fill="#e6f2ff" />
      <polyline
        points={points.join(" ")}
        stroke="#1671ff"
        strokeWidth="2.4"
        fill="none"
      />
      <circle cx="140" cy={points.at(-1)![1]} r="3" fill="#176aff" />
    </svg>
  );
}
export function Lab({
  page,
  path,
  go,
  choice,
  pick,
  industries,
  user,
  change,
}: Props) {
  const [, key, period] = path.split("/"),
    id = Number(key),
    s = stories[id];
  const tabs = (options: string[], value: string) => (
    <div className="switches">
      {options.map((x) => (
        <button key={x} aria-pressed={x === value} onClick={() => pick(x)}>
          {x}
        </button>
      ))}
    </div>
  );
  const row = (title: string, to: string) => (
    <button className="line" key={to} onClick={() => go(to)}>
      {title}
      <ChevronRight />
    </button>
  );
  const link = (i: number) => row(stories[i].title, "news/" + i);
  const fields = (items: Record<string, string>) =>
    Object.entries(items).map(([k, v]) => (
      <section key={k}>
        <h2>{k}</h2>
        <p>{v}</p>
      </section>
    ));
  const index = (opts: string[]) => Math.max(0, opts.indexOf(choice));
  function content() {
    if (page === "radar" || page === "trend") {
      const days = period || (choice === "全部" ? "7天" : choice);
      if (page === "trend") {
        const [area, title, event, stage, yes, no, next, values] = trends[id];
        return (
          <>
            <small>
              {area} · {days}模拟指数 · {stage}
            </small>
            <h2>{title}</h2>
            {chart(values, days)}
            <small>
              期初 {values.at(days === "7天" ? -5 : days === "30天" ? -9 : 0)} →
              期末 {values.at(-1)} · 示意分值
            </small>
            {fields({
              "支持证据（演示）": yes,
              反向证据与限制: no,
              未来观察指标: next,
            })}
            <h2>相关事件</h2>
            {link(event)}
          </>
        );
      }
      return (
        <>
          {tabs(["7天", "30天", "90天"], days)}
          <small>截至 6 月 12 日 · 模拟趋势强度，范围 0 至 100</small>
          {trends.map(([area, title, , stage, , , , v], i) => (
            <button
              className="trendRow"
              key={area}
              onClick={() => go("trend/" + i + "/" + days)}
            >
              <div>
                <small>
                  {area} · {stage} · {v.at(-1)}
                </small>
                <strong>{title}</strong>
              </div>
              {chart(v, days)}
            </button>
          ))}
        </>
      );
    }
    if (page === "market" || page === "idea") {
      const names = Array.from(new Set([...presets, ...industries]));
      const filters = ["全部机会", "我的行业", ...industries];
      const n = index(filters);
      if (page === "idea") {
        const name = decodeURIComponent(key),
          data = demo(name);
        const [title, market, logic, barrier] = markets[
          presets.indexOf(name)
        ] || [
          name + "小批量试用服务",
          "待访谈确认的本地企业",
          "以小额试用费验证客户是否愿意付费。",
          "交付能力与验收标准",
        ];
        return (
          <>
            <small>{name} · 未验证的模拟假设</small>
            <h2>{title}</h2>
            {fields({
              发现依据: data.summary,
              适用市场: market,
              商业逻辑: logic,
              进入门槛: barrier,
              风险: data.risk,
              验证建议: data.weekly.行动建议,
            })}
          </>
        );
      }
      return (
        <>
          {tabs(filters, filters[n])}
          <p>以下为模拟商业假设，市场需求与收益均未经验证。</p>
          {names
            .filter(
              (x) =>
                !n || (n === 1 ? industries.includes(x) : x === filters[n]),
            )
            .map((x) => {
              const m = markets[presets.indexOf(x)];
              return (
                <button
                  key={x}
                  className="report"
                  onClick={() => go("idea/" + encodeURIComponent(x))}
                >
                  <span>
                    {x} · {m?.[4] || "自定义示例"}
                  </span>
                  <strong>{m?.[0] || x + "小批量试用服务"}</strong>
                  <ChevronRight />
                </button>
              );
            })}
          {row("管理关注行业", "preferences")}
        </>
      );
    }
    if (page === "views") {
      const opts = ["气候谈判", "弹性工作", "全球航运"],
        [event, a, b, c, d, q] = comparisons[index(opts)];
      return (
        <>
          {tabs(opts, opts[index(opts)])}
          <small>模拟编辑部的选题角度，仅代表该示例，不代表国家立场。</small>
          {fields({
            "共同事实（演示）": stories[event].summary,
            [a]: b,
            [c]: d,
            争议焦点: q,
            原文来源: "两篇报道均为虚构示例，无真实原文。",
          })}
          {link(event)}
          {row("继续阅读多元视角专题", "topic/2")}
        </>
      );
    }
    if (page === "scenarios")
      return (
        <>
          <small>人工编写的情景示例，尚未接入模型。</small>
          {stories.slice(0, 5).map((x) => row(x.title, "forecast/" + x.id))}
        </>
      );
    if (page === "forecast") {
      const opts = ["乐观", "中性", "风险"],
        j = index(opts),
        f = futures[id];
      const [assume, short, mid, long] =
        j === 1
          ? [
              [
                "各方仅就试点达成一致",
                "先公布小额项目清单",
                "部分地区获得首批拨款",
                "不同地区的防灾投资进度仍有差异",
              ],
              [
                "订单在补库结束后趋稳",
                "旺季班次暂时保留",
                "港口按实际需求调整运力",
                "新增投资集中于既有航线",
              ],
              [
                "部分负载达到节能目标",
                "客户先开展小规模测试",
                "新旧芯片并行使用",
                "总体用电量仍取决于算力需求",
              ],
              [
                "并网能力逐步改善",
                "部分项目分批获批",
                "输电改造与新增风机同时施工",
                "地区间电价差异缓慢缩小",
              ],
              [
                "单位可自行安排试点",
                "少数岗位调整排班",
                "服务岗位仍采用轮班制",
                "不同职业的工时差异可能扩大",
              ],
            ][id]
          : f.slice(j === 0 ? 0 : 4);
      return (
        <>
          <small>人工编写的模拟推演 · 不代表确定结果</small>
          {fields({ "事实层（演示事件）": s.summary, 分析层: s.background })}
          <h2>预测层 · 条件情景</h2>
          {tabs(opts, opts[j])}
          {fields({
            关键假设: assume,
            "短期 · 三个月内": short,
            "中期 · 三个月至一年": mid,
            "长期 · 一年以上": long,
          })}
          {link(id)}
        </>
      );
    }
    if (page === "archive") {
      const dates = editions.map((x) => x[0]),
        k = index(dates);
      return (
        <>
          <label>
            历史全球简报
            <select value={dates[k]} onChange={(e) => pick(e.target.value)}>
              {dates.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          {editions[k].slice(1).map((x) => link(Number(x)))}
          <h2>长期追踪 · {user.tracked.length}</h2>
          {user.tracked.length === 0 && (
            <p>打开新闻详情，点击「追踪事件」加入档案。</p>
          )}
          {user.tracked.map((i) => row(stories[i].title, "track/" + i))}
          <h2>历史趋势判断</h2>
          <small>按所选日期回看 · 复盘与修正尚未启用</small>
          {judgments
            .filter((j) => j.date <= dates[k])
            .map((j) => (
              <div className="moment" key={j.date}>
                <small>
                  {j.date} · {j.subject}
                </small>
                <p>{j.assessment}</p>
              </div>
            ))}
          {row("查看全球趋势雷达", "radar")}
        </>
      );
    }
    if (page === "track")
      return (
        <>
          <h2>{s.title}</h2>
          <small>演示档案 · 仅在本机追踪，无自动更新</small>
          {[s.background, s.summary, s.impact].map((v, i) => (
            <div className="moment" key={i}>
              <small>{["事件背景", "事件进展", "后续观察"][i]}</small>
              <p>{v}</p>
            </div>
          ))}
          {link(id)}
          <button className="pill" onClick={() => change(id)}>
            {user.tracked.includes(id) ? "取消追踪" : "追踪事件"}
          </button>
        </>
      );
  }
  return <article className="box notes lab">{content()}</article>;
}
