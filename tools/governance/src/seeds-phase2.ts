// 阶段 2 的固定待确认项。与阶段 0/1 不同，阶段 2 最大的一批待确认项（候选色板、候选文字样式、候选间距/
// 圆角阶梯、候选描边宽度、候选渐变、候选阴影、候选图层透明度）不放在这里——它们由 `pnpm census proxy`
// 从普查结果自动生成（`pending-items.ts` 的 `censusItems()`），已经在 `governance/pending/phase-2.json`
// 里；SEEDS 放没有普查产物可以自动生成、需要设计负责人另外确认的固定项（阶段方案 §7）：
//   1. 例外清单确认——普查之外单独登记的一次性/装饰性取值
//   2. 弃用流程确认——阶梯改名走「弃用 + 替代 + 迁移命令」而不是直接改名
//   3. 模式结构确认——语义颜色文件按模式命名、构建按模式输出
//   4. Figma 变量核对的实际核对——工具已就位，但要设计负责人拿真实 Figma 导出跑一次才能关闭
// 候选组件清单不在这四项里：阶段方案 §7 明确候选组件清单留给阶段 3。
import type { PendingItem } from './pending.js'

export const PHASE_2: PendingItem[] = [
  {
    id: 'rules.phase2Exceptions',
    phase: 2,
    kind: 'rule',
    title: '例外清单确认',
    summary:
      '阶段 2 代为决定登记的覆盖率例外需要设计负责人逐条确认：当前有效的例外以 governance/decisions/phase-2.json 中 ' +
      'kind: "exception" 且最新决定为 accepted 的记录为准。其中 exception.insufficient-attribution-evidence 仍在生效例外之列，' +
      '已由接手计划 Q5 取 A′ 以「Claude Code（设计负责人授权）」追认（见阶段 2 决定记录里该 id 的最新决定与阶段 5 治理项 rules.p3r9Residual），' +
      '所以不再出现在 pnpm governance check --phase 2 的「代为决定、待设计负责人追认」一节，resolve 也找不到它（要推翻按交接 §5.7 的办法重新打开），' +
      '设计负责人逐条确认例外时仍应包括它；其余例外照旧由该节列出及当前状态。每条的取值、理由与出处写在 governance/evidence/phase-2-exceptions.md。' +
      '这里不写具体组数与次数，避免随清单更新而过时；最新的例外占比见最新普查目录 coverage.md 的「按层级」一节。' +
      '设计负责人可以用 pnpm governance resolve <id> --status rejected --note … 推翻任意一条，推翻的取值转为设计变量。',
    ref: 'governance/evidence/phase-2-exceptions.md',
  },
  {
    id: 'rules.deprecationFlow',
    phase: 2,
    kind: 'rule',
    title: '弃用流程确认',
    summary:
      '阶梯改名/合并不直接改名（会波及所有引用它的组件），改走弃用流程：源文件给要弃用的变量标 ' +
      '$extensions["com.ddmc"].deprecated = { replacedBy, since }，$value 改成指向替代变量的别名，构建期校验别名解析出' +
      '的值必须与替代变量一致；构建仍正常输出该变量（CSS 变量、Tailwind 主题键/工具类都在），tokens.json 对应条目带 ' +
      'deprecated 字段；pnpm lint:tokens 新增 TL_DEPRECATED 规则，对用到已弃用变量/工具类的地方报警告（不影响退出码，' +
      '阶段 3 开工前升级为错误）；新增 pnpm tokens:migrate，按 replacedBy 扫描并改写 packages/*/src、apps/*/src 的用法' +
      '（工具类与 vars.* 属性访问路径，裸 CSS 变量引用需要人工处理）。本阶段没有任何真实变量被弃用（机制与测试已就位，' +
      '等阶梯真正需要合并时才会用到），详见 packages/tokens/README.md「弃用」一节。',
    ref: 'packages/tokens/README.md',
  },
  {
    id: 'conventions.modes',
    phase: 2,
    kind: 'convention',
    title: '模式结构确认',
    summary:
      '语义颜色文件按 <名>.<模式>.json 命名声明所属模式：light 是默认模式，取值随主流程解析、写入 tokens.css 的 ' +
      ':root（src/semantic/color.light.json 已按此命名）；构建支持追加非 light 模式文件（如 color.dark.json）：取值合并' +
      '进同路径变量的 modes 字段，并在 tokens.css 追加一段 [data-theme="<模式>"] 覆盖块；模式文件只能覆盖 light 模式已经' +
      '定义的路径，凭空新增路径会报错；tokens.json 与 dist/figma/semantic.json 的对应条目都带 modes（Figma 语义集合的 ' +
      '$extensions["com.ddmc"].modes），供设计负责人核对每个模式的取值。本阶段没有任何非 light 模式文件（深色模式与大促' +
      '皮肤的真实取值不在本阶段范围内，见阶段方案 §4.4），机制与测试（含一份带 .dark.json 的夹具）已就位，供后续阶段' +
      '直接复用，详见 packages/tokens/README.md「模式」一节。',
    ref: 'packages/tokens/README.md',
  },
  {
    id: 'rules.figmaCompare',
    phase: 2,
    kind: 'rule',
    title: 'Figma 变量核对的实际核对',
    summary:
      '核对工具 pnpm tokens:compare-figma <文件1> [文件2 …] 已就位：自动识别嵌套 DTCG／Tokens Studio 原生格式／扁平' +
      '映射三种导出形状，可以传一份合并好的文件、也可以把按集合分开导出的多份文件依次传入，自动剥掉集合名外层包裹；' +
      '数值（px/ms 等单位）与颜色写法（大小写、#RRGGBB(AA)、rgb()/rgba()）先归一化再比对，按缺失/多余/取值不同/别名' +
      '不同四类输出中文报告；已用工程侧自己的回写文件与模拟的插件导出格式验证过（tools/figma 测试），但还没有用真实 ' +
      'Figma 导出文件跑过一次。需要设计负责人按 docs/guides/figma-writeback.md 第 8 节，从 Figma 导出当前变量、交给' +
      '工程侧运行核对；核对通过（或确认差异已按第 5 节流程处理）后关闭本项。',
    ref: 'docs/guides/figma-writeback.md',
  },
  {
    id: 'exception.dingdong-features-legacy-type',
    phase: 2,
    kind: 'exception',
    title: '首页特色专区历史排版与现行 Figma 排版的差异',
    summary: '旧源码普查的活动入口使用 PingFang SC Regular，瓷片标题使用 Source Han Serif CN Bold。复核 Figma AJikPirZmrpaP59L6Gqhnn 22716:25478、22716:25520 后，已分别由 dingdong-features.activity-button-text（方正兰亭圆体 Regular）与 dingdong-features.tile-label-text（Source Han Serif CN Heavy）替代。旧取值两次出现无法再精确命中。建议接受历史差异例外，由设计负责人本人确认后重算覆盖率。',
    ref: 'packages/tokens/src/component/dingdong-features.json',
    values: [
      { group: 'typography', key: 'PingFang SC|400|11|11|0' },
      { group: 'typography', key: 'Source Han Serif CN|700|12|14|0' },
    ],
  },
]
