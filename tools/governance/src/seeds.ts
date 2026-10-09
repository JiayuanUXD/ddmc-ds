import type { PendingItem } from './pending.js'
import { buildTokensProvisionalItem } from './seeds-phase1.js'
import { PHASE_2 } from './seeds-phase2.js'
import { PHASE_3 } from './seeds-phase3.js'
import { PHASE_5 } from './seeds-phase5.js'
import { buildPhase6 } from './seeds-phase6.js'

const PHASE_0: PendingItem[] = [
    {
      id: 'rules.snap',
      phase: 0,
      kind: 'rule',
      title: '取舍规则',
      summary:
        '颜色色差 < 2 且透明度一致时自动归并；间距、控件尺寸、圆角、行高相差 ≤ 1px 自动归并；' +
        '字号、字重、描边宽度、渐变、阴影、平滑度、透明度、模糊不自动归并；0 和负值不自动归并；候选阶梯的最低出现次数为 3。',
      ref: 'tools/figma/snap-rules.json',
    },
    {
      id: 'rules.lintExemptions',
      phase: 0,
      kind: 'rule',
      title: '写死数值检查的豁免清单',
      summary:
        '允许百分比、0、auto 等关键字，以及 flex、order、aspectRatio 等无单位属性；示例文件、测试文件不检查；其余写死的颜色、长度、Tailwind 任意值和对原始值的直接引用一律拦截。',
      ref: 'tools/token-lint/exemptions.json',
    },
    {
      id: 'conventions.naming',
      phase: 0,
      kind: 'convention',
      title: '命名规范 v1',
      summary: '代码标识用英文、中文作显示名；设计变量路径「类别.用途.变体.状态」；各平台名字转换；色阶、语义用途词与字重名称表。',
      ref: 'docs/conventions/naming.md',
    },
  ]

/**
 * 阶段 1 的固定待确认项：写成函数而不是就地求值的数组字面量——数组里的 `buildTokensProvisionalItem()`
 * 会读 `packages/tokens/dist/tokens.json`（final-fix E4：以前直接写在 `SEEDS` 对象字面量里，
 * 意味着单纯 `import { SEEDS }` 就会立刻触发一次磁盘读取，即使调用方只关心阶段 0）。
 */
function buildPhase1(): PendingItem[] {
  return [
    {
      id: 'rules.figmaWriteback',
      phase: 1,
      kind: 'rule',
      title: 'Figma 回写插件验证',
      summary:
        '回写文件 packages/tokens/dist/figma/{primitive,semantic,component,composite}.json（阶段 1 final-fix-A 任务 3 起改为按 DTCG 嵌套分组的四个文件，' +
        '不再是旧版单一的 figma/variables.json 扁平结构）与操作说明 docs/guides/figma-writeback.md 已就绪；' +
        '候选插件（Tokens Studio 免费版的 DTCG 导入、社区维护的变量导入插件）目前都未经实际验证，' +
        '实际安装导入，以及总体方案 §4.6 四项条件（免费、按路径创建更新、更新时保留已有变量、支持别名）的验证，只能由设计负责人在 Figma 桌面端操作；' +
        '如果没有插件同时满足四项条件，退回兜底方案：自写最小 Figma 插件（不需要企业版）。设计负责人验证通过后关闭本项。',
      ref: 'docs/guides/figma-writeback.md',
    },
    buildTokensProvisionalItem(),
    {
      id: 'conventions.namingRevision',
      phase: 1,
      kind: 'convention',
      title: '命名规范 dimension 修订',
      summary:
        '阶段 1 对命名规范 v1（阶段 0 待确认项 conventions.naming）做了一处修订（阶段方案 §3.2、docs/conventions/naming.md §2.2.1）：' +
        '原始值层新增 dimension.<n> 像素阶梯，作为间距/尺寸/圆角的共同来源；space.<n>/size.<n>/radius.<n> 改为语义层的阶梯，' +
        '别名引用 dimension.<n>，组件可以直接使用；颜色、字号、行高、字重、字族的原始值仍然不可直接使用，不受影响。' +
        '与总体方案 §4.1 的示例不一致，需要设计负责人与 conventions.naming 一并确认。',
      ref: 'docs/conventions/naming.md',
    },
  ]
}

/**
 * 各阶段固定要确认的项（与普查结果无关）。阶段 1 用 `Object.defineProperty` 挂一个 getter
 * （而不是直接把 `buildPhase1()` 的返回值塞进对象字面量）：只有真正访问 `SEEDS[1]`
 * （`pnpm governance seed/list/check --phase 1`）才会调用 `buildPhase1()` 进而读
 * `tokens.json`；`import { SEEDS }`、访问 `SEEDS[0]` 都不会触发。类型仍然是
 * `Record<number, PendingItem[]>`——索引签名对"具体哪些数字键存在"不做静态检查，运行时用
 * getter 补上 `1` 这个键即可，调用方 `SEEDS[phase] ?? []` 的写法不用改。
 * 阶段 2（`seeds-phase2.ts` 的 `PHASE_2`）、阶段 3（`seeds-phase3.ts` 的 `PHASE_3`）与阶段 5（`seeds-phase5.ts` 的
 * `PHASE_5`，接手 T3）不需要这个懒加载：都是静态文案，不读任何构建产物，可以像阶段 0 一样直接放进对象字面量。
 */
export const SEEDS: Record<number, PendingItem[]> = { 0: PHASE_0, 2: PHASE_2, 3: PHASE_3, 5: PHASE_5 }
Object.defineProperty(SEEDS, 1, { enumerable: true, configurable: true, get: buildPhase1 })
// 阶段 6（组件暗黑模式 D1，seeds-phase6.ts）：tokens.darkPalette、tokens.darkDerived 与阶段 1 的 tokens.provisional 一样读源文件与
// tokens.json，同样挂 getter 懒加载——只有 `pnpm governance seed/list/check --phase 6` 才会读。
Object.defineProperty(SEEDS, 6, { enumerable: true, configurable: true, get: () => buildPhase6() })
