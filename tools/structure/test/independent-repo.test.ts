// 与旧仓库解耦的守卫（2026-10-09 设计负责人：「可以理解为两个独立项目，不再产生关系」）。
// 现行目录里不再出现那个旧仓库的名字（大小写不敏感），也没有任何代码去读本机的旧仓库目录。
// 历史记录（docs/superpowers/、governance/、docs/handoff/）不在扫描范围内，原样保留。
//
// 扫描范围：packages、apps、tools、content、census（代理普查的离线输入，tools/figma 会读它）、README.md、
// docs/guides、docs/conventions。文件清单取 git 跟踪的文件加上未被忽略的新文件，因此 node_modules、
// 未入库的构建产物（dist/、dist-manifest/、dist-html/ 等）自然不在其中；入库的 packages/tokens/dist 照样检查。
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
const SCOPE = ['packages', 'apps', 'tools', 'content', 'census', 'README.md', 'docs/guides', 'docs/conventions']

// 旧仓库名按字符拼出来，免得本文件自己命中自己
const NAME = ['d', 'd', 'd', 's'].join('')
const NAME_RE = new RegExp(NAME, 'i')

/**
 * 白名单：治理种子文字。种子里的文字是历史决定与待确认项的原文，`pnpm governance check` 拿它与
 * governance/ 里记录在案的内容比对摘要——改一个字，已决定的项可能回到待确认、漂移守卫会报警，
 * 所以这三个文件保持原样（治理 JSON 只经 CLI 追加，不改种子文字）。
 */
const ALLOWLIST: Record<string, string> = {
  'tools/governance/src/seeds-phase1.ts': '阶段 1 待确认项 tokens.provisional 的 summary 原文（说明暂定值的来历）',
  'tools/governance/src/seeds-phase3.ts': '阶段 3 待确认项与代为决定项的原文（弹窗自研、视觉证据规则、图标族、视觉归一化）',
  'tools/governance/src/seeds-phase5.ts': '阶段 5 触控热区例外、黑金卡删除、状态栏高度、标题栏高度、订单时间轴等决定与待确认项的原文',
}

/**
 * 逐行白名单：触控热区例外表里的 `reason` 字符串必须与治理种子 seeds-phase5.ts 的 TOUCH_TARGET_EXCEPTIONS
 * 逐字相同（tools/governance/test/seeds-phase5.test.ts 逐条比对），种子不改，这几条原因也就不能改。
 * 只放行「reason 字符串原文也出现在种子文件里」的行，同一文件的其它行照常检查。
 */
const LINE_ALLOWLIST: Record<string, { reason: string; allows: (line: string) => boolean }> = {
  'packages/blocks/test/browser/touch-targets.test.tsx': {
    reason: '触控热区例外的原因字符串与治理种子 seeds-phase5.ts 逐字相同（seeds-phase5.test.ts 比对）',
    allows: (line) => {
      const m = /reason: '([^']+)'/.exec(line)
      return m !== null && readFileSync(join(REPO_ROOT, 'tools/governance/src/seeds-phase5.ts'), 'utf8').includes(m[1]!)
    },
  },
}

function listFiles(): string[] {
  const out = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', ...SCOPE], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  })
  return [...new Set(out.split('\0').filter(Boolean))].filter((f) => existsSync(join(REPO_ROOT, f))).sort()
}

/** 前 8000 字节里有 NUL 字节就当二进制文件（图片、字体），只查路径不查内容 */
function readText(rel: string): string | null {
  const buf = readFileSync(join(REPO_ROOT, rel))
  if (buf.subarray(0, 8000).includes(0)) return null
  return buf.toString('utf8')
}

const files = listFiles()

describe('与旧仓库解耦：现行目录不再提它', () => {
  it('扫描范围里确实有文件（防止 git ls-files 的路径写错让守卫空转）', () => {
    expect(files.length).toBeGreaterThan(1000)
    for (const dir of ['packages/', 'apps/', 'tools/', 'content/', 'census/', 'docs/guides/', 'docs/conventions/']) {
      expect(files.some((f) => f.startsWith(dir)), dir).toBe(true)
    }
    expect(files).toContain('README.md')
  })

  it('文件路径与文件内容都不出现旧仓库名（大小写不敏感），白名单除外', () => {
    const offenders: string[] = []
    for (const rel of files) {
      if (NAME_RE.test(rel)) {
        offenders.push(`${rel}（路径）`)
        continue
      }
      if (rel in ALLOWLIST) continue
      const text = readText(rel)
      if (text === null) continue
      const lines = text.split('\n')
      const lineAllow = LINE_ALLOWLIST[rel]
      const hits = lines.flatMap((line, i) => (NAME_RE.test(line) && !lineAllow?.allows(line) ? [i + 1] : []))
      if (hits.length > 0) offenders.push(`${rel}:${hits.slice(0, 5).join(',')}${hits.length > 5 ? ` 等 ${hits.length} 行` : ''}`)
    }
    expect(offenders).toEqual([])
  })

  it('白名单里的每个文件都还存在、而且确实还含旧仓库名（不含了就该移出白名单）', () => {
    for (const rel of Object.keys(ALLOWLIST)) {
      expect(files, rel).toContain(rel)
      expect(NAME_RE.test(readText(rel) ?? ''), rel).toBe(true)
    }
  })

  it('逐行白名单确实还用得上：每个文件里都有被放行的行（用不上了就该删掉这条白名单）', () => {
    for (const [rel, entry] of Object.entries(LINE_ALLOWLIST)) {
      const lines = (readText(rel) ?? '').split('\n').filter((line) => NAME_RE.test(line))
      expect(lines.length, rel).toBeGreaterThan(0)
      expect(lines.every((line) => entry.allows(line)), `${rel} 里有不在逐行白名单范围内的行`).toBe(true)
    }
  })

  it('没有任何代码或配置引用本机的旧仓库目录（白名单文件也查）', () => {
    const CODE = /\.(?:[cm]?[jt]sx?|json|ya?ml)$/
    const patterns: RegExp[] = [
      // 以 ~/App/<旧仓库> 开头的字符串字面量（配置里的根目录、脚本里的默认路径）
      new RegExp(`['"\`]~/App/${NAME}`, 'i'),
      // join(homedir(), 'App/<旧仓库>') 或 join(…, 'App', '<旧仓库>')
      new RegExp(`['"\`]App/${NAME}['"\`/]`, 'i'),
      new RegExp(`['"\`]App['"\`]\\s*,\\s*['"\`]${NAME}['"\`]`, 'i'),
      // 指定旧仓库根目录的配置键与环境变量
      new RegExp(`${NAME}(?:Root|_DIR|_ROOT)\\b`, 'i'),
    ]
    const offenders: string[] = []
    for (const rel of files) {
      if (!CODE.test(rel)) continue
      const text = readText(rel)
      if (text === null) continue
      text.split('\n').forEach((line, i) => {
        if (patterns.some((p) => p.test(line))) offenders.push(`${rel}:${i + 1}`)
      })
    }
    expect(offenders).toEqual([])
  })
})
