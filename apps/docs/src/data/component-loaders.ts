// 按 contract.source 懒加载每个组件/楼层/骨架的完整契约、示例、rules.md（Track F，
// final-review.md I2/PARK-1「ComponentPage and the preview lazy-load each component's contract,
// demos and rules.md through non-eager globs keyed by source」）。
//
// data/contracts.ts 的生成式导航索引只给 Shell 常驻部分提供 name/label/layer/status/summary/source
// 五个轻量字段；ComponentPage（组件页正文）与 PreviewComponent（示例预览 iframe）需要的重量级部分——
// 完整契约（zod props schema、variants/states/callbacks/events、懒计算的 jsonSchema）、示例数组
// （含每个示例的 render 函数）、rules.md 原始文本——只有当用户真的打开某一个组件的页面/预览时才需要
// 这一个组件自己的那一份，不需要 39+10 个契约/示例/文档一次性全部打包（此前 data/demos.ts 从三个包
// 的主入口 eager import 全部实现+antd-mobile，data/rules.ts 用 `eager:true` 打包全部 41 份
// rules.md，是 ComponentPage/preview chunk 体积的主要来源）。
//
// 四个 `import.meta.glob` 都不带 `eager: true`：每个匹配到的文件各自是一个独立的按需 import()
// 模块/chunk，只有真正调用某个 source 对应的 loader 函数时才会触发下载——打开 Button 的组件页/预览
// 不会连带下载 Sheet 的 antd-mobile 封装实现或其它 38 个组件的契约/示例/文档。
//
// glob 相对路径与 data/rules.ts 此前使用的完全一致（本文件与它同在 apps/docs/src/data/ 下）：
// 四层 `../` 从 apps/docs/src/data/ 回到仓库根。
import type { Contract } from '@ddmc-ds/ui/contracts'
import type { Demo } from '@ddmc-ds/ui/contracts'
import type { BlockUsage } from 'virtual:ddmc-block-usage'
import { toJSONSchema } from 'zod'
import type { ZodRawShape } from 'zod'

const contractLoaders = import.meta.glob('../../../../packages/*/src/**/*.contract.ts') as Record<string, () => Promise<Record<string, Contract<ZodRawShape>>>>
const demoLoaders = import.meta.glob('../../../../packages/*/src/**/*.demos.tsx') as Record<string, () => Promise<{ demos: Demo[] }>>
const rulesLoaders = import.meta.glob('../../../../packages/*/src/**/rules.md', { query: '?raw', import: 'default' }) as Record<string, () => Promise<string>>

// 示例代码（方案 §5.2）：同一批 demos.tsx，但带 ?demo-source 查询——scripts/demo-source.ts 的插件在构建期
// 截好代码，这里拿到的只是 { 示例名: 代码 } 的纯数据模块，不含组件实现。
const demoSourceLoaders = import.meta.glob('../../../../packages/*/src/**/*.demos.tsx', { query: '?demo-source', import: 'default' }) as Record<
  string,
  () => Promise<Record<string, string>>
>

/** `source`（如 'packages/ui/src/button'）与目录下 `<kebab>.contract.ts`/`<kebab>.demos.tsx` 之间
 * 的文件名关系是固定的（`checkFileSet`/`findContractDirs` 强制这一点，见 tools/structure），可以
 * 直接拼出 glob 产出的 key 字符串，不需要遍历/猜测——与 data/rules.ts 此前"读契约源码文本找 name"
 * 的正则方案不同：这里从一开始就知道 source，不需要反向从契约名找目录。骨架（templates/secondary、
 * templates/sheet）的 `index.tsx` 不叫 `<kebab>.tsx`，但 `<kebab>.demos.tsx`/`<kebab>.contract.ts`
 * 命名规则与普通组件一致（见 tools/structure/src/file-set.ts 的 block 文件集），对两者一视同仁，
 * 不需要特判。 */
function kebabFileKey(source: string, filenameSuffix: string): string {
  const dirName = source.split('/').at(-1)!
  return `../../../../${source}/${dirName}${filenameSuffix}`
}

/** rules.md 直接在组件目录下（不带 `<kebab>` 前缀），与 kebabFileKey 拼的是同一个 source，
 * 后缀规则不同，单独一个函数，不是 kebabFileKey 的特殊参数。 */
function rulesFileKey(source: string): string {
  return `../../../../${source}/rules.md`
}

/** 楼层、骨架的 `<kebab>.contract.ts` 导出的是定义（`xxxDef`，没有 jsonSchema）；完整契约（`defineBlockContract` /
 * `defineTemplateContract`）是 packages/blocks/src/contracts.ts 里再包一层才有的，按 source 只加载一份定义时拿不到。没有补的话，
 * 34 个楼层与骨架页的参数表永远是「该组件没有参数」，「复制为 Markdown」也写成「没有参数。」。这里按 `defineContract` 里同一行
 * （`z.toJSONSchema(def.props, { unrepresentable: 'any' })`）懒计算并缓存 jsonSchema；ui、biz 的契约已经有，原样返回。 */
function withJsonSchema(contract: Omit<Contract<ZodRawShape>, 'jsonSchema'> & { jsonSchema?: unknown }): Contract<ZodRawShape> {
  // 只看有没有这个属性，不读它的值：ui、biz 契约的 jsonSchema 是懒计算的访问器，读了就当场算一遍
  if ('jsonSchema' in contract) return contract as Contract<ZodRawShape>
  let cached: unknown
  let computed = false
  return {
    ...contract,
    get jsonSchema(): unknown {
      if (!computed) {
        cached = toJSONSchema(contract.props, { unrepresentable: 'any' })
        computed = true
      }
      return cached
    },
  }
}

/** 懒加载某个组件/楼层/骨架的完整契约（含 variants/states/callbacks/events、懒计算的
 * jsonSchema）。找不到对应 loader（source 拼写错误或目录结构不符约定）返回 undefined，调用方按
 * 「暂无数据」处理，不抛错——不应该因为文档站自己的数据问题打断组件页面渲染。 */
export async function loadContractDetail(source: string, contractName: string): Promise<Contract<ZodRawShape> | undefined> {
  const loader = contractLoaders[kebabFileKey(source, '.contract.ts')]
  if (!loader) return undefined
  const mod = await loader()
  // 契约模块用 `export const xxxContract = defineContract({...})` 的具名导出，具体变量名各不相同
  // （buttonContract/cellContract/...），按契约自己的 `name` 字段在模块的全部具名导出里找，而不是
  // 猜测变量名的拼写规则（camelCase(kebab) + "Contract" 这条规则本身没问题，但直接按值找更不容易
  // 因为改名/重构而悄悄失配）。
  const found = Object.values(mod).find((v): v is Contract<ZodRawShape> => !!v && typeof v === 'object' && 'name' in v && v.name === contractName)
  return found && withJsonSchema(found)
}

/** 懒加载某个组件/楼层/骨架的示例数组（`Demo[]`，含每个示例的 `render`）。找不到时返回空数组，
 * 与"这个组件目前没有示例"的既有展示逻辑保持一致（ComponentPage 原本对空数组的处理）。 */
export async function loadDemos(source: string): Promise<Demo[]> {
  const loader = demoLoaders[kebabFileKey(source, '.demos.tsx')]
  if (!loader) return []
  const mod = await loader()
  return mod.demos
}

/** 懒加载某个组件/楼层/骨架的 rules.md 原始 Markdown 文本。找不到返回 undefined（该组件暂无使用
 * 规则文档）。 */
export async function loadRulesMd(source: string): Promise<string | undefined> {
  const loader = rulesLoaders[rulesFileKey(source)]
  return loader ? loader() : undefined
}

/** 懒加载某个组件/楼层/骨架每个示例的渲染代码（示例名 → 代码文本）。找不到时返回空对象。 */
export async function loadDemoSources(source: string): Promise<Record<string, string>> {
  const loader = demoSourceLoaders[kebabFileKey(source, '.demos.tsx')]
  return loader ? loader() : {}
}

/** 楼层与骨架在 content/pages 里的第一处真实用法（构建期索引 virtual:ddmc-block-usage）：页面的「用法」一节和「复制为
 * Markdown」用同一份。没有页面在用返回 undefined。索引只有楼层、骨架页要用，所以动态引入，别的页面不下载。 */
export async function loadBlockUsage(name: string): Promise<BlockUsage | undefined> {
  const { blockUsage } = await import('virtual:ddmc-block-usage')
  return blockUsage[name]
}
