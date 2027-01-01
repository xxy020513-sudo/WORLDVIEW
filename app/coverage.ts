import { entries, rank, sample } from "./focus";
import { stories } from "./data";
export const day = (ms = Date.now()) => Math.floor((ms + 28800000) / 86400000);
export const monday = (n: number) => n - ((n + 3) % 7);
export const stamp = (n: number) =>
  new Date(n * 86400000).toISOString().slice(0, 10);
export type Log = Record<number, number[]>;
export const tracking = {
  opened: {} as Log,
  links: {} as Log,
  plans: {} as Record<number, { ids: number[]; done: number[] }>,
};
export type Tracking = typeof tracking;
export function mark(log: Log, id: number, date = day()): Log {
  return { ...log, [date]: Array.from(new Set([...(log[date] || []), id])) };
}
export function migrate(dates: Record<number, number>) {
  return Object.entries(dates).reduce<Log>(
    (log, [id, ms]) =>
      Number.isFinite(ms) && entries[+id] ? mark(log, +id, day(ms)) : log,
    {},
  );
}
const regions =
  "欧洲 亚洲 北美 欧洲 亚洲 南美 北美 亚洲 亚洲 亚洲 亚洲 欧洲 非洲 亚洲 北美 南美 大洋洲 欧洲 亚洲 欧洲 非洲 欧洲 亚洲 欧洲 非洲 亚洲 北美 欧洲 南美 跨区域".split(
    " ",
  );
const perspectives =
  "公共政策 企业 技术 能源企业 劳动者 社区 家庭 乘客 公共安全 社区 居民 农户 企业 劳动者 公共安全 企业 社区 农户 农户 乘客 消费者 居民 社区 家庭 能源企业 劳动者 企业 劳动者 农户 公共安全".split(
    " ",
  );
const themes =
  "气候适应 供应链 数字化 能源转型 人口与就业 生态修复 金融周期 交通变革 气候适应 城市生活 城市生活 供应链 能源转型 人口与就业 气候适应 供应链 生态修复 气候适应 供应链 交通变革 数字化 交通变革 能源转型 能源转型 能源转型 数字化 供应链 人口与就业 生态修复 国际协作".split(
    " ",
  );
const dimensions = [
  regions,
  entries.map((x) => x.category),
  perspectives,
  themes,
  stories.map((s) => s.source),
];
export const names = [
  "地域盲区",
  "行业与领域盲区",
  "媒体观点盲区",
  "长期趋势盲区",
  "信息来源盲区",
];
export function during(log: Log, start: number, end: number) {
  return Array.from(
    new Set(
      Object.entries(log)
        .filter(([n]) => +n >= start && +n < end)
        .flatMap(([, ids]) => ids),
    ),
  );
}
export function analyze(data: Tracking, start: number, end: number) {
  const ids = during(data.opened, start, end);
  const axes = dimensions.map((labels, i) => {
    const counts = new Map<string, number>();
    for (const id of i === 4 ? during(data.links, start, end) : ids) {
      const k = labels[id];
      if (k) counts.set(k, (counts.get(k) || 0) + 1);
    }
    const all = Array.from(new Set(labels));
    return {
      covered: Array.from(counts),
      missing: all.filter((k) => !counts.has(k)),
      ratio: counts.size / all.length,
      counts,
    };
  });
  return {
    ids,
    axes,
    score:
      ids.length < 3
        ? null
        : Math.round(axes.reduce((a, x) => a + x.ratio * 20, 0)),
  };
}
export function suggest(data: Tracking, end: number, seed = 0) {
  const { axes } = analyze(data, end - 90, end);
  const seen = during(data.opened, 0, end);
  const options = rank(sample, false).map(({ id, score }) => ({
    id,
    value:
      score / 100 +
      ((id * 13 + seed * 7) % 31) / 35 -
      (seen.includes(id) ? 50 : 0) -
      axes
        .slice(0, 4)
        .reduce((a, x, i) => a + (x.counts.get(dimensions[i][id]) || 0), 0),
  }));
  const picks: number[] = [];
  for (let n = 0; n < 3; n++) {
    const best = options.sort((a, b) => b.value - a.value).shift()!;
    picks.push(best.id);
    for (const x of options)
      for (const labels of dimensions.slice(0, 3))
        if (labels[x.id] === labels[best.id]) x.value -= 2;
  }
  return picks;
}
export interface ReadingServices {
  store(day: number, opened: number[], sources: number[]): Promise<void>;
  analyzeWithAI(summary: ReturnType<typeof analyze>): Promise<string>;
  weeklyReport(start: number): Promise<string>;
  schedule(zone: "Asia/Shanghai", hour: number): Promise<void>;
}
