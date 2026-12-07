# npm 包

外部 React 项目不需要克隆整个设计系统仓库，可以通过公司内部 npm 仓库安装预编译好的 `@ddmc-ds/sdk`，直接渲染页面、校验页面配置或读取楼层目录。

内部仓库地址：`https://npm.ddxq.mobi/`

## 可用的包

| 包名 | 内容 | 适用场景 |
|---|---|---|
| `@ddmc-ds/sdk` | 预编译的页面渲染器、全部楼层与骨架、作用域隔离的样式、契约校验工具、基准页与楼层目录 | 在外部前端应用、预览工作台或 AI 页面生成平台中接入叮咚设计系统 |

仓库里的其它子包（`@ddmc-ds/tokens`、`@ddmc-ds/ui`、`@ddmc-ds/biz`、`@ddmc-ds/blocks`、`@ddmc-ds/page`）目前仍是仓库内部工作区包，尚未单独发布。

## 环境要求

- React 19（`react`、`react-dom` `^19.0.0`）
- Zod 4（`zod` `^4.0.0`）
- 能访问公司内部 npm 仓库 `https://npm.ddxq.mobi/`

## 配置内部源并安装

推荐在项目根目录的 `.npmrc` 里只把 `@ddmc-ds` 作用域指向内部源，不影响其它公共依赖的下载：

```text
@ddmc-ds:registry=https://npm.ddxq.mobi/
```

配置好后即可安装（任选你常用的包管理器）：

```bash
npm install @ddmc-ds/sdk
```

```bash
pnpm add @ddmc-ds/sdk
```

如果项目里还没有装宿主依赖，一并装上：

```bash
npm install react react-dom zod
```

## 导出入口

| 入口 | 导出内容 | 运行环境 |
|---|---|---|
| `@ddmc-ds/sdk/client` | `PageView`、`DeviceShell`、`registry`、`showToast` | 浏览器（React） |
| `@ddmc-ds/sdk/styles.css` | 设计变量、图标与组件样式，已做作用域隔离，不会污染宿主页面样式 | 浏览器 |
| `@ddmc-ds/sdk/contracts` | `validatePage`、`pageConfigSchema`、`contractRegistry`、`applyState`、`resolveRefs`、`blockLabel` 等 | Node / 浏览器 |
| `@ddmc-ds/sdk/catalog` | `PAGE_TEMPLATES`、`MOCKS`、`BLOCKS_INDEX`、`ASSETS_PROVENANCE`、`SDK_META`、`getBasePage`、`hasBasePage` | Node / 浏览器 |

## 基本用法

### 渲染页面预览

```tsx
import '@ddmc-ds/sdk/styles.css'
import { DeviceShell, PageView, registry } from '@ddmc-ds/sdk/client'
import { MOCKS, getBasePage } from '@ddmc-ds/sdk/catalog'

export function PagePreview() {
  const config = getBasePage('home')
  const content = {
    mocks: MOCKS,
    assetUrl: (assetPath: string) => `/ddmc-assets/${assetPath}`,
  }

  return (
    <DeviceShell>
      <PageView config={config} registry={registry} content={content} />
    </DeviceShell>
  )
}
```

### 校验页面配置（服务端 / Node 可用）

```ts
import { contractRegistry, validatePage } from '@ddmc-ds/sdk/contracts'
import { MOCKS } from '@ddmc-ds/sdk/catalog'

const issues = validatePage(pageConfig, contractRegistry, {
  mocks: MOCKS,
  assetUrl: (assetPath) => `/ddmc-assets/${assetPath}`,
})
```

页面配置的完整字段和写法见指南里的[写页面配置](/guides/page-config)。

## Agent 调用与使用教程

`@ddmc-ds/sdk` 的 `catalog` 与 `contracts` 两个入口是纯 Node 安全的，不依赖浏览器或 React，专门适合给 AI 编程助手或 Agent 应用接入，形成「**查目录 → 拼配置 → 自动校验修复 → 渲染预览**」的闭环。

### 方式一：给 AI 编程助手使用（Claude Code / Cursor / WorkBuddy）

在已经安装好 `@ddmc-ds/sdk` 的外部项目里，可以把下面这段说明放进项目的 `AGENTS.md`，或在对话开头直接发给 AI：

```text
本项目已安装公司内部 npm 包 @ddmc-ds/sdk（源地址 https://npm.ddxq.mobi/）。
帮我搭建或修改叮咚移动端页面时，请严格遵守以下流程：
1. 只使用 @ddmc-ds/sdk 导出的能力，不要手写或编造设计系统组件。
2. 先读取 @ddmc-ds/sdk/catalog：
   - 从 PAGE_TEMPLATES 找最接近的基准页，用 getBasePage(id) 作为初始配置；
   - 从 BLOCKS_INDEX 挑选楼层，优先使用 ready === true 的楼层，按 compactSchema、rules 和 variants 填写参数；
   - 模拟数据从 MOCKS 取，图片路径只使用 ASSETS_PROVENANCE 中已登记的素材。
3. 生成或修改页面配置后，必须用 @ddmc-ds/sdk/contracts 的 validatePage 校验，
   按中文报错（code、path、message、hint）把所有 level === 'error' 的问题修到 0 个。
4. 页面预览统一引入 @ddmc-ds/sdk/styles.css，使用 @ddmc-ds/sdk/client 的 DeviceShell 和 PageView 渲染。
```

如果外部项目还没装包，先让 AI 在项目根目录建 `.npmrc` 写入 `@ddmc-ds:registry=https://npm.ddxq.mobi/`，再运行 `npm install @ddmc-ds/sdk react react-dom zod`。

### 方式二：在 Agent 应用里以代码方式调用

如果你在搭建 AI 生成页面的工作台或 Agent 服务，建议把 SDK 的能力拆成三个步骤暴露给大模型（作为 System Prompt 上下文或 Tool）：

#### 1. 提供楼层目录、基准页与合法素材清单

先从 `@ddmc-ds/sdk/catalog` 读取结构化数据，过滤出可以直接使用的楼层，减少模型编造字段的概率：

```ts
import {
  ASSETS_PROVENANCE,
  BLOCKS_INDEX,
  MOCKS,
  PAGE_TEMPLATES,
  getBasePage,
} from '@ddmc-ds/sdk/catalog'

// 只给 Agent 展示已就绪的楼层（至少有基准页验证、示例取值和「什么时候用」说明）
const readyBlocks = BLOCKS_INDEX.filter((block) => block.ready)

// 组装精简目录供 Agent 选型（按需再查 compactSchema 与 variants）
const blockSummaries = readyBlocks.map((block) => ({
  name: block.name,
  label: block.label,
  summary: block.summary,
  slots: block.slots,
  rules: block.rules,
}))

// 列出可选的基准页模板和已登记素材路径
const availablePages = PAGE_TEMPLATES
const availableAssets = Object.keys(ASSETS_PROVENANCE)
const baseHomePage = getBasePage('home')
```

`BLOCKS_INDEX` 里每个楼层都带 `ready`、`pageCount` 和 `missing` 字段：当 `ready` 为 `false` 时，`missing` 会标出缺少的是基准页（`page`）、示例（`variant`）还是场景说明（`whenToUse`），便于过滤或人工补充。

#### 2. 用契约校验构建「生成 → 校验 → 自动修复」循环

模型输出页面配置 JSON 后，在服务端直接调用 `@ddmc-ds/sdk/contracts` 的 `validatePage` 校验；有错误时把中文报错回传给模型修正，直到没有错误为止：

```ts
import {
  contractRegistry,
  validatePage,
  type Issue,
} from '@ddmc-ds/sdk/contracts'
import { MOCKS } from '@ddmc-ds/sdk/catalog'

export function checkAgentPage(config: unknown) {
  const issues = validatePage(
    config,
    contractRegistry,
    {
      mocks: MOCKS,
      assetUrl: (assetPath) => `/ddmc-assets/${assetPath}`,
    },
    {
      // 如允许 Agent 使用外部图床或动态生成的图片地址，可按需放行
      allowImageUrl: (url) => url.startsWith('https://'),
    },
  )

  const errors = issues.filter((item) => item.level === 'error')
  return { ok: errors.length === 0, errors, warnings: issues.filter((item) => item.level === 'warning') }
}

// 把校验结果整理成模型容易理解的修复提示
export function formatIssuesForAgent(issues: Issue[]): string {
  return issues
    .map((issue) => {
      const tip = issue.hint ? `（建议：${issue.hint}）` : ''
      return `- [${issue.code}] ${issue.path}：${issue.message}${tip}`
    })
    .join('\n')
}
```

也可以配合 `@ddmc-ds/sdk/contracts` 导出的 `blockLabel(type)` 和 `propPathLabel(type, prop)` 把英文楼层名、字段路径转换成中文标签，展示在工作台界面上。

#### 3. 前端渲染与交互状态切换

校验通过后，将 `config` 传给浏览器端的 `PageView` 即可实时渲染，并支持切换页面状态、深浅色和监听跳转事件：

```tsx
import '@ddmc-ds/sdk/styles.css'
import { useState } from 'react'
import { DeviceShell, PageView, registry } from '@ddmc-ds/sdk/client'
import { MOCKS } from '@ddmc-ds/sdk/catalog'
import type { PageConfig } from '@ddmc-ds/sdk/contracts'

export function AgentPageStage({ config }: { config: PageConfig }) {
  const [state, setState] = useState(config.defaultState)
  const [theme, setTheme] = useState<'light' | 'dark'>('light')

  return (
    <DeviceShell>
      <PageView
        config={config}
        registry={registry}
        content={{
          mocks: MOCKS,
          assetUrl: (assetPath) => `/ddmc-assets/${assetPath}`,
        }}
        state={state}
        theme={theme}
        onNavigate={(to) => console.log('页面跳转：', to)}
        onIssue={(issue) => console.warn('运行时提示：', issue)}
      />
    </DeviceShell>
  )
}
```

### 和其它 AI 能力怎么配合

- **在外部应用或 Agent 平台中集成**：安装本页的 `@ddmc-ds/sdk`，直接通过代码读取目录、校验配置和渲染页面。
- **零仓库依赖快速生成单文件 HTML 高保真原型**：安装 `ddapp` 技能包，见 [Agent Skills](/start/agent-skills)。
- **给网页版 AI 聊天工具补充设计系统背景**：提供文档站生成的纯文本副本，见 [LLM 文档](/start/llms-txt)。

## 构建与发布（维护者）

在本仓库内更新楼层、组件或设计变量后，可以重新构建并发布到内部源：

1. 首次发包前，先在终端登录公司内部 npm 仓库：

   ```bash
   npm login --registry https://npm.ddxq.mobi/
   ```

2. 演练构建和打包内容（不会真的上传）：

   ```bash
   pnpm publish:sdk -- --dry-run
   ```

3. 确认无误后正式构建并发布（命令会自动先执行 `pnpm manifest` 和 `pnpm build:sdk`；如果改过设计变量源文件，请先执行 `pnpm tokens:build`）：

   ```bash
   pnpm publish:sdk
   ```

需要发布新版本时，可先更新 `packages/page/package.json` 的版本号，或通过环境变量临时指定版本（例如 `SDK_VERSION=0.1.1 pnpm publish:sdk`）。

如果只需要本地生成构建产物（输出到 `dist-sdk/`）而不上传，直接运行 `pnpm build:sdk`。更多常用命令见[命令行](/start/cli)。
