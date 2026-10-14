// 「现行内容」的文件清单：git 跟踪的全部文件，加上未被 .gitignore 忽略的新文件，只排除历史记录。
// node_modules 与未入库的构建产物（dist/、dist-manifest/、dist-html/ 等）被 .gitignore 忽略，自然不在其中；
// 入库的 packages/tokens/dist 照样算现行内容。independent-repo.test.ts 与 figma-nodes.test.ts 共用。
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

/**
 * 历史记录：原样保留，不算现行内容。按目录前缀排除，每一项写明是什么。
 * governance/ 只排除四个记录目录，不整个排除——以后在 governance/ 根目录新增的说明文件照样检查。
 */
export const HISTORY: Record<string, string> = {
  'docs/superpowers/': '过程记录的说明（方案、计划、验收记录与证据本身 2026-10-14 起不入库，见 docs/superpowers/README.md）',
  'governance/census/': '已提交的普查目录（普查当时的取值记录与报告；coverage.json/md 只经 pnpm tokens:coverage 重写）',
  'governance/decisions/': '已决定项（只经 pnpm governance CLI 写入）',
  'governance/pending/': '待确认项（只经 pnpm governance CLI 写入）',
  'governance/evidence/': '治理决定引用的证据原文',
}

export function isHistory(rel: string): boolean {
  return Object.keys(HISTORY).some((prefix) => rel.startsWith(prefix))
}

/** 全部现行文件（相对仓库根，排好序）；allFiles 为 true 时连历史记录一起返回 */
export function listFiles({ allFiles = false }: { allFiles?: boolean } = {}): string[] {
  const out = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  })
  return [...new Set(out.split('\0').filter(Boolean))]
    .filter((f) => existsSync(join(REPO_ROOT, f)))
    .filter((f) => allFiles || !isHistory(f))
    .sort()
}

/** 前 8000 字节里有 NUL 字节就当二进制文件（图片、字体），返回 null，只查路径不查内容 */
export function readText(rel: string): string | null {
  const buf = readFileSync(join(REPO_ROOT, rel))
  if (buf.subarray(0, 8000).includes(0)) return null
  return buf.toString('utf8')
}
