// 阶段 2 的固定待确认项。与阶段 0/1 不同，阶段 2 最大的一批待确认项（候选色板、候选文字样式、候选间距/
// 圆角阶梯、候选描边宽度、候选渐变、候选阴影、候选图层透明度）不放在这里——它们由 `pnpm census proxy`
// 从普查结果自动生成（`pending-items.ts` 的 `censusItems()`），已经在 `governance/pending/phase-2.json`
// 里；SEEDS 只放没有普查产物可以自动生成、需要设计负责人另外确认的四项（阶段方案 §7）：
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
      'final-fix-C（C7）按 Track B 修复适配器后重跑的普查（governance/census/2026-09-26-proxy-3/）核对过一遍：' +
      '删除了字号读作 0 的例外（新普查已不再产生这个读数误差）；推翻了灵魂菜谱食材插画色例外（重新核对确认是界面 UI ' +
      '颜色，改按未来组件变量处理，Track D 补充 soul-recipe.* 变量）；227px 间距例外的理由改成更谨慎的表述（原「自动' +
      '布局两端对齐派生值」缺乏证据，改为「导出时固化的具体像素值」）；归并到 radius.full 的圆角例外按真实计数更正' +
      '（100px 一档从 11 次改为 8 次）。现存 5 组例外（跨 17 个取值、共 33 次出现，见 governance/decisions/phase-2.json ' +
      '中 kind: "exception" 的记录、governance/evidence/phase-2-exceptions.md 的中文证据文档，每条都写明取值、理由' +
      '与出处）：文字样式行高为 auto（11 组取值、19 次）、归并到 radius.full 的有限数值圆角（3 组、10 次）、227px ' +
      '间距是导出时固化的具体像素值（1 次）、透明度 0 的二元可见性开关（1 组、2 次出现）、疯抢价标签底色归并到 ' +
      'color.red.50（ΔE2000=2.19，1 次）。设计负责人可逐条推翻，推翻的取值转为设计变量。',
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
]
