// E1(a)：每个契约目录固定的文件集合（架构方案 §5.2）。
//
// "契约目录" 的判定不维护一份手写名单——任何目录只要直接（不含子目录）含有一个
// `<目录名>.contract.ts` 文件就算一个契约目录，新增组件/楼层会被自动纳入检查，不需要同步改这个
// 检查脚本。这也是 `templates/secondary`、`templates/sheet` 能被发现的原因：`templates/` 自己没有
// `templates.contract.ts`，只有它的两个子目录各自有 `secondary.contract.ts`/`sheet.contract.ts`。
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'

export interface Violation {
  dir: string
  message: string
}

/** kebab-case → PascalCase：add-to-cart-bar → AddToCartBar */
export function pascalCase(kebab: string): string {
  return kebab
    .split('-')
    .filter(Boolean)
    .map((seg) => seg[0]!.toUpperCase() + seg.slice(1))
    .join('')
}

/** 目录里是否直接存在 `<目录名>.contract.ts` */
function ownContractFile(dir: string): string | null {
  const candidate = `${basename(dir)}.contract.ts`
  return existsSync(join(dir, candidate)) ? candidate : null
}

/** 递归找出 root 下所有"契约目录"（含子目录，如 blocks/templates/secondary），按路径排序 */
export function findContractDirs(root: string): string[] {
  const result: string[] = []
  const walk = (dir: string): void => {
    if (!existsSync(dir)) return
    if (ownContractFile(dir)) result.push(dir)
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(join(dir, entry.name))
    }
  }
  walk(root)
  return result.sort()
}

export type ContractDirKind = 'component' | 'block'

/**
 * 校验一个契约目录的固定文件集合（存在性检查，不要求"只能有这些文件"——`assets/`、`*.css`、
 * 组件私有的辅助文件如 `squircle-path.ts` 都允许额外存在）：
 * - component（ui/biz）：`<Name>.tsx`、`<name>.contract.ts`、`<name>.demos.tsx`、`rules.md`、`index.ts`
 * - block（blocks，含 templates 子目录）：`<name>.contract.ts`、`index.tsx`、`<name>.demos.tsx`、`rules.md`
 */
export function checkFileSet(dir: string, kind: ContractDirKind): Violation[] {
  const name = basename(dir)
  const required =
    kind === 'component'
      ? [`${pascalCase(name)}.tsx`, `${name}.contract.ts`, `${name}.meta.ts`, `${name}.demos.tsx`, 'rules.md', 'index.ts']
      : [`${name}.contract.ts`, 'index.tsx', `${name}.demos.tsx`, 'rules.md']
  return required.filter((file) => !existsSync(join(dir, file))).map((file) => ({ dir, message: `缺少文件 ${file}` }))
}

/**
 * E1 的姊妹检查（Track F，final-review.md I3）：`<Name>.tsx` 不应该 import 同目录的
 * `<kebab>.contract.ts`——`componentMarkers` 需要的 name/version 应该从 `<kebab>.meta.ts` 拿。
 * 完整契约（zod props/variants/states/callbacks 的中文名与说明、`jsonSchema`）只有文档站/清单
 * 工具需要，不应该被渲染路径的运行时 bundle 连带打包。只对 component 类型（ui/biz）生效——
 * block（blocks 的楼层/骨架）的 `index.tsx` 需要完整的 `defineBlock`/`defineTemplate` 定义
 * （render/checks 等），本来就该 import 完整契约，不受这条约束。
 */
export function checkNoContractImportInComponent(dir: string, kind: ContractDirKind): Violation[] {
  if (kind !== 'component') return []
  const name = basename(dir)
  const tsxPath = join(dir, `${pascalCase(name)}.tsx`)
  if (!existsSync(tsxPath)) return []
  const text = readFileSync(tsxPath, 'utf8')
  const re = new RegExp(`from\\s+['"]\\./${name}\\.contract\\.js['"]`)
  if (!re.test(text)) return []
  return [{ dir, message: `${pascalCase(name)}.tsx 不应该 import 同目录的 ${name}.contract.ts（改用 ${name}.meta.ts 拿 name/version）` }]
}
