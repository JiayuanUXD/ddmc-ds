// rules.md 使用规则，按契约名索引（共享接口 B/C：每个组件/楼层/骨架目录都固定有一份 rules.md）。
// 目录名不能从契约名机械推出——骨架 `SecondaryTemplate` 的目录是 `templates/secondary/`，不是
// `secondary-template/`——所以不猜目录名，读每个 `*.contract.ts` 源码文本找它定义的契约名
// （`name: 'Xxx'`，PascalCase 与同目录下变体名等小写字符串区分开），配上同目录的 rules.md。
// 这里跑在浏览器/Vite 环境（`import.meta.glob`），拿到的是文件内容而不是文件系统路径，用不上
// `packages/page/scripts/component-scan.ts` 的 `buildComponentDirIndex`（node 端、按契约
// `source` 字段直接推导目录路径，阶段 3 任务 3）；两边解决的是同一类"目录名不能从契约名机械
// 推出"的问题，但运行环境不同、不能共用同一份实现。
const CONTRACT_NAME_RE = /\bname:\s*['"]([A-Z][A-Za-z0-9]*)['"]/

const contractFiles = import.meta.glob('../../../../packages/*/src/**/*.contract.ts', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>

const rulesFiles = import.meta.glob('../../../../packages/*/src/**/rules.md', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>

function dirOf(path: string): string {
  return path.slice(0, path.lastIndexOf('/'))
}

const rulesByContractName = new Map<string, string>()
for (const [path, text] of Object.entries(contractFiles)) {
  const match = CONTRACT_NAME_RE.exec(text)
  if (!match) continue
  const rulesPath = `${dirOf(path)}/rules.md`
  const rulesText = rulesFiles[rulesPath]
  if (rulesText) rulesByContractName.set(match[1]!, rulesText)
}

/** 契约英文名 → 该目录 rules.md 的原始 Markdown 文本；找不到返回 undefined */
export function rulesMdFor(contractName: string): string | undefined {
  return rulesByContractName.get(contractName)
}
