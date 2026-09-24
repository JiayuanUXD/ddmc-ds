// 扫描 src/icon/svg/ 下的图标目录，生成 src/icon/names.ts（IconName 联合 + ICON_NAMES）。
// 用法：pnpm --filter @ddmc-ds/ui gen:icons
import { readdirSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const SCRIPT_DIR = fileURLToPath(new URL('.', import.meta.url))
export const ICON_SVG_DIR = join(SCRIPT_DIR, '..', 'src', 'icon', 'svg')
export const ICON_NAMES_FILE = join(SCRIPT_DIR, '..', 'src', 'icon', 'names.ts')

/** 图标名 = svg/ 下的直接子目录名（如 "Right 2"，可能含空格） */
export function scanIconNames(dir: string): string[] {
  return readdirSync(dir)
    .filter((entry) => statSync(join(dir, entry)).isDirectory())
    .sort()
}

export function renderNamesFile(names: string[]): string {
  const union = names.map((n) => `  | ${JSON.stringify(n)}`).join('\n')
  const list = names.map((n) => `  ${JSON.stringify(n)},`).join('\n')
  return `// 由 \`pnpm --filter @ddmc-ds/ui gen:icons\`（packages/ui/scripts/gen-icon-names.ts）扫描 src/icon/svg/ 生成，请勿手改。

/** 图标名：与 src/icon/svg/<IconName>/ 目录一一对应，共 ${names.length} 个 */
export type IconName =
${union}

export const ICON_NAMES: readonly IconName[] = [
${list}
] as const
`
}

function main(): void {
  const names = scanIconNames(ICON_SVG_DIR)
  writeFileSync(ICON_NAMES_FILE, renderNamesFile(names), 'utf8')
  console.log(`[gen-icons] 已扫描 ${names.length} 个图标 → ${ICON_NAMES_FILE}`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main()
}
