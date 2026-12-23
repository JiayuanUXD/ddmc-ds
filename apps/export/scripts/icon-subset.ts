// 导出期图标子集（fix round 1 #2，阶段方案 §10 / 相位规格 §9 的 P1-R12，任务 10 遗漏的一块）。
// 按本页实际用到的图标算出子集，构建时把 `@ddmc-ds/ui` 的
// `Icon` 组件全量 glob（199×4 个 SVG）换成只含子集的窄导入，只在导出构建生效，不影响库自身的
// 构建/开发服务器/测试。
//
// 图标名来源三类：
//   (a) 本页楼层/骨架自己的源码目录；
//   (b) 它们渲染到的 ui/biz 组件闭包（复用 @ddmc-ds/page/component-scan 的 componentsUsedBy，
//       与 packages/page/scripts/manifest.ts「每页用到的组件」共用同一套扫描，不重复实现）；
//   (c) 页面配置与用到的模拟数据文件（图标名也可能是数据，如 service-bar 把 mock 里的
//       "scale"/"shield" 映射成真实图标名 "Balance"/"Shield 1"——这一步兜底"图标名直接以数据
//       形式出现"的情况，即使当前几个 mock 都不是这样）。
// 每一类都提取字符串字面量（或 JSON 值），跟 `@ddmc-ds/ui/icon-names` 的 `ICON_NAMES`（生成的
// 权威清单）取交集，命中的才算数——纯字符串匹配，不做类型/作用域分析，可能有极少量误报（多算入
// 一两个实际未用到的图标）。
// 注意这不是"绝不会漏算"：`extractStringLiterals` 只认整段写出来的字符串/模板字面量
// （`'Cart'`、`"Cart"`、`` `Cart` ``），名字如果是拼接或插值算出来的（如 `'Ic' + 'on'`、
// `` `Icon-${suffix}` ``），源码里根本不存在这个完整字符串可供正则命中，会被漏算——本仓库目前
// 没有这种写法（都是整段字面量），但这是这套纯字符串匹配方案的固有限制，不是"过滤掉了不该算的"
// 那种误报。真正兜底"漏算导致产物缺图标"的，是运行时的 `data-ddmc-icon-missing` 安全网标记
// （`Icon` 组件查不到某个图标时会打上这个标记，见 apps/export/test/export.test.ts 的断言），
// 不是这段静态扫描本身的数学保证。
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { contracts as bizContracts } from '@ddmc-ds/biz/contracts'
import { blockContracts, templateContracts } from '@ddmc-ds/blocks/contracts'
import { buildComponentDirIndex, componentsUsedBy, extractStringLiterals, readImplementationSourceText } from '@ddmc-ds/page/component-scan'
import { ICON_NAMES } from '@ddmc-ds/ui/icon-names'
import { contracts as uiContracts } from '@ddmc-ds/ui/contracts'
import type { Plugin } from 'vite'
import type { PagePlan } from './page-plugin.js'

const SIZES = [12, 16, 24, 32] as const

/**
 * `Icon` 组件自己不应该被当成"图标使用来源"扫描：它是图标名的消费者（渲染时按 name 查表），
 * 不是生产者。它的源码目录里恰好有 `names.ts`——一份含全部 199 个图标名字符串字面量的生成清单
 * （`z.enum(ICON_NAMES)` 用它做校验）——如果把 Icon 自己的目录也扫进闭包，会把全部图标名都拉
 * 进子集，"子集"就失去了意义。真正的图标名来自*调用* `<Icon name="Xxx">` 的那些楼层/组件自己的
 * 源码，而不是 Icon 组件本身。
 */
const ICON_COMPONENT_NAME = 'Icon'

// 目录下非示例/测试/契约文件的源码文本：`readImplementationSourceText`（`@ddmc-ds/page/component-scan`，
// final-fix D3）——图标子集只应该来自真正会执行到的实现代码，如果把 `*.demos.tsx` 也算进去，任何
// 组件只要在示例里额外展示了别的图标（如 `icon.demos.tsx` 展示 "Search"/"Heart"/"User" 等，与 Icon
// 组件本身实际渲染无关），那些图标就会被误算进每一个用到该组件的页面的子集，"子集"同样会失去意义。
// `manifest.ts` 的"用到的设计变量"扫描面对的是同一类问题（demos 背景装饰误算进组件自己的变量列表），
// 两边共用这一个过滤器，不各自维护一份容易悄悄漂移的正则。

/** value（页面配置或模拟数据的 JSON 值）里出现的字符串，与 knownIcons 取交集后并入 found */
function collectFromJsonValue(value: unknown, knownIcons: ReadonlySet<string>, found: Set<string>): void {
  if (typeof value === 'string') {
    if (knownIcons.has(value)) found.add(value)
    return
  }
  if (Array.isArray(value)) {
    for (const item of value) collectFromJsonValue(item, knownIcons, found)
    return
  }
  if (value && typeof value === 'object') {
    for (const item of Object.values(value)) collectFromJsonValue(item, knownIcons, found)
  }
}

/** 算出 plan 对应页面用到的图标名子集（排序去重） */
export function collectPageIconNames(repoRoot: string, plan: PagePlan): string[] {
  const knownIcons = new Set<string>(ICON_NAMES)
  const uiBizDirIndex = buildComponentDirIndex([...uiContracts, ...bizContracts], repoRoot)
  // componentsUsedBy 的起点是楼层/骨架契约名（BottomActionBar、SecondaryTemplate…），第一跳需要
  // 先能查到*它们自己*的源码目录才能展开——dirIndex 因此要包含 blocks 目录，与
  // packages/page/scripts/manifest.ts 的 dirIndex 构造一致；但"发现的 JSX 标签算不算数"这个过滤
  // 条件（knownComponentNames）只应该是 ui/biz 契约名，不含楼层/骨架本身，避免把"某楼层渲染了
  // 另一个楼层"这种不存在的情况也纳入展开。
  const dirIndex = buildComponentDirIndex(
    [...uiContracts, ...bizContracts, ...Object.values(blockContracts), ...Object.values(templateContracts)],
    repoRoot,
  )
  const knownComponentNames = new Set(uiBizDirIndex.keys())
  const extendedDirIndex = new Map(dirIndex)
  const extendedKnown = new Set(knownComponentNames)
  const subComponents: Record<string, string> = {
    SelectButtonOption: 'SelectButton',
    SelectButtonMark: 'SelectButton',
    OptionalPressable: 'Pressable',
  }
  for (const [sub, parent] of Object.entries(subComponents)) {
    const parentDir = dirIndex.get(parent)
    if (parentDir) {
      extendedDirIndex.set(sub, parentDir)
      extendedKnown.add(sub)
    }
  }

  const found = new Set<string>()

  const scanDir = (dir: string): void => {
    for (const literal of extractStringLiterals(readImplementationSourceText(dir))) {
      if (knownIcons.has(literal)) found.add(literal)
    }
  }

  // (a) 楼层/骨架自身源码目录
  for (const block of plan.blocks) scanDir(block.sourceDir)
  for (const template of plan.templates) scanDir(template.sourceDir)

  // (b) 它们渲染到的 ui/biz 组件闭包，跳过 Icon 自己（见上方注释）
  const startNames = [...plan.blocks.map((b) => b.type), ...plan.templates.map((t) => t.contractName)]
  for (const name of componentsUsedBy(startNames, extendedDirIndex, extendedKnown)) {
    if (name === ICON_COMPONENT_NAME) continue
    const dir = extendedDirIndex.get(name)
    if (dir) scanDir(dir)
  }

  // (c) 页面配置与用到的模拟数据文件
  collectFromJsonValue(plan.config, knownIcons, found)
  for (const file of plan.mockFiles) {
    const mockPath = join(repoRoot, 'content/mocks', `${file}.json`)
    collectFromJsonValue(JSON.parse(readFileSync(mockPath, 'utf8')), knownIcons, found)
  }

  return [...found].sort()
}

/**
 * 只在导出构建生效的 Vite 插件：把 `@ddmc-ds/ui` 的 `packages/ui/src/icon/raw-svgs.ts`
 * （`Icon.tsx` 全量 glob 的唯一来源，见该文件顶部注释）整体替换成只含 `iconNames` 的窄导入——
 * 按文件路径匹配而不是正则改写 `Icon.tsx` 的源码，`Icon.tsx` 未来的实现变化不会让这个插件失效。
 * 通用图标导入全部 4 个尺寸（12/16/24/32），抽屉专用 Sheet Close 只导入设计提供的 24px；
 * 不需要额外跟踪"这一页具体用到哪几个尺寸"，SVG 本身很小，按名而不按尺寸子集化足够。
 */
export function iconSubsetPlugin(opts: { iconNames: string[] }): Plugin {
  // load() 有没有真的匹配到目标文件——只有匹配上才会把它改写成窄导入，见下方 buildEnd 的说明。
  let matchedTargetFile = false
  return {
    name: 'ddmc-icon-subset',
    enforce: 'pre',
    load(id) {
      if (!id.endsWith('/icon/raw-svgs.ts')) return null
      matchedTargetFile = true
      const importLines: string[] = []
      const entries: string[] = []
      let i = 0
      for (const name of opts.iconNames) {
        // Sheet Close 是设计只提供 24px 的抽屉专用素材。
        for (const size of (name === 'Close filled' ? [16] : ['Sheet Close', 'Coupon Close'].includes(name) ? [24] : name === 'Cart' ? [11, 12, 14, 16, 24, 32] : ['Pluses', 'Minuses'].includes(name) ? [12, 14, 16, 24, 32] : SIZES)) {
          const varName = `__icon_${i++}`
          const path = `./svg/${name}/${size}.svg`
          importLines.push(`import ${varName} from ${JSON.stringify(`${path}?raw`)}`)
          entries.push(`${JSON.stringify(path)}: ${varName}`)
        }
      }
      return [...importLines, `export const RAW_SVGS = { ${entries.join(', ')} }`].join('\n')
    },
    /**
     * 保险丝：`load()` 靠 `id.endsWith('/icon/raw-svgs.ts')` 认出目标文件，这个匹配一旦失效
     * （文件被改名/挪动，比如变成 `raw-svg.ts` 或搬去了别的目录），`load()` 会对每一个模块都
     * 返回 null，插件退化成静默的空操作——Vite 转而正常解析磁盘上真实的 `raw-svgs.ts`，
     * `Icon.tsx` 拿到的就是全量 796 个 SVG（199 个图标 × 4 个尺寸），"子集"名存实亡，
     * 而且不会有任何报错或警告提示这件事发生过。
     * 构建正常收尾（没有其它错误）但 `load()` 全程没命中过目标文件时，在这里直接中止构建；
     * `error` 非空说明构建已经因为别的原因失败，不重复报错掩盖原始错误。
     */
    buildEnd(error) {
      if (matchedTargetFile || error) return
      throw new Error(
        '图标子集插件（ddmc-icon-subset）构建期间没有匹配到 packages/ui/src/icon/raw-svgs.ts，子集机制' +
          '未生效，产物会带上全部图标而不是按页算出的子集。请检查该文件是否被改名或移动，' +
          '并同步更新 apps/export/scripts/icon-subset.ts 里的路径匹配。',
      )
    },
  }
}
