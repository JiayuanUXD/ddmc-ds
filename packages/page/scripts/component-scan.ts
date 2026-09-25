// 共享的"组件源码目录扫描"辅助函数（`@ddmc-ds/page/component-scan`，fix round 1 #2）：给定一批
// 起点名字（契约名等），找到它们的源码目录、读源码文本、提取字符串字面量、按 JSX 标签一层层展开
// 可达的 ui/biz 组件闭包。原本整段写在 `manifest.ts` 里（"每页用到的组件"需求 6），
// `apps/export/scripts/icon-subset.ts`（导出期图标子集）需要同一套"给定楼层/骨架，找到它们
// 渲染到的 ui/biz 组件闭包"的逻辑，抽成这个共享模块，两边各自 `import`，不重复维护一份。
//
// 只用 node:fs/node:path，供 node/tsx 脚本与 Vite 插件的 node 侧代码使用。
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

// 契约名固定是 PascalCase，用这一点跟同名的业务数据字段（如 giftSchema 里的 `name: z.string()`、
// 示例数据里的 `name: '中文文案'`）区分开：后两者要么值不是字符串字面量，要么不是 PascalCase。
const CONTRACT_NAME_RE = /\bname:\s*['"]([A-Z][A-Za-z0-9]*)['"]/

/**
 * root 下所有含 `*.contract.ts` 的目录（组件/楼层/骨架各自的源码目录），深度限制 4 层
 * （跳过 node_modules、assets 子目录，避免徒劳递归进依赖或素材目录）。
 */
export function listComponentDirs(root: string): string[] {
  const dirs: string[] = []
  const walk = (dir: string, depth: number): void => {
    if (depth > 4) return
    let entries
    try {
      entries = readdirSync(dir, { withFileTypes: true })
    } catch {
      return
    }
    if (entries.some((e) => e.isFile() && e.name.endsWith('.contract.ts'))) dirs.push(dir)
    for (const e of entries) {
      if (e.isDirectory() && e.name !== 'node_modules' && e.name !== 'assets') walk(join(dir, e.name), depth + 1)
    }
  }
  walk(root, 0)
  return dirs
}

/**
 * 契约名 → 该契约的源码目录。目录名不一定能从契约名机械推出（如骨架 SecondaryTemplate 的目录是
 * templates/secondary/，不是 secondary-template/），所以不猜目录名，而是读每个 `*.contract.ts`
 * 的内容找它定义的契约名。
 */
export function buildContractDirIndex(root: string): Map<string, string> {
  const index = new Map<string, string>()
  for (const dir of listComponentDirs(root)) {
    for (const file of readdirSync(dir)) {
      if (!file.endsWith('.contract.ts')) continue
      const text = readFileSync(join(dir, file), 'utf8')
      const m = CONTRACT_NAME_RE.exec(text)
      if (m) index.set(m[1]!, dir)
    }
  }
  return index
}

/** 目录下全部 .ts/.tsx 源码文件拼接成一份文本（含契约、实现、示例——目录级而不是只看实现文件） */
export function readDirSourceText(dir: string): string {
  let text = ''
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isFile() || !/\.(ts|tsx)$/.test(entry.name)) continue
    text += readFileSync(join(dir, entry.name), 'utf8')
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
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return text
  }
  for (const entry of entries) {
    if (!entry.isFile() || !isImplementationSourceFile(entry.name)) continue
    text += readFileSync(join(dir, entry.name), 'utf8')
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
