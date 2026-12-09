export const SDK_PACKAGE_NAME = '@ddmc-ds/sdk'
export const SDK_REGISTRY = 'https://npm.ddxq.mobi/'
export const DEFAULT_SDK_REPOSITORY_URL = 'https://github.com/JiayuanUXD/ddmc-ds.git'
export const DEFAULT_SDK_AUTHOR = {
  name: 'liujiayuan',
  email: 'liujiayuan3370@100.me',
}

export function normalizeGitUrlToHttp(raw: string): string | undefined {
  const trimmed = raw.trim()
  if (!trimmed) return undefined
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  const sshScp = /^git@([^:]+):(.+)$/.exec(trimmed)
  if (sshScp) return `https://${sshScp[1]}/${sshScp[2]}`
  const sshUrl = /^ssh:\/\/git@([^/:]+)(?::\d+)?\/(.+)$/.exec(trimmed)
  if (sshUrl) return `https://${sshUrl[1]}/${sshUrl[2]}`
  return undefined
}

export interface SdkPackageOptions {
  repositoryUrl?: string
  author?: { name: string; email: string }
}

export function createSdkPackageJson(version: string, options: SdkPackageOptions = {}) {
  const repositoryUrl = options.repositoryUrl ?? DEFAULT_SDK_REPOSITORY_URL
  const author = options.author ?? DEFAULT_SDK_AUTHOR

  return {
    name: SDK_PACKAGE_NAME,
    version,
    description: '叮咚买菜移动端设计系统预编译 SDK（页面渲染、楼层与骨架、契约校验与目录）',
    type: 'module',
    repository: {
      type: 'git',
      url: repositoryUrl,
    },
    author,
    files: ['dist', 'README.md'],
    sideEffects: ['./dist/styles.css'],
    exports: {
      './client': { types: './dist/client.d.ts', default: './dist/client.mjs' },
      './contracts': { types: './dist/contracts.d.ts', default: './dist/contracts.mjs' },
      './catalog': { types: './dist/catalog/index.d.ts', default: './dist/catalog/index.mjs' },
      './styles.css': './dist/styles.css',
    },
    peerDependencies: {
      react: '^19.0.0',
      'react-dom': '^19.0.0',
      zod: '^4.0.0',
    },
    publishConfig: {
      registry: SDK_REGISTRY,
    },
  }
}

export function createSdkReadme(): string {
  return `# ${SDK_PACKAGE_NAME}

叮咚买菜移动端设计系统的预编译 SDK，包含页面渲染器、全部楼层与骨架、作用域隔离的样式、契约校验和目录数据。

## 配置内部源并安装

在项目根目录的 \`.npmrc\` 中指定 \`@ddmc-ds\` 作用域走公司内部 npm 仓库：

\`\`\`ini
@ddmc-ds:registry=${SDK_REGISTRY}
\`\`\`

然后安装 SDK 及宿主依赖（React 19 与 Zod 4）：

\`\`\`bash
npm install ${SDK_PACKAGE_NAME} react react-dom zod
\`\`\`

## 导出入口

| 入口 | 用途 | 运行环境 |
|---|---|---|
| \`${SDK_PACKAGE_NAME}/client\` | \`PageView\`、\`DeviceShell\`、\`registry\`、\`showToast\` | 浏览器（React 19） |
| \`${SDK_PACKAGE_NAME}/styles.css\` | 设计变量与组件样式（已做作用域隔离，不污染宿主样式） | 浏览器 |
| \`${SDK_PACKAGE_NAME}/contracts\` | \`validatePage\`、\`pageConfigSchema\`、\`contractRegistry\` 等校验与引用解析工具 | Node / 浏览器 |
| \`${SDK_PACKAGE_NAME}/catalog\` | 基准页面模板、模拟数据、楼层索引、素材出处与元信息 | Node / 浏览器 |

## 基本用法

\`\`\`tsx
import '${SDK_PACKAGE_NAME}/styles.css'
import { DeviceShell, PageView, registry } from '${SDK_PACKAGE_NAME}/client'
import { MOCKS, getBasePage } from '${SDK_PACKAGE_NAME}/catalog'

export function Preview() {
  const config = getBasePage('home')
  const content = {
    mocks: MOCKS,
    assetUrl: (assetPath: string) => \`/assets/\${assetPath}\`,
  }

  return (
    <DeviceShell>
      <PageView config={config} registry={registry} content={content} />
    </DeviceShell>
  )
}
\`\`\`
`
}
