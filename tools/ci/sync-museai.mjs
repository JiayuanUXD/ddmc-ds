#!/usr/bin/env node
// 构建最新 @ddmc-ds/sdk 与素材，自动同步到 museai 仓库；验证 typecheck / test / build 通过后推送触发 Vercel 部署。
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)))
const dryRun = process.argv.includes('--dry-run') || process.env.MUSEAI_SYNC_DRY_RUN === '1'
const forceVerify = process.argv.includes('--force')
const museaiBranch = process.env.MUSEAI_BRANCH ?? 'main'
const cacheRepoDir =
  process.env.MUSEAI_CACHE_DIR ?? path.join(os.homedir(), '.cache', 'ddmc-sync-museai', 'museai.git')
const authorName = process.env.MUSEAI_GIT_AUTHOR_NAME ?? 'jiayuan'
const authorEmail =
  process.env.MUSEAI_GIT_AUTHOR_EMAIL ?? '141123239+JiayuanUXD@users.noreply.github.com'

function run(cmd, args, { cwd = ROOT, env = {}, capture = false } = {}) {
  console.log(`\n$ (${path.basename(cwd)}) ${cmd} ${args.join(' ')}`)
  const result = spawnSync(cmd, args, {
    cwd,
    encoding: 'utf8',
    stdio: capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
    maxBuffer: 1 << 30,
    env: {
      ...process.env,
      COREPACK_ENABLE_DOWNLOAD_PROMPT: '0',
      ...env,
    },
  })
  if (capture) {
    process.stdout.write(result.stdout ?? '')
    process.stderr.write(result.stderr ?? '')
  }
  if (result.status !== 0) {
    throw new Error(`命令执行失败 (${result.status ?? 1})：${cmd} ${args.join(' ')}`)
  }
  return result.stdout ?? ''
}

function normalizePem(content) {
  const unescaped =
    content.includes('\\n') && !content.includes('\n') ? content.replace(/\\n/g, '\n') : content
  const normalized = unescaped.replace(/\r\n?/g, '\n').trim()
  return `${normalized}\n`
}

function resolveDeployKeyContent() {
  const keyFile = process.env.MUSEAI_SSH_KEY_FILE?.trim()
  if (keyFile && fs.existsSync(keyFile)) {
    return normalizePem(fs.readFileSync(keyFile, 'utf8'))
  }
  const raw = process.env.MUSEAI_SSH_KEY?.trim()
  if (!raw) return null
  if (!raw.includes('\n') && fs.existsSync(raw)) {
    return normalizePem(fs.readFileSync(raw, 'utf8'))
  }
  const pem = raw.includes('-----BEGIN') ? raw : Buffer.from(raw, 'base64').toString('utf8')
  return normalizePem(pem)
}

function listStagedPaths(museaiDir) {
  const output = run('git', ['diff', '--cached', '--name-only'], {
    cwd: museaiDir,
    capture: true,
  })
  return output.split('\n').map((line) => line.trim()).filter(Boolean)
}

function buildSshEnv(tmpDir) {
  const keyContent = resolveDeployKeyContent()
  if (!keyContent) return { GIT_TERMINAL_PROMPT: '0' }
  const keyPath = path.join(tmpDir, 'museai_deploy_key')
  fs.writeFileSync(keyPath, keyContent, { mode: 0o600 })
  return {
    GIT_TERMINAL_PROMPT: '0',
    GIT_SSH_COMMAND: [
      'ssh',
      `-i ${JSON.stringify(keyPath)}`,
      '-o IdentitiesOnly=yes',
      '-o BatchMode=yes',
      '-o StrictHostKeyChecking=accept-new',
      '-o ConnectTimeout=15',
      '-o ServerAliveInterval=15',
      '-o ServerAliveCountMax=3',
    ].join(' '),
  }
}

function repoCandidates() {
  return process.env.MUSEAI_REPO
    ? [process.env.MUSEAI_REPO]
    : [
        'ssh://git@ssh.github.com:443/JiayuanUXD/museai.git',
        'git@github.com:JiayuanUXD/museai.git',
      ]
}

function tryFetchCache(sshEnv) {
  if (!fs.existsSync(path.join(cacheRepoDir, 'HEAD'))) return null
  for (const url of repoCandidates()) {
    try {
      run(
        'git',
        [
          '-C',
          cacheRepoDir,
          'fetch',
          '--progress',
          '--depth=1',
          url,
          `+refs/heads/${museaiBranch}:refs/heads/${museaiBranch}`,
        ],
        { env: sshEnv },
      )
      return url
    } catch (error) {
      console.warn(`[sync-museai] 增量拉取缓存失败 (${url})：`, error instanceof Error ? error.message : error)
    }
  }
  return null
}

function seedBareCache(sshEnv, tmpDir) {
  fs.mkdirSync(path.dirname(cacheRepoDir), { recursive: true })
  const stagingDir = path.join(tmpDir, 'museai-cache-seed.git')
  let lastError
  for (let attempt = 1; attempt <= 2; attempt++) {
    for (const url of repoCandidates()) {
      fs.rmSync(stagingDir, { recursive: true, force: true })
      try {
        run(
          'git',
          [
            'clone',
            '--bare',
            '--progress',
            '--depth=1',
            '--single-branch',
            '--branch',
            museaiBranch,
            url,
            stagingDir,
          ],
          { env: sshEnv },
        )
        fs.rmSync(cacheRepoDir, { recursive: true, force: true })
        fs.cpSync(stagingDir, cacheRepoDir, { recursive: true })
        fs.rmSync(stagingDir, { recursive: true, force: true })
        return url
      } catch (error) {
        lastError = error
      }
    }
  }
  throw lastError
}

function prepareWorkingRepo(sshEnv, tmpDir, museaiDir) {
  let activeUrl = tryFetchCache(sshEnv)
  if (!activeUrl) {
    fs.rmSync(cacheRepoDir, { recursive: true, force: true })
    activeUrl = seedBareCache(sshEnv, tmpDir)
  }
  fs.rmSync(museaiDir, { recursive: true, force: true })
  run('git', ['clone', '--branch', museaiBranch, cacheRepoDir, museaiDir])
  run('git', ['remote', 'set-url', 'origin', activeUrl], { cwd: museaiDir })
  return activeUrl
}

async function main() {
  const deployKey = resolveDeployKeyContent()
  if (!deployKey && !dryRun) {
    console.log(
      '[sync-museai] 未检测到 MUSEAI_SSH_KEY / MUSEAI_SSH_KEY_FILE，跳过自动同步（请在 GitLab CI/CD 变量中配置可写 Deploy Key）。',
    )
    return
  }

  run('pnpm', ['tokens:build'])
  run('pnpm', ['manifest'])
  run('pnpm', ['check:pages'])
  run('pnpm', ['build:sdk'])

  const meta = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'dist-sdk/dist/catalog/meta.json'), 'utf8'),
  )
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ddmc-sync-museai-'))
  const museaiDir = path.join(tmpDir, 'museai')

  try {
    const sshEnv = buildSshEnv(tmpDir)
    const activeRepoUrl = prepareWorkingRepo(sshEnv, tmpDir, museaiDir)

    run('node', ['scripts/sync-ddmc-sdk.mjs'], {
      cwd: museaiDir,
      env: { DDMC_DS_DIR: ROOT },
    })

    run('git', ['add', '--', 'vendor/ddmc-sdk', 'public/ddmc-assets'], { cwd: museaiDir })
    const changed = listStagedPaths(museaiDir)
    const substantive = changed.filter((file) => file !== 'vendor/ddmc-sdk/dist/catalog/meta.json')
    if (substantive.length === 0 && !forceVerify) {
      console.log('\n[sync-museai] SDK 与静态素材无实质变更，跳过安装、提交与推送。')
      return
    }

    run('pnpm', ['install', '--frozen-lockfile'], {
      cwd: museaiDir,
      env: {
        npm_config_registry: process.env.MUSEAI_NPM_REGISTRY ?? 'https://registry.npmmirror.com',
      },
    })
    run('pnpm', ['typecheck'], { cwd: museaiDir })
    run('pnpm', ['test'], { cwd: museaiDir })
    if (process.env.MUSEAI_SYNC_RUN_BUILD === '1') {
      run('pnpm', ['build'], {
        cwd: museaiDir,
        env: {
          NEXT_PUBLIC_SUPABASE_URL:
            process.env.MUSEAI_BUILD_SUPABASE_URL ?? 'https://example.supabase.co',
          NEXT_PUBLIC_SUPABASE_ANON_KEY:
            process.env.MUSEAI_BUILD_SUPABASE_ANON_KEY ?? 'ci-placeholder-anon-key',
        },
      })
    }

    if (substantive.length === 0) {
      console.log('\n[sync-museai] --force 验证全部通过（无实质产物变化，不提交空变更）。')
      return
    }

    run('git', ['config', 'user.name', authorName], { cwd: museaiDir })
    run('git', ['config', 'user.email', authorEmail], { cwd: museaiDir })

    const message = `chore(sdk): sync ddmc-ds ${meta.gitCommit} (${meta.pageCount} pages, ${meta.blockCount} blocks)`
    run('git', ['commit', '-m', message], { cwd: museaiDir })

    if (dryRun) {
      console.log(`\n[sync-museai] --dry-run 模式验证通过，将提交：${message}`)
      return
    }

    run('git', ['push', '--progress', 'origin', `HEAD:${museaiBranch}`], {
      cwd: museaiDir,
      env: sshEnv,
    })
    run('git', ['push', cacheRepoDir, `HEAD:refs/heads/${museaiBranch}`], {
      cwd: museaiDir,
    })
    console.log(`\n[sync-museai] 已同步并推送至 ${activeRepoUrl} (${museaiBranch})：${message}`)
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  }
}

main().catch((error) => {
  console.error('\n[sync-museai] 同步失败：', error instanceof Error ? error.message : error)
  process.exit(1)
})
