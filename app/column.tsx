import { useState } from "react";
import {
  BriefcaseBusiness,
  ChevronRight,
  Settings2,
  Plus,
  Check,
  X,
} from "lucide-react";
import { demo, issue, presets, Preferences } from "./industry";
type Props = {
  prefs: Preferences;
  save: (p: Preferences) => void;
  go: (path: string) => void;
  page: string;
};
export function Column({ prefs, save, go, page }: Props) {
  const [text, setText] = useState(""),
    [message, setMessage] = useState("");
  const { names, selected } = prefs;
  const name = names.includes(selected) ? selected : names[0] || presets[0];
  const item = demo(name);
  function toggle(n: string) {
    const add = !names.includes(n);
    const next = add ? [...names, n] : names.filter((x) => x !== n);
    save({
      ...prefs,
      names: next,
      selected: add ? n : next.includes(selected) ? selected : next[0] || "",
      seen: "",
    });
    setMessage(add ? "已添加「" + n + "」" : "已移除「" + n + "」");
  }
  const edit = () => go("preferences");
  if (page === "preferences")
    return (
      <div className="industry">
        <section className="box notes">
          <h2>
            关注行业 <small>可多选 · 已选 {names.length} 项</small>
          </h2>
          <div className="chips">
            {Array.from(new Set([...presets, ...names])).map((n) => (
              <button
                key={n}
                aria-pressed={names.includes(n)}
                onClick={() => toggle(n)}
              >
                {names.includes(n) ? (
                  presets.includes(n) ? (
                    <Check />
                  ) : (
                    <X />
                  )
                ) : (
                  <Plus />
                )}
                {n}
              </button>
            ))}
          </div>
          <form
            className="add"
            onSubmit={(e) => {
              e.preventDefault();
              const n = text.trim();
              if (
                !n ||
                names.some((x) => x.toLowerCase() === n.toLowerCase())
              ) {
                setMessage(n ? "已关注该行业" : "请输入行业名称");
                return;
              }
              toggle(n);
              setText("");
            }}
          >
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={20}
              aria-label="自定义行业"
              placeholder="自定义行业名称"
            />
            <button className="pill chosen">添加</button>
          </form>
          <small role="status">
            {message || "再次点击已选行业即可移除，选择自动保存。"}
          </small>
        </section>
        <section className="box notes">
          <h2>简报更新偏好</h2>
          {(["frequency", "day", "time"] as const).map((key, i) =>
            key === "day" && prefs.frequency === "每日" ? null : (
              <label key={key}>
                {["更新频率", "周报日期", "更新时间（北京时间）"][i]}
                {key === "time" ? (
                  <input
                    type="time"
                    value={prefs.time}
                    onChange={(e) => {
                      if (e.target.value)
                        save({ ...prefs, time: e.target.value });
                    }}
                  />
                ) : (
                  <select
                    value={prefs[key]}
                    onChange={(e) => save({ ...prefs, [key]: e.target.value })}
                  >
                    {(i === 0
                      ? ["每日", "每周", "每日和每周"]
                      : ["周一", "周二", "周三", "周四", "周五", "周六", "周日"]
                    ).map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                )}
              </label>
            ),
          )}
          <small>偏好自动保存在本机。定时更新与消息推送尚未启用。</small>
        </section>
        <button className="pill chosen" onClick={() => go("column")}>
          查看行业专栏 <ChevronRight />
        </button>
      </div>
    );
  const weekly = page === "weekly";
  if (weekly || page === "sector")
    return (
      <article className="box notes industry">
        <small>
          {name} · {weekly ? "6月6日至12日" : "每日行业简报"}
        </small>
        <h1>{weekly ? name + "一周观察" : item.title}</h1>
        <small>
          来源：{item.source}
          <br />
          发布时间：{item.published}（北京时间）
        </small>
        {Object.entries(
          weekly
            ? item.weekly
            : {
                事件摘要: item.summary,
                行业影响: item.impact,
                潜在商业机会: item.opportunity,
                风险分析: item.risk,
              },
        ).map(([k, v]) => (
          <section key={k}>
            <h2>{k}</h2>
            <p>{v}</p>
          </section>
        ))}
        <button
          className="pill"
          onClick={() => go(weekly ? "sector" : "weekly")}
        >
          {weekly ? "查看每日简报" : "查看每周深度报告"}
          <ChevronRight />
        </button>
      </article>
    );
  return (
    <section className="industry box notes">
      <div className="line">
        <h2>
          <BriefcaseBusiness />
          行业专栏
        </h2>
        <button className="pill" onClick={edit}>
          <Settings2 />
          管理行业
        </button>
      </div>
      {names.length ? (
        <div className="chips">
          {names.map((n) => (
            <button
              key={n}
              aria-pressed={name === n}
              onClick={() => save({ ...prefs, selected: n })}
            >
              {n}
            </button>
          ))}
        </div>
      ) : (
        <p>暂未关注行业，以下为人工智能示例。</p>
      )}
      <small>
        {issue} · 演示数据
        {!presets.includes(name) ? " · 自定义行业通用示例" : ""}
      </small>
      <button className="report" onClick={() => go("sector")}>
        <span>每日行业简报 · {name}</span>
        <strong>{item.title}</strong>
        <ChevronRight />
      </button>
      <button className="report" onClick={() => go("weekly")}>
        <span>每周行业深度报告</span>
        <strong>{name}一周观察与行动建议</strong>
        <ChevronRight />
      </button>
    </section>
  );
}
