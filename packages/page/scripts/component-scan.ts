// 共享的"组件源码目录扫描"辅助函数（`@ddmc-ds/page/component-scan`，fix round 1 #2）：给定一批
// 起点名字（契约名等），找到它们的源码目录、读源码文本、提取字符串字面量、按 JSX 标签一层层展开
// 可达的 ui/biz 组件闭包。原本整段写在 `manifest.ts` 里（"每页用到的组件"需求 6），
// `apps/export/scripts/icon-subset.ts`（导出期图标子集）需要同一套"给定楼层/骨架，找到它们
// 渲染到的 ui/biz 组件闭包"的逻辑，抽成这个共享模块，两边各自 `import`，不重复维护一份。
//
// 只用 node:fs/node:path，供 node/tsx 脚本与 Vite 插件的 node 侧代码使用。
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

/** `buildComponentDirIndex` 需要的最小契约形状：只要求 name/source 两个字段，不引入完整的
 * `Contract` 类型增加耦合——ui/biz 的组件契约、blocks 的楼层/骨架契约（`BlockContract`/
 * `TemplateContract`）都满足这个形状，调用方直接把契约数组传进来即可。 */
export interface ComponentSourceLike {
  name: string
  source: string
}

/**
 * 从契约数组直接推出「契约名 → 源码目录（绝对路径）」的索引（契约 v2 新增的 `source` 字段，
 * 阶段 3 任务 3）：契约本身已经声明了自己的目录，不需要再靠正则扫文件系统猜——此前的
 * `buildContractDirIndex`/`listComponentDirs`（已删除）会遍历各包 src 目录下每个含契约定义文件
 * 的目录、读文件内容用正则找 `name: 'Xxx'`，是在做契约已经知道答案的重复工作；
 * `manifest.ts`（`packages/page/scripts`）与 `icon-subset.ts`（`apps/export/scripts`，经
 * `@ddmc-ds/page/component-scan` 导入，不违反 `tokens ← ui ← biz ← blocks ← page ← apps`
 * 的依赖方向——page 在 apps 的上游）共用这一处推导，原来两处各自的目录索引与
 * `component-scan.ts` 自己的文件系统扫描三处重复实现合并成这一个。
 */
export function buildComponentDirIndex(contracts: readonly ComponentSourceLike[], repoRoot: string): Map<string, string> {
  const index = new Map<string, string>()
  for (const c of contracts) index.set(c.name, join(repoRoot, c.source))
  return index
}

/** 目录下全部 .ts/.tsx 源码文件拼接成一份文本（含契约、实现、示例——目录级而不是只看实现文件）。
 * 目录不存在时返回空字符串而不是抛异常，与 readImplementationSourceText 的处理方式一致——
 * dirIndex 现在直接从契约的 `source` 字段推导（阶段 3 任务 3），不再要求目录在磁盘上真的存在
 * 才会被收进索引；部分测试用临时目录搭一个不含全部组件目录的最小夹具时，缺失的目录应该按
 * "没有可展开的 JSX 标签"处理，而不是让 fs 异常冒出来（调用方 jsxTagsIn 本身已经不再靠
 * `dirIndex.get(name)` 是否为 undefined 来判断目录存不存在，因为现在它总有值）。 */
const IGNORED_SUBDIRS = new Set(['assets', 'dist', 'node_modules', 'test'])

/** 递归收集组件/楼层目录及内部零件子目录下的匹配文件路径（跳过静态资源与测试目录）。 */
export function walkDirFiles(dir: string, predicate: (fileName: string) => boolean): string[] {
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return []
  }
  const files: string[] = []
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (!IGNORED_SUBDIRS.has(entry.name)) files.push(...walkDirFiles(join(dir, entry.name), predicate))
    } else if (entry.isFile() && predicate(entry.name)) {
      files.push(join(dir, entry.name))
    }
  }
  return files
}

export function readDirSourceText(dir: string): string {
  let text = ''
  for (const file of walkDirFiles(dir, (name) => /\.(ts|tsx)$/.test(name))) {
    text += readFileSync(file, 'utf8')
    text += '\n'
  }
  return text
}

/**
 * 是否算"实现代码"：.ts/.tsx 文件，但排除示例（`*.demos.tsx`）、故事书（`*.stories.tsx`）、测试
 * （`*.test.ts(x)`）与契约定义（`*.contract.ts`）——这四类文件都不是组件真正渲染时会执行到的代码，
 * 混进"用到了什么设计变量/图标"这类扫描会把示例专属的默认值/背景装饰误算成组件本身的用量
 * （final-fix D3：Squircle 的设计变量列表曾经因为 `squircle.demos.tsx` 里一处示例背景色
 * `bg-status-warning` 而多出 `color.status.warning`，NavBar/StatusBar/HomeIndicator 同理多出
 * `color.brand.pressed`——三处都只是 demos 文件里给示例内容打的背景色，组件自己从没用过）。
 * `apps/export/scripts/icon-subset.ts` 的图标子集扫描与 `manifest.ts` 的设计变量扫描共用这一个
 * 过滤器，不各自维护一份容易悄悄漂移的正则。
 */
export function isImplementationSourceFile(fileName: string): boolean {
  if (!/\.(ts|tsx)$/.test(fileName)) return false
  if (/\.(demos|stories|test)\.tsx?$/.test(fileName)) return false
  if (fileName.endsWith('.contract.ts')) return false
  return true
}

/** 目录下"实现代码"源码文本：readDirSourceText 排除 isImplementationSourceFile 判定为否的文件。
 * 目录不存在时返回空字符串而不是抛异常（组件目录结构允许缺失某些可选文件）。 */
export function readImplementationSourceText(dir: string): string {
  let text = ''
  for (const file of walkDirFiles(dir, isImplementationSourceFile)) {
    text += readFileSync(file, 'utf8')
    text += '\n'
  }
  return text
}

/** 源码文本里出现的每一处字符串字面量/模板字面量（不做语法级解析，纯正则） */
export function extractStringLiterals(source: string): string[] {
  const out: string[] = []
  const re = /'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`/g
  let m: RegExpExecArray | null
  while ((m = re.exec(source))) out.push(m[0].slice(1, -1))
  return out
}

/** dir 源码文本里形如 `<Xxx ...>`/`<Xxx/>` 的 JSX 标签，与 knownNames 取交集 */
export function jsxTagsIn(dir: string | undefined, knownNames: Set<string>): Set<string> {
  const found = new Set<string>()
  if (!dir) return found
  const source = readDirSourceText(dir)
  const re = /<([A-Z][A-Za-z0-9]*)\b/g
  let m: RegExpExecArray | null
  while ((m = re.exec(source))) {
    if (knownNames.has(m[1]!)) found.add(m[1]!)
  }
  return found
}

/**
 * 从 startNames 出发，按 JSX 标签一层层展开可达的 ui/biz 组件闭包：新发现的组件再展开扫描它自己的
 * 源码目录，如此反复直到不再发现新组件——通用的定点展开，不只是某一层特定的"用到关系"。
 */
export function componentsUsedBy(startNames: string[], dirIndex: Map<string, string>, knownNames: Set<string>): string[] {
  const found = new Set<string>()
  const queue = [...startNames]
  while (queue.length > 0) {
    const name = queue.shift()!
    for (const tag of jsxTagsIn(dirIndex.get(name), knownNames)) {
      if (!found.has(tag)) {
        found.add(tag)
        queue.push(tag)
      }
    }
  }
  return [...found].sort()
}
