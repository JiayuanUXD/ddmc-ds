// 与旧仓库解耦的守卫（2026-10-09 设计负责人：「可以理解为两个独立项目，不再产生关系」）。
// 现行内容里不再出现那个旧仓库的名字（大小写不敏感），也没有任何代码、脚本或配置去读本机的旧仓库目录。
//
// 扫描范围（解耦修复轮 1，评审 I-3）：git 跟踪的全部文件，加上未被 .gitignore 忽略的新文件——根目录的
// package.json、scripts/、.github/、CLAUDE.md 等以后新增的文件都在内。只排除两类：
//   1. 历史记录（current-files.ts 的 HISTORY：docs/superpowers/、docs/handoff/、governance/ 下的四个记录目录），原样保留；
//   2. 逐行白名单（下面的 LINE_ALLOWLIST）：只放行列出的那几行，按整行精确匹配（比对整行文字的 sha256），
//      同一文件里新增或改写的行照常检查。
// node_modules 与未入库的构建产物（dist/、dist-manifest/、dist-html/ 等）被 .gitignore 忽略，自然不在其中；
// 入库的 packages/tokens/dist 照样检查。用字符串拼接绕开检查（如 'dd' + 'ds'）属于固有局限，不在守卫能力之内。
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { HISTORY, isHistory, listFiles, readText } from './current-files.js'

// 旧仓库名按字符拼出来，免得本文件自己命中自己
const NAME = ['d', 'd', 'd', 's'].join('')
const NAME_RE = new RegExp(NAME, 'i')

const sha256 = (line: string): string => createHash('sha256').update(line, 'utf8').digest('hex')

/**
 * 逐行白名单：只放行下面列出的行，按整行精确匹配（整行文字的 sha256，含缩进）。每一行的原文、行号与
 * 哈希列在证据目录的 whitelist.md；改了这些行的任何一个字，哈希就对不上，守卫会报出来。
 * - 治理种子：种子文字是历史决定与待确认项的原文，`pnpm governance check` 拿它与 governance/ 里记录在案的
 *   内容比对摘要——改一个字，已决定的项可能回到待确认、漂移守卫会报警，所以这些行保持原样；
 *   种子里以后新加的文字照常检查，不能再写旧仓库名。
 * - 触控热区测试：表里的 `reason` 字符串必须与 seeds-phase5.ts 的 TOUCH_TARGET_EXCEPTIONS 逐字相同
 *   （tools/governance/test/seeds-phase5.test.ts 逐条比对），种子不改，这几行也就不能改。
 */
const LINE_ALLOWLIST: Record<string, { reason: string; sha256: string[] }> = {
  'tools/governance/src/seeds-phase1.ts': {
    reason: '阶段 1 待确认项 tokens.provisional 的 summary 原文（说明暂定值的来历）',
    sha256: ['d929d7b383644662e85ae8b1b9dc2cc45f5a9212cd359eb6a906844f05798972'],
  },
  'tools/governance/src/seeds-phase3.ts': {
    reason: '阶段 3 待确认项与代为决定项的原文（弹窗自研、视觉证据规则、图标族、视觉归一化）',
    sha256: [
      '3dbc2e861891eb6ef3e4175b3fad5bc8ef94af658a5a90d76257058b6ffd25fd',
      'cf0a910c81166a0f37b68668f19aaafe7de8dfc8d810234dc39f991e08c47cc0',
      'a4d4d62b0584ab6e1300aeee76a109e8164e2716922d743ea12e39a42869dbc0',
      '3360b92317f6ac7c9ef3bf1f5c87c3890a04e6e8a44dcdced6c13e3a16b2544b',
      'a831e57a75d774dc1a39fd7b1198af46aa72a0dcbdaae2a289267ebc2252449b',
      '1208d6c50d2cec87730734e67437569686445e7fe153012969fc8605bceb9fee',
      '3ef4e9bffbc1dd2190e43ccdf1054d55f2814780ef432961111d1ddad4fea7ad',
    ],
  },
  'tools/governance/src/seeds-phase5.ts': {
    reason: '阶段 5 触控热区例外、黑金卡删除、状态栏高度、标题栏高度、订单时间轴等决定与待确认项的原文',
    sha256: [
      '4d28fdca93d1d9b3645156a267c20754254189e0235b6bb597dac15f657ef6e5',
      '741847b6c26248e6f1b78165416d3db27646c12dad586a149d57af60f1f548b8',
      '7f3286e57f84049f71d9807d49d98a016be79dff245a0fbeae280ea33094e1cc',
      '2ced100a81a64a1d704f50679e012056cbd864ea03bd4c638849d5e2b17249be',
      '6293d1569164e0247c6bf2d74ddfd0c6d1723c00954a378300d3a81c40d85f56',
      'ddeb1ce0a23d8a14fade410c8707fa93e90b5681d8dc88768ca3b76d3487beb1',
      'c6782d943446e0710cbc11de4a10d6754010261e5187a9a3a640b31287983b4c',
      '27dfd9286bfeaec6632938947b412e30af1b60ced3dead9865dfa73bce86e0d7',
      '36a586b0fa9f27d200ca1768d934340b8d3fb056d91b8b3fc7bd7e61082684bc',
      'f1f815c1ab0413fca4dc6475c7073dce056c0c72e89a069080776ec4c393e4f4',
      '21f092ff5685d51496d1f1fbf20e6eea1e59a371feca354a0148035010b17979',
      '7dc9ccf4928cc2dd85786f5fb568bbf53ee89c23c126664797c231f068fa5a92',
      '6b99b56b64e835539fcd56c85c9be85c9f07530c8e40b20f4b82ea29be7583b8',
      '9c975a7daea7d4a163a87ed6b073dc5d3f919b6ebef729fe64c1e2f2e7e08fb9',
      '3adad13ffb4047d0bd58f73fff8470e9f97fced1e19cbd3066001d8a46ef87d5',
      'cbea25e7c166690b5b9d6c2f113234e51d6e468d2d169788737c025899c2a5d8',
      '25caefbbdad69dc47cc37fe88f1f14c5cf5cbf6cabd8f628c08723efe0f4b485',
      '4d6115109c823783b3cc6c7617ca872a8035e603439bc7c2ada9951256bf7752',
      '1e52b20642f3c788e9d4a15974dbd275ed3c4c67e6c16dec342a86bbf0b8c8f7',
    ],
  },
  'packages/blocks/test/browser/touch-targets.test.tsx': {
    reason: '触控热区例外的原因字符串与治理种子 seeds-phase5.ts 逐字相同（seeds-phase5.test.ts 比对）',
    sha256: [
      'cf7881c298618294e5cf46724e3f781bec81098b2416eff4c0512538d95b614e',
      '7f20bc6fea09b841e05569da2f24e42310f6488ef79e55faf4d5017a4dd71ab6',
      'fb05e46110ad060c9e631fcd05b0cf839ec960a578343ef6b127ffa67bb161cb',
      '7cc9a699a723dbf7437beab2a4ea83d4950549e318ef58ef6c07778c14d7647b',
    ],
  },
}

const allowed = (rel: string, line: string): boolean => LINE_ALLOWLIST[rel]?.sha256.includes(sha256(line)) ?? false

const allFiles = listFiles({ allFiles: true })
const files = listFiles()

describe('与旧仓库解耦：现行内容不再提它', () => {
  it('扫描范围是全部现行文件：根目录文件与各目录都在，历史记录目录被排除且确实存在（防止路径写错让守卫空转）', () => {
    expect(files.length).toBeGreaterThan(1000)
    for (const rel of ['README.md', 'package.json', 'pnpm-workspace.yaml', '.gitignore', 'tsconfig.base.json']) expect(files, rel).toContain(rel)
    for (const dir of ['packages/', 'apps/', 'tools/', 'content/', 'census/', 'docs/guides/', 'docs/conventions/']) {
      expect(files.some((f) => f.startsWith(dir)), dir).toBe(true)
    }
    expect(files.some(isHistory)).toBe(false)
    for (const prefix of Object.keys(HISTORY)) expect(allFiles.some((f) => f.startsWith(prefix)), prefix).toBe(true)
  })

  it('文件路径与文件内容都不出现旧仓库名（大小写不敏感），只有逐行白名单里的行例外', () => {
    const offenders: string[] = []
    for (const rel of files) {
      if (NAME_RE.test(rel)) {
        offenders.push(`${rel}（路径）`)
        continue
      }
      const text = readText(rel)
      if (text === null) continue
      const hits = text.split('\n').flatMap((line, i) => (NAME_RE.test(line) && !allowed(rel, line) ? [i + 1] : []))
      if (hits.length > 0) offenders.push(`${rel}:${hits.slice(0, 5).join(',')}${hits.length > 5 ? ` 等 ${hits.length} 行` : ''}`)
    }
    expect(offenders).toEqual([])
  })

  it('逐行白名单的每一项都还用得上：文件还在、每个哈希都恰好对上文件里的一行（对不上就该更新或移出白名单）', () => {
    for (const [rel, entry] of Object.entries(LINE_ALLOWLIST)) {
      expect(files, rel).toContain(rel)
      const hashes = (readText(rel) ?? '').split('\n').map(sha256)
      for (const h of entry.sha256) expect(hashes.filter((x) => x === h).length, `${rel} ${h}`).toBe(1)
    }
  })

  it('没有任何代码、脚本或配置引用本机的旧仓库目录（白名单里的行也查带引号的路径字面量）', () => {
    // 带引号的路径字面量：配置里的根目录、脚本里的默认路径、join(…, 'App/<旧仓库>') / join(…, 'App', '<旧仓库>')
    const quoted: RegExp[] = [
      new RegExp(`['"\`]~/App/${NAME}`, 'i'),
      new RegExp(`['"\`]App/${NAME}['"\`/]`, 'i'),
      new RegExp(`['"\`]App['"\`]\\s*,\\s*['"\`]${NAME}['"\`]`, 'i'),
      // 指定旧仓库根目录的配置键与环境变量
      new RegExp(`${NAME}(?:Root|_DIR|_ROOT)\\b`, 'i'),
    ]
    // 不带引号的家目录路径（shell 脚本、CI 配置、说明文件里的命令）
    const bare = new RegExp(`(?:~|\\$HOME|\\$\\{HOME\\}|/Users/[^/\\s]+)/App/${NAME}`, 'i')
    const offenders: string[] = []
    for (const rel of files) {
      const text = readText(rel)
      if (text === null) continue
      text.split('\n').forEach((line, i) => {
        if (quoted.some((p) => p.test(line)) || (bare.test(line) && !allowed(rel, line))) offenders.push(`${rel}:${i + 1}`)
      })
    }
    expect(offenders).toEqual([])
  })
})
