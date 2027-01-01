export const issue = "2026年6月12日";
export const initialPrefs = {
  names: [] as string[],
  frequency: "每日和每周",
  time: "08:00",
  day: "周五",
  selected: "",
  seen: "",
};
export type Preferences = typeof initialPrefs;
type Scenario = [
  title: string,
  summary: string,
  trend: string,
  opportunity: string,
  competition: string,
  technology: string,
  risk: string,
  action: string,
];
const examples: Record<string, Scenario> = {
  人工智能: [
    "制造企业试用本地智能质检",
    "两家工厂在包装线上增设视觉检测工位，由人工复核疑似缺陷。",
    "采购方更关心每千件产品的漏检数，开始要求现场测试。",
    "为小工厂提供样本标注和产线调试服务。",
    "设备商将模型与相机打包出售，独立软件商转向跨品牌兼容。",
    "小型模型可在车间设备上处理图像，减少上传等待。",
    "光照变化容易引发误报，返工可能抵消节省的工时。",
    "选一条产线试跑两周，按班次比较漏检率和复核工时。",
  ],
  新能源: [
    "工业园试行共享储能",
    "园区让多家工厂共同租用电池，在用电低谷充电、高峰放电。",
    "企业可用租赁替代前期采购，运营商承担更多维护责任。",
    "开发分户计量和峰谷电费核算工具。",
    "电池厂商开始直接提供运维服务，第三方需证明调度收益。",
    "负荷预测工具根据次日排产调整充电时间。",
    "峰谷价差缩小时，租金可能高于节省的电费。",
    "用过去三个月电费单测算不同价差下的回本周期。",
  ],
  跨境电商: [
    "海外仓试点本地退货再售",
    "卖家可将退货送至当地仓库，完成检测和重新包装后再次销售。",
    "库存周转时间有望缩短，仓库需要新增质检能力。",
    "为中小商家提供分级检测和翻新服务。",
    "大型平台自建退货中心，独立仓可争取多平台卖家。",
    "图像比对辅助识别包装损坏和缺件。",
    "各地二手商品标识规则不同，错标可能引发投诉。",
    "选择一种低退货成本商品，对比本地处理与退运净收益。",
  ],
  医疗健康: [
    "社区诊所试行远程复诊",
    "诊所向稳定期患者提供线上回访，并为异常情况保留线下号源。",
    "随访任务从门诊时段延伸到日常，需要专人分配工时。",
    "为诊所提供预约提醒和随访记录整理服务。",
    "连锁诊所侧重统一流程，社区机构可发挥就近转诊优势。",
    "结构化问卷帮助医生提前整理患者反馈。",
    "健康信息泄露和延迟转诊都可能造成损害。",
    "先核查授权和数据保存规则，再演练紧急转诊流程。",
  ],
  金融科技: [
    "小微商户试用自动对账",
    "商户将多个支付渠道的收款记录与订单统一核对。",
    "人工核销需求下降，复杂退款的处理能力更重要。",
    "为连锁门店提供差账追踪工具。",
    "支付平台以免费基础功能吸引商户，独立服务商主打跨平台核对。",
    "规则引擎可以将分次退款关联到原订单。",
    "重复记账会扭曲现金流，账户权限过大也增加泄露风险。",
    "使用脱敏账单复测跨月退款和重复订单。",
  ],
  智能制造: [
    "工厂试点按设备状态安排检修",
    "车间根据振动和温度变化调整检修计划。",
    "维护预算从固定周期保养转向重点设备监测。",
    "为旧产线提供传感器加装和校准服务。",
    "设备原厂侧重保修，集成商可覆盖多品牌产线。",
    "边缘传感器可在现场识别异常振动。",
    "误报会带来不必要的停机。",
    "对比一个月的告警记录和实际维修工单。",
  ],
};
export const presets = Object.keys(examples);
export function demo(name: string) {
  const [
    title,
    summary,
    impact,
    opportunity,
    competition,
    technology,
    risk,
    action,
  ] = Object.hasOwn(examples, name)
    ? examples[name]
    : [
        name + "企业试行分阶段采购",
        "在这则自定义行业示例中，采购方先下小批量订单，验收后再决定是否续约。",
        "供应商需要更快交付样品，首单回款可能不足以覆盖投入。",
        "推出可独立验收的试用方案，降低客户首次采购门槛。",
        "大型供应商提供组合折扣，小团队可通过快速响应争取订单。",
        "数字化验收记录让双方更容易追踪交付差异。",
        "试用订单未必转为长期合同，提前扩张可能造成现金流压力。",
        "访谈三位潜在客户，明确验收条件与后续采购预算。",
      ];
  return {
    title,
    summary,
    impact,
    opportunity,
    risk,
    source: "行业观察组（虚构）",
    published: issue + " 07:30",
    weekly: {
      行业动态: summary,
      市场趋势: impact,
      商业机会: opportunity,
      竞争动态: competition,
      技术变革: technology,
      风险预警: risk,
      行动建议: action,
    },
  };
}
// 生产环境由服务端实现，演示版不注册任务或调用外部服务。
type RawNews = {
  title: string;
  url: string;
  source: string;
  published: string;
  body: string;
};
type Analysis = ReturnType<typeof demo>;
export interface IndustryServices {
  collect(industry: string, since: Date): Promise<RawNews[]>;
  analyze(
    industry: string,
    items: RawNews[],
    period: "day" | "week",
  ): Promise<Analysis>;
  schedule(
    account: string,
    prefs: Preferences,
    zone: "Asia/Shanghai",
  ): Promise<void>;
  notify(account: string, report: Analysis): Promise<void>;
}
