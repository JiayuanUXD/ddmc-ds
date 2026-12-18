import { describe, expect, it } from 'vitest'
import {
  createSdkPackageJson,
  createSdkReadme,
  DEFAULT_SDK_AUTHOR,
  DEFAULT_SDK_REPOSITORY_URL,
  normalizeGitUrlToHttp,
  SDK_PACKAGE_NAME,
  SDK_REGISTRY,
} from './package-manifest.js'

describe('normalizeGitUrlToHttp', () => {
  it('把常见 SSH 与 HTTPS git 地址规范化为 http(s) URL', () => {
    expect(normalizeGitUrlToHttp('git@git.example.com:team/repo.git')).toBe('https://git.example.com/team/repo.git')
    expect(normalizeGitUrlToHttp('ssh://git@ssh.github.com:443/org/repo.git')).toBe('https://ssh.github.com/org/repo.git')
    expect(normalizeGitUrlToHttp('https://github.com/org/repo.git')).toBe('https://github.com/org/repo.git')
    expect(normalizeGitUrlToHttp('')).toBeUndefined()
  })
})

describe('createSdkPackageJson', () => {
  it('生成可发布到公司内部源的 @ddmc-ds/sdk 清单，不含 private: true，且含 repository 与 author', () => {
    const pkg = createSdkPackageJson('0.1.0')
    expect(pkg.name).toBe(SDK_PACKAGE_NAME)
    expect(pkg.version).toBe('0.1.0')
    expect('private' in pkg).toBe(false)
    expect(pkg.repository).toEqual({ type: 'git', url: DEFAULT_SDK_REPOSITORY_URL })
    expect(pkg.author).toEqual(DEFAULT_SDK_AUTHOR)
    expect(pkg.publishConfig).toEqual({ registry: SDK_REGISTRY })
    expect(pkg.files).toEqual(['dist', 'README.md'])
    expect(Object.keys(pkg.exports)).toEqual(['./client', './contracts', './catalog', './styles.css'])
  })
})

describe('createSdkReadme', () => {
  it('包含内部源地址、安装方式与全部导出入口说明', () => {
    const readme = createSdkReadme()
    expect(readme).toContain(SDK_PACKAGE_NAME)
    expect(readme).toContain(SDK_REGISTRY)
    expect(readme).toContain(`${SDK_PACKAGE_NAME}/client`)
    expect(readme).toContain(`${SDK_PACKAGE_NAME}/styles.css`)
    expect(readme).toContain(`${SDK_PACKAGE_NAME}/contracts`)
    expect(readme).toContain(`${SDK_PACKAGE_NAME}/catalog`)
  })
})
