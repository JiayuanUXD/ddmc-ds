// `pnpm images:optimize <文件或目录…> [--dry-run]`：把不符合体积规则的位图压缩到合规（规则见 src/images.ts）。
// 不透明的存 JPEG、有透明的存 WebP，宽度超限的等比缩到上限；已经合规的不动。
// 扩展名变了的（如 .png → .jpg）删掉旧文件，并自动改好 content/ 下全部 JSON 里的引用（页面配置与模拟数据的 { "$asset": "…" }、
// 素材来源清单 content/assets/PROVENANCE.json 的键）；
// 其它文件里还提到旧文件名的，列出来让人工（或 AI）改。路径相对运行命令时所在的目录。
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { basename, dirname, extname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { imageViolations, inspectImage, optimizeImage, RASTER_PATTERN } from '../src/images.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
const ASSETS_DIR = 'content/assets/'
const kb = (bytes: number): string => `${Math.round(bytes / 1024)} KB`

function collect(target: string, out: string[]): void {
  if (statSync(target).isDirectory()) {
    for (const name of readdirSync(target).sort()) collect(join(target, name), out)
  } else if (RASTER_PATTERN.test(target)) {
    out.push(target)
  }
}

/** content/ 下全部 JSON 里把 "旧路径" 换成 "新路径"（只换完整的字符串，值和键都换），返回改过的文件 */
function rewriteContentRefs(oldRef: string, newRef: string): string[] {
  const changed: string[] = []
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name)
      if (statSync(full).isDirectory()) walk(full)
      else if (name.endsWith('.json')) {
        const text = readFileSync(full, 'utf8')
        const next = text.split(JSON.stringify(oldRef)).join(JSON.stringify(newRef))
        if (next !== text) {
          writeFileSync(full, next)
          changed.push(relative(REPO_ROOT, full))
        }
      }
    }
  }
  walk(join(REPO_ROOT, 'content'))
  return changed
}

/** 其它还提到旧文件名的已跟踪文件（历史记录目录除外） */
function otherMentions(name: string): string[] {
  try {
    const out = execFileSync('git', ['grep', '-l', '-z', '-F', name, '--', '.', ':!docs/superpowers', ':!docs/handoff', ':!governance'], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
    })
    return out.split('\0').filter(Boolean)
  } catch {
    return [] // git grep 没找到时以 1 退出
  }
}

async function main(): Promise<number> {
  const args = process.argv.slice(2)
  const dryRun = args.includes('--dry-run')
  const targets = args.filter((a) => !a.startsWith('--'))
  if (targets.length === 0) {
    console.log('用法：pnpm images:optimize <文件或目录…> [--dry-run]\n例如：pnpm images:optimize content/assets/home')
    return 1
  }
  const cwd = process.env.INIT_CWD ?? process.cwd()
  const files: string[] = []
  for (const t of targets) {
    const full = resolve(cwd, t)
    if (!existsSync(full)) {
      console.error(`找不到：${t}`)
      return 1
    }
    collect(full, files)
  }

  let before = 0
  let after = 0
  let failed = 0
  const followUps = new Map<string, string[]>()
  for (const file of files) {
    const rel = relative(REPO_ROOT, file)
    const info = await inspectImage(file)
    const problems = imageViolations(info)
    if (problems.length === 0) continue
    const optimized = await optimizeImage(file, info)
    const target = join(dirname(file), `${basename(file, extname(file))}.${optimized.ext}`)
    const targetRel = relative(REPO_ROOT, target)
    const still = imageViolations(optimized.info)
    if (still.length > 0) {
      console.error(`✗ ${rel}：压缩后仍不合规（${still.join('；')}），需要裁切或换一张图`)
      failed++
      continue
    }
    if (target !== file && existsSync(target)) {
      console.error(`✗ ${rel}：要写的 ${targetRel} 已经存在，先处理重名`)
      failed++
      continue
    }
    const resized = optimized.info.width !== info.width ? `，${info.width}px → ${optimized.info.width}px 宽` : ''
    console.log(`${rel}  ${kb(info.bytes)} → ${targetRel}  ${kb(optimized.buffer.length)}${resized}（${problems.join('；')}）`)
    before += info.bytes
    after += optimized.buffer.length
    if (dryRun) continue
    writeFileSync(target, optimized.buffer)
    if (target !== file) {
      rmSync(file)
      if (rel.startsWith(ASSETS_DIR)) {
        const changed = rewriteContentRefs(rel.slice(ASSETS_DIR.length), targetRel.slice(ASSETS_DIR.length))
        if (changed.length > 0) console.log(`  已改引用：${changed.join('、')}`)
      }
      // 页面素材按相对 content/assets/ 的路径找（不同目录下有同名的 01.png），组件切图按文件名找
      const rest = otherMentions(rel.startsWith(ASSETS_DIR) ? rel.slice(ASSETS_DIR.length) : basename(file))
      if (rest.length > 0) followUps.set(rel, rest)
    }
  }

  if (before === 0 && failed === 0) {
    console.log(`检查了 ${files.length} 张图，都符合规则，没有要压缩的。`)
    return 0
  }
  if (before > 0) console.log(`\n${dryRun ? '（试运行，没有写文件）' : ''}合计 ${kb(before)} → ${kb(after)}`)
  if (followUps.size > 0) {
    console.log('\n这些文件还提到了旧文件名，请检查后改成新文件名：')
    for (const [rel, list] of followUps) console.log(`  ${rel}：${list.join('、')}`)
  }
  if (!dryRun && before > 0) console.log('\n改完后运行 pnpm check:pages 确认页面引用都对，有截图基准变化的逐张看过再更新。')
  return failed > 0 ? 1 : 0
}

process.exitCode = await main()
