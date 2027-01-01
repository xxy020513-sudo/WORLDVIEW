import { ChartNoAxesColumnIncreasing, ChevronRight } from "lucide-react";
import { stories } from "./data";
const short = [
  "日内瓦重启气候谈判",
  "亚洲港口货运量攀升",
  "新型智能芯片降低能耗",
  "德国加快风电建设",
  "日本试行每周工作四天",
  "亚马孙雨林启动修复",
  "美联储维持利率不变",
  "日本测试节能列车",
  "中国发射气象卫星",
  "上海试点共享办公",
];
const angles = [
  "沿海居民关心防洪拨款，农业社区更看重抗旱资源。",
  "港口运营方关注吞吐量，进口商担心补货后需求回落。",
  "芯片厂商强调单位能耗，电网运营方更关注算力扩张后的总用电。",
  "风电开发商希望加速审批，电网企业担心线路建设跟不上。",
  "照护者看重额外休息日，服务企业关注高峰期排班。",
  "保护组织强调栖息地连通，社区关心土地使用权和就业。",
  "储户看重利息收入，购房家庭更关心还贷压力。",
  "运营方关注用电成本，乘客关心节省的成本能否反映在票价上。",
  "预报员看重观测频率，渔民还需要在海上及时收到预警。",
  "居民希望节省通勤时间，社区管理方也要考虑公共空间的其他用途。",
];
const extra = [
  [
    "印度扩建城市供水网",
    "社会",
    "城区人口增长，老管道漏损严重。",
    "分区修缮有望提高供水稳定性。",
    "住户盼稳定水压，小商户担心施工影响客流。",
  ],
  [
    "法国试点校餐本地采购",
    "社会",
    "学校希望缩短食材运输距离。",
    "长期订单可能稳定农户收入。",
    "农户需要采购承诺，学校担心季节性涨价。",
  ],
  [
    "南非新增储能电站",
    "产业",
    "晚间高峰供电不足。",
    "储能可缓解限电，但需持续维护。",
    "工厂看重供电可靠性，居民关注成本分摊。",
  ],
  [
    "韩国扩大芯片人才培训",
    "科技",
    "先进封装岗位出现技能缺口。",
    "课程与工厂合作可能缩短上岗周期。",
    "企业需要实操能力，学生看重技能能否跨行业使用。",
  ],
  [
    "加拿大调整林火预警",
    "环境",
    "林火季道路疏散压力增大。",
    "分区通知可改善跨城救援协作。",
    "消防人员主张提早撤离，偏远社区关注通信覆盖。",
  ],
  [
    "巴西更新农产品铁路",
    "经济",
    "内陆产区依赖长途卡车运输。",
    "铁路扩容可能降低粮食出口成本。",
    "出口商看好运力，沿线村镇关注噪声。",
  ],
  [
    "澳大利亚试点珊瑚育苗",
    "环境",
    "海温上升威胁浅海珊瑚。",
    "育苗有助恢复局部生态，成效取决于海温。",
    "旅游业盼迅速恢复，研究者强调长期监测。",
  ],
  [
    "西班牙推广滴灌系统",
    "环境",
    "连续干旱加重灌溉压力。",
    "单位用水量可能下降，种植扩张也可能抵消节水。",
    "农户重视补贴，水务部门关注流域总用水。",
  ],
  [
    "越南建设冷链中心",
    "产业",
    "生鲜出口在转运环节损耗较高。",
    "冷链网络或扩大果蔬销售半径。",
    "合作社期待减损，小农担心仓储费用。",
  ],
  [
    "挪威测试电动渡轮",
    "科技",
    "短途航线需要减少柴油消耗。",
    "码头充电标准可能影响沿岸船队更新。",
    "运营商重视续航，港口关注电网容量。",
  ],
  [
    "肯尼亚扩大移动支付",
    "经济",
    "偏远地区银行网点稀少。",
    "小商家或更容易获得交易记录和贷款。",
    "商户看重结算速度，消费者担心手续费。",
  ],
  [
    "荷兰增设自行车通道",
    "社会",
    "通勤高峰路口事故风险上升。",
    "连续骑行网络可能改变短途出行习惯。",
    "骑行者重视安全，沿街商家关心装卸空间。",
  ],
  [
    "印尼推进电池回收",
    "产业",
    "退役动力电池逐渐增加。",
    "材料循环利用或减少原矿需求。",
    "回收企业看重规模，社区关心废水排放。",
  ],
  [
    "英国试点住宅保温改造",
    "社会",
    "老旧住宅冬季热损失较大。",
    "保温层可能降低家庭能源开支。",
    "租户期待节能，房东关注改造回本周期。",
  ],
  [
    "埃及扩建光伏园区",
    "环境",
    "白天制冷用电需求攀升。",
    "太阳能可减少部分燃气发电需求。",
    "开发商关注并网进度，居民关注晚间供电。",
  ],
  [
    "新加坡测试无人配送",
    "科技",
    "小区末端配送人力紧张。",
    "无人设备可能重塑短途配送岗位。",
    "快递员关心岗位转型，行人关注通行安全。",
  ],
  [
    "墨西哥试行跨境电子单证",
    "经济",
    "纸质报关单重复录入耗时。",
    "标准统一可能缩短中小企业通关时间。",
    "物流企业期待提速，监管方强调数据核验。",
  ],
  [
    "芬兰扩大成人转岗课程",
    "社会",
    "数字化改变传统岗位要求。",
    "短期培训可能帮助中年劳动者重新就业。",
    "学员关心就业率，雇主希望课程贴合实际岗位。",
  ],
  [
    "智利加强矿区用水监测",
    "环境",
    "采矿和农业共享有限水源。",
    "公开水量数据有助于协商分配规则。",
    "矿企重视生产连续性，农户担心地下水下降。",
  ],
  [
    "多国商议海上救援协作",
    "政治",
    "跨境航线缺乏统一救援联络流程。",
    "共同演练或缩短紧急响应时间。",
    "救援队希望共享定位，船方关注数据使用范围。",
  ],
];
export const entries = [
  ...stories.map((s, i) => ({ ...s, short: short[i], angle: angles[i] })),
  ...extra.map(([title, category, background, impact, angle], i) => ({
    id: i + 10,
    title,
    short: title,
    category,
    background,
    impact,
    angle,
  })),
];
// 各项输入均为 0–100 的模拟标准分，非实时采样。
type Signal = {
  id: number;
  importance: number;
  lasting: number;
  volume: number;
  coverage: number;
  growth: number;
  fresh: boolean;
};
export const sample: Signal[] = [
  [99, 99, 87, 90, 64],
  [97, 97, 91, 89, 78],
  [96, 94, 99, 98, 100],
  [93, 93, 79, 85, 62],
  [91, 91, 96, 95, 98],
  [88, 89, 62, 65, 48],
  [87, 86, 94, 96, 88],
  [72, 70, 73, 71, 57],
  [84, 86, 88, 85, 95],
  [60, 65, 67, 59, 80],
  [83, 84, 58, 64, 61],
  [62, 60, 65, 44, 58],
  [82, 80, 74, 70, 59],
  [79, 80, 79, 72, 80],
  [78, 78, 84, 75, 74],
  [76, 77, 66, 59, 42],
  [75, 75, 80, 70, 68],
  [73, 74, 58, 69, 50],
  [70, 69, 65, 66, 68],
  [69, 68, 70, 58, 47],
  [68, 66, 75, 75, 78],
  [54, 55, 58, 48, 34],
  [66, 66, 60, 49, 48],
  [65, 64, 68, 72, 45],
  [63, 63, 71, 68, 64],
  [58, 59, 83, 68, 91],
  [57, 57, 61, 48, 60],
  [56, 56, 55, 45, 44],
  [53, 52, 46, 60, 45],
  [81, 82, 75, 74, 49],
].map(([importance, lasting, volume, coverage, growth], id) => ({
  id,
  importance,
  lasting,
  volume,
  coverage,
  growth,
  fresh: [0, 8, 13, 17, 23].includes(id),
}));
export function rank(input: Signal[], hot: boolean) {
  return input
    .map((x) => {
      const score = Math.round(
        hot
          ? x.volume * 0.4 + x.coverage * 0.3 + x.growth * 0.3
          : x.importance * 0.6 + x.lasting * 0.4,
      );
      const tag =
        x.growth >= 90
          ? "上升"
          : x.fresh
            ? "新"
            : x.volume >= 90
              ? "热"
              : x.lasting >= 80
                ? "趋势"
                : "";
      return { ...x, score, tag };
    })
    .sort((a, b) => b.score - a.score || a.id - b.id);
}
export interface RankingService {
  collect(
    since: Date,
  ): Promise<
    { title: string; sourceUrl: string; published: string; signal: Signal }[]
  >;
  calculate: typeof rank;
  schedule(intervalMinutes: number): Promise<void>;
}
export function Perspectives({ id }: { id: number }) {
  return (
    <section>
      <h2>多元视角</h2>
      <p>{entries[id].angle}</p>
    </section>
  );
}
export function MoreNews({ id }: { id: number }) {
  const x = entries[id];
  return (
    <article className="box notes">
      <small>{x.category} · 演示事件 · 6月12日 08:00</small>
      <h1>{x.title}</h1>
      <h2>事件背景</h2>
      <p>{x.background}</p>
      <h2>长期影响</h2>
      <p>{x.impact}</p>
      <Perspectives id={id} />
      <h2>新闻来源</h2>
      <p>平台编写的演示案例，观点为模拟分析，无真实新闻原文。</p>
    </article>
  );
}
export function Focus({
  full = false,
  hot,
  toggle,
  go,
}: {
  full?: boolean;
  hot: boolean;
  toggle: (v: boolean) => void;
  go: (path: string) => void;
}) {
  return (
    <section className={"box focus " + (full ? "complete" : "five")}>
      <div className="rankbar">
        {!full && (
          <h2>
            <ChartNoAxesColumnIncreasing />
            全球焦点榜
          </h2>
        )}
        <div>
          {["影响力榜", "全球热搜榜"].map((x, i) => (
            <button
              key={x}
              aria-pressed={hot === !!i}
              onClick={() => toggle(!!i)}
            >
              {x}
            </button>
          ))}
        </div>
      </div>
      {full && (
        <p>
          前 30 名 ·{" "}
          {hot
            ? "关注度按报道量 40%、来源覆盖 30%、关注度增长 30% 计算。"
            : "影响力按事件重要性 60%、长期影响 40% 计算。"}
          分数与标签均为演示，非实时数据。
        </p>
      )}
      {rank(sample, hot)
        .slice(0, full ? 30 : 5)
        .map(({ id, score, tag }, i) => {
          const x = entries[id];
          return (
            <button
              className="rankrow"
              key={id}
              onClick={() => go((id < 10 ? "news/" : "focusnews/") + id)}
            >
              <b>{i + 1}</b>
              <strong>{full ? x.title : x.short}</strong>
              {tag && <span data-tag={tag}>{tag}</span>}
              <small>{x.category}</small>
              <output aria-label={hot ? "关注度" : "影响力"}>{score}</output>
            </button>
          );
        })}
      {!full && (
        <button className="allranks" onClick={() => go("ranking")}>
          查看完整榜单
          <ChevronRight />
        </button>
      )}
    </section>
  );
}
