# 文档站 HeroUI 版式重做 · 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把文档站的外壳和组件部分按 HeroUI 文档站（v3.2.6）的版式、信息结构和交互重做，颜色和字体用叮咚设计变量；同时补齐页面总览和指南栏目。

**Architecture:** 在现有的 Vite + React Router 文档站上改造。
- 新增的数值登记为 `docs.*` 应用级设计变量，深色取值写在 `docs.dark.json`。
- 外壳和文档站自己的页面只用 `docs-*` 样式类。
- 构建期数据在 Node 端由 Vite 插件算好，按需交给浏览器：示例代码、页面索引、缩略图映射、楼层用法、搜索索引、指南列表。
- 首屏只保留外壳；搜索、图标、页面正文都按需加载。

**Tech Stack:** React 19、React Router 8、Vite 8（Rolldown）、Tailwind 4、Vitest 4（node 加浏览器模式，Playwright Chromium）、TypeScript 5.9 编译器 API（截取示例代码）、`@mdx-js/rollup`（任务 10 新增）。

**Spec:** `docs/superpowers/specs/2026-09-29-docs-heroui-shell-design.md`（与本计划同一提交里做过勘误，见文末「方案勘误」）。

## Global Constraints

- **工作位置**：在工作树 `.claude/worktrees/docs-heroui-shell`、分支 `docs/heroui-shell` 上工作。
  - 所有命令都在工作树根目录运行。
  - 不碰 main 工作区，也不碰 Antigravity 未提交的文件。
  - 合并到 main 另行确认（方案 §11），不在本计划内。
- **环境**：必须在 arm64 原生 shell 里运行；不用 `timeout` 包装命令；不运行 `playwright install`。
- **零写死数值**：`apps/*/src` 的 ts、tsx、css 里不得出现：
  - 颜色字面量；
  - 带单位的长度；
  - 样式对象里的非 0 数字；
  - Tailwind 任意值或裸值工具类。

  `pnpm lint:tokens` 必须通过，不加豁免。
- **新增数值登记方式**：登记为 `packages/tokens/src/app/docs.json` 里的 `docs.*`。
  - 中文 `label` 必填；`$description` 必填且写明出处；标 `provisional: true`。
  - `$description` 里不写花括号（Style Dictionary 会把花括号当引用）。
  - 改完运行 `pnpm tokens:build`，并提交 `packages/tokens/dist`。
- **来源约束**：颜色和字体用叮咚设计变量（DS-1）；不引入 HeroUI 的代码、组件库、Logo、品牌素材（DS-3）。
- **颜色类约束**：`apps/docs/src` 里除 `src/preview/**` 外：
  - 只用 `docs-*` 颜色类，不用语义颜色工具类（`text-primary`、`bg-card`、`border-default`、`icon-secondary` 等）；
  - CSS 里不写 `var(--color-*)`。

  任务 2 的守卫测试会强制检查。
- **首屏入口约束**：外壳常驻部分不得静态导入 `@ddmc-ds/ui` 主入口，也不得静态导入 `data/content.ts`。
  - 常驻部分包括 `src/App.tsx`、`src/layout/**`（`shell-icon-impl.ts` 除外）、`src/theme/**`、`src/search/useSearchLauncher.tsx`、`src/data/contracts.ts`、`src/data/pages.ts`。
  - 实测直接引入 `Icon` 会让首屏入口从 604,191 字节涨到 724,859 字节，所以外壳图标一律经 `ShellIcon` 按需加载。
- **首屏预算**：`apps/docs/test/build-lazy.test.ts` 的 `ENTRY_BUDGET_BYTES` 不改。
- **本地存储**：读写一律 try/catch，失败时功能照常，只是不记忆。
- **图标**：一律用 `<Icon>`，外壳里经 `ShellIcon`；只用 `ICON_NAMES` 里已有的名字，不内联 SVG。
- **测试纪律**：每个任务先写失败的测试（TDD）。现有测试只改断言对准的对象，不删断言、不放宽断言，每处改动在提交信息里写明原因。
- **Git**：提交信息用中文，不带署名行；只 `git add` 具体路径；不用 `git stash`。

## Review Focus

这五类情况方案没有明说，但最容易出问题。每一条都已在负责它的任务里补了测试：

1. **本地存储不可用**：浏览器禁用本地存储时（隐私模式，`getItem`/`setItem` 抛异常），深浅色切换和搜索照常可用，只是不记忆。由任务 2、任务 5 负责。
2. **深链接到按需加载的内容**：直接打开带锚点的地址（如 `/tokens/color#token-color.text.primary`），锚点所在的内容是按需加载的，要等内容到齐后滚到锚点。由任务 6 负责。
3. **搜索词带特殊输入**：首尾空格、大写英文、括号等特殊字符、色值（如 `  按钮 `、`BUTT`、`(`、`#00B740`）都不报错，结果合理。由任务 5 负责。
4. **窄屏抽屉**：在抽屉里点目录项后，抽屉自动关闭；按 Esc 也能关闭。由任务 6 负责。
5. **打开不存在的内容**：打开不存在的组件、页面、指南时，显示「未找到」，外壳照常。由任务 8、9、10 负责。

---

## 文件结构

新增（都在 `apps/docs/` 下）：

| 文件 | 职责 | 任务 |
|---|---|---|
| `scripts/docs-plugins.ts` | 文档站全部构建期数据插件的清单，`vite.config.ts` 与 `vitest.config.ts` 共用 | 3 |
| `scripts/demo-source.ts` | 用 TypeScript AST 截取示例代码；`?demo-source` 查询插件 | 3 |
| `scripts/contracts-node.ts` | Node 端读取三个包的契约，供各插件共用 | 4 |
| `scripts/thumbnails-plugin.ts` | `virtual:ddmc-thumbnails`：契约名 → 第一张示例截图基准图 | 4 |
| `scripts/block-usage-plugin.ts` | `virtual:ddmc-block-usage`：楼层与骨架在 page.json 里的真实用法 | 4 |
| `scripts/search-index-plugin.ts` | `virtual:ddmc-search-index`：搜索索引 | 5 |
| `scripts/guides-source.ts`、`scripts/guides-plugin.ts` | `virtual:ddmc-guides`：指南列表 | 10 |
| `src/theme/theme.ts`、`src/theme/ThemeToggle.tsx` | 深浅色取值规则与切换控件 | 2 |
| `src/styles/theme.css` | 颜色、文字类，分段切换控件 | 2 |
| `src/styles/search.css`、`src/search/*` | 搜索 | 5 |
| `src/styles/shell.css`、`src/layout/{sections.ts,ShellIcon.tsx,shell-icon-impl.ts,Toc.tsx,Drawer.tsx,useMinWidth.ts,useHashScroll.ts}` | 外壳 | 6 |
| `src/data/status.ts` | 状态中文名 | 6 |
| `src/data/pages.ts` | 页面索引（外壳用，替代 `content.ts`） | 4 |
| `src/data/thumbnails.ts`、`src/styles/overview.css`、`src/pages/components/ComponentsOverview.tsx` | 组件总览 | 7 |
| `src/hooks/useInView.ts` | 进入视口才挂载 | 8 |
| `src/styles/component-page.css`、`src/styles/prose.css` | 组件页与正文排版 | 8 |
| `src/pages/components/{ComponentHeader,CopyMarkdownButton,UsageSection,ExampleCard,CodeBlock,ApiSection,TokensTable}.tsx` | 组件详情页各节 | 8 |
| `src/pages/components/{component-markdown,rules-markdown,props-format}.ts` | 纯函数：复制为 Markdown、使用规则渲染、参数格式化 | 8 |
| `src/pages/pages/PagesOverview.tsx` | 页面总览 | 9 |
| `src/data/guides-order.ts`、`src/data/guides.ts`、`src/pages/guides/GuidePage.tsx` | 指南 | 10 |

修改：
- `apps/docs/` 下：
  - 配置与入口：`vite.config.ts`、`vitest.config.ts`、`index.html`、`package.json`、`src/App.tsx`、`src/docs.css`、`src/virtual-modules.d.ts`；
  - 数据：`src/data/component-loaders.ts`；
  - 外壳：`src/layout/Shell.tsx`、`TopNav.tsx`、`Sidebar.tsx`；
  - 页面：`src/pages/components/ComponentPage.tsx`、`PropsTable.tsx`，`src/pages/pages/PagePreview.tsx`；
  - 脚本：`scripts/nav-index-plugin.ts`、`scripts/icon-subset.ts`；
  - 测试：`test/build-lazy.test.ts`（只在测试体末尾追加断言）、`test/icon-subset.test.ts`；
  - 任务 2 中机械替换颜色类的文件（约 26 个，由脚本列出）。
- `packages/tokens/src/app/docs.json`，并新增 `docs.dark.json`。
- `docs/guides/` 新增三篇指南。

---

### Task 1: 文档站设计变量

**Files:**
- Modify: `packages/tokens/src/app/docs.json`（整份替换）
- Create: `packages/tokens/src/app/docs.dark.json`
- Regenerate: `packages/tokens/dist/`
- Test: `apps/docs/test/docs-tokens.test.ts`

**Interfaces:**
- Produces（后续任务都用这些名字）：
  - **尺寸**，CSS 变量 `--docs-<名>`，TS 访问器 `vars.docs.<驼峰名>`：
    `sidebar-width`、`top-nav-height`、`header-row-height`、`tabs-row-height`、`container-max-width`、`content-max-width`、`article-padding-x`、`toc-width`、`search-width`、`search-dialog-width`、`search-dialog-offset-top`、`search-dialog-max-height`、`segmented-item-height`、`example-preview-padding`、`code-collapsed-height`、`overview-grid-row-gap`、`overview-thumbnail-height`、`breakpoint-toc`、`breakpoint-sidebar`、`viewport-height`、`component-preview-min-height`。
  - **文字样式**，`--docs-text-<名>`（`font` 简写）：
    `h1`、`h2`、`h3`、`body`、`nav`、`label`、`table`、`table-head`、`toc`、`code`、`button-sm`、`card-title`、`search-input`、`badge`、`brand`。
  - **颜色**，`--docs-color-<名>`：
    `bg`、`surface`、`surface-muted`、`border`、`fg`、`fg-muted`、`fg-subtle`、`accent`、`accent-subtle`、`on-accent`、`overlay`、`stage`。
    深色取值在 `tokens.css` 的 `[data-theme="dark"]` 覆盖块里。

- [ ] **Step 1: 写失败的测试**

创建 `apps/docs/test/docs-tokens.test.ts`：

```ts
// 文档站设计变量（方案 §4、§14）：尺寸取 HeroUI 实测值，颜色有浅深两套取值，深色覆盖块只动 docs.*。
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

interface ManifestToken {
  path: string
  value: unknown
  modes?: Record<string, unknown>
}

const manifest = JSON.parse(readFileSync(join(REPO_ROOT, 'packages/tokens/dist/tokens.json'), 'utf8')) as { tokens: ManifestToken[] }
const tokensCss = readFileSync(join(REPO_ROOT, 'packages/tokens/dist/tokens.css'), 'utf8')
const darkSource = JSON.parse(readFileSync(join(REPO_ROOT, 'packages/tokens/src/app/docs.dark.json'), 'utf8')) as {
  docs: { color: Record<string, { $description?: string }> }
}

const COLOR_NAMES = ['bg', 'surface', 'surface-muted', 'border', 'fg', 'fg-muted', 'fg-subtle', 'accent', 'accent-subtle', 'on-accent', 'overlay', 'stage']
const byPath = new Map(manifest.tokens.map((t) => [t.path, t]))

describe('文档站设计变量', () => {
  it('docs.color.* 恰好是方案 §4 列出的 12 个', () => {
    const names = manifest.tokens.filter((t) => t.path.startsWith('docs.color.')).map((t) => t.path.slice('docs.color.'.length))
    expect(names.sort()).toEqual([...COLOR_NAMES].sort())
  })

  it('每个 docs.color.* 都在 docs.dark.json 里显式给出深色取值', () => {
    for (const name of COLOR_NAMES) expect(darkSource.docs.color[name], `docs.color.${name} 缺深色取值`).toBeDefined()
  })

  it('深色取值与浅色不同；相同的必须在深色文件的说明里写明「与浅色相同」', () => {
    for (const name of COLOR_NAMES) {
      if ((darkSource.docs.color[name]?.$description ?? '').includes('与浅色相同')) continue
      const token = byPath.get(`docs.color.${name}`)!
      expect(token.modes?.dark, `docs.color.${name} 深色取值与浅色相同，却没有说明`).toBeDefined()
      expect(JSON.stringify(token.modes!.dark)).not.toBe(JSON.stringify(token.value))
    }
  })

  it('tokens.css 的 [data-theme="dark"] 覆盖块只覆盖 --docs-* 变量', () => {
    const start = tokensCss.indexOf('[data-theme="dark"]')
    expect(start, '没有生成深色覆盖块').toBeGreaterThan(-1)
    const block = tokensCss.slice(start, tokensCss.indexOf('}', start))
    const overridden = [...block.matchAll(/^\s+(--[a-z0-9-]+):/gm)].map((m) => m[1]!)
    expect(overridden).toContain('--docs-color-bg')
    for (const name of overridden) expect(name.startsWith('--docs-'), `${name} 不是文档站变量`).toBe(true)
  })

  it('版式实测值已登记（方案 §14）', () => {
    const value = (path: string) => byPath.get(path)?.value
    expect(value('docs.sidebar-width')).toBe('220px')
    expect(value('docs.toc-width')).toBe('240px')
    expect(value('docs.content-max-width')).toBe('912px')
    expect(value('docs.top-nav-height')).toBe('100px')
    expect(value('docs.header-row-height')).toBe('60px')
    expect(value('docs.tabs-row-height')).toBe('40px')
    expect(value('docs.viewport-height')).toBe('100dvh')
    expect(value('docs.text.h1')).toMatchObject({ fontSize: '28px', lineHeight: '42px', fontWeight: 600 })
    expect(value('docs.text.toc')).toMatchObject({ fontSize: '13px', lineHeight: '18.5714px' })
  })
})
```

- [ ] **Step 2: 运行，确认失败**

Run: `pnpm --filter @ddmc-ds/docs exec vitest run --project unit test/docs-tokens.test.ts`
Expected: FAIL，报错为 `docs.dark.json` 不存在（ENOENT）。

- [ ] **Step 3: 整份替换 `packages/tokens/src/app/docs.json`**

出处统一写成「HeroUI 文档站实测（方案 §14）」。§14 记录了测量条件：地址、版本 v3.2.6、视口 1440×900、日期 2026-09-29。

```json
{
  "docs": {
    "sidebar-width": {
      "$type": "dimension",
      "$value": "220px",
      "$extensions": { "com.ddmc": { "label": "文档站·侧边栏宽度", "provisional": true } },
      "$description": "左侧分组目录宽度，窄屏抽屉沿用同一宽度。HeroUI 文档站实测（方案 §14）：左侧目录宽 220；原值 260 是阶段 1 自定"
    },
    "top-nav-height": {
      "$type": "dimension",
      "$value": "100px",
      "$extensions": { "com.ddmc": { "label": "文档站·顶部栏总高", "provisional": true } },
      "$description": "顶部栏两行总高：第一行 60 加栏目标签行 40，HeroUI 文档站实测（方案 §14）。侧边栏与本页目录的吸顶偏移、锚点的 scroll-margin-top 都用它"
    },
    "header-row-height": {
      "$type": "dimension",
      "$value": "60px",
      "$extensions": { "com.ddmc": { "label": "文档站·顶部栏第一行高度", "provisional": true } },
      "$description": "顶部栏第一行（站名、搜索、深浅色）高度，HeroUI 文档站实测（方案 §14）"
    },
    "tabs-row-height": {
      "$type": "dimension",
      "$value": "40px",
      "$extensions": { "com.ddmc": { "label": "文档站·栏目标签行高度", "provisional": true } },
      "$description": "顶部栏第二行（栏目标签）高度，HeroUI 文档站实测（方案 §14）"
    },
    "container-max-width": {
      "$type": "dimension",
      "$value": "1400px",
      "$extensions": { "com.ddmc": { "label": "文档站·内容容器最大宽度", "provisional": true } },
      "$description": "三栏内容容器最大宽度：HeroUI 文档站实测（方案 §14），视口 1440 时容器 1400 宽、左右各留 20"
    },
    "content-max-width": {
      "$type": "dimension",
      "$value": "912px",
      "$extensions": { "com.ddmc": { "label": "文档站·正文列最大宽度", "provisional": true } },
      "$description": "正文列最大宽度（含左右内边距 48），HeroUI 文档站实测（方案 §14）正文列宽 912、正文宽 816；原值 840 是阶段 1 自定"
    },
    "article-padding-x": {
      "$type": "dimension",
      "$value": "48px",
      "$extensions": { "com.ddmc": { "label": "文档站·正文列左右内边距", "provisional": true } },
      "$description": "正文列左右内边距，HeroUI 文档站实测（方案 §14）内边距 32/48/16 中的 48；通用间距阶梯没有 48"
    },
    "toc-width": {
      "$type": "dimension",
      "$value": "240px",
      "$extensions": { "com.ddmc": { "label": "文档站·本页目录宽度", "provisional": true } },
      "$description": "右侧本页目录宽度，HeroUI 文档站实测（方案 §14）"
    },
    "search-width": {
      "$type": "dimension",
      "$value": "400px",
      "$extensions": { "com.ddmc": { "label": "文档站·顶部搜索框宽度", "provisional": true } },
      "$description": "顶部栏搜索框宽度，HeroUI 文档站实测（方案 §14）400 × 32"
    },
    "search-dialog-width": {
      "$type": "dimension",
      "$value": "640px",
      "$extensions": { "com.ddmc": { "label": "文档站·搜索弹窗宽度", "provisional": true } },
      "$description": "搜索弹窗宽度，HeroUI 文档站实测（方案 §14）"
    },
    "search-dialog-offset-top": {
      "$type": "dimension",
      "$value": "200px",
      "$extensions": { "com.ddmc": { "label": "文档站·搜索弹窗顶部距离", "provisional": true } },
      "$description": "搜索弹窗到视口顶部的距离，HeroUI 文档站实测（方案 §14），视口高 900 时弹窗 y=200"
    },
    "search-dialog-max-height": {
      "$type": "dimension",
      "$value": "545px",
      "$extensions": { "com.ddmc": { "label": "文档站·搜索弹窗最大高度", "provisional": true } },
      "$description": "搜索弹窗高度上限，HeroUI 文档站实测（方案 §14）：输入 but 出现结果时弹窗高 545"
    },
    "segmented-item-height": {
      "$type": "dimension",
      "$value": "26px",
      "$extensions": { "com.ddmc": { "label": "文档站·分段切换项高度", "provisional": true } },
      "$description": "深浅色分段切换每一项的高度，HeroUI 文档站实测（方案 §14）切换项 26 × 26、容器内边距 4"
    },
    "example-preview-padding": {
      "$type": "dimension",
      "$value": "40px",
      "$extensions": { "com.ddmc": { "label": "文档站·示例预览区内边距", "provisional": true } },
      "$description": "示例卡片预览区内边距，HeroUI 文档站实测（方案 §14）；通用间距阶梯没有 40"
    },
    "code-collapsed-height": {
      "$type": "dimension",
      "$value": "146px",
      "$extensions": { "com.ddmc": { "label": "文档站·代码折叠高度", "provisional": true } },
      "$description": "示例代码折叠时的高度（含「展开代码」按钮所在区域），HeroUI 文档站实测（方案 §14）"
    },
    "overview-grid-row-gap": {
      "$type": "dimension",
      "$value": "40px",
      "$extensions": { "com.ddmc": { "label": "文档站·总览卡片行距", "provisional": true } },
      "$description": "组件总览、页面总览卡片网格的行距，HeroUI All Components 页实测（方案 §14）行距 40、列距 16"
    },
    "overview-thumbnail-height": {
      "$type": "dimension",
      "$value": "198px",
      "$extensions": { "com.ddmc": { "label": "文档站·总览缩略图高度", "provisional": true } },
      "$description": "组件总览卡片缩略图区域高度，HeroUI All Components 页实测（方案 §14）"
    },
    "breakpoint-toc": {
      "$type": "dimension",
      "$value": "1280px",
      "$extensions": { "com.ddmc": { "label": "文档站·本页目录断点", "provisional": true } },
      "$description": "视口宽度达到这个值才显示右侧本页目录（方案 §3.4，设计负责人 2026-09-29 确认）。媒体查询里不能用 var()，由 JS 运行时读取这个变量拼媒体查询"
    },
    "breakpoint-sidebar": {
      "$type": "dimension",
      "$value": "1024px",
      "$extensions": { "com.ddmc": { "label": "文档站·侧边栏断点", "provisional": true } },
      "$description": "视口宽度低于这个值时左侧目录收进抽屉（方案 §3.4，设计负责人 2026-09-29 确认），读取方式同 docs.breakpoint-toc"
    },
    "viewport-height": {
      "$type": "dimension",
      "$value": "100dvh",
      "$extensions": { "com.ddmc": { "label": "文档站·视口高度", "provisional": true } },
      "$description": "视口高度。吸顶侧边栏与本页目录的最大高度等于视口高度减去顶部栏总高；apps 源码里不能写带单位的长度，所以登记成变量"
    },
    "component-preview-min-height": {
      "$type": "dimension",
      "$value": "96px",
      "$extensions": { "com.ddmc": { "label": "文档站·组件预览最小高度", "provisional": true } },
      "$description": "fix round 1 item 3：组件/楼层页的示例预览 iframe 改为按内容高度自适应（iframe 内容通过 postMessage 上报自身高度，父页面据此设置 iframe 高度），这个值只作为下限——避免图标、单个标签这类天然很矮的示例把 iframe 挤压到贴着边缘、看起来像渲染失败。骨架（模板）示例不用这个值，始终保持完整的 layout.screen.height（812）；iframe 宽度始终是 layout.screen.width（375），不单独登记"
    },
    "text": {
      "h1": {
        "$type": "typography",
        "$value": { "fontFamily": "{font.family.base}", "fontSize": "{font.size.28}", "lineHeight": "42px", "fontWeight": "{font.weight.semibold}" },
        "$extensions": { "com.ddmc": { "label": "文档站·文字·一级标题", "provisional": true } },
        "$description": "页面一级标题 28/42 字重 600，HeroUI 文档站实测（方案 §14）；字体用叮咚基础字体（DS-1）"
      },
      "h2": {
        "$type": "typography",
        "$value": { "fontFamily": "{font.family.base}", "fontSize": "{font.size.24}", "lineHeight": "32px", "fontWeight": "{font.weight.semibold}" },
        "$extensions": { "com.ddmc": { "label": "文档站·文字·二级标题", "provisional": true } },
        "$description": "二级标题 24/32 字重 600，HeroUI 文档站实测（方案 §14）"
      },
      "h3": {
        "$type": "typography",
        "$value": { "fontFamily": "{font.family.base}", "fontSize": "{font.size.20}", "lineHeight": "32px", "fontWeight": "{font.weight.semibold}" },
        "$extensions": { "com.ddmc": { "label": "文档站·文字·三级标题", "provisional": true } },
        "$description": "三级标题 20/32 字重 600，HeroUI 文档站实测（方案 §14）"
      },
      "body": {
        "$type": "typography",
        "$value": { "fontFamily": "{font.family.base}", "fontSize": "{font.size.16}", "lineHeight": "{font.line-height.24}", "fontWeight": "{font.weight.regular}" },
        "$extensions": { "com.ddmc": { "label": "文档站·文字·正文", "provisional": true } },
        "$description": "正文与导语 16/24，HeroUI 文档站实测（方案 §14）"
      },
      "nav": {
        "$type": "typography",
        "$value": { "fontFamily": "{font.family.base}", "fontSize": "{font.size.14}", "lineHeight": "{font.line-height.20}", "fontWeight": "{font.weight.regular}" },
        "$extensions": { "com.ddmc": { "label": "文档站·文字·导航", "provisional": true } },
        "$description": "左侧目录项、搜索框、本页目录标题、快捷键提示 14/20，HeroUI 文档站实测（方案 §14）"
      },
      "label": {
        "$type": "typography",
        "$value": { "fontFamily": "{font.family.base}", "fontSize": "{font.size.14}", "lineHeight": "{font.line-height.20}", "fontWeight": "{font.weight.medium}" },
        "$extensions": { "com.ddmc": { "label": "文档站·文字·标签", "provisional": true } },
        "$description": "栏目标签、链接小标签、按钮、目录分组标题、版本号 14/20 字重 500，HeroUI 文档站实测（方案 §14）"
      },
      "table": {
        "$type": "typography",
        "$value": { "fontFamily": "{font.family.base}", "fontSize": "{font.size.14}", "lineHeight": "{font.line-height.24}", "fontWeight": "{font.weight.regular}" },
        "$extensions": { "com.ddmc": { "label": "文档站·文字·表格", "provisional": true } },
        "$description": "参数表单元格 14/24，HeroUI 文档站实测（方案 §14）"
      },
      "table-head": {
        "$type": "typography",
        "$value": { "fontFamily": "{font.family.base}", "fontSize": "{font.size.14}", "lineHeight": "{font.line-height.24}", "fontWeight": "{font.weight.semibold}" },
        "$extensions": { "com.ddmc": { "label": "文档站·文字·表头", "provisional": true } },
        "$description": "参数表表头 14/24 字重 600，HeroUI 文档站实测（方案 §14）"
      },
      "toc": {
        "$type": "typography",
        "$value": { "fontFamily": "{font.family.base}", "fontSize": "{font.size.13}", "lineHeight": "18.5714px", "fontWeight": "{font.weight.regular}" },
        "$extensions": { "com.ddmc": { "label": "文档站·文字·本页目录", "provisional": true } },
        "$description": "本页目录条目 13/18.5714（13 × 1.428571），HeroUI 文档站实测（方案 §14）"
      },
      "code": {
        "$type": "typography",
        "$value": { "fontFamily": "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, \"Liberation Mono\", \"Courier New\", monospace", "fontSize": "{font.size.13}", "lineHeight": "18.5714px", "fontWeight": "{font.weight.regular}" },
        "$extensions": { "com.ddmc": { "label": "文档站·文字·代码", "provisional": true } },
        "$description": "代码块 13/18.5714，HeroUI 文档站实测（方案 §14）；等宽字体栈取 Tailwind 默认 font-mono，与 HeroUI 实测前缀一致。叮咚设计变量没有等宽字体"
      },
      "button-sm": {
        "$type": "typography",
        "$value": { "fontFamily": "{font.family.base}", "fontSize": "{font.size.12}", "lineHeight": "{font.line-height.16}", "fontWeight": "{font.weight.medium}" },
        "$extensions": { "com.ddmc": { "label": "文档站·文字·小按钮", "provisional": true } },
        "$description": "「展开代码」按钮 12/16 字重 500，HeroUI 文档站实测（方案 §14）"
      },
      "card-title": {
        "$type": "typography",
        "$value": { "fontFamily": "{font.family.base}", "fontSize": "{font.size.16}", "lineHeight": "{font.line-height.28}", "fontWeight": "{font.weight.medium}" },
        "$extensions": { "com.ddmc": { "label": "文档站·文字·卡片标题", "provisional": true } },
        "$description": "总览卡片标题 16/28 字重 500，HeroUI All Components 页实测（方案 §14）"
      },
      "search-input": {
        "$type": "typography",
        "$value": { "fontFamily": "{font.family.base}", "fontSize": "{font.size.18}", "lineHeight": "{font.line-height.28}", "fontWeight": "{font.weight.regular}" },
        "$extensions": { "com.ddmc": { "label": "文档站·文字·搜索输入", "provisional": true } },
        "$description": "搜索弹窗输入框 18/28，HeroUI 文档站实测（方案 §14）"
      },
      "badge": {
        "$type": "typography",
        "$value": { "fontFamily": "{font.family.base}", "fontSize": "{font.size.10}", "lineHeight": "{font.line-height.20}", "fontWeight": "{font.weight.semibold}" },
        "$extensions": { "com.ddmc": { "label": "文档站·文字·小标记", "provisional": true } },
        "$description": "目录里的「草稿」等小标记 10/20 字重 600，HeroUI 文档站实测（方案 §14）New 标记"
      },
      "brand": {
        "$type": "typography",
        "$value": { "fontFamily": "{font.family.base}", "fontSize": "{font.size.16}", "lineHeight": "{font.line-height.24}", "fontWeight": "{font.weight.semibold}" },
        "$extensions": { "com.ddmc": { "label": "文档站·文字·站名", "provisional": true } },
        "$description": "顶部栏站名 16/24 字重 600，HeroUI 文档站实测（方案 §14）"
      }
    },
    "color": {
      "bg": {
        "$type": "color",
        "$value": "{color.bg.card}",
        "$extensions": { "com.ddmc": { "label": "文档站·颜色·页面背景", "provisional": true } },
        "$description": "外壳页面背景。HeroUI 浅色外壳是白底，取叮咚卡片白（DS-1）"
      },
      "surface": {
        "$type": "color",
        "$value": "{color.bg.card}",
        "$extensions": { "com.ddmc": { "label": "文档站·颜色·卡片背景", "provisional": true } },
        "$description": "卡片、弹窗、抽屉背景"
      },
      "surface-muted": {
        "$type": "color",
        "$value": "{color.bg.page}",
        "$extensions": { "com.ddmc": { "label": "文档站·颜色·次级背景", "provisional": true } },
        "$description": "次级背景：表头、代码块、目录选中项、搜索框、链接小标签"
      },
      "border": {
        "$type": "color",
        "$value": "{color.border.default}",
        "$extensions": { "com.ddmc": { "label": "文档站·颜色·边框", "provisional": true } },
        "$description": "边框与分隔线"
      },
      "fg": {
        "$type": "color",
        "$value": "{color.text.primary}",
        "$extensions": { "com.ddmc": { "label": "文档站·颜色·正文", "provisional": true } },
        "$description": "正文与标题"
      },
      "fg-muted": {
        "$type": "color",
        "$value": "{color.text.secondary}",
        "$extensions": { "com.ddmc": { "label": "文档站·颜色·次级文字", "provisional": true } },
        "$description": "导语、次级文字、未选中的目录项"
      },
      "fg-subtle": {
        "$type": "color",
        "$value": "{color.text.tertiary}",
        "$extensions": { "com.ddmc": { "label": "文档站·颜色·弱化文字", "provisional": true } },
        "$description": "说明性小字、英文名、小标记"
      },
      "accent": {
        "$type": "color",
        "$value": "{color.brand.default}",
        "$extensions": { "com.ddmc": { "label": "文档站·颜色·强调色", "provisional": true } },
        "$description": "强调色：选中指示线、链接、必填标记。取叮咚品牌绿（DS-1）"
      },
      "accent-subtle": {
        "$type": "color",
        "$value": "{color.brand.subtle}",
        "$extensions": { "com.ddmc": { "label": "文档站·颜色·强调浅底", "provisional": true } },
        "$description": "强调浅底：稳定状态标记的底色"
      },
      "on-accent": {
        "$type": "color",
        "$value": "{color.text.inverse}",
        "$extensions": { "com.ddmc": { "label": "文档站·颜色·强调色上的文字", "provisional": true } },
        "$description": "强调色背景上的文字"
      },
      "overlay": {
        "$type": "color",
        "$value": "{color.overlay.mask}",
        "$extensions": { "com.ddmc": { "label": "文档站·颜色·遮罩", "provisional": true } },
        "$description": "搜索弹窗与抽屉的遮罩"
      },
      "stage": {
        "$type": "color",
        "$value": "{color.bg.card}",
        "$extensions": { "com.ddmc": { "label": "文档站·颜色·预览舞台", "provisional": true } },
        "$description": "组件与页面预览区的底色。组件第一期只有浅色，所以深色外壳里这块仍是浅色舞台（方案 §4）"
      }
    }
  }
}
```

- [ ] **Step 4: 创建 `packages/tokens/src/app/docs.dark.json`**

```json
{
  "docs": {
    "color": {
      "bg": { "$type": "color", "$value": "{color.neutral.1000}", "$description": "深色外壳页面背景：纯黑。对应 HeroUI 深色外壳实测约 #030303" },
      "surface": { "$type": "color", "$value": "{color.neutral.900}", "$description": "深色卡片、弹窗、抽屉背景：原始灰阶最深一档" },
      "surface-muted": { "$type": "color", "$value": "{color.white.1000-a10}", "$description": "深色次级背景：白色 10% 叠在黑底上。HeroUI 深色目录选中项实测为白色 8%，取原始阶梯里最接近的 10%" },
      "border": { "$type": "color", "$value": "{color.white.1000-a10}", "$description": "深色边框：HeroUI 深色表格边框实测为白色 10%" },
      "fg": { "$type": "color", "$value": "{color.white.1000}", "$description": "深色正文：白色" },
      "fg-muted": { "$type": "color", "$value": "{color.white.1000-a65}", "$description": "深色次级文字：白色 65%。HeroUI 实测约 #737373，在黑底上对比度偏低，取更易读的一档（代为决定，见验收记录）" },
      "fg-subtle": { "$type": "color", "$value": "{color.neutral.500}", "$description": "深色弱化文字：原始灰阶 #808080，在黑底上对比度约 5.3:1" },
      "accent": { "$type": "color", "$value": "{color.brand.default}", "$description": "与浅色相同：品牌绿在黑底上对比度足够" },
      "accent-subtle": { "$type": "color", "$value": "{color.green.500-a9}", "$description": "深色强调浅底：品牌绿 9% 叠在深色上。浅色用的浅绿在黑底上过亮" },
      "on-accent": { "$type": "color", "$value": "{color.text.inverse}", "$description": "与浅色相同：品牌绿上的白字" },
      "overlay": { "$type": "color", "$value": "{color.overlay.mask}", "$description": "与浅色相同：半透明黑遮罩" },
      "stage": { "$type": "color", "$value": "{color.bg.card}", "$description": "与浅色相同：组件预览区始终浅色（方案 §4）" }
    }
  }
}
```

- [ ] **Step 5: 构建设计变量并运行测试**

Run: `pnpm tokens:build && pnpm --filter @ddmc-ds/tokens test && pnpm --filter @ddmc-ds/docs exec vitest run --project unit test/docs-tokens.test.ts`
Expected: 全部 PASS。`packages/tokens/dist/tokens.css` 末尾出现 `[data-theme="dark"] {` 块，里面只有 `--docs-color-*` 这几行。

- [ ] **Step 6: 提交**

```bash
git add packages/tokens/src/app/docs.json packages/tokens/src/app/docs.dark.json packages/tokens/dist apps/docs/test/docs-tokens.test.ts
git commit -m "feat(tokens): 登记文档站 HeroUI 版式变量与深色取值"
```

---

### Task 2: 深浅色切换与 docs-* 颜色类

**Files:**
- Create: `apps/docs/src/theme/theme.ts`
- Create: `apps/docs/src/theme/ThemeToggle.tsx`
- Create: `apps/docs/src/styles/theme.css`
- Modify: `apps/docs/src/docs.css`（引入 `styles/theme.css`；`.markdown-body` 改用 `--docs-color-*`）
- Modify: `apps/docs/index.html`（首次绘制前设置主题的内联脚本）
- Modify: `apps/docs/src/layout/TopNav.tsx`（放入 `<ThemeToggle />`）
- Modify: `apps/docs/src/**`，`src/preview/**` 除外，只做机械替换颜色类（Step 7 的脚本）
- Test: `apps/docs/test/theme.test.ts`（node）
- Test: `apps/docs/test/docs-color-classes.test.ts`（node 守卫）
- Test: `apps/docs/test/browser/theme.test.tsx`

**Interfaces:**
- Consumes: Task 1 的 `--docs-color-*`、`--docs-text-*`、`--docs-segmented-item-height`。
- Produces：
  - 类型与常量：`type ThemeMode = 'light' | 'dark' | 'system'`；`type ResolvedTheme = 'light' | 'dark'`；`THEME_STORAGE_KEY = 'ddmc-docs:theme'`；`DARK_QUERY = '(prefers-color-scheme: dark)'`；`interface ThemeEnvironment { storage; prefersDark }`。
  - 函数：`readThemeMode(env)`、`writeThemeMode(env, mode)`、`resolveTheme(mode, env)`、`applyTheme(resolved, root?)`、`browserThemeEnvironment()`。
  - Hook：`useThemeMode(): [ThemeMode, (mode: ThemeMode) => void]`。
  - 组件：`<ThemeToggle />`，结构为 `role="radiogroup"`、`aria-label="配色"`，内含三个 `role="radio"`：浅色、深色、跟随系统。
  - 样式类：
    - 背景：`docs-bg`、`docs-bg-surface`、`docs-bg-muted`、`docs-bg-accent`、`docs-bg-accent-subtle`、`docs-bg-stage`；
    - 文字颜色：`docs-fg`、`docs-fg-muted`、`docs-fg-subtle`、`docs-fg-accent`、`docs-fg-on-accent`；
    - 边框：`docs-border`；
    - 文字样式：`docs-text-<名>`，15 个，与 `docs.text.*` 一一对应；
    - 分段切换：`docs-segmented`、`docs-segmented-item`。

- [ ] **Step 1: 写失败的 node 测试 `apps/docs/test/theme.test.ts`**

```ts
// 深浅色取值规则（方案 §4）：读写本地存储、跟随系统、存储不可用时的回落；首绘前脚本与 theme.ts 一致。
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { DARK_QUERY, readThemeMode, resolveTheme, THEME_STORAGE_KEY, writeThemeMode } from '../src/theme/theme.js'
import type { ThemeEnvironment } from '../src/theme/theme.js'

function memoryEnv(initial: string | null, prefersDark = false): ThemeEnvironment & { saved: Map<string, string> } {
  const saved = new Map<string, string>()
  if (initial !== null) saved.set(THEME_STORAGE_KEY, initial)
  return {
    saved,
    storage: { getItem: (key) => saved.get(key) ?? null, setItem: (key, value) => void saved.set(key, value) },
    prefersDark: () => prefersDark,
  }
}

const throwingEnv: ThemeEnvironment = {
  storage: {
    getItem: () => {
      throw new Error('denied')
    },
    setItem: () => {
      throw new Error('denied')
    },
  },
  prefersDark: () => true,
}

describe('深浅色取值规则', () => {
  it('没存过或存了不认识的值：跟随系统', () => {
    expect(readThemeMode(memoryEnv(null))).toBe('system')
    expect(readThemeMode(memoryEnv('purple'))).toBe('system')
  })

  it('存过的值原样读回；写入后能读到', () => {
    const env = memoryEnv('dark')
    expect(readThemeMode(env)).toBe('dark')
    writeThemeMode(env, 'light')
    expect(env.saved.get(THEME_STORAGE_KEY)).toBe('light')
  })

  it('跟随系统时按系统配色解析，显式选择时忽略系统配色', () => {
    expect(resolveTheme('system', memoryEnv(null, true))).toBe('dark')
    expect(resolveTheme('system', memoryEnv(null, false))).toBe('light')
    expect(resolveTheme('light', memoryEnv(null, true))).toBe('light')
  })

  it('本地存储读写都抛异常：读回跟随系统，写入静默失败', () => {
    expect(readThemeMode(throwingEnv)).toBe('system')
    expect(() => writeThemeMode(throwingEnv, 'dark')).not.toThrow()
  })

  it('index.html 的首绘前脚本与 theme.ts 用同一个存储键和媒体查询', () => {
    const html = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8')
    expect(html).toContain(`'${THEME_STORAGE_KEY}'`)
    expect(html).toContain(`'${DARK_QUERY}'`)
  })
})
```

- [ ] **Step 2: 写失败的守卫测试 `apps/docs/test/docs-color-classes.test.ts`**

```ts
// 文档站自身页面只用 docs-* 颜色（方案 §4）：语义颜色工具类与 var(--color-*) 在深色外壳里不会变色，
// 一旦混用就会出现"一半深一半浅"。src/preview/** 是 iframe 里的组件预览，始终浅色，不在检查范围内。
import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const SRC = fileURLToPath(new URL('../src/', import.meta.url))
const SEMANTIC_COLOR_CLASS =
  /(?<![\w-])(?:text-(?:primary|secondary|tertiary|brand|inverse|disabled)|bg-(?:card|page|brand-subtle|brand|mask)|border-(?:default|subtle|brand)|icon-(?:primary|secondary|tertiary|brand|inverse))(?![\w-])/
const SEMANTIC_COLOR_VAR = /var\(--color-/

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (full !== join(SRC, 'preview')) sourceFiles(full, out)
    } else if (/\.(tsx?|css)$/.test(entry.name)) out.push(full)
  }
  return out
}

describe('文档站自身页面只用 docs-* 颜色（方案 §4）', () => {
  for (const file of sourceFiles(SRC)) {
    it(relative(SRC, file), () => {
      const hits = readFileSync(file, 'utf8')
        .split('\n')
        .flatMap((line, i) => (SEMANTIC_COLOR_CLASS.test(line) || SEMANTIC_COLOR_VAR.test(line) ? [`${i + 1}: ${line.trim()}`] : []))
      expect(hits, '改用 docs-* 颜色类或 --docs-color-* 变量').toEqual([])
    })
  }
})
```

- [ ] **Step 3: 写失败的浏览器测试 `apps/docs/test/browser/theme.test.tsx`**

```tsx
// 深浅色切换控件（方案 §3.1、§4）：radiogroup 三选一，切换即时生效并记住选择；存储不可用时照常切换。
import { afterEach, describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { ThemeToggle } from '../../src/theme/ThemeToggle.js'
import { THEME_STORAGE_KEY } from '../../src/theme/theme.js'

afterEach(() => {
  vi.restoreAllMocks()
  try {
    window.localStorage.removeItem(THEME_STORAGE_KEY)
  } catch {
    // 某个用例把 Storage 打成了抛异常，恢复 mock 之后这里已经正常
  }
  delete document.documentElement.dataset.theme
})

/** 用一个临时元素量某个 docs-* 背景类的实际颜色 */
function backgroundOf(className: string): string {
  const probe = document.createElement('div')
  probe.className = className
  document.body.append(probe)
  const color = getComputedStyle(probe).backgroundColor
  probe.remove()
  return color
}

describe('深浅色切换', () => {
  it('选「深色」：<html data-theme="dark">，docs-bg 变成深色取值，并记住选择；再选「浅色」恢复', async () => {
    const screen = await render(<ThemeToggle />)
    await screen.getByRole('radio', { name: '深色' }).click()
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(backgroundOf('docs-bg')).toBe('rgb(0, 0, 0)')
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')

    await screen.getByRole('radio', { name: '浅色' }).click()
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(backgroundOf('docs-bg')).toBe('rgb(255, 255, 255)')
  })

  it('方向键在三个选项之间移动并立即切换', async () => {
    const screen = await render(<ThemeToggle />)
    await screen.getByRole('radio', { name: '浅色' }).click()
    await userEvent.keyboard('{ArrowRight}')
    expect(document.documentElement.dataset.theme).toBe('dark')
    await expect.element(screen.getByRole('radio', { name: '深色' })).toHaveAttribute('aria-checked', 'true')
  })

  it('跟随系统：按系统配色解析', async () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query: string) =>
        ({
          matches: true,
          media: query,
          onchange: null,
          addEventListener: () => {},
          removeEventListener: () => {},
          addListener: () => {},
          removeListener: () => {},
          dispatchEvent: () => false,
        }) as MediaQueryList,
    )
    const screen = await render(<ThemeToggle />)
    await screen.getByRole('radio', { name: '跟随系统' }).click()
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('本地存储写入抛异常：照常切换', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied')
    })
    const screen = await render(<ThemeToggle />)
    await screen.getByRole('radio', { name: '深色' }).click()
    expect(document.documentElement.dataset.theme).toBe('dark')
  })
})
```

- [ ] **Step 4: 运行三个测试，确认失败**

Run: `pnpm --filter @ddmc-ds/docs exec vitest run --project unit test/theme.test.ts test/docs-color-classes.test.ts`
Expected: FAIL。`theme.test.ts` 报找不到 `../src/theme/theme.js`；守卫测试在约 26 个文件上报出语义颜色类。

Run: `pnpm --filter @ddmc-ds/docs exec vitest run --project browser test/browser/theme.test.tsx`
Expected: FAIL，报找不到 `ThemeToggle.js`。

- [ ] **Step 5: 实现 `apps/docs/src/theme/theme.ts`**

```ts
// 文档站深浅色（方案 §4）：只作用于文档站外壳，组件预览 iframe 永远浅色。
// 取值规则抽成纯函数，读写本地存储、系统配色都经 ThemeEnvironment 注入，node 里可测。
export type ThemeMode = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'

/** 与 apps/docs/index.html 首绘前脚本里的字面量保持一致（test/theme.test.ts 核对） */
export const THEME_STORAGE_KEY = 'ddmc-docs:theme'
export const DARK_QUERY = '(prefers-color-scheme: dark)'

const MODES: readonly ThemeMode[] = ['light', 'dark', 'system']

export interface ThemeEnvironment {
  storage: Pick<Storage, 'getItem' | 'setItem'> | undefined
  prefersDark: () => boolean
}

export function readThemeMode(env: ThemeEnvironment): ThemeMode {
  try {
    const raw = env.storage?.getItem(THEME_STORAGE_KEY)
    return MODES.includes(raw as ThemeMode) ? (raw as ThemeMode) : 'system'
  } catch {
    return 'system'
  }
}

export function writeThemeMode(env: ThemeEnvironment, mode: ThemeMode): void {
  try {
    env.storage?.setItem(THEME_STORAGE_KEY, mode)
  } catch {
    // 本地存储不可用（隐私模式、被禁用）：只是记不住选择，当前页面照常切换
  }
}

export function resolveTheme(mode: ThemeMode, env: ThemeEnvironment): ResolvedTheme {
  if (mode === 'system') return env.prefersDark() ? 'dark' : 'light'
  return mode
}

export function applyTheme(resolved: ResolvedTheme, root: HTMLElement = document.documentElement): void {
  root.dataset.theme = resolved
}

export function browserThemeEnvironment(): ThemeEnvironment {
  let storage: ThemeEnvironment['storage']
  try {
    storage = window.localStorage
  } catch {
    storage = undefined
  }
  return { storage, prefersDark: () => window.matchMedia(DARK_QUERY).matches }
}
```

- [ ] **Step 6: 实现 `apps/docs/src/theme/ThemeToggle.tsx`**

```tsx
// 深浅色分段切换（方案 §3.1）：照 HeroUI 顶部栏右侧的三段切换。叮咚图标库没有太阳/月亮图标，
// 按规则不自造图标，用文字「浅色 / 深色 / 跟随系统」（代为决定，见验收记录）。
// WAI-ARIA radiogroup：Tab 只停在选中项，方向键移动并立即生效。
import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { applyTheme, browserThemeEnvironment, DARK_QUERY, readThemeMode, resolveTheme, writeThemeMode } from './theme.js'
import type { ThemeMode } from './theme.js'

const OPTIONS: { mode: ThemeMode; label: string }[] = [
  { mode: 'light', label: '浅色' },
  { mode: 'dark', label: '深色' },
  { mode: 'system', label: '跟随系统' },
]

export function useThemeMode(): [ThemeMode, (mode: ThemeMode) => void] {
  const [env] = useState(browserThemeEnvironment)
  const [mode, setMode] = useState<ThemeMode>(() => readThemeMode(env))

  useEffect(() => {
    applyTheme(resolveTheme(mode, env))
    if (mode !== 'system') return
    const media = window.matchMedia(DARK_QUERY)
    const onChange = () => applyTheme(resolveTheme('system', env))
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [mode, env])

  const update = (next: ThemeMode) => {
    writeThemeMode(env, next)
    setMode(next)
  }
  return [mode, update]
}

export function ThemeToggle() {
  const [mode, setMode] = useThemeMode()
  const buttons = useRef<(HTMLButtonElement | null)[]>([])

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const forward = event.key === 'ArrowRight' || event.key === 'ArrowDown'
    const backward = event.key === 'ArrowLeft' || event.key === 'ArrowUp'
    if (!forward && !backward) return
    event.preventDefault()
    const current = OPTIONS.findIndex((o) => o.mode === mode)
    const next = (current + (forward ? 1 : -1) + OPTIONS.length) % OPTIONS.length
    setMode(OPTIONS[next]!.mode)
    buttons.current[next]?.focus()
  }

  return (
    <div role="radiogroup" aria-label="配色" className="docs-segmented" onKeyDown={onKeyDown}>
      {OPTIONS.map((option, index) => (
        <button
          key={option.mode}
          ref={(el) => {
            buttons.current[index] = el
          }}
          type="button"
          role="radio"
          aria-checked={mode === option.mode}
          tabIndex={mode === option.mode ? 0 : -1}
          className="docs-segmented-item docs-text-label"
          onClick={() => setMode(option.mode)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
```

- [ ] **Step 7: 创建 `apps/docs/src/styles/theme.css`**

```css
/* 文档站颜色与文字类（方案 §4、§3.5）。
 * 外壳和文档站自己的页面只用这里的类取色、取字号：取值来自 docs.* 设计变量，
 * 深色取值由 packages/tokens/src/app/docs.dark.json 生成的 [data-theme="dark"] 覆盖块提供。
 * :root[data-theme] 只在文档站外壳文档里成立（index.html 首绘前脚本与 ThemeToggle 会设置它）；
 * 组件预览 iframe（preview.html）也引入 docs.css，但它不设 data-theme，正文排版不受影响。 */
:root[data-theme] body {
  font: var(--docs-text-body);
  color: var(--docs-color-fg);
  background-color: var(--docs-color-bg);
}

.docs-bg { background-color: var(--docs-color-bg); }
.docs-bg-surface { background-color: var(--docs-color-surface); }
.docs-bg-muted { background-color: var(--docs-color-surface-muted); }
.docs-bg-accent { background-color: var(--docs-color-accent); }
.docs-bg-accent-subtle { background-color: var(--docs-color-accent-subtle); }
.docs-bg-stage { background-color: var(--docs-color-stage); }
.docs-fg { color: var(--docs-color-fg); }
.docs-fg-muted { color: var(--docs-color-fg-muted); }
.docs-fg-subtle { color: var(--docs-color-fg-subtle); }
.docs-fg-accent { color: var(--docs-color-accent); }
.docs-fg-on-accent { color: var(--docs-color-on-accent); }
.docs-border { border-color: var(--docs-color-border); }

.docs-text-h1 { font: var(--docs-text-h1); }
.docs-text-h2 { font: var(--docs-text-h2); }
.docs-text-h3 { font: var(--docs-text-h3); }
.docs-text-body { font: var(--docs-text-body); }
.docs-text-nav { font: var(--docs-text-nav); }
.docs-text-label { font: var(--docs-text-label); }
.docs-text-table { font: var(--docs-text-table); }
.docs-text-table-head { font: var(--docs-text-table-head); }
.docs-text-toc { font: var(--docs-text-toc); }
.docs-text-code { font: var(--docs-text-code); }
.docs-text-button-sm { font: var(--docs-text-button-sm); }
.docs-text-card-title { font: var(--docs-text-card-title); }
.docs-text-search-input { font: var(--docs-text-search-input); }
.docs-text-badge { font: var(--docs-text-badge); }
.docs-text-brand { font: var(--docs-text-brand); }

/* 深浅色分段切换：HeroUI 实测容器内边距 4、全圆角，切换项高 26、内边距 6（方案 §14） */
.docs-segmented {
  display: inline-flex;
  align-items: center;
  padding: var(--space-4);
  border-radius: var(--radius-full);
  background-color: var(--docs-color-surface-muted);
}

.docs-segmented-item {
  height: var(--docs-segmented-item-height);
  padding: 0 var(--space-6);
  border-radius: var(--radius-full);
  color: var(--docs-color-fg-muted);
}

.docs-segmented-item[aria-checked='true'] {
  background-color: var(--docs-color-surface);
  color: var(--docs-color-fg);
}
```

- [ ] **Step 8: 在 `apps/docs/src/docs.css` 里引入，并迁移 `.markdown-body` 的颜色**

在 `@import '@ddmc-ds/ui/styles.css';` 下一行加上 `@import './styles/theme.css';`。`@import` 必须在 `@source '.';` 之前。

`.markdown-body` 各规则里的颜色变量按下表逐一替换（本文件共 11 处）：

| 原变量 | 替换为 |
|---|---|
| `var(--color-text-primary)` | `var(--docs-color-fg)` |
| `var(--color-text-secondary)` | `var(--docs-color-fg-muted)` |
| `var(--color-text-tertiary)` | `var(--docs-color-fg-subtle)` |
| `var(--color-text-brand)` | `var(--docs-color-accent)` |
| `var(--color-bg-page)` | `var(--docs-color-surface-muted)` |
| `var(--color-border-default)` 与 `var(--color-border-subtle)` | `var(--docs-color-border)` |

替换后运行 `grep -n "var(--color-" apps/docs/src/docs.css`，应无输出。

- [ ] **Step 9: 机械替换组件代码里的语义颜色类**

把下面的脚本存到仓库外的临时目录，例如会话 scratchpad 下的 `migrate-docs-colors.mjs`，在工作树根目录运行 `node <脚本路径>`：

```js
// 一次性脚本：把 apps/docs/src（src/preview 除外）里的语义颜色工具类换成 docs-* 颜色类（方案 §4）。
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const MAP = [
  ['text-primary', 'docs-fg'],
  ['text-secondary', 'docs-fg-muted'],
  ['text-tertiary', 'docs-fg-subtle'],
  ['text-brand', 'docs-fg-accent'],
  ['text-inverse', 'docs-fg-on-accent'],
  ['bg-card', 'docs-bg-surface'],
  ['bg-page', 'docs-bg-muted'],
  ['bg-brand-subtle', 'docs-bg-accent-subtle'],
  ['bg-brand', 'docs-bg-accent'],
  ['border-default', 'docs-border'],
  ['border-subtle', 'docs-border'],
  ['icon-secondary', 'docs-fg-muted'],
  ['icon-tertiary', 'docs-fg-subtle'],
]

function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (full !== join('apps/docs/src', 'preview')) walk(full, out)
    } else if (/\.tsx?$/.test(entry.name)) out.push(full)
  }
  return out
}

for (const file of walk('apps/docs/src')) {
  const before = readFileSync(file, 'utf8')
  let after = before
  for (const [from, to] of MAP) after = after.replace(new RegExp(`(?<![\\w-])${from}(?![\\w-])`, 'g'), to)
  if (after !== before) {
    writeFileSync(file, after)
    console.log('改写', file)
  }
}
```

运行后用 `git diff --stat apps/docs/src` 核对改动范围，只应该是类名替换。改到的注释也一并保留。

- [ ] **Step 10: `apps/docs/index.html` 加首次绘制前的主题脚本**

在 `<title>` 下一行插入：

```html
    <script>
      // 首次绘制前按用户的选择（或系统配色）设置 data-theme，避免深色用户刷新时先闪一下浅色。
      // 存储键与媒体查询必须与 src/theme/theme.ts 一致（test/theme.test.ts 核对）。
      ;(function () {
        var mode = 'system'
        try {
          mode = localStorage.getItem('ddmc-docs:theme') || 'system'
        } catch (e) {}
        var dark = mode === 'dark' || (mode !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches)
        document.documentElement.dataset.theme = dark ? 'dark' : 'light'
      })()
    </script>
```

- [ ] **Step 11: 把 `<ThemeToggle />` 放进现有的 `TopNav.tsx`**

任务 6 会重写顶部栏；这里先让功能可用。在 `TopNav.tsx` 顶部加 `import { ThemeToggle } from '../theme/ThemeToggle.js'`，在 `</nav>` 之后、`</header>` 之前加一行 `<ThemeToggle />`。

- [ ] **Step 12: 运行测试，确认通过**

Run: `pnpm --filter @ddmc-ds/docs exec vitest run --project unit test/theme.test.ts test/docs-color-classes.test.ts && pnpm --filter @ddmc-ds/docs exec vitest run --project browser test/browser/theme.test.tsx`
Expected: PASS。

- [ ] **Step 13: 全量文档站测试与检查**

Run: `pnpm --filter @ddmc-ds/docs test && pnpm lint:tokens && pnpm --filter @ddmc-ds/docs typecheck`
Expected: 全部 PASS。
- 如果现有测试按类名查元素（例如找 `.text-brand`），只把选择器换成对应的 `docs-*` 类，不改断言本身。
- 在提交信息里写明哪些测试改了、为什么改。

- [ ] **Step 14: 提交**

```bash
git add apps/docs/src apps/docs/index.html apps/docs/test/theme.test.ts apps/docs/test/docs-color-classes.test.ts apps/docs/test/browser/theme.test.tsx
git commit -m "feat(docs): 文档站深浅色切换，外壳与自身页面改用 docs-* 颜色类"
```

---

### Task 3: 构建期截取示例代码

**Files:**
- Create: `apps/docs/scripts/demo-source.ts`
- Create: `apps/docs/scripts/docs-plugins.ts`
- Modify: `apps/docs/vite.config.ts`、`apps/docs/vitest.config.ts`（插件清单改用 `docsDataPlugins()`）
- Modify: `apps/docs/src/data/component-loaders.ts`（新增 `loadDemoSources`）
- Test: `apps/docs/test/demo-source.test.ts`（node）
- Test: `apps/docs/test/browser/demo-source.test.tsx`

**Interfaces:**
- Produces：
  - `extractDemoSources(fileText: string, fileName: string): DemoSource[]`，其中 `DemoSource = { name: string; label: string; code: string }`，出错时抛中文错误。
  - `dedent(code: string): string`。
  - `DEMO_SOURCE_QUERY = 'demo-source'`；`demoSourcePlugin(): Plugin`。
  - `docsDataPlugins(): PluginOption[]`：后续任务往这份清单里追加插件。
  - `loadDemoSources(source: string): Promise<Record<string, string>>`：示例名 → 代码。

- [ ] **Step 1: 写失败的 node 测试 `apps/docs/test/demo-source.test.ts`**

```ts
// 示例代码截取（方案 §5.2）：从 <kebab>.demos.tsx 的 export const demos = [...] 里按示例名截 render 的源码。
import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { dedent, extractDemoSources } from '../scripts/demo-source.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

function demoFiles(): string[] {
  const out: string[] = []
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules') continue
      const full = join(dir, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (entry.name.endsWith('.demos.tsx')) out.push(full)
    }
  }
  for (const pkg of ['ui', 'biz', 'blocks']) walk(join(REPO_ROOT, 'packages', pkg, 'src'))
  return out.sort()
}

describe('extractDemoSources', () => {
  it('表达式体：去掉外层括号与公共缩进', () => {
    const text = [
      'export const demos: Demo[] = [',
      '  {',
      "    name: 'a',",
      "    label: '甲',",
      '    render: () => (',
      '      <div>',
      '        <Button>确认</Button>',
      '      </div>',
      '    ),',
      '  },',
      ']',
    ].join('\n')
    expect(extractDemoSources(text, 'x.demos.tsx')).toEqual([{ name: 'a', label: '甲', code: '<div>\n  <Button>确认</Button>\n</div>' }])
  })

  it('块体与方法简写：保留语句，去掉公共缩进', () => {
    const text = [
      'export const demos = [',
      "  { name: 'b', label: '乙', render: () => {",
      '      const n = 1',
      '      return <Badge count={n} />',
      '    } },',
      "  { name: 'c', label: '丙', render() {",
      '      return <Tag />',
      '    } },',
      ']',
    ].join('\n')
    expect(extractDemoSources(text, 'x.demos.tsx').map((d) => d.code)).toEqual(['const n = 1\nreturn <Badge count={n} />', 'return <Tag />'])
  })

  it('找不到 demos 数组、元素不是对象字面量、缺 name 时报错，不静默返回空', () => {
    expect(() => extractDemoSources('export const other = []', 'x.demos.tsx')).toThrow('没有找到')
    expect(() => extractDemoSources('export const demos = [...base]', 'x.demos.tsx')).toThrow('不是对象字面量')
    expect(() => extractDemoSources("export const demos = [{ label: 'a', render: () => null }]", 'x.demos.tsx')).toThrow('name')
  })

  it('dedent：空行不参与最小缩进计算', () => {
    expect(dedent('<a>\n\n    <b />\n  </a>')).toBe('<a>\n\n  <b />\n</a>')
  })
})

describe('仓库里全部示例文件都能截取', () => {
  const files = demoFiles()

  it('至少找到 80 个示例文件（交接时 83 个）', () => {
    expect(files.length).toBeGreaterThanOrEqual(80)
  })

  for (const file of files) {
    it(relative(REPO_ROOT, file), () => {
      const demos = extractDemoSources(readFileSync(file, 'utf8'), file)
      expect(demos.length).toBeGreaterThan(0)
      expect(new Set(demos.map((d) => d.name)).size).toBe(demos.length)
      for (const d of demos) expect(d.code.trim(), `${d.name} 截到的代码为空`).not.toBe('')
    })
  }
})
```

- [ ] **Step 2: 写失败的浏览器测试 `apps/docs/test/browser/demo-source.test.tsx`**

```tsx
// 构建期截取的示例名，必须与运行时 demos 数组的示例名一一对应（顺序也一致），且每个都有代码。
import { describe, expect, it } from 'vitest'
import { loadDemoSources } from '../../src/data/component-loaders.js'
import { allContracts } from '../../src/data/contracts.js'
import { allDemos } from '../../src/data/demos.js'

describe('示例代码：构建期截取与运行时示例一一对应', () => {
  it('每个契约的示例名与截取结果完全一致，且代码非空', async () => {
    for (const contract of allContracts) {
      const sources = await loadDemoSources(contract.source)
      const runtimeNames = (allDemos[contract.name] ?? []).map((d) => d.name)
      expect(Object.keys(sources), contract.name).toEqual(runtimeNames)
      for (const name of runtimeNames) expect(sources[name]?.trim(), `${contract.name}/${name}`).toBeTruthy()
    }
  })
})
```

- [ ] **Step 3: 运行，确认失败**

Run: `pnpm --filter @ddmc-ds/docs exec vitest run --project unit test/demo-source.test.ts`
Expected: FAIL，报找不到 `../scripts/demo-source.js`。

- [ ] **Step 4: 实现 `apps/docs/scripts/demo-source.ts`**

```ts
// 示例代码截取（方案 §5.2「示例代码」）：构建时用 TypeScript 编译器 API 找到 <kebab>.demos.tsx 里的
// `export const demos = [...]` 数组字面量，按每个元素的 name 截取它 render 的源码文本，去掉公共缩进，
// 交给组件详情页的「代码」区。截取不到时抛中文错误，不静默返回空（方案 §13）。
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import type { Plugin } from 'vite'

export interface DemoSource {
  name: string
  label: string
  code: string
}

export const DEMO_SOURCE_QUERY = 'demo-source'

function propertyKey(prop: ts.ObjectLiteralElementLike): string | undefined {
  const name = prop.name
  if (name && (ts.isIdentifier(name) || ts.isStringLiteral(name))) return name.text
  return undefined
}

function stringProperty(obj: ts.ObjectLiteralExpression, key: string, where: string): string {
  const prop = obj.properties.find((p) => propertyKey(p) === key)
  if (prop && ts.isPropertyAssignment(prop) && (ts.isStringLiteral(prop.initializer) || ts.isNoSubstitutionTemplateLiteral(prop.initializer))) {
    return prop.initializer.text
  }
  throw new Error(`${where}：缺少字符串字面量形式的 ${key}，无法截取示例代码`)
}

function unwrapParens(node: ts.Expression): ts.Expression {
  let current = node
  while (ts.isParenthesizedExpression(current)) current = current.expression
  return current
}

function blockText(block: ts.Block, sf: ts.SourceFile): string {
  return block.statements
    .map((s) => s.getFullText(sf))
    .join('')
    .replace(/^\s*\n/, '')
}

function renderText(obj: ts.ObjectLiteralExpression, sf: ts.SourceFile, where: string): string {
  const prop = obj.properties.find((p) => propertyKey(p) === 'render')
  if (prop && ts.isMethodDeclaration(prop) && prop.body) return blockText(prop.body, sf)
  if (prop && ts.isPropertyAssignment(prop)) {
    const init = prop.initializer
    if (ts.isArrowFunction(init) || ts.isFunctionExpression(init)) {
      return ts.isBlock(init.body) ? blockText(init.body, sf) : unwrapParens(init.body).getText(sf)
    }
  }
  throw new Error(`${where}：render 不是函数，无法截取示例代码`)
}

/** 去掉公共缩进：第一行单独 trimStart（getText 不带前导空白），其余非空行减去它们之间最小的缩进 */
export function dedent(code: string): string {
  const lines = code.replace(/\s+$/, '').split('\n')
  const indentOf = (line: string) => line.length - line.trimStart().length
  const indents = lines
    .slice(1)
    .filter((line) => line.trim() !== '')
    .map(indentOf)
  const common = indents.length === 0 ? 0 : Math.min(...indents)
  return [lines[0]!.trimStart(), ...lines.slice(1).map((line) => line.slice(Math.min(common, indentOf(line))))].join('\n')
}

export function extractDemoSources(fileText: string, fileName: string): DemoSource[] {
  const sf = ts.createSourceFile(fileName, fileText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  let demos: ts.ArrayLiteralExpression | undefined
  for (const statement of sf.statements) {
    if (!ts.isVariableStatement(statement)) continue
    if (!statement.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) continue
    for (const decl of statement.declarationList.declarations) {
      if (ts.isIdentifier(decl.name) && decl.name.text === 'demos' && decl.initializer) {
        const init = unwrapParens(decl.initializer)
        if (ts.isArrayLiteralExpression(init)) demos = init
      }
    }
  }
  if (!demos) throw new Error(`${fileName}：没有找到 export const demos = [...] 数组字面量`)
  return demos.elements.map((element, index) => {
    const where = `${fileName} 的 demos[${index}]`
    if (!ts.isObjectLiteralExpression(element)) throw new Error(`${where} 不是对象字面量，无法截取示例代码`)
    return {
      name: stringProperty(element, 'name', where),
      label: stringProperty(element, 'label', where),
      code: dedent(renderText(element, sf, where)),
    }
  })
}

/** `import.meta.glob('…/*.demos.tsx', { query: '?demo-source' })` 命中的模块，由这里直接返回
 * `export default { 示例名: 代码 }`，不经过 TSX 编译，也不会把组件实现打进这个模块。 */
export function demoSourcePlugin(): Plugin {
  return {
    name: 'ddmc-docs-demo-source',
    enforce: 'pre',
    load(id) {
      const queryIndex = id.indexOf('?')
      if (queryIndex === -1) return
      if (!new URLSearchParams(id.slice(queryIndex + 1)).has(DEMO_SOURCE_QUERY)) return
      const file = id.slice(0, queryIndex)
      const demos = extractDemoSources(readFileSync(file, 'utf8'), file)
      return `export default ${JSON.stringify(Object.fromEntries(demos.map((d) => [d.name, d.code])))}\n`
    },
  }
}
```

- [ ] **Step 5: 实现 `apps/docs/scripts/docs-plugins.ts`，并接到两份配置里**

```ts
// 文档站自己的构建期数据插件清单（虚拟模块、查询后缀）。vite.config.ts 与 vitest.config.ts 的每个
// project 共用这一份，后续任务只在这里追加，不用改四处配置。
import type { PluginOption } from 'vite'
import { demoSourcePlugin } from './demo-source.js'
import { navIndexPlugin } from './nav-index-plugin.js'

export function docsDataPlugins(): PluginOption[] {
  return [navIndexPlugin(), demoSourcePlugin()]
}
```

两份配置的改法：
- **`vite.config.ts`**：把 `plugins: [react(), tailwindcss(), docsIconSubsetPlugin({ iconNames: docsIconNames }), navIndexPlugin()]` 改为 `plugins: [react(), tailwindcss(), docsIconSubsetPlugin({ iconNames: docsIconNames }), ...docsDataPlugins()]`；import 同步调整，删掉不再直接用的 `navIndexPlugin` 引入。
- **`vitest.config.ts`**：
  - `unit` project 的 `plugins: [navIndexPlugin()]` 改为 `plugins: docsDataPlugins()`；
  - `plainBrowserProject` 与 `iconSubsetBrowserProject` 的插件数组里，把 `navIndexPlugin()` 换成 `...docsDataPlugins()`；
  - import 同步调整。

- [ ] **Step 6: `apps/docs/src/data/component-loaders.ts` 新增 `loadDemoSources`**

在 `rulesLoaders` 声明下面加：

```ts
// 示例代码（方案 §5.2）：同一批 demos.tsx，但带 ?demo-source 查询——scripts/demo-source.ts 的插件在构建期
// 截好代码，这里拿到的只是 { 示例名: 代码 } 的纯数据模块，不含组件实现。
const demoSourceLoaders = import.meta.glob('../../../../packages/*/src/**/*.demos.tsx', { query: '?demo-source', import: 'default' }) as Record<
  string,
  () => Promise<Record<string, string>>
>
```

在文件末尾加：

```ts
/** 懒加载某个组件/楼层/骨架每个示例的渲染代码（示例名 → 代码文本）。找不到时返回空对象。 */
export async function loadDemoSources(source: string): Promise<Record<string, string>> {
  const loader = demoSourceLoaders[kebabFileKey(source, '.demos.tsx')]
  return loader ? loader() : {}
}
```

- [ ] **Step 7: 运行测试，确认通过**

Run: `pnpm --filter @ddmc-ds/docs exec vitest run --project unit test/demo-source.test.ts && pnpm --filter @ddmc-ds/docs exec vitest run --project browser test/browser/demo-source.test.tsx`
Expected: PASS。
- 如果某个示例文件截不到（例如数组元素是展开写法），先读那个文件：
  - 截取逻辑确实漏了某种合法写法，就在 `extractDemoSources` 里补上这种写法，并补一个单元用例；
  - 不许跳过那个文件。

- [ ] **Step 8: 全量检查**

Run: `pnpm --filter @ddmc-ds/docs test && pnpm --filter @ddmc-ds/docs typecheck && pnpm lint:tokens`
Expected: PASS。

- [ ] **Step 9: 提交**

```bash
git add apps/docs/scripts/demo-source.ts apps/docs/scripts/docs-plugins.ts apps/docs/vite.config.ts apps/docs/vitest.config.ts apps/docs/src/data/component-loaders.ts apps/docs/test/demo-source.test.ts apps/docs/test/browser/demo-source.test.tsx
git commit -m "feat(docs): 构建期截取示例代码"
```

---

### Task 4: 外壳数据改由构建期索引提供

这个任务做四件事：页面索引、Figma 引用与版本号、缩略图映射、楼层用法。

**Files:**
- Create: `apps/docs/scripts/contracts-node.ts`
- Modify: `apps/docs/scripts/nav-index-plugin.ts`（改用 `loadNodeContracts`；新增导出 `pageNav`、`dsVersion`；条目带 `figma`）
- Create: `apps/docs/scripts/thumbnails-plugin.ts`、`apps/docs/scripts/block-usage-plugin.ts`
- Modify: `apps/docs/scripts/docs-plugins.ts`（追加两个插件）
- Modify: `apps/docs/src/virtual-modules.d.ts`（整份替换，见 Step 8）
- Create: `apps/docs/src/data/pages.ts`
- Modify: `apps/docs/src/layout/Sidebar.tsx`、`apps/docs/src/layout/TopNav.tsx`、`apps/docs/src/App.tsx`（页面列表改用 `allPageNav`，不再 import `data/content.ts`）
- Modify: `apps/docs/test/build-lazy.test.ts`（只在现有测试体末尾追加断言：首屏不含 `content/mocks/`）
- Test: `apps/docs/test/shell-data.test.ts`（node）
- Test: `apps/docs/test/shell-imports.test.ts`（node 守卫）

**Interfaces:**
- Produces：
  - `loadNodeContracts(): Promise<NodeContracts>`：
    - `NodeContracts = { all: NodeContract[]; templateKeyByName: Map<string, string> }`；
    - `NodeContract = { name; label; layer: 'ui' | 'biz' | 'block'; status; summary; source; figma?: { file: string; node: string } }`。
  - `collectPageNav(repoRoot): PageNavEntry[]`，其中 `PageNavEntry = { id; title; stateCount: number; templateType: string }`；`readDsVersion(repoRoot): string`。
  - `resolveThumbnailPaths(repoRoot): Promise<Record<string, string>>`：契约名 → 相对仓库根的 PNG 路径；`thumbnailsPlugin()`。
  - `collectBlockUsage(repoRoot): Promise<Record<string, BlockUsage>>`，其中 `BlockUsage = { file: string; snippet: string }`；`blockUsagePlugin()`。
  - 虚拟模块：
    - `virtual:ddmc-nav-index` 新增导出 `pageNav`、`dsVersion`，`NavIndexEntry` 新增可选字段 `figma`；
    - `virtual:ddmc-thumbnails` 导出 `thumbnailPaths`；
    - `virtual:ddmc-block-usage` 导出 `blockUsage`。
  - `src/data/pages.ts`：`allPageNav`、`findPageNav(id)`、`TEMPLATE_TYPE_LABELS`、`type PageNavEntry`。

- [ ] **Step 1: 写失败的 node 测试 `apps/docs/test/shell-data.test.ts`**

```ts
// 外壳构建期数据（方案 §8）：页面索引、缩略图映射、楼层用法都由 Node 端算好。
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { collectBlockUsage } from '../scripts/block-usage-plugin.js'
import { loadNodeContracts } from '../scripts/contracts-node.js'
import { collectPageNav, readDsVersion } from '../scripts/nav-index-plugin.js'
import { resolveThumbnailPaths } from '../scripts/thumbnails-plugin.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

interface EntryLike {
  type?: string
}
interface SurfaceLike {
  template?: EntryLike
  slots?: Record<string, EntryLike[]>
}
interface PageLike extends SurfaceLike {
  title?: string
  states?: Record<string, unknown>
  overlays?: Record<string, SurfaceLike>
}

function readPage(id: string): PageLike {
  return JSON.parse(readFileSync(join(REPO_ROOT, 'content/pages', id, 'page.json'), 'utf8')) as PageLike
}

describe('页面索引', () => {
  it('覆盖 content/pages 下每个有 page.json 的目录，标题、状态数、骨架类型与 page.json 一致', () => {
    const ids = readdirSync(join(REPO_ROOT, 'content/pages')).filter((id) => existsSync(join(REPO_ROOT, 'content/pages', id, 'page.json')))
    const nav = collectPageNav(REPO_ROOT)
    expect(nav.map((p) => p.id)).toEqual([...ids].sort())
    for (const entry of nav) {
      const page = readPage(entry.id)
      expect(entry.title).toBe(page.title)
      expect(entry.stateCount).toBe(Object.keys(page.states ?? {}).length)
      expect(entry.templateType).toBe(page.template?.type)
    }
    expect(nav.find((p) => p.id === 'product-detail')).toMatchObject({ title: '商品详情', templateType: 'secondary' })
  })

  it('版本号取自 packages/ui/package.json', () => {
    const pkg = JSON.parse(readFileSync(join(REPO_ROOT, 'packages/ui/package.json'), 'utf8')) as { version: string }
    expect(readDsVersion(REPO_ROOT)).toBe(pkg.version)
  })
})

describe('缩略图映射', () => {
  it('每个契约都解析到一张存在的、属于它第一个示例的截图基准图', async () => {
    const map = await resolveThumbnailPaths(REPO_ROOT)
    const { all } = await loadNodeContracts()
    expect(Object.keys(map).sort()).toEqual(all.map((c) => c.name).sort())
    for (const rel of Object.values(map)) expect(existsSync(join(REPO_ROOT, rel)), rel).toBe(true)
    expect(map.Button).toMatch(/^packages\/ui\/test\/browser\/__screenshots__\/components\.test\.tsx\/button-.+-chromium-darwin\.png$/)
    expect(map.SecondaryTemplate).toMatch(/^packages\/blocks\/test\/browser\/__screenshots__\/blocks\.test\.tsx\/template-secondary-.+-chromium-darwin\.png$/)
  })
})

describe('楼层用法', () => {
  it('每条片段都能在出处 page.json 里找到内容完全相同的条目', async () => {
    const usage = await collectBlockUsage(REPO_ROOT)
    expect(Object.keys(usage).length).toBeGreaterThan(20)
    for (const [name, { file, snippet }] of Object.entries(usage)) {
      const page = JSON.parse(readFileSync(join(REPO_ROOT, file), 'utf8')) as PageLike
      const surfaces: SurfaceLike[] = [page, ...Object.values(page.overlays ?? {})]
      const candidates = surfaces.flatMap((s) => [s.template, ...Object.values(s.slots ?? {}).flat()]).filter(Boolean)
      expect(
        candidates.some((c) => JSON.stringify(c, null, 2) === snippet),
        `${name} 的片段不在 ${file} 里`,
      ).toBe(true)
    }
  })

  it('骨架按注册表键匹配；ProductGallery 出自商详页', async () => {
    const usage = await collectBlockUsage(REPO_ROOT)
    expect((JSON.parse(usage.SecondaryTemplate!.snippet) as EntryLike).type).toBe('secondary')
    expect(usage.ProductGallery!.file).toBe('content/pages/product-detail/page.json')
  })
})
```

- [ ] **Step 2: 写失败的守卫测试 `apps/docs/test/shell-imports.test.ts`**

```ts
// 外壳常驻部分不得静态引入重量级模块（方案 §9）：@ddmc-ds/ui 主入口（实测首屏 +120 KB）与
// data/content.ts（全部 mock、页面配置、资源地址）。按需加载的组件页、预览 iframe 不在检查范围内。
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const SRC = fileURLToPath(new URL('../src/', import.meta.url))
const SHELL_DIRS = ['layout', 'theme']
const SHELL_FILES = ['App.tsx', 'data/contracts.ts', 'data/pages.ts', 'search/useSearchLauncher.tsx']
const ALLOWED = new Set([join(SRC, 'layout/shell-icon-impl.ts')])

function shellFiles(): string[] {
  const out = SHELL_FILES.map((f) => join(SRC, f)).filter((f) => existsSync(f))
  for (const dir of SHELL_DIRS) {
    const full = join(SRC, dir)
    if (!existsSync(full)) continue
    for (const entry of readdirSync(full)) if (/\.tsx?$/.test(entry)) out.push(join(full, entry))
  }
  return out.filter((f) => !ALLOWED.has(f))
}

describe('外壳常驻部分的静态引入', () => {
  for (const file of shellFiles()) {
    it(relative(SRC, file), () => {
      const text = readFileSync(file, 'utf8')
      expect(text, '外壳不能静态引入 @ddmc-ds/ui 主入口，图标用 ShellIcon').not.toMatch(/^import [^;]*from '@ddmc-ds\/ui'/m)
      expect(text, '外壳不能引入 data/content.ts，页面列表用 data/pages.ts').not.toMatch(/from '[./]*(?:data\/)?content\.js'/)
    })
  }
})
```

- [ ] **Step 3: 运行，确认失败**

Run: `pnpm --filter @ddmc-ds/docs exec vitest run --project unit test/shell-data.test.ts test/shell-imports.test.ts`
Expected:
- `shell-data` 报找不到新的脚本模块；
- `shell-imports` 在 `App.tsx`、`layout/Sidebar.tsx`、`layout/TopNav.tsx` 上报出引入了 `content.js`。

- [ ] **Step 4: 实现 `apps/docs/scripts/contracts-node.ts`**

```ts
// Node 端读取三个包的契约（node 安全入口），供导航索引、缩略图、楼层用法、搜索索引几个插件共用。
// tsImport 的原因见 nav-index-plugin.ts 顶部注释（按 tsx 规则解析 .js→.ts）。
import { tsImport } from 'tsx/esm/api'

export interface NodeContract {
  name: string
  label: string
  layer: 'ui' | 'biz' | 'block'
  status: string
  summary: string
  source: string
  figma?: { file: string; node: string }
}

export interface NodeContracts {
  all: NodeContract[]
  /** 骨架契约名 → 骨架注册表键（primary/secondary/sheet）。截图基准图与 page.json 都用这个键 */
  templateKeyByName: Map<string, string>
}

export async function loadNodeContracts(): Promise<NodeContracts> {
  const parentURL = import.meta.url
  const [{ contracts: ui }, { contracts: biz }, { contracts: blocks, templateContracts }] = await Promise.all([
    tsImport('@ddmc-ds/ui/contracts', parentURL),
    tsImport('@ddmc-ds/biz/contracts', parentURL),
    tsImport('@ddmc-ds/blocks/contracts', parentURL),
  ])
  const all = ([...ui, ...biz, ...blocks] as NodeContract[]).map((c) => ({
    name: c.name,
    label: c.label,
    layer: c.layer,
    status: c.status,
    summary: c.summary,
    source: c.source,
    ...(c.figma ? { figma: { file: c.figma.file, node: c.figma.node } } : {}),
  }))
  const templateKeyByName = new Map(Object.entries(templateContracts as Record<string, { name: string }>).map(([key, c]) => [c.name, key]))
  return { all, templateKeyByName }
}
```

- [ ] **Step 5: 改 `apps/docs/scripts/nav-index-plugin.ts`**

保留文件顶部的长注释和 `buildEnd` 保险丝。
- `NavIndexEntry` 接口加一个字段 `figma?: { file: string; node: string }`。
- 新增下面两个导出函数与 `PageNavEntry` 接口。
- `load()` 的函数体整体换成后面的实现。
- `tsImport` 的引入移到 `contracts-node.ts`，本文件改为 `import { loadNodeContracts } from './contracts-node.js'`。
- 补上 `node:fs`、`node:path`、`node:url` 的引入，以及 `REPO_ROOT`。

```ts
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadNodeContracts } from './contracts-node.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

/** 页面索引（方案 §8）：外壳的左侧目录、页面总览、搜索只需要这几个字段，不需要把全部 mock 和页面配置打进首屏 */
export interface PageNavEntry {
  id: string
  title: string
  stateCount: number
  templateType: string
}

export function collectPageNav(repoRoot: string): PageNavEntry[] {
  const pagesDir = join(repoRoot, 'content/pages')
  return readdirSync(pagesDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(pagesDir, d.name, 'page.json')))
    .map((d) => {
      const page = JSON.parse(readFileSync(join(pagesDir, d.name, 'page.json'), 'utf8')) as {
        title?: string
        states?: Record<string, unknown>
        template?: { type?: string }
      }
      return { id: d.name, title: page.title ?? d.name, stateCount: Object.keys(page.states ?? {}).length, templateType: page.template?.type ?? '' }
    })
    .sort((a, b) => a.id.localeCompare(b.id))
}

/** 顶部栏显示的设计系统版本号 */
export function readDsVersion(repoRoot: string): string {
  return (JSON.parse(readFileSync(join(repoRoot, 'packages/ui/package.json'), 'utf8')) as { version: string }).version
}
```

`load()` 新实现：

```ts
    async load(id) {
      if (id !== RESOLVED_NAV_INDEX_ID) return
      matched = true
      const { all, templateKeyByName } = await loadNodeContracts()
      return [
        `// 由 apps/docs/scripts/nav-index-plugin.ts 在构建/开发服务器处理这个虚拟模块时动态生成。`,
        `export const navIndex = ${JSON.stringify(all)}`,
        `export const templateContractNames = ${JSON.stringify([...templateKeyByName.keys()])}`,
        `export const pageNav = ${JSON.stringify(collectPageNav(REPO_ROOT))}`,
        `export const dsVersion = ${JSON.stringify(readDsVersion(REPO_ROOT))}`,
        '',
      ].join('\n')
    },
```

- [ ] **Step 6: 实现 `apps/docs/scripts/thumbnails-plugin.ts`**

```ts
// 组件总览缩略图（方案 §5.1）：契约名 → 它第一个示例的截图基准图（相对仓库根）。路径规则与三个包的
// 截图完整性测试一致：packages/ui/test/screenshot-completeness.test.ts（antd 封装组件在
// screenshot-registry.ts 登记的文件里，其余在 components.test.tsx）、packages/biz 的 components.test.tsx、
// packages/blocks 的 blocks.test.tsx（骨架用 template-<注册表键> 前缀）。找不到图直接报错（方案 §13）。
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { tsImport } from 'tsx/esm/api'
import type { Plugin } from 'vite'
import { loadNodeContracts } from './contracts-node.js'
import { extractDemoSources } from './demo-source.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
export const THUMBNAILS_VIRTUAL_ID = 'virtual:ddmc-thumbnails'
const RESOLVED_ID = '\0' + THUMBNAILS_VIRTUAL_ID
const SCREENSHOT_SUFFIX = '-chromium-darwin.png'

export async function resolveThumbnailPaths(repoRoot: string): Promise<Record<string, string>> {
  const { all, templateKeyByName } = await loadNodeContracts()
  const registry = (await tsImport(pathToFileURL(join(repoRoot, 'packages/ui/test/screenshot-registry.ts')).href, import.meta.url)) as {
    ANTD_WRAPPER_SCREENSHOT_FILES: Record<string, string>
  }
  const result: Record<string, string> = {}
  for (const contract of all) {
    const kebab = contract.source.split('/').at(-1)!
    const demosFile = join(repoRoot, contract.source, `${kebab}.demos.tsx`)
    const [first] = extractDemoSources(readFileSync(demosFile, 'utf8'), demosFile)
    if (!first) throw new Error(`${contract.name} 没有示例，无法生成缩略图`)
    const templateKey = templateKeyByName.get(contract.name)
    const rel =
      contract.layer === 'ui'
        ? `packages/ui/test/browser/__screenshots__/${registry.ANTD_WRAPPER_SCREENSHOT_FILES[contract.name] ?? 'components.test.tsx'}/${kebab}-${first.name}${SCREENSHOT_SUFFIX}`
        : contract.layer === 'biz'
          ? `packages/biz/test/browser/__screenshots__/components.test.tsx/${kebab}-${first.name}${SCREENSHOT_SUFFIX}`
          : `packages/blocks/test/browser/__screenshots__/blocks.test.tsx/${templateKey ? `template-${templateKey}` : kebab}-${first.name}${SCREENSHOT_SUFFIX}`
    if (!existsSync(join(repoRoot, rel))) throw new Error(`${contract.name} 的缩略图基准图不存在：${rel}`)
    result[contract.name] = rel
  }
  return result
}

export function thumbnailsPlugin(): Plugin {
  return {
    name: 'ddmc-docs-thumbnails',
    resolveId(id) {
      if (id === THUMBNAILS_VIRTUAL_ID) return RESOLVED_ID
    },
    async load(id) {
      if (id !== RESOLVED_ID) return
      return `export const thumbnailPaths = ${JSON.stringify(await resolveThumbnailPaths(REPO_ROOT))}\n`
    },
  }
}
```

- [ ] **Step 7: 实现 `apps/docs/scripts/block-usage-plugin.ts`**

```ts
// 楼层与骨架的真实用法（方案 §5.2「用法」）：在 content/pages/*/page.json 里找到每个楼层（按 type）、
// 每个骨架（按 template.type 对应的注册表键）的第一处使用，原样截出那一段配置并记下出处。
// 页面按 id 排序后逐个扫描，结果稳定。
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'
import { loadNodeContracts } from './contracts-node.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
export const BLOCK_USAGE_VIRTUAL_ID = 'virtual:ddmc-block-usage'
const RESOLVED_ID = '\0' + BLOCK_USAGE_VIRTUAL_ID

export interface BlockUsage {
  /** 出处，相对仓库根，如 content/pages/product-detail/page.json */
  file: string
  /** 那一段配置，JSON.stringify(条目, null, 2) */
  snippet: string
}

interface EntryLike {
  type?: string
  [key: string]: unknown
}
interface SurfaceLike {
  template?: EntryLike
  slots?: Record<string, EntryLike[]>
}
interface PageLike extends SurfaceLike {
  overlays?: Record<string, SurfaceLike>
}

export async function collectBlockUsage(repoRoot: string): Promise<Record<string, BlockUsage>> {
  const { templateKeyByName } = await loadNodeContracts()
  const templateNameByKey = new Map([...templateKeyByName].map(([name, key]) => [key, name]))
  const result: Record<string, BlockUsage> = {}
  const record = (name: string | undefined, file: string, value: unknown) => {
    if (!name || result[name]) return
    result[name] = { file, snippet: JSON.stringify(value, null, 2) }
  }
  const pagesDir = join(repoRoot, 'content/pages')
  const ids = readdirSync(pagesDir)
    .filter((id) => existsSync(join(pagesDir, id, 'page.json')))
    .sort()
  for (const id of ids) {
    const file = `content/pages/${id}/page.json`
    const page = JSON.parse(readFileSync(join(repoRoot, file), 'utf8')) as PageLike
    const visit = (surface: SurfaceLike) => {
      if (surface.template?.type) record(templateNameByKey.get(surface.template.type), file, surface.template)
      for (const entries of Object.values(surface.slots ?? {})) for (const entry of entries) record(entry.type, file, entry)
    }
    visit(page)
    for (const overlay of Object.values(page.overlays ?? {})) visit(overlay)
  }
  return result
}

export function blockUsagePlugin(): Plugin {
  return {
    name: 'ddmc-docs-block-usage',
    resolveId(id) {
      if (id === BLOCK_USAGE_VIRTUAL_ID) return RESOLVED_ID
    },
    async load(id) {
      if (id !== RESOLVED_ID) return
      return `export const blockUsage = ${JSON.stringify(await collectBlockUsage(REPO_ROOT))}\n`
    },
  }
}
```

`docs-plugins.ts` 的清单改为 `[navIndexPlugin(), demoSourcePlugin(), thumbnailsPlugin(), blockUsagePlugin()]`，并补上对应的 import。

- [ ] **Step 8: 整份替换 `apps/docs/src/virtual-modules.d.ts`**

```ts
// 环境声明：下列说明符不是磁盘上的真实文件，由 apps/docs/scripts/ 下的 Vite 插件在构建/开发服务器处理时
// 动态生成（见各插件顶部注释）。这里的类型是给 src/ 用的编译期契约，必须与插件实际输出保持同步。
declare module 'virtual:ddmc-nav-index' {
  export interface NavIndexEntry {
    name: string
    label: string
    layer: 'ui' | 'biz' | 'block'
    status: string
    summary: string
    source: string
    /** 契约声明了 Figma 节点时才有 */
    figma?: { file: string; node: string }
  }
  export interface PageNavEntry {
    id: string
    title: string
    stateCount: number
    templateType: string
  }
  export const navIndex: NavIndexEntry[]
  export const templateContractNames: string[]
  export const pageNav: PageNavEntry[]
  export const dsVersion: string
}

declare module 'virtual:ddmc-thumbnails' {
  /** 契约名 → 第一张示例截图基准图，相对仓库根 */
  export const thumbnailPaths: Record<string, string>
}

declare module 'virtual:ddmc-block-usage' {
  export interface BlockUsage {
    file: string
    snippet: string
  }
  export const blockUsage: Record<string, BlockUsage>
}
```

- [ ] **Step 9: 创建 `apps/docs/src/data/pages.ts`**，外壳从这里拿页面列表

```ts
// 页面索引（方案 §8）：外壳的左侧目录、页面总览、搜索用这份轻量数据，不再从常驻外壳引入 data/content.ts——
// 后者会把全部 mock、页面配置与 zod 校验打进首屏。页面预览本身（PagePreview、preview iframe）仍用 content.ts。
import { pageNav } from 'virtual:ddmc-nav-index'
import type { PageNavEntry } from 'virtual:ddmc-nav-index'

export type { PageNavEntry }

export const allPageNav: PageNavEntry[] = pageNav

export function findPageNav(id: string): PageNavEntry | undefined {
  return allPageNav.find((p) => p.id === id)
}

/** 骨架注册表键 → 中文名，页面总览卡片展示用 */
export const TEMPLATE_TYPE_LABELS: Record<string, string> = { primary: '一级页', secondary: '二级页', sheet: '半屏浮层' }
```

- [ ] **Step 10: 外壳三个文件改用 `allPageNav`**

- **`layout/Sidebar.tsx`**：
  - `import { pageSummaries } from '../data/content.js'` 改为 `import { allPageNav } from '../data/pages.js'`；
  - 页面分组改为 `allPageNav.length > 0 && (...)`，遍历 `allPageNav.map((p) => …)`；
  - 链接用 `p.id`，文字用 `p.title`。
- **`layout/TopNav.tsx`**：同样改 import；`const firstPage = allPageNav[0]`。
- **`App.tsx`**：同样改 import；`OverviewPage` 里 `const firstPage = allPageNav[0]`，链接用 `firstPage.id`。

- [ ] **Step 11: 在 `apps/docs/test/build-lazy.test.ts` 的现有测试体末尾追加断言**

预算数字不动。放在最后一个 `expect(...).not.toContain('add-to-cart-bar.ai-badge-radius')` 之后：

```ts
      // HeroUI 外壳（docs/superpowers/plans/2026-09-29-docs-heroui-shell.md 任务 4）：外壳改用构建期页面索引后，
      // data/content.ts（全部 mock、页面配置）不应再出现在首屏入口里。它的 import.meta.glob 键
      // （'../../../../content/mocks/*.json'）会原样留在产物里，按这个子串判断。正向对照：页面预览的
      // 按需加载 chunk 或 preview.html 入口里仍然有它。
      expect(entryContent, '首屏入口不应该包含 data/content.ts 的 mock 数据').not.toContain('content/mocks/')
      expect(
        allJsFiles.some((f) => readFileSync(join(distDir, 'assets', f), 'utf8').includes('content/mocks/')),
        '页面预览的按需加载 chunk 或 preview.html 入口里应该还能找到 mock 数据',
      ).toBe(true)
```

- [ ] **Step 12: 运行测试，确认通过**

Run: `pnpm --filter @ddmc-ds/docs exec vitest run --project unit test/shell-data.test.ts test/shell-imports.test.ts test/build-lazy.test.ts`
Expected: PASS。build-lazy 顺带确认首屏体积仍在预算内；把输出的首屏字节数记下来，任务 11 的验收记录要用。

- [ ] **Step 13: 全量检查**

Run: `pnpm --filter @ddmc-ds/docs test && pnpm --filter @ddmc-ds/docs typecheck && pnpm lint:tokens && pnpm docs:build`
Expected: PASS。

- [ ] **Step 14: 提交**

```bash
git add apps/docs/scripts apps/docs/src/virtual-modules.d.ts apps/docs/src/data/pages.ts apps/docs/src/layout/Sidebar.tsx apps/docs/src/layout/TopNav.tsx apps/docs/src/App.tsx apps/docs/test/shell-data.test.ts apps/docs/test/shell-imports.test.ts apps/docs/test/build-lazy.test.ts
git commit -m "feat(docs): 外壳数据改由构建期索引提供（页面、Figma、缩略图、楼层用法），首屏不再带全部 mock"
```

---

### Task 5: ⌘K 全站搜索

**Files:**
- Create: `apps/docs/src/search/search-core.ts`
- Create: `apps/docs/src/search/recent.ts`
- Create: `apps/docs/src/search/SearchDialog.tsx`
- Create: `apps/docs/src/search/useSearchLauncher.tsx`
- Create: `apps/docs/scripts/search-index-plugin.ts`
- Create: `apps/docs/src/styles/search.css`
- Create: `apps/docs/src/layout/ShellIcon.tsx`、`apps/docs/src/layout/shell-icon-impl.ts`（搜索框里第一次用到图标）
- Modify: `apps/docs/scripts/docs-plugins.ts`（追加 `searchIndexPlugin()`）、`apps/docs/src/virtual-modules.d.ts`（追加声明）、`apps/docs/src/docs.css`（引入 `styles/search.css`）
- Modify: `apps/docs/src/layout/Shell.tsx`、`apps/docs/src/layout/TopNav.tsx`（先接上搜索入口，任务 6 再重做外观）
- Modify: `apps/docs/scripts/icon-subset.ts`（扫描范围加上 `apps/docs/src`）、`apps/docs/test/icon-subset.test.ts`
- Test: `apps/docs/test/search-core.test.ts`、`apps/docs/test/search-index.test.ts`（node）
- Test: `apps/docs/test/browser/search.test.tsx`

**Interfaces:**
- Consumes: Task 4 的 `loadNodeContracts`、`collectPageNav`；现有的 `apps/docs/src/data/tokens.ts` 里的 `allCategorizedTokens`、`categoryRouteFor(token)`、`formatTokenValue(token)`。
- Produces：
  - 类型：
    - `type SearchGroup = 'component' | 'block' | 'token' | 'page' | 'guide'`；
    - `interface SearchDoc { group; title; subtitle; href; keywords: string[] }`；
    - `interface SearchHit { doc; score }`；
    - `interface HitGroup { group; hits }`。
  - 常量：`SEARCH_GROUP_ORDER`、`SEARCH_GROUP_LABELS`、`SEARCH_LIMIT = 40`、`SCORE_EXACT = 1000`、`SCORE_PREFIX = 500`、`SCORE_MATCH = 100`。
  - 函数：`tokenize(query)`、`scoreDoc(doc, query)`、`search(docs, query, limit?)`、`groupHits(hits)`、`highlightParts(text, query)`。
  - 最近搜索：`RECENT_STORAGE_KEY = 'ddmc-docs:recent-searches'`、`RECENT_LIMIT = 5`、`readRecent()`、`pushRecent(doc)`。
  - 构建期：`buildSearchDocs(repoRoot): Promise<SearchDoc[]>`；`searchIndexPlugin()`；`virtual:ddmc-search-index` 导出 `searchDocs`。
  - 外壳接口：
    - `useSearchLauncher(): { open: () => void; element: ReactNode }`；
    - `<SearchDialog onClose />`：原生 `<dialog aria-label="搜索文档">`，输入框为 `role="combobox"`，选项为 `role="option"`；
    - `<ShellIcon name size />`：`size` 为 16 或 24，经按需加载的 chunk 渲染 `Icon`。

- [ ] **Step 1: 写失败的 node 测试 `apps/docs/test/search-core.test.ts`**

```ts
// 搜索匹配与排序（方案 §6）：完全匹配 > 前缀匹配 > 单字/双字切分命中；多个词之间是「并且」。
import { describe, expect, it } from 'vitest'
import { groupHits, highlightParts, search, scoreDoc, SCORE_EXACT, SCORE_PREFIX, tokenize } from '../src/search/search-core.js'
import type { SearchDoc } from '../src/search/search-core.js'

const DOCS: SearchDoc[] = [
  { group: 'component', title: '加购按钮', subtitle: 'CartButton', href: '/components/CartButton', keywords: ['CartButton', '商品卡片右下角的加购'] },
  { group: 'component', title: '按钮', subtitle: 'Button', href: '/components/Button', keywords: ['Button', '通用按钮'] },
  { group: 'component', title: '按钮组', subtitle: 'ButtonGroup', href: '/components/ButtonGroup', keywords: ['ButtonGroup'] },
  { group: 'token', title: '文字·主要', subtitle: 'color.text.primary', href: '/tokens/color#token-color.text.primary', keywords: ['color.text.primary', '#1A1A1A'] },
  { group: 'token', title: '品牌·默认', subtitle: 'color.brand.default', href: '/tokens/color#token-color.brand.default', keywords: ['color.brand.default', '#00B740'] },
  { group: 'page', title: '商品详情', subtitle: 'product-detail', href: '/pages/product-detail', keywords: ['product-detail', 'viewCoupons'] },
]
const hrefs = (query: string) => search(DOCS, query).map((h) => h.doc.href)

describe('tokenize', () => {
  it('中文拆成单字与相邻双字，英文按词小写', () => {
    expect(tokenize('按钮 Red')).toEqual({ cjkChars: ['按', '钮'], cjkBigrams: ['按钮'], words: ['red'] })
  })
})

describe('search', () => {
  it('完全匹配排第一，前缀匹配其次，片段命中最后', () => {
    expect(hrefs('按钮')).toEqual(['/components/Button', '/components/ButtonGroup', '/components/CartButton'])
  })

  it('首尾空格不影响结果；英文不分大小写并按前缀匹配', () => {
    expect(hrefs('  按钮 ')).toEqual(hrefs('按钮'))
    expect(hrefs('BUTT')).toEqual(['/components/Button', '/components/ButtonGroup'])
  })

  it('色值与路径片段都能搜到', () => {
    expect(hrefs('#00B740')).toEqual(['/tokens/color#token-color.brand.default'])
    expect(scoreDoc(DOCS[3]!, '#1a1a1a')).toBe(SCORE_EXACT)
    expect(hrefs('文字 primary')).toEqual(['/tokens/color#token-color.text.primary'])
  })

  it('多个词之间是「并且」', () => {
    expect(hrefs('按钮 商品')).toEqual(['/components/CartButton'])
  })

  it('空白、纯符号输入不报错，返回空', () => {
    expect(hrefs('')).toEqual([])
    expect(hrefs('   ')).toEqual([])
    expect(hrefs('(')).toEqual([])
    expect(hrefs('[*]')).toEqual([])
  })

  it('状态名等关键词也能搜到页面', () => {
    expect(hrefs('viewcoupons')).toEqual(['/pages/product-detail'])
    expect(scoreDoc(DOCS[5]!, 'view')).toBe(SCORE_PREFIX)
  })
})

describe('groupHits', () => {
  it('分组按组内最高分排序，同分按分组顺序', () => {
    const hits = [
      { doc: DOCS[1]!, score: 100 },
      { doc: DOCS[4]!, score: 1000 },
    ]
    expect(groupHits(hits).map((g) => g.group)).toEqual(['token', 'component'])
    const tied = [
      { doc: DOCS[5]!, score: 100 },
      { doc: DOCS[1]!, score: 100 },
    ]
    expect(groupHits(tied).map((g) => g.group)).toEqual(['component', 'page'])
  })
})

describe('highlightParts', () => {
  it('整串命中时高亮整串，否则逐字高亮命中的中文', () => {
    expect(highlightParts('加购按钮', '按钮')).toEqual([
      { text: '加购', hit: false },
      { text: '按钮', hit: true },
    ])
    expect(highlightParts('文字·主要', '主文')).toEqual([
      { text: '文', hit: true },
      { text: '字·', hit: false },
      { text: '主', hit: true },
      { text: '要', hit: false },
    ])
  })
})
```

- [ ] **Step 2: 写失败的 node 测试 `apps/docs/test/search-index.test.ts`**

```ts
// 搜索索引（方案 §6）：组件、楼层与骨架、设计变量（不含 app 级）、页面都在里面。
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { buildSearchDocs } from '../scripts/search-index-plugin.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

describe('buildSearchDocs', () => {
  it('包含组件、骨架、设计变量与页面，设计变量链接到类别页锚点，不含 docs.* 这类应用级变量', async () => {
    const docs = await buildSearchDocs(REPO_ROOT)
    expect(docs.find((d) => d.href === '/components/Button')?.group).toBe('component')
    expect(docs.find((d) => d.href === '/components/SecondaryTemplate')?.group).toBe('block')
    const token = docs.find((d) => d.subtitle === 'color.text.primary')!
    expect(token.href).toBe('/tokens/color#token-color.text.primary')
    expect(token.keywords.some((k) => k.toLowerCase().includes('#1a1a1a'))).toBe(true)
    expect(docs.some((d) => d.subtitle.startsWith('docs.'))).toBe(false)
    expect(docs.find((d) => d.href === '/pages/product-detail')?.keywords).toContain('viewCoupons')
  })
})
```

- [ ] **Step 3: 写失败的浏览器测试 `apps/docs/test/browser/search.test.tsx`**

```tsx
// ⌘K 搜索（方案 §6）：打开、搜中文、键盘选择并跳转、Esc 关闭并归还焦点、最近搜索、存储不可用。
import { MemoryRouter, useLocation } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'
import { RECENT_STORAGE_KEY } from '../../src/search/recent.js'

function LocationProbe() {
  const location = useLocation()
  return <output data-testid="location">{location.pathname + location.hash}</output>
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
      <LocationProbe />
    </MemoryRouter>,
  )
}

afterEach(() => {
  vi.restoreAllMocks()
  try {
    window.localStorage.removeItem(RECENT_STORAGE_KEY)
  } catch {
    // 恢复 mock 后已经正常
  }
})

describe('全站搜索', () => {
  it('⌘K 打开，搜「按钮」，回车跳到 Button 组件页', async () => {
    const screen = await renderAt('/tokens/color')
    await userEvent.keyboard('{Meta>}k{/Meta}')
    const input = screen.getByRole('combobox')
    await expect.element(input).toBeInTheDocument()
    await input.fill('按钮')
    await expect.element(screen.getByRole('option').first()).toBeInTheDocument()
    await userEvent.keyboard('{Enter}')
    await expect.element(screen.getByTestId('location')).toHaveTextContent('/components/Button')
    await expect.element(screen.getByRole('dialog', { name: '搜索文档' })).not.toBeInTheDocument()
  })

  it('点顶部搜索框打开，Esc 关闭后焦点回到搜索框', async () => {
    const screen = await renderAt('/tokens/color')
    const trigger = screen.getByRole('button', { name: /搜索/ })
    await trigger.click()
    await expect.element(screen.getByRole('combobox')).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    await expect.element(screen.getByRole('dialog', { name: '搜索文档' })).not.toBeInTheDocument()
    expect(document.activeElement).toBe(trigger.element())
  })

  it('搜设计变量路径，跳到类别页锚点', async () => {
    const screen = await renderAt('/components/Button')
    await userEvent.keyboard('{Control>}k{/Control}')
    await screen.getByRole('combobox').fill('color.text.primary')
    await expect.element(screen.getByRole('option').first()).toBeInTheDocument()
    await userEvent.keyboard('{Enter}')
    await expect.element(screen.getByTestId('location')).toHaveTextContent('/tokens/color#token-color.text.primary')
  })

  it('选过的结果出现在下次打开时的「最近搜索」里', async () => {
    const screen = await renderAt('/tokens/color')
    await userEvent.keyboard('{Meta>}k{/Meta}')
    await screen.getByRole('combobox').fill('按钮')
    await expect.element(screen.getByRole('option').first()).toBeInTheDocument()
    await userEvent.keyboard('{Enter}')
    await userEvent.keyboard('{Meta>}k{/Meta}')
    await expect.element(screen.getByRole('group', { name: '最近搜索' })).toBeInTheDocument()
  })

  it('本地存储读写抛异常：搜索照常可用，不显示最近搜索', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied')
    })
    const screen = await renderAt('/tokens/color')
    await userEvent.keyboard('{Meta>}k{/Meta}')
    await screen.getByRole('combobox').fill('按钮')
    await expect.element(screen.getByRole('option').first()).toBeInTheDocument()
    await userEvent.keyboard('{Enter}')
    await expect.element(screen.getByTestId('location')).toHaveTextContent('/components/Button')
    await userEvent.keyboard('{Meta>}k{/Meta}')
    await expect.element(screen.getByRole('combobox')).toBeInTheDocument()
    expect(document.querySelector('[role="group"][aria-label="最近搜索"]')).toBeNull()
  })
})
```

- [ ] **Step 4: 运行，确认失败**

Run: `pnpm --filter @ddmc-ds/docs exec vitest run --project unit test/search-core.test.ts test/search-index.test.ts`
Expected: FAIL，报找不到 `search-core.js`、`search-index-plugin.js`。

- [ ] **Step 5: 实现 `apps/docs/src/search/search-core.ts`**

```ts
// 搜索核心（方案 §6）：纯函数，浏览器与 node 测试共用。中文按单字、相邻双字切分（总体方案 §7.1），
// 英文按词转小写做前缀匹配；完全匹配 > 前缀匹配 > 切分命中，同分时按分组顺序、标题长度排序。
export type SearchGroup = 'component' | 'block' | 'token' | 'page' | 'guide'

export interface SearchDoc {
  group: SearchGroup
  title: string
  subtitle: string
  href: string
  keywords: string[]
}

export interface SearchHit {
  doc: SearchDoc
  score: number
}

export interface HitGroup {
  group: SearchGroup
  hits: SearchHit[]
}

export const SEARCH_GROUP_ORDER: SearchGroup[] = ['component', 'block', 'token', 'page', 'guide']
export const SEARCH_GROUP_LABELS: Record<SearchGroup, string> = {
  component: '组件',
  block: '楼层与骨架',
  token: '设计变量',
  page: '页面',
  guide: '指南',
}
export const SEARCH_LIMIT = 40
export const SCORE_EXACT = 1000
export const SCORE_PREFIX = 500
export const SCORE_MATCH = 100

const CJK_RUN = /[㐀-鿿]+/g
const WORD_SPLIT = /[^a-z0-9#._-]+/
const PATH_SPLIT = /[._-]/

export function tokenize(query: string): { cjkChars: string[]; cjkBigrams: string[]; words: string[] } {
  const q = query.trim().toLowerCase()
  const runs = q.match(CJK_RUN) ?? []
  const cjkChars = runs.flatMap((run) => [...run])
  const cjkBigrams = runs.flatMap((run) => [...run].slice(1).map((ch, i) => run[i] + ch))
  const words = q.replace(CJK_RUN, ' ').split(WORD_SPLIT).filter(Boolean)
  return { cjkChars, cjkBigrams, words }
}

export function scoreDoc(doc: SearchDoc, query: string): number {
  const q = query.trim().toLowerCase()
  if (!q) return 0
  const fields = [doc.title, doc.subtitle, ...doc.keywords].map((f) => f.toLowerCase())
  if (fields.some((f) => f === q)) return SCORE_EXACT
  if (fields.some((f) => f.startsWith(q))) return SCORE_PREFIX
  const { cjkChars, cjkBigrams, words } = tokenize(q)
  if (cjkChars.length === 0 && words.length === 0) return 0
  const haystack = fields.join(' ')
  if (!cjkChars.every((ch) => haystack.includes(ch))) return 0
  const haystackWords = haystack
    .split(WORD_SPLIT)
    .filter(Boolean)
    .flatMap((w) => [w, ...w.split(PATH_SPLIT)])
  if (!words.every((w) => haystackWords.some((hw) => hw.startsWith(w)))) return 0
  return SCORE_MATCH + cjkBigrams.filter((bigram) => haystack.includes(bigram)).length
}

function groupRank(group: SearchGroup): number {
  return SEARCH_GROUP_ORDER.indexOf(group)
}

export function search(docs: readonly SearchDoc[], query: string, limit = SEARCH_LIMIT): SearchHit[] {
  return docs
    .map((doc) => ({ doc, score: scoreDoc(doc, query) }))
    .filter((hit) => hit.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        groupRank(a.doc.group) - groupRank(b.doc.group) ||
        a.doc.title.length - b.doc.title.length ||
        a.doc.title.localeCompare(b.doc.title, 'zh-Hans-CN'),
    )
    .slice(0, limit)
}

export function groupHits(hits: readonly SearchHit[]): HitGroup[] {
  const byGroup = new Map<SearchGroup, SearchHit[]>()
  for (const hit of hits) byGroup.set(hit.doc.group, [...(byGroup.get(hit.doc.group) ?? []), hit])
  return [...byGroup.entries()]
    .map(([group, groupedHits]) => ({ group, hits: groupedHits }))
    .sort((a, b) => b.hits[0]!.score - a.hits[0]!.score || groupRank(a.group) - groupRank(b.group))
}

export interface HighlightPart {
  text: string
  hit: boolean
}

export function highlightParts(text: string, query: string): HighlightPart[] {
  const q = query.trim().toLowerCase()
  if (!q) return [{ text, hit: false }]
  const start = text.toLowerCase().indexOf(q)
  if (start !== -1) {
    return [
      { text: text.slice(0, start), hit: false },
      { text: text.slice(start, start + q.length), hit: true },
      { text: text.slice(start + q.length), hit: false },
    ].filter((part) => part.text !== '')
  }
  const wanted = new Set(tokenize(q).cjkChars)
  const parts: HighlightPart[] = []
  for (const ch of text) {
    const hit = wanted.has(ch)
    const last = parts.at(-1)
    if (last && last.hit === hit) last.text += ch
    else parts.push({ text: ch, hit })
  }
  return parts
}
```

- [ ] **Step 6: 实现 `apps/docs/src/search/recent.ts`**

```ts
// 最近搜索（方案 §6）：最多 5 条，按选择时间倒序。本地存储不可用时返回空、写入失败返回空——
// 界面上就不出现「最近搜索」这一栏，搜索本身照常。
import type { SearchDoc } from './search-core.js'

export const RECENT_STORAGE_KEY = 'ddmc-docs:recent-searches'
export const RECENT_LIMIT = 5

function isSearchDoc(value: unknown): value is SearchDoc {
  if (!value || typeof value !== 'object') return false
  const doc = value as Partial<SearchDoc>
  return typeof doc.href === 'string' && typeof doc.title === 'string' && typeof doc.subtitle === 'string' && typeof doc.group === 'string' && Array.isArray(doc.keywords)
}

export function readRecent(): SearchDoc[] {
  try {
    const raw = window.localStorage.getItem(RECENT_STORAGE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter(isSearchDoc).slice(0, RECENT_LIMIT) : []
  } catch {
    return []
  }
}

export function pushRecent(doc: SearchDoc): SearchDoc[] {
  const next = [doc, ...readRecent().filter((d) => d.href !== doc.href)].slice(0, RECENT_LIMIT)
  try {
    window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next))
    return next
  } catch {
    return []
  }
}
```

- [ ] **Step 7: 实现 `apps/docs/scripts/search-index-plugin.ts`**

```ts
// 搜索索引（方案 §6、§8）：构建时生成，第一次打开搜索弹窗时才动态加载，不进首屏。
// 设计变量复用文档站设计变量页自己的数据与格式化（data/tokens.ts），链接与取值文本和页面上看到的一致。
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { tsImport } from 'tsx/esm/api'
import type { Plugin } from 'vite'
import type { TokenEntry } from '../src/data/tokens.js'
import type { SearchDoc } from '../src/search/search-core.js'
import { loadNodeContracts } from './contracts-node.js'
import { collectPageNav } from './nav-index-plugin.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
export const SEARCH_INDEX_VIRTUAL_ID = 'virtual:ddmc-search-index'
const RESOLVED_ID = '\0' + SEARCH_INDEX_VIRTUAL_ID

interface TokensModule {
  allCategorizedTokens: TokenEntry[]
  categoryRouteFor: (token: TokenEntry) => string | undefined
  formatTokenValue: (token: TokenEntry) => string
}

export async function buildSearchDocs(repoRoot: string): Promise<SearchDoc[]> {
  const { all } = await loadNodeContracts()
  const docs: SearchDoc[] = all.map((c) => ({
    group: c.layer === 'block' ? 'block' : 'component',
    title: c.label,
    subtitle: c.name,
    href: `/components/${c.name}`,
    keywords: [c.name, c.summary],
  }))

  const tokens = (await tsImport(pathToFileURL(join(repoRoot, 'apps/docs/src/data/tokens.ts')).href, import.meta.url)) as TokensModule
  for (const token of tokens.allCategorizedTokens) {
    const category = tokens.categoryRouteFor(token)
    if (!category) continue
    docs.push({
      group: 'token',
      title: token.label,
      subtitle: token.path,
      href: `/tokens/${category}#token-${token.path}`,
      keywords: [token.path, tokens.formatTokenValue(token)],
    })
  }

  for (const page of collectPageNav(repoRoot)) {
    const config = JSON.parse(readFileSync(join(repoRoot, 'content/pages', page.id, 'page.json'), 'utf8')) as { states?: Record<string, unknown> }
    docs.push({ group: 'page', title: page.title, subtitle: page.id, href: `/pages/${page.id}`, keywords: [page.id, ...Object.keys(config.states ?? {})] })
  }
  return docs
}

export function searchIndexPlugin(): Plugin {
  return {
    name: 'ddmc-docs-search-index',
    resolveId(id) {
      if (id === SEARCH_INDEX_VIRTUAL_ID) return RESOLVED_ID
    },
    async load(id) {
      if (id !== RESOLVED_ID) return
      return `export const searchDocs = ${JSON.stringify(await buildSearchDocs(REPO_ROOT))}\n`
    },
  }
}
```

`docs-plugins.ts` 的清单追加 `searchIndexPlugin()`。`virtual-modules.d.ts` 末尾追加：

```ts
declare module 'virtual:ddmc-search-index' {
  export const searchDocs: {
    group: 'component' | 'block' | 'token' | 'page' | 'guide'
    title: string
    subtitle: string
    href: string
    keywords: string[]
  }[]
}
```

- [ ] **Step 8: 实现 `ShellIcon`**

`apps/docs/src/layout/shell-icon-impl.ts`：

```ts
// 只做一件事：把 Icon 从 @ddmc-ds/ui 主入口转出来，供 ShellIcon 按需加载。单独成文件，
// 让打包器把 Icon 及其图标数据切成一个按需 chunk，外壳首屏不带它（实测直接引入首屏 +120 KB）。
export { Icon } from '@ddmc-ds/ui'
```

`apps/docs/src/layout/ShellIcon.tsx`：

```tsx
// 外壳图标（方案 §9）：外壳常驻，不能静态引入 @ddmc-ds/ui；这里按需加载 Icon，加载前用同尺寸的
// 占位保持布局不跳。图标都是装饰性的（按钮自己带 aria-label 或文字），整体对读屏隐藏。
import { lazy, Suspense } from 'react'
import type { IconName } from '@ddmc-ds/ui/icon-names'

const LazyIcon = lazy(() => import('./shell-icon-impl.js').then((m) => ({ default: m.Icon })))

export interface ShellIconProps {
  name: IconName
  size: 16 | 24
}

export function ShellIcon({ name, size }: ShellIconProps) {
  return (
    <span className="docs-icon-slot" data-size={size} aria-hidden="true">
      <Suspense fallback={null}>
        <LazyIcon name={name} size={size} />
      </Suspense>
    </span>
  )
}
```

`search.css` 里给 `.docs-icon-slot` 定尺寸（见 Step 11）。

- [ ] **Step 9: 实现 `apps/docs/src/search/SearchDialog.tsx` 与 `useSearchLauncher.tsx`**

```tsx
// 搜索弹窗（方案 §6）：原生 <dialog> + 组合框模式——焦点始终在输入框里，上下键移动选中项，回车跳转，
// Esc 或点遮罩关闭。结果按分组展示，分组按组内最高分排序。输入为空时显示「最近搜索」。
import { useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { useNavigate } from 'react-router'
import { searchDocs } from 'virtual:ddmc-search-index'
import { ShellIcon } from '../layout/ShellIcon.js'
import { pushRecent, readRecent } from './recent.js'
import { groupHits, highlightParts, search, SEARCH_GROUP_LABELS } from './search-core.js'
import type { SearchDoc } from './search-core.js'

export interface SearchDialogProps {
  onClose: () => void
}

interface ResultSection {
  title: string
  docs: SearchDoc[]
}

export function SearchDialog({ onClose }: SearchDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [recent, setRecent] = useState<SearchDoc[]>(readRecent)
  const trimmed = query.trim()

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  const sections = useMemo<ResultSection[]>(() => {
    if (!trimmed) return recent.length > 0 ? [{ title: '最近搜索', docs: recent }] : []
    return groupHits(search(searchDocs, trimmed)).map((g) => ({ title: SEARCH_GROUP_LABELS[g.group], docs: g.hits.map((h) => h.doc) }))
  }, [trimmed, recent])
  const flat = sections.flatMap((s) => s.docs)

  const close = () => {
    dialogRef.current?.close()
    onClose()
  }
  const choose = (doc: SearchDoc) => {
    setRecent(pushRecent(doc))
    close()
    navigate(doc.href)
  }

  const onKeyDown = (event: ReactKeyboardEvent) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((i) => Math.min(i + 1, flat.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((i) => Math.max(i - 1, 0))
    } else if (event.key === 'Enter') {
      const doc = flat[activeIndex]
      if (doc) {
        event.preventDefault()
        choose(doc)
      }
    }
  }

  let offset = 0
  return (
    <dialog
      ref={dialogRef}
      className="docs-search-dialog"
      aria-label="搜索文档"
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) close()
      }}
    >
      <div className="docs-search-panel" onKeyDown={onKeyDown}>
        <div className="docs-search-input-row">
          <ShellIcon name="Search" size={24} />
          <input
            className="docs-search-input docs-text-search-input"
            role="combobox"
            aria-expanded="true"
            aria-controls="docs-search-results"
            aria-autocomplete="list"
            aria-activedescendant={flat[activeIndex] ? `docs-search-option-${activeIndex}` : undefined}
            placeholder="搜索组件、设计变量、页面、指南"
            value={query}
            autoFocus
            onChange={(event) => {
              setQuery(event.target.value)
              setActiveIndex(0)
            }}
          />
          <kbd className="docs-kbd docs-text-nav">Esc</kbd>
        </div>
        <div id="docs-search-results" role="listbox" aria-label="搜索结果" className="docs-search-results">
          {sections.length === 0 && (
            <p className="docs-search-empty docs-text-nav docs-fg-muted">{trimmed ? `没有找到「${trimmed}」相关的内容` : '输入关键词开始搜索'}</p>
          )}
          {sections.map((section) => {
            const start = offset
            offset += section.docs.length
            return (
              <div key={section.title} role="group" aria-label={section.title}>
                <div className="docs-search-group-title docs-text-label">{section.title}</div>
                {section.docs.map((doc, i) => {
                  const index = start + i
                  return (
                    <div
                      key={doc.href}
                      id={`docs-search-option-${index}`}
                      role="option"
                      aria-selected={index === activeIndex}
                      className="docs-search-option"
                      onMouseMove={() => setActiveIndex(index)}
                      onClick={() => choose(doc)}
                    >
                      <span className="docs-text-nav docs-fg">
                        {highlightParts(doc.title, trimmed).map((part, k) =>
                          part.hit ? (
                            <mark key={k} className="docs-search-mark">
                              {part.text}
                            </mark>
                          ) : (
                            <span key={k}>{part.text}</span>
                          ),
                        )}
                      </span>
                      <span className="docs-text-toc docs-fg-muted">{doc.subtitle}</span>
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>
    </dialog>
  )
}
```

`apps/docs/src/search/useSearchLauncher.tsx`：

```tsx
// 搜索入口（方案 §6）：全局 ⌘K / Ctrl+K 监听，弹窗与索引第一次打开时才按需加载；关闭后焦点回到打开前的位置。
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

const SearchDialog = lazy(() => import('./SearchDialog.js').then((m) => ({ default: m.SearchDialog })))

export function useSearchLauncher(): { open: () => void; element: ReactNode } {
  const [isOpen, setOpen] = useState(false)
  const returnFocus = useRef<HTMLElement | null>(null)

  const open = useCallback(() => {
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setOpen(true)
  }, [])
  const close = useCallback(() => {
    setOpen(false)
    returnFocus.current?.focus()
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        open()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  const element = isOpen ? (
    <Suspense fallback={null}>
      <SearchDialog onClose={close} />
    </Suspense>
  ) : null
  return { open, element }
}
```

- [ ] **Step 10: 先接到现有外壳上（任务 6 再重做外观）**

- **`layout/Shell.tsx`**：
  - 在组件里 `const search = useSearchLauncher()`；
  - 把 `onOpenSearch={search.open}` 传给 `<TopNav>`；
  - 在最外层 div 末尾渲染 `{search.element}`。
- **`layout/TopNav.tsx`**：
  - 新增 prop `onOpenSearch: () => void`；
  - 在 `<nav>` 前面加一个按钮：`<button type="button" className="docs-search-trigger docs-text-nav" onClick={onOpenSearch} aria-keyshortcuts="Meta+K Control+K"><ShellIcon name="Search" size={16} /><span className="flex-1 text-left">搜索</span><kbd className="docs-kbd docs-text-nav">⌘K</kbd></button>`。

- [ ] **Step 11: 创建 `apps/docs/src/styles/search.css` 并在 `docs.css` 里引入**

`docs.css` 里在 `styles/theme.css` 那行下面加 `@import './styles/search.css';`。

```css
/* 搜索（方案 §6）：顶部搜索框与弹窗，尺寸照 HeroUI 实测（方案 §14）。 */
.docs-icon-slot {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
}
.docs-icon-slot[data-size='16'] { width: var(--size-16); height: var(--size-16); }
.docs-icon-slot[data-size='24'] { width: var(--size-24); height: var(--size-24); }

.docs-search-trigger {
  display: inline-flex;
  align-items: center;
  gap: var(--space-8);
  width: var(--docs-search-width);
  max-width: 100%;
  height: var(--size-32);
  padding: var(--space-6) var(--space-6) var(--space-6) var(--space-10);
  border-radius: var(--radius-12);
  background-color: var(--docs-color-surface-muted);
  color: var(--docs-color-fg-muted);
}

.docs-kbd {
  padding: 0 var(--space-6);
  border-radius: var(--radius-6);
  background-color: var(--docs-color-surface);
  color: var(--docs-color-fg-muted);
}

.docs-search-dialog {
  width: var(--docs-search-dialog-width);
  max-width: calc(100% - var(--space-32));
  max-height: var(--docs-search-dialog-max-height);
  margin: var(--docs-search-dialog-offset-top) auto 0;
  padding: 0;
  border: 0;
  border-radius: var(--radius-12);
  background-color: var(--docs-color-surface);
  color: var(--docs-color-fg);
}

.docs-search-dialog::backdrop {
  background-color: var(--docs-color-overlay);
}

.docs-search-panel {
  display: flex;
  flex-direction: column;
  max-height: var(--docs-search-dialog-max-height);
}

.docs-search-input-row {
  display: flex;
  align-items: center;
  gap: var(--space-8);
  padding: var(--space-16);
  border-bottom: var(--size-1) solid var(--docs-color-border);
  color: var(--docs-color-fg-muted);
}

.docs-search-input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--docs-color-fg);
}

.docs-search-results {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: var(--space-4);
}

.docs-search-group-title {
  padding: var(--space-8) var(--space-10);
  color: var(--docs-color-fg-subtle);
}

/* HeroUI 实测：结果行内边距 8/10、圆角 8、14/20（方案 §14） */
.docs-search-option {
  display: flex;
  flex-direction: column;
  padding: var(--space-8) var(--space-10);
  border-radius: var(--radius-8);
  cursor: pointer;
}

.docs-search-option[aria-selected='true'] {
  background-color: var(--docs-color-surface-muted);
}

.docs-search-mark {
  background: transparent;
  color: var(--docs-color-accent);
}

.docs-search-empty {
  padding: var(--space-24) var(--space-16);
  text-align: center;
}
```

- [ ] **Step 12: 图标子集扫描范围加上 `apps/docs/src`**

`TokenRow` 用到的 `Copy` 图标只在 `apps/docs/src` 里出现，目前文档站构建的图标子集里没有它。这次顺带修好。

- `scripts/icon-subset.ts`：`const SCAN_ROOTS = ['packages/ui/src', 'packages/biz/src', 'packages/blocks/src']` 改为 `const SCAN_ROOTS = ['packages/ui/src', 'packages/biz/src', 'packages/blocks/src', 'apps/docs/src']`，并在注释里写明：文档站外壳和页面自己用到的图标也要进子集。
- 在 `test/icon-subset.test.ts` 的 `describe('collectDocsIconNames：…')` 里加一条用例：

```ts
  it('文档站自己用到的图标也在子集里（Copy 只出现在 apps/docs/src/pages/tokens/TokenRow.tsx）', () => {
    expect(icons).toContain('Copy')
    expect(icons).toContain('Search')
  })
```

- [ ] **Step 13: 运行测试，确认通过**

Run: `pnpm --filter @ddmc-ds/docs exec vitest run --project unit test/search-core.test.ts test/search-index.test.ts test/icon-subset.test.ts && pnpm --filter @ddmc-ds/docs exec vitest run --project browser test/browser/search.test.tsx`
Expected: PASS。

- [ ] **Step 14: 全量检查与提交**

Run: `pnpm --filter @ddmc-ds/docs test && pnpm --filter @ddmc-ds/docs typecheck && pnpm lint:tokens`
Expected: PASS。

```bash
git add apps/docs/src/search apps/docs/src/layout/ShellIcon.tsx apps/docs/src/layout/shell-icon-impl.ts apps/docs/src/layout/Shell.tsx apps/docs/src/layout/TopNav.tsx apps/docs/src/styles/search.css apps/docs/src/docs.css apps/docs/src/virtual-modules.d.ts apps/docs/scripts/search-index-plugin.ts apps/docs/scripts/docs-plugins.ts apps/docs/scripts/icon-subset.ts apps/docs/test/search-core.test.ts apps/docs/test/search-index.test.ts apps/docs/test/icon-subset.test.ts apps/docs/test/browser/search.test.tsx
git commit -m "feat(docs): ⌘K 全站搜索；文档站图标子集纳入 apps/docs/src"
```

---

### Task 6: 外壳按 HeroUI 版式重做

这个任务的范围：顶部栏、分栏目的左侧目录、本页目录、窄屏抽屉、锚点滚动。

**Files:**
- Create: `apps/docs/src/layout/sections.ts`、`Toc.tsx`、`Drawer.tsx`、`useMinWidth.ts`、`useHashScroll.ts`
- Create: `apps/docs/src/data/status.ts`
- Create: `apps/docs/src/styles/shell.css`
- Rewrite: `apps/docs/src/layout/Shell.tsx`、`TopNav.tsx`、`Sidebar.tsx`
- Modify: `apps/docs/src/App.tsx`（首页与未找到页改用新样式类）、`apps/docs/src/docs.css`（引入 `styles/shell.css`）
- Test: `apps/docs/test/browser/shell.test.tsx`

**Interfaces:**
- Consumes：
  - Task 2 的 `ThemeToggle`；
  - Task 4 的 `allPageNav`、`virtual:ddmc-nav-index` 的 `dsVersion`；
  - Task 5 的 `useSearchLauncher`、`ShellIcon`；
  - 现有的 `contractsByLayer`、`isTemplateContract`、`TOKEN_CATEGORIES`。
- Produces：
  - 栏目：
    - `type SectionKey = 'tokens' | 'components' | 'pages' | 'guides' | 'coverage'`；
    - `interface SectionDef { key; label; to; prefix }`；
    - `SECTIONS: SectionDef[]`（任务 7、9、10 会改 `to` 或追加栏目）；
    - `sectionOf(pathname): SectionDef | undefined`。
  - 状态中文名：`STATUS_LABELS`、`statusLabel(status: string): string`。
  - 本页目录：
    - `interface TocItem { id: string; text: string; level: 2 | 3 }`；
    - `collectTocItems(root: ParentNode): TocItem[]`；
    - `activeTocId(items, offset): string | undefined`；
    - `<Toc />`：正文容器 `[data-docs-article]` 里的二、三级标题少于两个时不渲染。
  - Hook：`useMinWidth(cssVarName: string): boolean`、`useHashScroll(): void`。
  - `<Drawer onClose>`：`role="dialog"`、`aria-label="目录"`。
  - 布局：正文容器是 `<main className="docs-article" data-docs-article>`。

- [ ] **Step 1: 写失败的浏览器测试 `apps/docs/test/browser/shell.test.tsx`**

```tsx
// 外壳（方案 §3）：两行顶部栏、分栏目的左侧目录、本页目录、窄屏抽屉、锚点深链接。
import { MemoryRouter, useLocation } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'
import { allContracts, findContract } from '../../src/data/contracts.js'

function LocationProbe() {
  const location = useLocation()
  return <output data-testid="location">{location.pathname + location.hash}</output>
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
      <LocationProbe />
    </MemoryRouter>,
  )
}

afterEach(async () => {
  await page.viewport(1280, 960)
})

describe('顶部栏', () => {
  it('站名、版本号与栏目标签；当前栏目带 aria-current', async () => {
    const screen = await renderAt('/components/Button')
    await expect.element(screen.getByRole('link', { name: /叮咚设计系统/ })).toHaveTextContent(/v\d+\.\d+\.\d+/)
    const tabs = screen.getByRole('navigation', { name: '栏目' })
    await expect.element(tabs.getByRole('link', { name: '组件' })).toHaveAttribute('aria-current', 'page')
    await expect.element(tabs.getByRole('link', { name: '设计变量' })).not.toHaveAttribute('aria-current')
  })

  it('搜索框里的图标按需加载后出现', async () => {
    const screen = await renderAt('/tokens/color')
    const trigger = screen.getByRole('button', { name: /搜索/ })
    await expect.poll(() => trigger.element().querySelector('svg')).not.toBeNull()
  })
})

describe('左侧目录随栏目变化', () => {
  it('设计变量栏目只列类别', async () => {
    const screen = await renderAt('/tokens/color')
    const nav = screen.getByRole('navigation', { name: '设计变量目录' })
    await expect.element(nav.getByRole('link', { name: '颜色' })).toBeInTheDocument()
    expect(nav.element().textContent).not.toContain(findContract('Button')!.label)
  })

  it('组件栏目按 基础组件 / 业务组件 / 楼层 / 骨架 分组，草稿组件带「草稿」标记', async () => {
    const screen = await renderAt('/components/Button')
    const nav = screen.getByRole('navigation', { name: '组件目录' })
    await expect.element(nav.getByRole('link', { name: findContract('Button')!.label, exact: true })).toHaveAttribute('aria-current', 'page')
    const text = nav.element().textContent!
    for (const title of ['基础组件', '业务组件', '楼层', '骨架']) expect(text).toContain(title)
    const draft = allContracts.find((c) => c.status === 'draft')
    if (draft) {
      const link = nav.element().querySelector(`a[href="/components/${draft.name}"]`)!
      expect(link.textContent).toContain('草稿')
    }
  })

  it('首页没有左侧目录', async () => {
    const screen = await renderAt('/')
    await expect.element(screen.getByRole('heading', { level: 1, name: '叮咚设计系统' })).toBeInTheDocument()
    expect(document.querySelector('.docs-sidebar')).toBeNull()
  })
})

describe('本页目录', () => {
  it('内容加载后列出二、三级标题，点击条目后它成为当前项', async () => {
    const screen = await renderAt('/components/Button')
    const toc = screen.getByRole('navigation', { name: '本页目录' })
    await expect.element(toc).toBeInTheDocument()
    await expect.poll(() => toc.element().querySelectorAll('a').length).toBeGreaterThan(2)
    const second = toc.element().querySelectorAll('a')[1] as HTMLAnchorElement
    await userEvent.click(second)
    await expect.poll(() => second.getAttribute('aria-current')).toBe('location')
  })
})

describe('锚点深链接', () => {
  it('打开 /tokens/color#token-color.text.primary：内容到齐后滚到那一行', async () => {
    await renderAt('/tokens/color#token-color.text.primary')
    await expect
      .poll(() => {
        const row = document.getElementById('token-color.text.primary')
        if (!row) return false
        const top = row.getBoundingClientRect().top
        return top >= 0 && top < window.innerHeight
      })
      .toBe(true)
  })
})

describe('窄屏', () => {
  it('左侧目录收进抽屉：点目录项后跳转并关闭，Esc 也能关闭', async () => {
    await page.viewport(900, 800)
    const screen = await renderAt('/components/Button')
    expect(document.querySelector('.docs-sidebar')).toBeNull()
    await screen.getByRole('button', { name: '打开目录' }).click()
    const drawer = screen.getByRole('dialog', { name: '目录' })
    await expect.element(drawer).toBeInTheDocument()
    const target = allContracts.find((c) => c.status === 'stable' && c.layer === 'ui' && c.name !== 'Button')!
    await drawer.getByRole('link', { name: target.label, exact: true }).click()
    await expect.element(screen.getByTestId('location')).toHaveTextContent(`/components/${target.name}`)
    await expect.element(screen.getByRole('dialog', { name: '目录' })).not.toBeInTheDocument()

    await screen.getByRole('button', { name: '打开目录' }).click()
    await expect.element(screen.getByRole('dialog', { name: '目录' })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    await expect.element(screen.getByRole('dialog', { name: '目录' })).not.toBeInTheDocument()
  })

  it('宽度不到 1280 时不显示本页目录，左侧目录仍在', async () => {
    await page.viewport(1100, 800)
    await renderAt('/components/Button')
    await expect.poll(() => document.querySelector('[data-docs-article] h2')).not.toBeNull()
    expect(document.querySelector('nav[aria-label="本页目录"]')).toBeNull()
    expect(document.querySelector('.docs-sidebar')).not.toBeNull()
  })
})
```

- [ ] **Step 2: 运行，确认失败**

Run: `pnpm --filter @ddmc-ds/docs exec vitest run --project browser test/browser/shell.test.tsx`
Expected: FAIL，报找不到「栏目」导航、「本页目录」导航和「打开目录」按钮。

- [ ] **Step 3: 实现 `apps/docs/src/data/status.ts` 与 `apps/docs/src/layout/sections.ts`**

```ts
// 组件状态中文名：外壳左侧目录、组件总览卡片、组件详情页、复制为 Markdown 共用。
export const STATUS_LABELS = { draft: '草稿', stable: '稳定', deprecated: '已废弃' } as const

export function statusLabel(status: string): string {
  return (STATUS_LABELS as Record<string, string>)[status] ?? status
}
```

```ts
// 栏目（方案 §3.1）：顶部栏第二行的标签与左侧目录都按它分。数据驱动——后续栏目（组件总览、页面总览、
// 指南、覆盖率）上线时只改这里。
import { allContracts } from '../data/contracts.js'
import { allPageNav } from '../data/pages.js'

export type SectionKey = 'tokens' | 'components' | 'pages' | 'guides' | 'coverage'

export interface SectionDef {
  key: SectionKey
  label: string
  /** 点栏目标签跳到哪里 */
  to: string
  /** 路径以它开头就算在这个栏目里 */
  prefix: string
}

export const SECTIONS: SectionDef[] = [
  { key: 'tokens', label: '设计变量', to: '/tokens/color', prefix: '/tokens' },
  { key: 'components', label: '组件', to: `/components/${allContracts[0]?.name ?? ''}`, prefix: '/components' },
  { key: 'pages', label: '页面', to: `/pages/${allPageNav[0]?.id ?? ''}`, prefix: '/pages' },
]

export function sectionOf(pathname: string): SectionDef | undefined {
  return SECTIONS.find((s) => pathname === s.prefix || pathname.startsWith(`${s.prefix}/`))
}
```

- [ ] **Step 4: 实现 `useMinWidth.ts`、`useHashScroll.ts`、`Drawer.tsx`、`Toc.tsx`**

```ts
// 断点（方案 §3.4）：媒体查询里不能用 var()，所以运行时读取 docs.breakpoint-* 的 CSS 变量取值拼查询。
import { useEffect, useMemo, useState } from 'react'

export function useMinWidth(cssVarName: string): boolean {
  const query = useMemo(() => {
    const value = getComputedStyle(document.documentElement).getPropertyValue(cssVarName).trim()
    return value ? `(min-width: ${value})` : null
  }, [cssVarName])
  const [matches, setMatches] = useState(() => (query ? window.matchMedia(query).matches : true))

  useEffect(() => {
    if (!query) return
    const media = window.matchMedia(query)
    const onChange = () => setMatches(media.matches)
    onChange()
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [query])

  return matches
}
```

```ts
// 锚点深链接（方案 Review Focus 2）：路由的 hash 指向的元素往往在按需加载的正文里，要等它出现再滚过去；
// 最多等 HASH_WAIT_MS，超时就放弃（不报错，停在页面顶部）。
import { useEffect } from 'react'
import { useLocation } from 'react-router'

const HASH_WAIT_MS = 5000

export function useHashScroll(): void {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (!hash) return
    const id = decodeURIComponent(hash.slice(1))
    const tryScroll = () => {
      const target = document.getElementById(id)
      if (!target) return false
      target.scrollIntoView({ block: 'start' })
      return true
    }
    if (tryScroll()) return
    const observer = new MutationObserver(() => {
      if (tryScroll()) observer.disconnect()
    })
    observer.observe(document.body, { childList: true, subtree: true })
    const timer = window.setTimeout(() => observer.disconnect(), HASH_WAIT_MS)
    return () => {
      observer.disconnect()
      window.clearTimeout(timer)
    }
  }, [pathname, hash])
}
```

```tsx
// 窄屏抽屉（方案 §3.4）：左侧目录收进这里。点遮罩、按 Esc 关闭；打开时焦点移到抽屉上。
import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'

export interface DrawerProps {
  onClose: () => void
  children?: ReactNode
}

export function Drawer({ onClose, children }: DrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    panelRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <>
      <div className="docs-drawer-mask" aria-hidden="true" onClick={onClose} />
      <div ref={panelRef} className="docs-drawer" role="dialog" aria-modal="true" aria-label="目录" tabIndex={-1}>
        {children}
      </div>
    </>
  )
}
```

```tsx
// 本页目录（方案 §3.3）：从正文容器 [data-docs-article] 的二、三级标题生成；正文按需加载，用
// MutationObserver 等内容到齐后重建。滚动时高亮当前所在的节：最后一个顶边已经滚过顶部栏的标题；
// 滚到页面底部时高亮最后一项。没有 id 的标题按出现顺序补 toc-<序号>。
import { useEffect, useState } from 'react'

export interface TocItem {
  id: string
  text: string
  level: 2 | 3
}

const EPSILON = 1

export function collectTocItems(root: ParentNode): TocItem[] {
  return [...root.querySelectorAll<HTMLHeadingElement>('h2, h3')].map((heading, index) => {
    if (!heading.id) heading.id = `toc-${index}`
    return { id: heading.id, text: heading.textContent?.trim() ?? '', level: heading.tagName === 'H2' ? 2 : 3 }
  })
}

export function activeTocId(items: readonly TocItem[], offset: number): string | undefined {
  const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - EPSILON
  if (atBottom && items.length > 0) return items.at(-1)!.id
  let active = items[0]?.id
  for (const item of items) {
    const element = document.getElementById(item.id)
    if (element && element.getBoundingClientRect().top - offset <= EPSILON) active = item.id
  }
  return active
}

function headerOffset(): number {
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--docs-top-nav-height')) || 0
}

export function Toc() {
  const [items, setItems] = useState<TocItem[]>([])
  const [activeId, setActiveId] = useState<string>()

  useEffect(() => {
    const article = document.querySelector('[data-docs-article]')
    if (!article) return
    let frame = 0
    const refresh = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => setItems(collectTocItems(article)))
    }
    refresh()
    const observer = new MutationObserver(refresh)
    observer.observe(article, { childList: true, subtree: true, characterData: true })
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [])

  useEffect(() => {
    const onScroll = () => setActiveId(activeTocId(items, headerOffset()))
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [items])

  if (items.length < 2) return null

  return (
    <nav className="docs-toc" aria-label="本页目录">
      <div className="docs-toc-title docs-text-nav">本页目录</div>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              className="docs-toc-link docs-text-toc"
              data-level={item.level}
              aria-current={item.id === activeId ? 'location' : undefined}
              onClick={(event) => {
                event.preventDefault()
                document.getElementById(item.id)?.scrollIntoView({ block: 'start' })
                setActiveId(item.id)
              }}
            >
              {item.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
```

- [ ] **Step 5: 重写 `Shell.tsx`、`TopNav.tsx`、`Sidebar.tsx`**

`apps/docs/src/layout/Shell.tsx`：

```tsx
// 外壳（方案 §3）：两行顶部栏 + 左侧分栏目录 + 正文 + 右侧本页目录，照 HeroUI 文档站版式。整页随窗口滚动，
// 顶部栏、侧边栏、本页目录吸顶。窄屏时左侧目录收进抽屉、隐藏本页目录，断点来自 docs.breakpoint-* 变量。
import { useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useLocation } from 'react-router'
import { useSearchLauncher } from '../search/useSearchLauncher.js'
import { Drawer } from './Drawer.js'
import { sectionOf } from './sections.js'
import { Sidebar } from './Sidebar.js'
import { Toc } from './Toc.js'
import { TopNav } from './TopNav.js'
import { useHashScroll } from './useHashScroll.js'
import { useMinWidth } from './useMinWidth.js'

export interface ShellProps {
  children?: ReactNode
}

export function Shell({ children }: ShellProps) {
  const { pathname } = useLocation()
  const wide = useMinWidth('--docs-breakpoint-sidebar')
  const showToc = useMinWidth('--docs-breakpoint-toc')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const closeDrawer = useCallback(() => setDrawerOpen(false), [])
  const search = useSearchLauncher()
  const hasSidebar = sectionOf(pathname) !== undefined
  useHashScroll()

  useEffect(() => {
    setDrawerOpen(false)
  }, [pathname])

  return (
    <div className="docs-app">
      <TopNav onOpenSearch={search.open} onOpenMenu={!wide && hasSidebar ? () => setDrawerOpen(true) : undefined} />
      <div className="docs-layout">
        {wide && hasSidebar && (
          <aside className="docs-sidebar">
            <Sidebar />
          </aside>
        )}
        <main className="docs-article" data-docs-article>
          {children}
        </main>
        {showToc && <Toc />}
      </div>
      {!wide && drawerOpen && (
        <Drawer onClose={closeDrawer}>
          <Sidebar onNavigate={closeDrawer} />
        </Drawer>
      )}
      {search.element}
    </div>
  )
}
```

`apps/docs/src/layout/TopNav.tsx`：

```tsx
// 顶部栏（方案 §3.1）：第一行站名与版本、搜索、深浅色；第二行栏目标签。HeroUI 顶部栏里与本项目
// 无关的元素（Pro 横幅、GitHub 星数、语言切换、Web/Native、AI 浮钮）不照搬。
import { Link, useLocation } from 'react-router'
import { dsVersion } from 'virtual:ddmc-nav-index'
import { ThemeToggle } from '../theme/ThemeToggle.js'
import { SECTIONS, sectionOf } from './sections.js'
import { ShellIcon } from './ShellIcon.js'

export interface TopNavProps {
  onOpenSearch: () => void
  /** 窄屏时打开左侧目录抽屉；不传就不显示菜单按钮 */
  onOpenMenu?: () => void
}

export function TopNav({ onOpenSearch, onOpenMenu }: TopNavProps) {
  const { pathname } = useLocation()
  const current = sectionOf(pathname)

  return (
    <header className="docs-header">
      <div className="docs-header-inner">
        <div className="docs-header-row">
          {onOpenMenu && (
            <button type="button" className="docs-icon-button" aria-label="打开目录" onClick={onOpenMenu}>
              <ShellIcon name="Burger" size={24} />
            </button>
          )}
          <Link to="/" className="docs-brand">
            <span className="docs-text-brand">叮咚设计系统</span>
            <span className="docs-text-label docs-fg-muted">v{dsVersion}</span>
          </Link>
          <div className="docs-header-center">
            <button type="button" className="docs-search-trigger docs-text-nav" onClick={onOpenSearch} aria-keyshortcuts="Meta+K Control+K">
              <ShellIcon name="Search" size={16} />
              <span className="flex-1 text-left">搜索</span>
              <kbd className="docs-kbd docs-text-nav">⌘K</kbd>
            </button>
          </div>
          <ThemeToggle />
        </div>
        <nav className="docs-tabs-row" aria-label="栏目">
          {SECTIONS.map((section) => (
            <Link key={section.key} to={section.to} className="docs-tab docs-text-label" aria-current={current?.key === section.key ? 'page' : undefined}>
              {section.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  )
}
```

`apps/docs/src/layout/Sidebar.tsx`：

```tsx
// 左侧目录（方案 §3.2）：只列当前栏目的内容，当前项浅底圆角高亮（NavLink 自带 aria-current="page"）。
// 组件按 基础组件 / 业务组件 / 楼层 / 骨架 分组，组内按中文名排序；草稿组件带「草稿」小标记。
import type { ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router'
import { contractsByLayer, isTemplateContract } from '../data/contracts.js'
import type { NavIndexEntry } from '../data/contracts.js'
import { allPageNav } from '../data/pages.js'
import { statusLabel } from '../data/status.js'
import { TOKEN_CATEGORIES } from '../data/token-categories.js'
import { sectionOf } from './sections.js'

export interface SidebarProps {
  /** 抽屉里点了目录项后关闭抽屉 */
  onNavigate?: () => void
}

const COMPONENT_GROUPS: { title: string; items: () => NavIndexEntry[] }[] = [
  { title: '基础组件', items: () => contractsByLayer('ui') },
  { title: '业务组件', items: () => contractsByLayer('biz') },
  { title: '楼层', items: () => contractsByLayer('block').filter((c) => !isTemplateContract(c.name)) },
  { title: '骨架', items: () => contractsByLayer('block').filter((c) => isTemplateContract(c.name)) },
]

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <div className="docs-sidebar-group-title docs-text-label">{title}</div>
      <div className="docs-sidebar-list">{children}</div>
    </div>
  )
}

function Item({ to, end, onNavigate, children }: { to: string; end?: boolean; onNavigate?: () => void; children: ReactNode }) {
  return (
    <NavLink to={to} end={end} className="docs-nav-link docs-text-nav" onClick={onNavigate}>
      {children}
    </NavLink>
  )
}

export function Sidebar({ onNavigate }: SidebarProps) {
  const { pathname } = useLocation()
  const section = sectionOf(pathname)
  if (!section) return null

  return (
    <nav aria-label={`${section.label}目录`}>
      {section.key === 'tokens' && (
        <Group title="设计变量">
          {TOKEN_CATEGORIES.map(({ category, label }) => (
            <Item key={category} to={`/tokens/${category}`} onNavigate={onNavigate}>
              {label}
            </Item>
          ))}
        </Group>
      )}
      {section.key === 'components' &&
        COMPONENT_GROUPS.map((group) => {
          const items = group.items()
          if (items.length === 0) return null
          return (
            <Group key={group.title} title={group.title}>
              {items.map((c) => (
                <Item key={c.name} to={`/components/${c.name}`} onNavigate={onNavigate}>
                  <span className="flex-1">{c.label}</span>
                  {c.status === 'draft' && <span className="docs-badge docs-text-badge">{statusLabel('draft')}</span>}
                </Item>
              ))}
            </Group>
          )
        })}
      {section.key === 'pages' && (
        <Group title="页面">
          {allPageNav.map((p) => (
            <Item key={p.id} to={`/pages/${p.id}`} onNavigate={onNavigate}>
              {p.title}
            </Item>
          ))}
        </Group>
      )}
    </nav>
  )
}
```

- [ ] **Step 6: 创建 `apps/docs/src/styles/shell.css` 并在 `docs.css` 里引入**

在 `docs.css` 里 `styles/search.css` 那行下面加 `@import './styles/shell.css';`。所有尺寸都照 HeroUI 实测（方案 §14）：阶梯里有的取值用 `--space-*`、`--size-*`、`--radius-*`，没有的用任务 1 登记的 `--docs-*`。

```css
/* 外壳版式（方案 §3），尺寸照 HeroUI 实测（方案 §14）。 */
.docs-app {
  min-height: var(--docs-viewport-height);
}

.docs-header {
  position: sticky;
  top: 0;
  z-index: var(--z-sticky);
  border-bottom: var(--size-1) solid var(--docs-color-border);
  background-color: var(--docs-color-bg);
}

.docs-header-inner {
  max-width: var(--docs-container-max-width);
  margin: 0 auto;
  padding: 0 var(--space-20);
}

.docs-header-row {
  display: flex;
  align-items: center;
  gap: var(--space-12);
  height: var(--docs-header-row-height);
  padding: 0 var(--space-24);
}

.docs-header-center {
  display: flex;
  flex: 1;
  justify-content: center;
  min-width: 0;
}

.docs-brand {
  display: inline-flex;
  align-items: baseline;
  gap: var(--space-10);
  color: var(--docs-color-fg);
}

.docs-icon-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--size-36);
  height: var(--size-36);
  border-radius: var(--radius-12);
  color: var(--docs-color-fg);
}

/* 栏目标签行：HeroUI 实测行高 40、左右内边距 24、标签间距 12；标签内边距 0/4/8、选中底边 2 */
.docs-tabs-row {
  display: flex;
  align-items: flex-end;
  gap: var(--space-12);
  height: var(--docs-tabs-row-height);
  padding: 0 var(--space-24);
}

.docs-tab {
  padding: 0 var(--space-4) var(--space-8);
  border-bottom: var(--size-2) solid transparent;
  color: var(--docs-color-fg-muted);
}

.docs-tab[aria-current='page'] {
  border-bottom-color: var(--docs-color-accent);
  color: var(--docs-color-fg);
}

.docs-layout {
  display: flex;
  align-items: flex-start;
  max-width: var(--docs-container-max-width);
  margin: 0 auto;
  padding: 0 var(--space-20);
}

/* 左侧目录：HeroUI 实测宽 220、内边距上 16 左 12；分组标题左内边距 8、上间距 16；条目高 36、内边距 8、圆角 12、条目间距 2 */
.docs-sidebar,
.docs-drawer {
  padding: var(--space-16) 0 var(--space-16) var(--space-12);
}

.docs-sidebar {
  position: sticky;
  top: var(--docs-top-nav-height);
  flex-shrink: 0;
  width: var(--docs-sidebar-width);
  max-height: calc(var(--docs-viewport-height) - var(--docs-top-nav-height));
  overflow-y: auto;
}

.docs-sidebar-group-title {
  margin-top: var(--space-16);
  padding-left: var(--space-8);
  color: var(--docs-color-fg);
}

.docs-sidebar-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.docs-nav-link {
  display: flex;
  align-items: center;
  gap: var(--space-8);
  min-height: var(--size-36);
  padding: var(--space-8);
  border-radius: var(--radius-12);
  color: var(--docs-color-fg-muted);
}

.docs-nav-link[aria-current='page'] {
  background-color: var(--docs-color-surface-muted);
  color: var(--docs-color-fg);
}

.docs-badge {
  padding: 0 var(--space-2);
  color: var(--docs-color-fg-subtle);
}

/* 正文列：HeroUI 实测宽 912、内边距 32/48/16 */
.docs-article {
  flex: 1;
  min-width: 0;
  max-width: var(--docs-content-max-width);
  padding: var(--space-32) var(--docs-article-padding-x) var(--space-16);
}

[data-docs-article] [id] {
  scroll-margin-top: var(--docs-top-nav-height);
}

/* 本页目录：HeroUI 实测宽 240、内边距 24/16/8；条目内边距 6/8/6/12，下一级左内边距 24 */
.docs-toc {
  position: sticky;
  top: var(--docs-top-nav-height);
  flex-shrink: 0;
  width: var(--docs-toc-width);
  max-height: calc(var(--docs-viewport-height) - var(--docs-top-nav-height));
  overflow-y: auto;
  padding: var(--space-24) var(--space-16) var(--space-8);
}

.docs-toc-title {
  display: flex;
  align-items: center;
  gap: var(--space-6);
  color: var(--docs-color-fg-muted);
}

.docs-toc-link {
  display: block;
  padding: var(--space-6) var(--space-8) var(--space-6) var(--space-12);
  color: var(--docs-color-fg-muted);
}

.docs-toc-link[data-level='3'] {
  padding-left: var(--space-24);
}

.docs-toc-link[aria-current='location'] {
  color: var(--docs-color-fg);
  box-shadow: inset var(--size-2) 0 0 var(--docs-color-accent);
}

.docs-drawer-mask {
  position: fixed;
  inset: 0;
  z-index: var(--z-overlay);
  background-color: var(--docs-color-overlay);
}

.docs-drawer {
  position: fixed;
  top: 0;
  bottom: 0;
  left: 0;
  z-index: var(--z-overlay);
  width: var(--docs-sidebar-width);
  overflow-y: auto;
  background-color: var(--docs-color-surface);
}

/* 首页与总览页共用：标题下的导语（HeroUI 实测标题与导语间距 16）、链接小标签 */
.docs-page-lead {
  margin-top: var(--space-16);
}

.docs-link-chips,
.docs-home-links {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-8);
  margin-top: var(--space-24);
}

/* 链接小标签：HeroUI 实测高 32、左右内边距 12、全圆角、间距 8 */
.docs-link-chip {
  display: inline-flex;
  align-items: center;
  gap: var(--space-8);
  height: var(--size-32);
  padding: 0 var(--space-12);
  border-radius: var(--radius-full);
  background-color: var(--docs-color-surface-muted);
  color: var(--docs-color-fg);
}
```

- [ ] **Step 7: `App.tsx` 首页与未找到页改用新样式类**

把 `OverviewPage` 换成下面的 `HomePage`（路由 `/` 的元素同步改名），`NotFoundPage` 的类名改为 `docs-text-body docs-fg-muted`：

```tsx
function HomePage() {
  return (
    <div>
      <h1 className="docs-text-h1 docs-fg">叮咚设计系统</h1>
      <p className="docs-page-lead docs-text-body docs-fg-muted">叮咚买菜移动端设计系统文档站：设计变量、组件与楼层、页面，以及使用指南。</p>
      <ul className="docs-home-links">
        {SECTIONS.map((section) => (
          <li key={section.key}>
            <Link className="docs-link-chip docs-text-label" to={section.to}>
              {section.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
```

`App.tsx` 顶部加 `import { SECTIONS } from './layout/sections.js'`，删掉不再用的 `allContracts`、`allPageNav` 引入。`RouteFallback` 的类名同样改为 `docs-text-body docs-fg-muted`。

- [ ] **Step 8: 运行测试，确认通过**

Run: `pnpm --filter @ddmc-ds/docs exec vitest run --project browser test/browser/shell.test.tsx`
Expected: PASS。

- [ ] **Step 9: 全量检查**

Run: `pnpm --filter @ddmc-ds/docs test && pnpm --filter @ddmc-ds/docs typecheck && pnpm lint:tokens && pnpm docs:build`
Expected: PASS。
- 现有的 `docs.test.tsx`、`preview-rendering.test.tsx` 等应该不用改。
- 如果有用例因为外壳结构变了而定位不到元素，只改定位方式，不改断言；在提交信息里写明。

- [ ] **Step 10: 提交**

```bash
git add apps/docs/src/layout apps/docs/src/data/status.ts apps/docs/src/styles/shell.css apps/docs/src/docs.css apps/docs/src/App.tsx apps/docs/test/browser/shell.test.tsx
git commit -m "feat(docs): 外壳按 HeroUI 版式重做（两行顶部栏、分栏目录、本页目录、窄屏抽屉、锚点深链接）"
```

---

### Task 7: 组件总览页

**Files:**
- Create: `apps/docs/src/data/thumbnails.ts`、`apps/docs/src/pages/components/ComponentsOverview.tsx`、`apps/docs/src/styles/overview.css`
- Modify: `apps/docs/src/App.tsx`（路由 `/components`）、`apps/docs/src/layout/sections.ts`（组件栏目的 `to` 改为 `/components`）、`apps/docs/src/layout/Sidebar.tsx`（组件栏目顶部加「总览」）、`apps/docs/src/docs.css`（引入 `styles/overview.css`）
- Test: `apps/docs/test/browser/components-overview.test.tsx`

**Interfaces:**
- Consumes：Task 4 的 `virtual:ddmc-thumbnails`；Task 6 的 `statusLabel`、`SECTIONS`；现有的 `allContracts`、`isTemplateContract`。
- Produces：`thumbnailUrl(contractName: string): string | undefined`；`<ComponentsOverview />`；样式类 `docs-overview-section`、`docs-overview-card`、`docs-overview-thumb`、`docs-overview-card-title`。

- [ ] **Step 1: 写失败的测试 `apps/docs/test/browser/components-overview.test.tsx`**

```tsx
// 组件总览（方案 §5.1）：四个分组、卡片缩略图来自第一个示例的截图基准图、本页目录列出分组。
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'

describe('组件总览', () => {
  it('四个分组；Button 卡片带缩略图并链接到详情页；组件栏目标签指向总览', async () => {
    const screen = await render(
      <MemoryRouter initialEntries={['/components']}>
        <App />
      </MemoryRouter>,
    )
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    const h2 = [...document.querySelectorAll('[data-docs-article] h2')].map((h) => h.textContent)
    expect(h2).toEqual(['基础组件', '业务组件', '楼层', '骨架'])

    // 按 href 在正文里定位卡片：左侧目录里也有指向 Button 的链接，按名称找会先命中目录
    const card = document.querySelector('[data-docs-article] a.docs-overview-card[href="/components/Button"]')!
    expect(card).not.toBeNull()
    const img = card.querySelector('img')!
    expect(img.getAttribute('src')).toMatch(/button-.+-chromium-darwin/)
    await expect.poll(() => img.complete && img.naturalWidth > 0).toBe(true)

    const tabs = screen.getByRole('navigation', { name: '栏目' })
    await expect.element(tabs.getByRole('link', { name: '组件' })).toHaveAttribute('href', '/components')
    await expect.element(screen.getByRole('navigation', { name: '本页目录' })).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: 运行，确认失败**

Run: `pnpm --filter @ddmc-ds/docs exec vitest run --project browser test/browser/components-overview.test.tsx`
Expected: FAIL，找不到「全部组件」标题。

- [ ] **Step 3: 实现 `apps/docs/src/data/thumbnails.ts`**

```ts
// 组件总览缩略图地址（方案 §5.1）：thumbnailPaths 给出每个契约第一张示例基准图的仓库相对路径，这里用
// 同一批 PNG 的 ?url glob 换成构建后的地址。glob 会让全部基准图作为静态资源进入 dist（约 4.6 MB，
// 不进首屏，只有被引用的那些会被浏览器下载）——比逐个生成绝对路径 import 简单可靠（代为决定，见验收记录）。
import { thumbnailPaths } from 'virtual:ddmc-thumbnails'

const urls = import.meta.glob('../../../../packages/*/test/browser/__screenshots__/**/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

export function thumbnailUrl(contractName: string): string | undefined {
  const rel = thumbnailPaths[contractName]
  return rel ? urls[`../../../../${rel}`] : undefined
}
```

- [ ] **Step 4: 实现 `apps/docs/src/pages/components/ComponentsOverview.tsx`**

```tsx
// 组件总览（方案 §5.1）：照 HeroUI「All Components」——按分组排卡片，卡片上方缩略图、下方名称。
// 缩略图是截图基准图，按需加载（loading="lazy"），不给每张卡片开 iframe。
import { vars } from '@ddmc-ds/tokens'
import { Link } from 'react-router'
import { allContracts, isTemplateContract } from '../../data/contracts.js'
import type { NavIndexEntry } from '../../data/contracts.js'
import { statusLabel } from '../../data/status.js'
import { thumbnailUrl } from '../../data/thumbnails.js'

const GROUPS: { id: string; title: string; match: (c: NavIndexEntry) => boolean }[] = [
  { id: 'group-ui', title: '基础组件', match: (c) => c.layer === 'ui' },
  { id: 'group-biz', title: '业务组件', match: (c) => c.layer === 'biz' },
  { id: 'group-block', title: '楼层', match: (c) => c.layer === 'block' && !isTemplateContract(c.name) },
  { id: 'group-template', title: '骨架', match: (c) => isTemplateContract(c.name) },
]

function byLabel(a: NavIndexEntry, b: NavIndexEntry): number {
  return a.label.localeCompare(b.label, 'zh-Hans-CN')
}

function OverviewCard({ contract }: { contract: NavIndexEntry }) {
  const src = thumbnailUrl(contract.name)
  return (
    <Link to={`/components/${contract.name}`} className="docs-overview-card">
      <div className="docs-overview-thumb docs-border">{src && <img src={src} alt={`${contract.label}示例截图`} loading="lazy" />}</div>
      <div className="docs-overview-card-title">
        <span className="docs-text-card-title docs-fg">{contract.label}</span>
        <span className="docs-text-nav docs-fg-subtle">{contract.name}</span>
        {contract.status === 'draft' && <span className="docs-badge docs-text-badge">{statusLabel('draft')}</span>}
      </div>
    </Link>
  )
}

export function ComponentsOverview() {
  return (
    <div>
      <h1 className="docs-text-h1 docs-fg">全部组件</h1>
      <p className="docs-page-lead docs-text-body docs-fg-muted">设计系统的基础组件、业务组件、楼层和骨架，点卡片进入详情。</p>
      {GROUPS.map((group) => {
        const items = allContracts.filter(group.match).sort(byLabel)
        if (items.length === 0) return null
        return (
          <section key={group.id} className="docs-overview-section">
            <h2 id={group.id} className="docs-text-h2 docs-fg">
              {group.title}
            </h2>
            <div className="grid grid-cols-3 gap-x-16" style={{ rowGap: vars.docs.overviewGridRowGap }}>
              {items.map((c) => (
                <OverviewCard key={c.name} contract={c} />
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
```

- [ ] **Step 5: 创建 `apps/docs/src/styles/overview.css` 并引入**

`docs.css` 里加 `@import './styles/overview.css';`。

```css
/* 总览页（方案 §5.1、§7.1）：HeroUI All Components 实测——导语到分组标题 32、分组标题到网格 24、
 * 缩略图高 198、圆角 12、1px 边框，缩略图到名称 9，名称 16/28 字重 500（方案 §14）。 */
.docs-overview-section {
  margin-top: var(--space-32);
}

.docs-overview-section > h2 {
  margin-bottom: var(--space-24);
}

.docs-overview-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-9);
  min-width: 0;
}

.docs-overview-thumb {
  display: flex;
  align-items: center;
  justify-content: center;
  height: var(--docs-overview-thumbnail-height);
  overflow: hidden;
  border-width: var(--size-1);
  border-style: solid;
  border-radius: var(--radius-12);
  background-color: var(--docs-color-stage);
}

.docs-overview-thumb img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

.docs-overview-card-title {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--space-8);
}
```

- [ ] **Step 6: 接路由、栏目、目录**

- **`App.tsx`**：
  - 加 `const ComponentsOverview = lazy(() => import('./pages/components/ComponentsOverview.js').then((m) => ({ default: m.ComponentsOverview })))`；
  - 在 `/components/:name` 路由之前加 `<Route path="/components" element={<ShellRoute><ComponentsOverview /></ShellRoute>} />`。
- **`layout/sections.ts`**：组件栏目的 `to` 改为 `'/components'`，删掉不再用的 `allContracts` 引入。
- **`layout/Sidebar.tsx`**：在组件栏目的分组之前加一个「总览」分组：`<Group title="总览"><Item to="/components" end onNavigate={onNavigate}>全部组件</Item></Group>`。

- [ ] **Step 7: 运行测试并全量检查**

Run: `pnpm --filter @ddmc-ds/docs exec vitest run --project browser test/browser/components-overview.test.tsx && pnpm --filter @ddmc-ds/docs test && pnpm --filter @ddmc-ds/docs typecheck && pnpm lint:tokens && pnpm docs:build`
Expected: PASS。

- [ ] **Step 8: 提交**

```bash
git add apps/docs/src/data/thumbnails.ts apps/docs/src/pages/components/ComponentsOverview.tsx apps/docs/src/styles/overview.css apps/docs/src/docs.css apps/docs/src/App.tsx apps/docs/src/layout/sections.ts apps/docs/src/layout/Sidebar.tsx apps/docs/test/browser/components-overview.test.tsx
git commit -m "feat(docs): 组件总览页（缩略图取自截图基准图）"
```

---

### Task 8: 组件详情页按 HeroUI 组件页重排

**Files:**
- Create: `apps/docs/src/hooks/useInView.ts`
- Create: `apps/docs/src/pages/components/props-format.ts`、`component-markdown.ts`、`rules-markdown.ts`
- Create: `apps/docs/src/pages/components/ComponentHeader.tsx`、`CopyMarkdownButton.tsx`、`UsageSection.tsx`、`ExampleCard.tsx`、`CodeBlock.tsx`、`ApiSection.tsx`、`TokensTable.tsx`
- Rewrite: `apps/docs/src/pages/components/ComponentPage.tsx`、`PropsTable.tsx`
- Create: `apps/docs/src/styles/component-page.css`、`apps/docs/src/styles/prose.css`
- Modify: `apps/docs/src/docs.css`：引入两个新样式文件，删掉 `.markdown-body` 的全部规则（它唯一的使用方 ComponentPage 改用 `.docs-prose`）
- Test: `apps/docs/test/component-markdown.test.ts`（node）
- Test: `apps/docs/test/browser/component-page.test.tsx`

**Interfaces:**
- Consumes：
  - Task 3 的 `loadDemoSources`；
  - Task 4 的 `NavIndexEntry.figma`、`virtual:ddmc-block-usage`；
  - Task 6 的 `statusLabel`、正文容器 `[data-docs-article]`；
  - 现有的 `loadContractDetail`、`loadDemos`、`loadRulesMd`、`usedTokensFor`、`manifestAvailable`、`PREVIEW_HEIGHT_MESSAGE`、`IconGallery`。
- Produces：
  - Hook：`useInView<T extends Element>(): [RefObject<T | null>, boolean]`。
  - 参数格式化：`JsonSchemaProperty`、`PropsTableSchema`、`describeType(prop)`、`defaultText(prop)`。
  - 复制为 Markdown：`importLine(name, layer)`、`demoteHeadings(md)`、`buildComponentMarkdown(input)`、`markdownInputFrom(nav, detail)`。
  - 使用规则：`renderRulesMarkdown(md)`，把一级标题降为三级，其余依次下降两级。
  - 组件详情数据：`interface ComponentDetail { contract; demos; demoSources; rulesMd }`。
  - 预览：`<ExamplePreview contractName demoName isTemplate title />`。「用法」区预览的 `title` 固定为 `组件预览`，每个示例的 `title` 为 `示例预览：<示例中文名>`。
  - 代码块：`<CodeBlock code language collapsible? attached? />`。

- [ ] **Step 1: 写失败的 node 测试 `apps/docs/test/component-markdown.test.ts`**

```ts
// 「复制为 Markdown」（方案 §5.2）：把组件说明拼成 Markdown，方便贴给 AI。
import { describe, expect, it } from 'vitest'
import { buildComponentMarkdown, demoteHeadings, importLine } from '../src/pages/components/component-markdown.js'

describe('buildComponentMarkdown', () => {
  it('包含名称、状态、场景、引入代码、参数表、回调表与降级后的使用规则', () => {
    const md = buildComponentMarkdown({
      name: 'Button',
      label: '按钮',
      status: 'stable',
      summary: '页面主流程操作的通用按钮',
      layer: 'ui',
      props: {
        properties: {
          fullWidth: { type: 'boolean', label: '撑满宽度', description: '宽度撑满父容器', default: false },
          size: { enum: ['large', 'medium'], label: '尺寸' },
        },
      },
      callbacks: [{ name: 'onPress', label: '点击回调', description: '点击按钮时触发', payloadFields: [] }],
      events: [],
      rulesMd: '# 按钮使用规则\n\n## 何时使用\n\n主操作。',
    })
    expect(md).toContain('# 按钮（Button）')
    expect(md).toContain('状态：稳定')
    expect(md).toContain("import { Button } from '@ddmc-ds/ui'")
    expect(md).toContain('| fullWidth | boolean | false | 撑满宽度：宽度撑满父容器 |')
    expect(md).toContain('| size | large / medium | — | 尺寸 |')
    expect(md).toContain('| onPress | 点击回调 | — | 点击按钮时触发 |')
    expect(md).not.toContain('## 事件')
    expect(md).toContain('### 按钮使用规则')
    expect(md).toContain('#### 何时使用')
  })

  it('楼层没有引入代码，改为页面配置写法提示；没有参数时写明', () => {
    const md = buildComponentMarkdown({ name: 'ReviewArea', label: '评价区', status: 'draft', summary: '商详评价', layer: 'block', props: {}, callbacks: [], events: [] })
    expect(md).toContain('"type": "ReviewArea"')
    expect(md).toContain('没有参数。')
    expect(md).toContain('状态：草稿')
  })

  it('表格单元格里的竖线与换行被转义', () => {
    const md = buildComponentMarkdown({
      name: 'X',
      label: '甲',
      status: 'stable',
      summary: '',
      layer: 'ui',
      props: { properties: { a: { type: 'string', label: '说明|含竖线', description: '第一行\n第二行' } } },
      callbacks: [],
      events: [],
    })
    expect(md).toContain('说明\\|含竖线：第一行 第二行')
  })
})

describe('importLine / demoteHeadings', () => {
  it('ui 与 biz 给出各自的包名，楼层没有', () => {
    expect(importLine('Price', 'biz')).toBe("import { Price } from '@ddmc-ds/biz'")
    expect(importLine('ReviewArea', 'block')).toBeUndefined()
  })
  it('标题整体下降两级', () => {
    expect(demoteHeadings('# a\n## b\n正文 # 不是标题')).toBe('### a\n#### b\n正文 # 不是标题')
  })
})
```

- [ ] **Step 2: 写失败的浏览器测试 `apps/docs/test/browser/component-page.test.tsx`**

```tsx
// 组件详情页（方案 §5.2）：各节顺序、代码折叠、示例按需挂载、复制为 Markdown、楼层用法、Figma 链接、
// 深色外壳里预览仍是浅色、不存在的组件。
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'
import { allContracts } from '../../src/data/contracts.js'
import { THEME_STORAGE_KEY } from '../../src/theme/theme.js'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

afterEach(() => {
  vi.restoreAllMocks()
  window.localStorage.removeItem(THEME_STORAGE_KEY)
  delete document.documentElement.dataset.theme
})

const articleText = () => document.querySelector('[data-docs-article]')!.textContent ?? ''

describe('组件详情页', () => {
  it('Button：二级标题依次为 用法、示例、使用规则、API 参考、设计变量；用法给出引入代码', async () => {
    const screen = await renderAt('/components/Button')
    await expect.element(screen.getByRole('heading', { level: 2, name: '设计变量' })).toBeInTheDocument()
    const h2 = [...document.querySelectorAll('[data-docs-article] h2')].map((h) => h.textContent)
    expect(h2).toEqual(['用法', '示例', '使用规则', 'API 参考', '设计变量'])
    expect(articleText()).toContain("import { Button } from '@ddmc-ds/ui'")
  })

  it('长示例代码默认折叠，点「展开代码」后展开；短代码不显示折叠按钮', async () => {
    const screen = await renderAt('/components/ReviewArea')
    const toggle = screen.getByRole('button', { name: '展开代码' }).first()
    await expect.element(toggle).toHaveAttribute('aria-expanded', 'false')
    await toggle.click()
    await expect.element(screen.getByRole('button', { name: '收起代码' }).first()).toHaveAttribute('aria-expanded', 'true')
  })

  it('示例预览进入视口才挂载 iframe', async () => {
    const screen = await renderAt('/components/Button')
    await expect.element(screen.getByRole('heading', { level: 2, name: '示例' })).toBeInTheDocument()
    const headings = [...document.querySelectorAll<HTMLElement>('[data-docs-article] h3[id^="example-"]')]
    expect(headings.length).toBeGreaterThan(3)
    expect(document.querySelectorAll('iframe[title^="示例预览："]').length).toBeLessThan(headings.length)
    const last = headings.at(-1)!
    last.scrollIntoView()
    await expect.poll(() => last.parentElement!.querySelector('iframe')).not.toBeNull()
  })

  it('「复制为 Markdown」把名称、参数、回调写进剪贴板', async () => {
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    const screen = await renderAt('/components/Button')
    await expect.element(screen.getByRole('heading', { level: 2, name: '设计变量' })).toBeInTheDocument()
    await screen.getByRole('button', { name: /复制为 Markdown/ }).click()
    expect(writeText).toHaveBeenCalledOnce()
    const text = writeText.mock.calls[0]![0]
    expect(text).toContain('# 按钮（Button）')
    expect(text).toContain('| fullWidth |')
    expect(text).toContain('onPress')
  })

  it('楼层页：用法给出真实页面配置片段并注明出处，下方仍有组件预览', async () => {
    const screen = await renderAt('/components/ReviewArea')
    await expect.element(screen.getByText(/^出处：/)).toBeInTheDocument()
    expect(articleText()).toContain('"type": "ReviewArea"')
    expect(articleText()).toMatch(/content\/pages\/[a-z-]+\/page\.json/)
    await expect.element(screen.getByTitle('组件预览')).toBeInTheDocument()
  })

  it('有 Figma 节点的组件显示 Figma 链接', async () => {
    const withFigma = allContracts.find((c) => c.figma)!
    const screen = await renderAt(`/components/${withFigma.name}`)
    await expect.element(screen.getByRole('link', { name: 'Figma' })).toHaveAttribute('href', expect.stringContaining('figma.com/design/'))
  })

  it('深色外壳里，预览区仍是浅色舞台，预览文档不带 data-theme', async () => {
    const screen = await renderAt('/components/Button')
    await screen.getByRole('radio', { name: '深色' }).click()
    const frame = screen.getByTitle('组件预览')
    await expect.element(frame).toBeInTheDocument()
    const iframe = frame.element() as HTMLIFrameElement
    await expect.poll(() => iframe.contentDocument?.querySelector('[data-ddmc-component="Button"]') ?? null).not.toBeNull()
    expect(iframe.contentDocument!.documentElement.dataset.theme).toBeUndefined()
    expect(getComputedStyle(iframe.closest('.docs-example-preview')!).backgroundColor).toBe('rgb(255, 255, 255)')
  })

  it('不存在的组件：显示未找到，外壳照常', async () => {
    const screen = await renderAt('/components/NotExist')
    await expect.element(screen.getByText('未找到组件「NotExist」。')).toBeInTheDocument()
    await expect.element(screen.getByRole('navigation', { name: '栏目' })).toBeInTheDocument()
  })
})
```

- [ ] **Step 3: 运行，确认失败**

Run: `pnpm --filter @ddmc-ds/docs exec vitest run --project unit test/component-markdown.test.ts && pnpm --filter @ddmc-ds/docs exec vitest run --project browser test/browser/component-page.test.tsx`
Expected: FAIL。node 测试报找不到 `component-markdown.js`；浏览器测试报二级标题不匹配，而且找不到「复制为 Markdown」。

- [ ] **Step 4: 纯函数与 hook**

`apps/docs/src/pages/components/props-format.ts`：

```ts
// 参数表的格式化（方案 §5.2「API 参考」），参数表与「复制为 Markdown」共用。
// 数据直接来自契约的 JSON Schema（zod .meta({ label, description }) 与 .default() 生成的同级字段）。
const ENUM_PREVIEW_LIMIT = 8

export interface JsonSchemaProperty {
  label?: string
  description?: string
  type?: string
  enum?: unknown[]
  default?: unknown
}

export interface PropsTableSchema {
  properties?: Record<string, JsonSchemaProperty>
  required?: string[]
}

export function describeType(prop: JsonSchemaProperty): string {
  if (prop.enum && prop.enum.length > 0) {
    const shown = prop.enum.slice(0, ENUM_PREVIEW_LIMIT).map(String)
    const rest = prop.enum.length - shown.length
    return rest > 0 ? `${shown.join(' / ')} 等共 ${prop.enum.length} 个取值` : shown.join(' / ')
  }
  return prop.type ?? '—'
}

export function defaultText(prop: JsonSchemaProperty): string {
  return prop.default === undefined ? '—' : JSON.stringify(prop.default)
}
```

`apps/docs/src/pages/components/component-markdown.ts`（内容里有三个反引号，下面用 `~~~~` 围栏）：

~~~~ts
// 「复制为 Markdown」（方案 §5.2，对应 HeroUI 的 Copy Markdown）：把组件说明拼成 Markdown，方便贴给 AI。纯函数。
import type { Contract, ContractCallback, ContractEvent } from '@ddmc-ds/ui/contracts'
import type { ZodRawShape } from 'zod'
import { statusLabel } from '../../data/status.js'
import { defaultText, describeType } from './props-format.js'
import type { PropsTableSchema } from './props-format.js'

type Layer = 'ui' | 'biz' | 'block'

export interface EventLike {
  name: string
  label: string
  description?: string
  payloadFields: string[]
}

export interface ComponentMarkdownInput {
  name: string
  label: string
  status: string
  summary: string
  layer: Layer
  props: PropsTableSchema
  callbacks: EventLike[]
  events: EventLike[]
  rulesMd?: string
}

export function importLine(name: string, layer: Layer): string | undefined {
  if (layer === 'ui') return `import { ${name} } from '@ddmc-ds/ui'`
  if (layer === 'biz') return `import { ${name} } from '@ddmc-ds/biz'`
  return undefined
}

/** Markdown 标题整体下降两级：使用规则被放在「## 使用规则」之下 */
export function demoteHeadings(markdown: string): string {
  return markdown.replace(/^(#{1,4}) /gm, (_, hashes: string) => `${hashes}## `)
}

function cell(text: string): string {
  return text.replace(/\|/g, '\\|').replace(/\n/g, ' ')
}

export function buildComponentMarkdown(input: ComponentMarkdownInput): string {
  const lines: string[] = [`# ${input.label}（${input.name}）`, '', `状态：${statusLabel(input.status)}`, '', input.summary, '', '## 用法', '']
  const line = importLine(input.name, input.layer)
  if (line) lines.push('```tsx', line, '```', '')
  else lines.push(`在页面配置里写 \`"type": "${input.name}"\`，参数见下表。`, '')

  const props = Object.entries(input.props.properties ?? {})
  lines.push('## 参数', '')
  if (props.length === 0) lines.push('没有参数。', '')
  else {
    lines.push('| 参数 | 类型 | 默认值 | 说明 |', '|---|---|---|---|')
    for (const [key, prop] of props) {
      const note = [prop.label, prop.description].filter(Boolean).join('：')
      lines.push(`| ${cell(key)} | ${cell(describeType(prop))} | ${cell(defaultText(prop))} | ${cell(note)} |`)
    }
    lines.push('')
  }

  const tables: [string, EventLike[]][] = [
    ['回调', input.callbacks],
    ['事件', input.events],
  ]
  for (const [title, items] of tables) {
    if (items.length === 0) continue
    lines.push(`## ${title}`, '', '| 名称 | 中文名 | 载荷字段 | 说明 |', '|---|---|---|---|')
    for (const item of items) lines.push(`| ${cell(item.name)} | ${cell(item.label)} | ${cell(item.payloadFields.join('、') || '—')} | ${cell(item.description ?? '')} |`)
    lines.push('')
  }

  if (input.rulesMd) lines.push('## 使用规则', '', demoteHeadings(input.rulesMd).trim(), '')
  return lines.join('\n')
}

function eventLike(item: ContractCallback | ContractEvent): EventLike {
  return { name: item.name, label: item.label, description: item.description, payloadFields: item.payload ? Object.keys(item.payload.shape) : [] }
}

export function markdownInputFrom(
  nav: { name: string; label: string; status: string; summary: string; layer: Layer },
  detail: { contract: Contract<ZodRawShape> | undefined; rulesMd: string | undefined },
): ComponentMarkdownInput {
  return {
    name: nav.name,
    label: nav.label,
    status: nav.status,
    summary: nav.summary,
    layer: nav.layer,
    props: (detail.contract?.jsonSchema ?? {}) as PropsTableSchema,
    callbacks: (detail.contract?.callbacks ?? []).map(eventLike),
    events: (detail.contract?.events ?? []).map(eventLike),
    rulesMd: detail.rulesMd,
  }
}
~~~~

`apps/docs/src/pages/components/rules-markdown.ts`：

```ts
// 使用规则（rules.md）渲染：放在「使用规则」二级标题之下，所以文档里的一级标题降为三级、二级降为四级，
// 以此类推（最多到六级）。三级标题会进入本页目录。
import { Marked } from 'marked'

const rulesMarked = new Marked({
  renderer: {
    heading({ tokens, depth }) {
      const level = Math.min(depth + 2, 6)
      return `<h${level}>${this.parser.parseInline(tokens)}</h${level}>\n`
    },
  },
})

export function renderRulesMarkdown(markdown: string): string {
  return rulesMarked.parse(markdown, { async: false })
}
```

`apps/docs/src/hooks/useInView.ts`：

```ts
// 进入视口才挂载（方案 §5.2「示例预览」）：一页十几个示例时，不一次开十几个 iframe。进入视口一次后保持挂载。
import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'

export function useInView<T extends Element>(): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (!element || inView) return
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setInView(true)
        observer.disconnect()
      }
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [inView])

  return [ref, inView]
}
```

- [ ] **Step 5: 代码块、预览、各节组件**

`apps/docs/src/pages/components/CodeBlock.tsx`：

```tsx
// 代码块（方案 §5.2）：照 HeroUI——右上角复制，长代码默认折叠到 docs.code-collapsed-height，底部「展开代码」。
// 代码没超出折叠高度时不显示折叠按钮，避免「点了没反应」（P1-R11）。不做语法高亮（代为决定，见验收记录）。
import { Icon } from '@ddmc-ds/ui'
import { useId, useLayoutEffect, useRef, useState } from 'react'

export interface CodeBlockProps {
  code: string
  language: 'tsx' | 'json'
  /** 默认 true：超出折叠高度时折叠 */
  collapsible?: boolean
  /** 接在示例预览区下方时去掉上圆角 */
  attached?: boolean
}

export function CodeBlock({ code, language, collapsible = true, attached = false }: CodeBlockProps) {
  const id = useId()
  const preRef = useRef<HTMLPreElement>(null)
  const [expanded, setExpanded] = useState(!collapsible)
  const [overflowing, setOverflowing] = useState(false)
  const [copyState, setCopyState] = useState<'idle' | 'done' | 'failed'>('idle')

  useLayoutEffect(() => {
    const pre = preRef.current
    if (collapsible && pre && !expanded) setOverflowing(pre.scrollHeight > pre.clientHeight)
  }, [code, collapsible, expanded])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopyState('done')
    } catch {
      setCopyState('failed')
    }
  }

  const showToggle = collapsible && (overflowing || expanded)
  return (
    <div className="docs-code-block" data-attached={attached || undefined} data-expanded={expanded}>
      <button type="button" className="docs-code-copy" aria-label={copyState === 'done' ? '已复制' : copyState === 'failed' ? '复制失败' : '复制代码'} onClick={() => void copy()}>
        <span aria-hidden="true">
          <Icon name="Copy" size={16} />
        </span>
      </button>
      <pre ref={preRef} id={id} className="docs-code docs-text-code">
        <code data-language={language}>{code}</code>
      </pre>
      {showToggle && (
        <button type="button" className="docs-code-toggle docs-text-button-sm" aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded((v) => !v)}>
          {expanded ? '收起代码' : '展开代码'}
        </button>
      )}
    </div>
  )
}
```

`apps/docs/src/pages/components/ExampleCard.tsx`：

```tsx
// 示例卡片（方案 §5.2）：上方预览区（iframe，进入视口才挂载），下方代码（默认折叠）。
// iframe 高度沿用原来的 postMessage 自适应机制；骨架示例固定整屏 812 高。
import { vars } from '@ddmc-ds/tokens'
import type { Demo } from '@ddmc-ds/ui/contracts'
import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { useInView } from '../../hooks/useInView.js'
import { PREVIEW_HEIGHT_MESSAGE } from '../../preview/message.js'
import { CodeBlock } from './CodeBlock.js'

function usePreviewHeight(iframe: RefObject<HTMLIFrameElement | null>, key: string): number | undefined {
  const [height, setHeight] = useState<number>()
  useEffect(() => {
    setHeight(undefined)
    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframe.current?.contentWindow) return
      const data = event.data as { type?: string; height?: number } | null
      if (data?.type === PREVIEW_HEIGHT_MESSAGE && typeof data.height === 'number') setHeight(data.height)
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [iframe, key])
  return height
}

export interface ExamplePreviewProps {
  contractName: string
  demoName: string
  isTemplate: boolean
  /** iframe 的 title：「用法」区固定为「组件预览」，示例为「示例预览：<中文名>」 */
  title: string
}

export function ExamplePreview({ contractName, demoName, isTemplate, title }: ExamplePreviewProps) {
  const [slotRef, inView] = useInView<HTMLDivElement>()
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const height = usePreviewHeight(iframeRef, `${contractName}/${demoName}`)
  const frameHeight = isTemplate ? vars.layout.screen.height : height !== undefined ? `${height}px` : vars.docs.componentPreviewMinHeight

  return (
    <div
      ref={slotRef}
      style={{ width: vars.layout.screen.width, minHeight: isTemplate ? vars.layout.screen.height : vars.docs.componentPreviewMinHeight }}
    >
      {inView && (
        <iframe
          ref={iframeRef}
          title={title}
          className="docs-preview-frame"
          src={`/preview.html?${new URLSearchParams({ kind: 'component', name: contractName, demo: demoName })}`}
          style={{ width: vars.layout.screen.width, height: frameHeight }}
        />
      )}
    </div>
  )
}

export interface ExampleCardProps {
  contractName: string
  demo: Demo
  code: string
  isTemplate: boolean
}

export function ExampleCard({ contractName, demo, code, isTemplate }: ExampleCardProps) {
  return (
    <div className="docs-example">
      <div className="docs-example-preview">
        <ExamplePreview contractName={contractName} demoName={demo.name} isTemplate={isTemplate} title={`示例预览：${demo.label}`} />
      </div>
      <CodeBlock code={code} language="tsx" attached />
    </div>
  )
}
```

`apps/docs/src/pages/components/UsageSection.tsx`：

```tsx
// 「用法」（方案 §5.2）：ui/biz 给引入代码；楼层与骨架给 content/pages 里的真实配置片段并注明出处，
// 没有页面在用的给通用模板。下方都放第一个示例的预览（title 固定「组件预览」）。
import type { Demo } from '@ddmc-ds/ui/contracts'
import { useEffect, useState } from 'react'
import type { NavIndexEntry } from '../../data/contracts.js'
import { CodeBlock } from './CodeBlock.js'
import { importLine } from './component-markdown.js'
import { ExamplePreview } from './ExampleCard.js'

interface BlockUsageEntry {
  file: string
  snippet: string
}

function BlockUsageSnippet({ name }: { name: string }) {
  const [usage, setUsage] = useState<BlockUsageEntry | null | undefined>(undefined)

  useEffect(() => {
    let cancelled = false
    void import('virtual:ddmc-block-usage').then((m) => {
      if (!cancelled) setUsage(m.blockUsage[name] ?? null)
    })
    return () => {
      cancelled = true
    }
  }, [name])

  if (usage === undefined) return <p className="docs-text-body docs-fg-muted">加载中…</p>
  if (usage === null) {
    return (
      <>
        <CodeBlock code={JSON.stringify({ id: '<楼层 id>', type: name, props: {} }, null, 2)} language="json" collapsible={false} />
        <p className="docs-text-nav docs-fg-muted">目前没有页面用到它，参数见下方「API 参考」。</p>
      </>
    )
  }
  return (
    <>
      <CodeBlock code={usage.snippet} language="json" />
      <p className="docs-text-nav docs-fg-muted">
        出处：<code className="docs-inline-code">{usage.file}</code>
      </p>
    </>
  )
}

export function UsageSection({ nav, firstDemo, isTemplate }: { nav: NavIndexEntry; firstDemo: Demo | undefined; isTemplate: boolean }) {
  const line = importLine(nav.name, nav.layer)
  return (
    <div className="docs-usage">
      {line ? <CodeBlock code={line} language="tsx" collapsible={false} /> : <BlockUsageSnippet name={nav.name} />}
      {firstDemo && (
        <div className="docs-example-preview docs-example-preview-standalone">
          <ExamplePreview contractName={nav.name} demoName={firstDemo.name} isTemplate={isTemplate} title="组件预览" />
        </div>
      )}
    </div>
  )
}
```

`apps/docs/src/pages/components/PropsTable.tsx`（整份替换）：

```tsx
// API 参考里的几张表（方案 §5.2），表格样式照 HeroUI。回调、事件保留「英文名 / 中文名 / 载荷字段 / 说明」四列；
// 状态、变体用「中文名（英文名）」一列，与之前的展示约定一致。
import type { ContractCallback, ContractEvent, ContractState, ContractVariant } from '@ddmc-ds/ui/contracts'
import { defaultText, describeType } from './props-format.js'
import type { PropsTableSchema } from './props-format.js'

export type { PropsTableSchema } from './props-format.js'

export function PropsTable({ schema }: { schema: PropsTableSchema }) {
  const entries = Object.entries(schema.properties ?? {})
  const required = new Set(schema.required ?? [])
  if (entries.length === 0) return <p className="docs-text-body docs-fg-muted">该组件没有参数。</p>
  return (
    <div className="docs-table-wrap">
      <table className="docs-table">
        <thead>
          <tr>
            <th>参数</th>
            <th>类型</th>
            <th>默认值</th>
            <th>说明</th>
          </tr>
        </thead>
        <tbody>
          {entries.map(([key, prop]) => (
            <tr key={key}>
              <td>
                <code className="docs-inline-code">{key}</code>
                {required.has(key) && (
                  <span className="docs-required" aria-label="必填">
                    *
                  </span>
                )}
              </td>
              <td>
                <code className="docs-inline-code">{describeType(prop)}</code>
              </td>
              <td>{defaultText(prop)}</td>
              <td>
                <div className="docs-fg">{prop.label ?? '—'}</div>
                {prop.description && <div>{prop.description}</div>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function payloadFieldsOf(item: ContractCallback | ContractEvent): string {
  if (!item.payload) return '—'
  const fields = Object.keys(item.payload.shape)
  return fields.length > 0 ? fields.join('、') : '—'
}

export function EventLikeTable({ items }: { items: readonly (ContractCallback | ContractEvent)[] }) {
  return (
    <div className="docs-table-wrap">
      <table className="docs-table">
        <thead>
          <tr>
            <th>英文名</th>
            <th>中文名</th>
            <th>载荷字段</th>
            <th>说明</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.name}>
              <td>
                <code className="docs-inline-code">{item.name}</code>
              </td>
              <td>{item.label}</td>
              <td>{payloadFieldsOf(item)}</td>
              <td>{item.description ?? ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function propsText(props: unknown) {
  return props ? <code className="docs-inline-code">{JSON.stringify(props)}</code> : '—'
}

/** 变体：中文名、英文名分两列（与状态表的「中文名（英文名）」写法区分，避免同名文字重复出现） */
export function VariantsTable({ variants }: { variants: readonly ContractVariant[] }) {
  return (
    <div className="docs-table-wrap">
      <table className="docs-table">
        <thead>
          <tr>
            <th>变体</th>
            <th>英文名</th>
            <th>参数</th>
          </tr>
        </thead>
        <tbody>
          {variants.map((variant) => (
            <tr key={variant.name}>
              <td>{variant.label}</td>
              <td>
                <code className="docs-inline-code">{variant.name}</code>
              </td>
              <td>{propsText(variant.props)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** 状态：沿用「中文名（英文名）」的展示约定（阶段 3 任务 2 需求 3，docs.test.tsx 按这个文字断言） */
export function StatesTable({ states }: { states: readonly ContractState[] }) {
  return (
    <div className="docs-table-wrap">
      <table className="docs-table">
        <thead>
          <tr>
            <th>状态</th>
            <th>参数</th>
          </tr>
        </thead>
        <tbody>
          {states.map((state) => (
            <tr key={state.name}>
              <td>
                {state.label}（{state.name}）
              </td>
              <td>{propsText(state.props)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
```

`apps/docs/src/pages/components/ApiSection.tsx`：

```tsx
// 「API 参考」（方案 §5.2，照 HeroUI 的 API Reference）：参数、回调、事件、变体、状态，空的小节整块隐藏。
import type { Contract } from '@ddmc-ds/ui/contracts'
import type { ZodRawShape } from 'zod'
import { EventLikeTable, PropsTable, StatesTable, VariantsTable } from './PropsTable.js'
import type { PropsTableSchema } from './PropsTable.js'

export function ApiSection({ contract }: { contract: Contract<ZodRawShape> | undefined }) {
  const callbacks = contract?.callbacks ?? []
  const events = contract?.events ?? []
  const variants = contract?.variants ?? []
  const states = contract?.states ?? []
  return (
    <section className="docs-section">
      <h2 id="api" className="docs-text-h2 docs-fg">
        API 参考
      </h2>
      <h3 id="api-props" className="docs-text-h3 docs-fg">
        参数
      </h3>
      <PropsTable schema={(contract?.jsonSchema ?? {}) as PropsTableSchema} />
      {callbacks.length > 0 && (
        <>
          <h3 id="api-callbacks" className="docs-text-h3 docs-fg">
            回调
          </h3>
          <EventLikeTable items={callbacks} />
        </>
      )}
      {events.length > 0 && (
        <>
          <h3 id="api-events" className="docs-text-h3 docs-fg">
            事件
          </h3>
          <EventLikeTable items={events} />
        </>
      )}
      {variants.length > 0 && (
        <>
          <h3 id="api-variants" className="docs-text-h3 docs-fg">
            变体
          </h3>
          <VariantsTable variants={variants} />
        </>
      )}
      {states.length > 0 && (
        <>
          <h3 id="api-states" className="docs-text-h3 docs-fg">
            状态
          </h3>
          <StatesTable states={states} />
        </>
      )}
    </section>
  )
}
```

`apps/docs/src/pages/components/TokensTable.tsx`：

```tsx
// 「设计变量」（方案 §5.2）：这个组件用到的设计变量，取值在运行时从 CSS 变量读出（深色外壳只覆盖 docs.*，
// 组件用到的变量取值不受影响）；颜色类带色块。
import { useEffect, useState } from 'react'
import { manifestAvailable, usedTokensFor } from '../../data/manifest.js'
import type { ManifestTokenRef } from '../../data/manifest.js'

const COLOR_VALUE = /^(#|rgb|hsl)/i

function TokenValueRow({ token }: { token: ManifestTokenRef }) {
  const [value, setValue] = useState('')
  useEffect(() => {
    setValue(getComputedStyle(document.documentElement).getPropertyValue(token.cssVar).trim())
  }, [token.cssVar])
  return (
    <tr>
      <td>
        <code className="docs-inline-code">{token.path}</code>
      </td>
      <td>{token.label}</td>
      <td>
        <span className="docs-token-value">
          {COLOR_VALUE.test(value) && <span className="docs-swatch" style={{ background: `var(${token.cssVar})` }} />}
          <code className="docs-inline-code">{value || `var(${token.cssVar})`}</code>
        </span>
      </td>
    </tr>
  )
}

export function TokensTable({ contractName }: { contractName: string }) {
  if (!manifestAvailable) {
    return (
      <p className="docs-text-body docs-fg-muted">
        尚未生成设计变量使用清单，请先运行 <code className="docs-inline-code">pnpm manifest</code>。
      </p>
    )
  }
  const tokens = usedTokensFor(contractName)
  if (!tokens || tokens.length === 0) return <p className="docs-text-body docs-fg-muted">未检测到用到的设计变量。</p>
  return (
    <div className="docs-table-wrap">
      <table className="docs-table">
        <thead>
          <tr>
            <th>变量</th>
            <th>中文名</th>
            <th>取值</th>
          </tr>
        </thead>
        <tbody>
          {tokens.map((token) => (
            <TokenValueRow key={token.path} token={token} />
          ))}
        </tbody>
      </table>
    </div>
  )
}
```

`apps/docs/src/pages/components/ComponentHeader.tsx` 与 `CopyMarkdownButton.tsx`：

```tsx
// 组件页头部（方案 §5.2）：中文名、英文名、状态；右上角「复制为 Markdown」；场景一句话；链接小标签。
import { Icon } from '@ddmc-ds/ui'
import { useState } from 'react'
import type { NavIndexEntry } from '../../data/contracts.js'
import { statusLabel } from '../../data/status.js'
import type { ComponentDetail } from './ComponentPage.js'
import { CopyMarkdownButton } from './CopyMarkdownButton.js'

export function figmaUrl(ref: { file: string; node: string }): string {
  return `https://www.figma.com/design/${ref.file}?node-id=${ref.node.replace(':', '-')}`
}

function CopySourceChip({ source }: { source: string }) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle')
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(source)
      setState('done')
    } catch {
      setState('failed')
    }
  }
  return (
    <button type="button" className="docs-link-chip docs-text-label" title={source} onClick={() => void copy()}>
      <span aria-hidden="true">
        <Icon name="Document" size={16} />
      </span>
      {state === 'done' ? '已复制源码路径' : state === 'failed' ? '复制失败' : '源码'}
    </button>
  )
}

export function ComponentHeader({ nav, detail }: { nav: NavIndexEntry; detail: ComponentDetail | undefined }) {
  return (
    <header>
      <div className="docs-component-title-row">
        <div className="docs-component-title">
          <h1 className="docs-text-h1 docs-fg">{nav.label}</h1>
          <span className="docs-text-nav docs-fg-subtle">{nav.name}</span>
          <span className="docs-status-chip docs-text-badge" data-status={nav.status}>
            {statusLabel(nav.status)}
          </span>
        </div>
        <CopyMarkdownButton nav={nav} detail={detail} />
      </div>
      <p className="docs-page-lead docs-text-body docs-fg-muted">{nav.summary}</p>
      <div className="docs-link-chips">
        {nav.figma && (
          <a className="docs-link-chip docs-text-label" href={figmaUrl(nav.figma)} target="_blank" rel="noreferrer">
            <span aria-hidden="true">
              <Icon name="Link" size={16} />
            </span>
            Figma
          </a>
        )}
        <CopySourceChip source={nav.source} />
        <a className="docs-link-chip docs-text-label" href="#tokens">
          设计变量
        </a>
      </div>
    </header>
  )
}
```

```tsx
// 「复制为 Markdown」按钮：详情没加载完时 aria-disabled，点了不做任何事（P1-R11 允许的禁用态）。
import { Icon } from '@ddmc-ds/ui'
import { useState } from 'react'
import type { NavIndexEntry } from '../../data/contracts.js'
import { buildComponentMarkdown, markdownInputFrom } from './component-markdown.js'
import type { ComponentDetail } from './ComponentPage.js'

export function CopyMarkdownButton({ nav, detail }: { nav: NavIndexEntry; detail: ComponentDetail | undefined }) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle')
  const copy = async () => {
    if (!detail) return
    try {
      await navigator.clipboard.writeText(buildComponentMarkdown(markdownInputFrom(nav, detail)))
      setState('done')
    } catch {
      setState('failed')
    }
  }
  return (
    <button type="button" className="docs-pill-button docs-text-label" aria-disabled={detail === undefined} onClick={() => void copy()}>
      <span aria-hidden="true">
        <Icon name="Copy" size={16} />
      </span>
      {state === 'done' ? '已复制' : state === 'failed' ? '复制失败' : '复制为 Markdown'}
    </button>
  )
}
```

- [ ] **Step 6: 重写 `ComponentPage.tsx`**

```tsx
// 路由 `/components/:name`：组件详情页，各节顺序照 HeroUI 组件页（方案 §5.2）：
// 头部 → 用法 → 示例 → （Icon 专有：全部图标）→ 使用规则 → API 参考 → 设计变量。
// 重量级数据（完整契约、示例、示例代码、rules.md）按 source 懒加载（Track F 的做法），切换组件时先清空，
// 一起 setState，避免新旧数据撕裂；头部只用导航索引，立刻可用。
import type { Contract, Demo } from '@ddmc-ds/ui/contracts'
import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router'
import type { ZodRawShape } from 'zod'
import { loadContractDetail, loadDemoSources, loadDemos, loadRulesMd } from '../../data/component-loaders.js'
import { findContract, isTemplateContract } from '../../data/contracts.js'
import type { NavIndexEntry } from '../../data/contracts.js'
import { ApiSection } from './ApiSection.js'
import { ComponentHeader } from './ComponentHeader.js'
import { ExampleCard } from './ExampleCard.js'
import { IconGallery } from './IconGallery.js'
import { renderRulesMarkdown } from './rules-markdown.js'
import { TokensTable } from './TokensTable.js'
import { UsageSection } from './UsageSection.js'

export interface ComponentDetail {
  contract: Contract<ZodRawShape> | undefined
  demos: Demo[]
  demoSources: Record<string, string>
  rulesMd: string | undefined
}

function useComponentDetail(nav: NavIndexEntry | undefined): ComponentDetail | undefined {
  const [detail, setDetail] = useState<ComponentDetail | undefined>(undefined)
  useEffect(() => {
    setDetail(undefined)
    if (!nav) return
    let cancelled = false
    void (async () => {
      const [contract, demos, demoSources, rulesMd] = await Promise.all([
        loadContractDetail(nav.source, nav.name),
        loadDemos(nav.source),
        loadDemoSources(nav.source),
        loadRulesMd(nav.source),
      ])
      if (!cancelled) setDetail({ contract, demos, demoSources, rulesMd })
    })()
    return () => {
      cancelled = true
    }
  }, [nav?.name, nav?.source])
  return detail
}

export function ComponentPage() {
  const { name } = useParams<{ name: string }>()
  const nav = name ? findContract(name) : undefined
  const detail = useComponentDetail(nav)
  const rulesHtml = useMemo(() => (detail?.rulesMd ? renderRulesMarkdown(detail.rulesMd) : undefined), [detail?.rulesMd])

  if (!nav) return <p className="docs-text-body docs-fg-muted">未找到组件「{name}」。</p>

  const isTemplate = isTemplateContract(nav.name)
  return (
    <article>
      <ComponentHeader nav={nav} detail={detail} />
      {!detail ? (
        <p className="docs-section docs-text-body docs-fg-muted">加载中…</p>
      ) : (
        <>
          <section className="docs-section">
            <h2 id="usage" className="docs-text-h2 docs-fg">
              用法
            </h2>
            <UsageSection nav={nav} firstDemo={detail.demos[0]} isTemplate={isTemplate} />
          </section>
          <section className="docs-section">
            <h2 id="examples" className="docs-text-h2 docs-fg">
              示例
            </h2>
            {detail.demos.length === 0 ? (
              <p className="docs-text-body docs-fg-muted">该组件暂无示例。</p>
            ) : (
              detail.demos.map((demo) => (
                <div key={demo.name}>
                  <h3 id={`example-${demo.name}`} className="docs-text-h3 docs-fg">
                    {demo.label}
                  </h3>
                  <ExampleCard contractName={nav.name} demo={demo} code={detail.demoSources[demo.name] ?? ''} isTemplate={isTemplate} />
                </div>
              ))
            )}
          </section>
          {nav.name === 'Icon' && (
            <section className="docs-section">
              <h2 id="icon-gallery" className="docs-text-h2 docs-fg">
                全部图标
              </h2>
              <IconGallery />
            </section>
          )}
          <section className="docs-section">
            <h2 id="rules" className="docs-text-h2 docs-fg">
              使用规则
            </h2>
            {rulesHtml ? <div className="docs-prose" dangerouslySetInnerHTML={{ __html: rulesHtml }} /> : <p className="docs-text-body docs-fg-muted">该组件暂无使用规则文档。</p>}
          </section>
          <ApiSection contract={detail.contract} />
          <section className="docs-section">
            <h2 id="tokens" className="docs-text-h2 docs-fg">
              设计变量
            </h2>
            <TokensTable contractName={nav.name} />
          </section>
        </>
      )}
    </article>
  )
}
```

- [ ] **Step 7: 样式 `component-page.css`、`prose.css`，并清理 `docs.css`**

`docs.css` 里加 `@import './styles/component-page.css';` 和 `@import './styles/prose.css';`，删掉全部 `.markdown-body` 规则。

`apps/docs/src/styles/component-page.css`：

```css
/* 组件详情页（方案 §5.2），尺寸照 HeroUI 组件页实测（方案 §14）：
 * 链接小标签到「用法」标题 32、二级标题到内容 24；「复制为 Markdown」高 36、左右内边距 16、全圆角；
 * 示例预览区内边距 40、上圆角 12、1px 边框；参数表 14/24、表头次级背景、单元格内边距 10、行首尾圆角 12；
 * 代码复制按钮 24 × 24、圆角 6；「展开代码」高 32、左右内边距 12、全圆角。 */
.docs-component-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-12);
}

.docs-component-title {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--space-12);
}

.docs-status-chip {
  padding: 0 var(--space-6);
  border-radius: var(--radius-full);
  background-color: var(--docs-color-surface-muted);
  color: var(--docs-color-fg-muted);
}

.docs-status-chip[data-status='stable'] {
  background-color: var(--docs-color-accent-subtle);
  color: var(--docs-color-accent);
}

.docs-pill-button {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  gap: var(--space-8);
  height: var(--size-36);
  padding: 0 var(--space-16);
  border-radius: var(--radius-full);
  background-color: var(--docs-color-surface-muted);
  color: var(--docs-color-fg);
}

.docs-pill-button[aria-disabled='true'] {
  color: var(--docs-color-fg-subtle);
  cursor: not-allowed;
}

.docs-section {
  margin-top: var(--space-32);
}

.docs-section > h2 {
  margin-bottom: var(--space-24);
}

.docs-section h3 {
  margin-top: var(--space-24);
  margin-bottom: var(--space-12);
}

.docs-usage {
  display: flex;
  flex-direction: column;
  gap: var(--space-16);
}

.docs-example-preview {
  display: flex;
  justify-content: center;
  padding: var(--docs-example-preview-padding);
  border: var(--size-1) solid var(--docs-color-border);
  border-bottom: 0;
  border-top-left-radius: var(--radius-12);
  border-top-right-radius: var(--radius-12);
  background-color: var(--docs-color-stage);
}

.docs-example-preview-standalone {
  border-bottom: var(--size-1) solid var(--docs-color-border);
  border-radius: var(--radius-12);
}

.docs-preview-frame {
  display: block;
  border: 0;
  background-color: transparent;
}

.docs-code-block {
  position: relative;
  border: var(--size-1) solid var(--docs-color-border);
  border-radius: var(--radius-12);
  background-color: var(--docs-color-surface-muted);
}

.docs-code-block[data-attached] {
  border-top-left-radius: 0;
  border-top-right-radius: 0;
}

.docs-code {
  margin: 0;
  padding: var(--space-16);
  overflow-x: auto;
  color: var(--docs-color-fg);
}

.docs-code-block[data-expanded='false'] .docs-code {
  max-height: var(--docs-code-collapsed-height);
  overflow: hidden;
}

.docs-code-copy {
  position: absolute;
  top: var(--space-12);
  right: var(--space-12);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--size-24);
  height: var(--size-24);
  border-radius: var(--radius-6);
  color: var(--docs-color-fg-muted);
}

.docs-code-toggle {
  position: absolute;
  bottom: var(--space-12);
  left: 50%;
  transform: translateX(-50%);
  height: var(--size-32);
  padding: 0 var(--space-12);
  border-radius: var(--radius-full);
  background-color: var(--docs-color-surface);
  color: var(--docs-color-fg);
}

.docs-code-block[data-expanded='true'] .docs-code-toggle {
  position: static;
  display: block;
  margin: 0 auto var(--space-12);
  transform: none;
}

.docs-table-wrap {
  overflow-x: auto;
}

.docs-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
}

.docs-table th {
  padding: var(--space-10);
  text-align: left;
  font: var(--docs-text-table-head);
  color: var(--docs-color-fg);
  background-color: var(--docs-color-surface-muted);
}

.docs-table th:first-child {
  border-top-left-radius: var(--radius-12);
  border-bottom-left-radius: var(--radius-12);
}

.docs-table th:last-child {
  border-top-right-radius: var(--radius-12);
  border-bottom-right-radius: var(--radius-12);
}

.docs-table td {
  padding: var(--space-10);
  vertical-align: top;
  font: var(--docs-text-table);
  color: var(--docs-color-fg-muted);
  border-bottom: var(--size-1) solid var(--docs-color-border);
}

.docs-inline-code {
  font: var(--docs-text-code);
  color: var(--docs-color-fg);
}

.docs-required {
  margin-left: var(--space-4);
  color: var(--docs-color-accent);
}

.docs-token-value {
  display: inline-flex;
  align-items: center;
  gap: var(--space-8);
}

.docs-swatch {
  display: inline-block;
  width: var(--size-16);
  height: var(--size-16);
  border: var(--size-1) solid var(--docs-color-border);
  border-radius: var(--radius-4);
}
```

`apps/docs/src/styles/prose.css`：

```css
/* 正文排版（方案 §5.2 使用规则、§7.2 指南）：rules.md 渲染结果与 MDX 指南共用。
 * 标题用 docs.text.* 层级；rules.md 的标题已降级（一级 → 三级），指南保留自己的一级、二级标题。 */
.docs-prose {
  font: var(--docs-text-body);
  color: var(--docs-color-fg-muted);
}

.docs-prose h1 {
  margin-bottom: var(--space-16);
  font: var(--docs-text-h1);
  color: var(--docs-color-fg);
}

.docs-prose h2 {
  margin: var(--space-32) 0 var(--space-24);
  font: var(--docs-text-h2);
  color: var(--docs-color-fg);
}

.docs-prose h3 {
  margin: var(--space-24) 0 var(--space-12);
  font: var(--docs-text-h3);
  color: var(--docs-color-fg);
}

.docs-prose h4 {
  margin: var(--space-16) 0 var(--space-8);
  font: var(--docs-text-label);
  color: var(--docs-color-fg);
}

.docs-prose p,
.docs-prose ul,
.docs-prose ol,
.docs-prose table,
.docs-prose pre {
  margin-bottom: var(--space-16);
}

.docs-prose ul,
.docs-prose ol {
  padding-left: var(--space-20);
}

.docs-prose ul {
  list-style: disc;
}

.docs-prose ol {
  list-style: decimal;
}

.docs-prose code {
  padding: 0 var(--space-4);
  border-radius: var(--radius-4);
  font: var(--docs-text-code);
  color: var(--docs-color-fg);
  background-color: var(--docs-color-surface-muted);
}

.docs-prose pre {
  padding: var(--space-16);
  overflow-x: auto;
  border-radius: var(--radius-12);
  background-color: var(--docs-color-surface-muted);
}

.docs-prose pre code {
  padding: 0;
  background: none;
}

.docs-prose table {
  width: 100%;
  border-collapse: collapse;
}

.docs-prose th,
.docs-prose td {
  padding: var(--space-10);
  text-align: left;
  font: var(--docs-text-table);
  border-bottom: var(--size-1) solid var(--docs-color-border);
}

.docs-prose th {
  font: var(--docs-text-table-head);
  color: var(--docs-color-fg);
}

.docs-prose strong {
  color: var(--docs-color-fg);
}

.docs-prose a {
  color: var(--docs-color-accent);
}
```

- [ ] **Step 8: 运行测试，确认通过**

Run: `pnpm --filter @ddmc-ds/docs exec vitest run --project unit test/component-markdown.test.ts && pnpm --filter @ddmc-ds/docs exec vitest run --project browser test/browser/component-page.test.tsx test/browser/docs.test.tsx test/browser/preview-rendering.test.tsx`
Expected: PASS。
- `docs.test.tsx` 的断言都能在新页面上成立：参数表的中文名、回调表、`默认（default）`、事件表单元格。
- `preview-rendering.test.tsx` 按 `title="组件预览"` 找的是「用法」区的预览，每页恰好一个。

两个都应该不用改。确实需要改的话，只改定位方式，并写进提交信息。

- [ ] **Step 9: 全量检查**

Run: `pnpm --filter @ddmc-ds/docs test && pnpm --filter @ddmc-ds/docs typecheck && pnpm lint:tokens && pnpm docs:build`
Expected: PASS。

- [ ] **Step 10: 提交**

```bash
git add apps/docs/src/hooks apps/docs/src/pages/components apps/docs/src/styles/component-page.css apps/docs/src/styles/prose.css apps/docs/src/docs.css apps/docs/test/component-markdown.test.ts apps/docs/test/browser/component-page.test.tsx
git commit -m "feat(docs): 组件详情页按 HeroUI 组件页重排（用法、示例卡片、API 参考、复制为 Markdown）"
```

---

### Task 9: 页面总览

**Files:**
- Create: `apps/docs/src/pages/pages/PagesOverview.tsx`
- Modify: `apps/docs/src/App.tsx`（路由 `/pages`）、`apps/docs/src/layout/sections.ts`（页面栏目的 `to` 改为 `/pages`）、`apps/docs/src/layout/Sidebar.tsx`（页面栏目顶部加「总览」）、`apps/docs/src/pages/pages/PagePreview.tsx`（标题改用 `docs-text-h1` 等样式类）、`apps/docs/src/styles/overview.css`（追加页面缩略图样式）
- Test: `apps/docs/test/browser/pages-overview.test.tsx`

**Interfaces:**
- Consumes：Task 4 的 `allPageNav`、`TEMPLATE_TYPE_LABELS`；Task 8 的 `useInView`；Task 7 的总览样式类。
- Produces：`<PagesOverview />`；样式类 `docs-page-thumb`、`docs-page-thumb-frame`。

- [ ] **Step 1: 写失败的测试 `apps/docs/test/browser/pages-overview.test.tsx`**

```tsx
// 页面总览（方案 §7.1）：每个页面一张卡片（缩小的实时预览 + 标题、id、状态数、骨架类型），点击进入预览页。
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'
import { allPageNav } from '../../src/data/pages.js'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('页面总览', () => {
  it('每个页面一张卡片；第一张的缩略图 iframe 挂载；点击进入预览页', async () => {
    const screen = await renderAt('/pages')
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部页面' })).toBeInTheDocument()
    const cards = document.querySelectorAll('[data-docs-article] a.docs-overview-card')
    expect(cards.length).toBe(allPageNav.length)
    const first = allPageNav[0]!
    await expect.poll(() => cards[0]!.querySelector('iframe')).not.toBeNull()
    await screen.getByRole('link', { name: new RegExp(first.title) }).first().click()
    await expect.element(screen.getByRole('heading', { level: 1, name: first.title })).toBeInTheDocument()
  })

  it('页面栏目标签指向总览；不存在的页面显示未找到', async () => {
    const screen = await renderAt('/pages/not-exist')
    await expect.element(screen.getByText('未找到页面「not-exist」。')).toBeInTheDocument()
    await expect.element(screen.getByRole('navigation', { name: '栏目' }).getByRole('link', { name: '页面' })).toHaveAttribute('href', '/pages')
  })
})
```

- [ ] **Step 2: 运行，确认失败**

Run: `pnpm --filter @ddmc-ds/docs exec vitest run --project browser test/browser/pages-overview.test.tsx`
Expected: FAIL，找不到「全部页面」标题。

- [ ] **Step 3: 实现 `apps/docs/src/pages/pages/PagesOverview.tsx`**

```tsx
// 页面总览（方案 §7.1）：页面默认状态缩小后的实时预览（iframe，进入视口才挂载、不可点内部），下方标题、
// id、状态数、骨架类型。缩放比 = 卡片宽 / 设备宽，运行时按卡片实际宽度算，不写死数值。
import { vars } from '@ddmc-ds/tokens'
import { useLayoutEffect, useState } from 'react'
import { Link } from 'react-router'
import { allPageNav, TEMPLATE_TYPE_LABELS } from '../../data/pages.js'
import type { PageNavEntry } from '../../data/pages.js'
import { useInView } from '../../hooks/useInView.js'

function PageThumb({ id }: { id: string }) {
  const [ref, inView] = useInView<HTMLDivElement>()
  const [scale, setScale] = useState<number>()

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const screenWidth = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--layout-screen-width'))
    const update = () => setScale(element.clientWidth / screenWidth)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])

  return (
    <div
      ref={ref}
      className="docs-page-thumb docs-border"
      style={{ height: scale ? `calc(${vars.layout.screen.height} * ${scale})` : vars.docs.overviewThumbnailHeight }}
    >
      {inView && scale && (
        <iframe
          title={`页面缩略图：${id}`}
          src={`/preview.html?${new URLSearchParams({ kind: 'page', id })}`}
          tabIndex={-1}
          aria-hidden="true"
          className="docs-page-thumb-frame"
          style={{ width: vars.layout.screen.width, height: vars.layout.screen.height, transform: `scale(${scale})` }}
        />
      )}
    </div>
  )
}

function PageCard({ page }: { page: PageNavEntry }) {
  return (
    <Link to={`/pages/${page.id}`} className="docs-overview-card">
      <PageThumb id={page.id} />
      <div className="docs-overview-card-title">
        <span className="docs-text-card-title docs-fg">{page.title}</span>
        <span className="docs-text-nav docs-fg-subtle">{page.id}</span>
      </div>
      <span className="docs-text-nav docs-fg-muted">
        {page.stateCount} 个状态 · {TEMPLATE_TYPE_LABELS[page.templateType] ?? page.templateType}
      </span>
    </Link>
  )
}

export function PagesOverview() {
  return (
    <div>
      <h1 className="docs-text-h1 docs-fg">全部页面</h1>
      <p className="docs-page-lead docs-text-body docs-fg-muted">用页面配置搭出来的完整页面，点卡片进入预览，可以切换状态。</p>
      <section className="docs-overview-section">
        <div className="grid grid-cols-3 gap-x-16" style={{ rowGap: vars.docs.overviewGridRowGap }}>
          {allPageNav.map((page) => (
            <PageCard key={page.id} page={page} />
          ))}
        </div>
      </section>
    </div>
  )
}
```

`overview.css` 末尾追加：

```css
/* 页面缩略图：整页实时预览按卡片宽度缩放，左上角对齐，不可交互 */
.docs-page-thumb {
  position: relative;
  overflow: hidden;
  border-width: var(--size-1);
  border-style: solid;
  border-radius: var(--radius-12);
  background-color: var(--docs-color-stage);
}

.docs-page-thumb-frame {
  position: absolute;
  top: 0;
  left: 0;
  border: 0;
  transform-origin: top left;
  pointer-events: none;
}
```

- [ ] **Step 4: 接路由、栏目、目录，并统一预览页的标题样式**

- **`App.tsx`**：
  - 加 `const PagesOverview = lazy(() => import('./pages/pages/PagesOverview.js').then((m) => ({ default: m.PagesOverview })))`；
  - 在 `/pages/:id` 之前加 `/pages` 路由，套 `ShellRoute`。
- **`layout/sections.ts`**：页面栏目的 `to` 改为 `'/pages'`，删掉不再用的 `allPageNav` 引入。
- **`layout/Sidebar.tsx`**：页面栏目前加 `<Group title="总览"><Item to="/pages" end onNavigate={onNavigate}>全部页面</Item></Group>`。
- **`PagePreview.tsx`**：
  - `h1` 改为 `className="docs-text-h1 docs-fg"`；
  - 副标题行改为 `className="docs-page-lead docs-text-nav docs-fg-muted"`；
  - 「未找到页面」一句保持文案 `未找到页面「{id}」。`，类名改为 `docs-text-body docs-fg-muted`。

- [ ] **Step 5: 运行测试并全量检查**

Run: `pnpm --filter @ddmc-ds/docs exec vitest run --project browser test/browser/pages-overview.test.tsx && pnpm --filter @ddmc-ds/docs test && pnpm --filter @ddmc-ds/docs typecheck && pnpm lint:tokens && pnpm docs:build`
Expected: PASS。

- [ ] **Step 6: 提交**

```bash
git add apps/docs/src/pages/pages apps/docs/src/App.tsx apps/docs/src/layout/sections.ts apps/docs/src/layout/Sidebar.tsx apps/docs/src/styles/overview.css apps/docs/test/browser/pages-overview.test.tsx
git commit -m "feat(docs): 页面总览（缩小的实时预览卡片）"
```

---

### Task 10: 指南栏目与三篇起步指南

**Files:**
- Modify: `apps/docs/package.json`：新增开发依赖 `@mdx-js/rollup`，用 `pnpm --filter @ddmc-ds/docs add -D @mdx-js/rollup`；`pnpm-lock.yaml` 随之更新
- Create: `apps/docs/scripts/guides-source.ts`、`apps/docs/scripts/guides-plugin.ts`
- Modify: `apps/docs/scripts/docs-plugins.ts`（追加 MDX 与指南插件）、`apps/docs/scripts/search-index-plugin.ts`（搜索索引加入指南）
- Create: `apps/docs/src/data/guides-order.ts`、`apps/docs/src/data/guides.ts`、`apps/docs/src/pages/guides/GuidePage.tsx`
- Modify: `apps/docs/src/virtual-modules.d.ts`（追加 `virtual:ddmc-guides` 与 `*.mdx` 的声明）、`apps/docs/src/App.tsx`（路由 `/guides/:slug`）、`apps/docs/src/layout/sections.ts`（新增「指南」栏目）、`apps/docs/src/layout/Sidebar.tsx`（指南目录）
- Create: `docs/guides/getting-started.mdx`、`docs/guides/tokens.mdx`、`docs/guides/page-config.mdx`
- Test: `apps/docs/test/guides.test.ts`（node）、`apps/docs/test/search-index.test.ts`（追加指南断言）
- Test: `apps/docs/test/browser/guides.test.tsx`

**Interfaces:**
- Produces：
  - 指南顺序：`GUIDE_ORDER`，取值 `['getting-started', 'tokens', 'page-config', 'figma-writeback']`。
  - 构建期：`collectGuides(repoRoot, order?): GuideSource[]`，其中 `GuideSource = { slug; title; headings: string[]; file }`；`guidesPlugin()`。
  - 虚拟模块：`virtual:ddmc-guides` 导出 `guides: { slug: string; title: string }[]`。
  - 运行时：`src/data/guides.ts` 导出 `allGuides`、`loadGuide(slug)`；`<GuidePage />`。

- [ ] **Step 1: 安装依赖**

Run: `pnpm --filter @ddmc-ds/docs add -D @mdx-js/rollup`
Expected: `apps/docs/package.json` 的 devDependencies 出现 `@mdx-js/rollup`，`pnpm-lock.yaml` 随之更新。
- 如果 pnpm 提示某个依赖的构建脚本被拦，按交接文档 §4.1 把它加进 `pnpm-workspace.yaml` 的 `allowBuilds`，并在提交里说明。
- 装的是 3.x。

- [ ] **Step 2: 写失败的 node 测试 `apps/docs/test/guides.test.ts`**

```ts
// 指南（方案 §7.2）：docs/guides 下的 .md/.mdx 都进栏目，顺序由 GUIDE_ORDER 决定，标题取第一个一级标题。
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { collectGuides } from '../scripts/guides-source.js'
import { GUIDE_ORDER } from '../src/data/guides-order.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
const temps: string[] = []
afterEach(() => {
  for (const dir of temps.splice(0)) rmSync(dir, { recursive: true, force: true })
})

function fixtureRepo(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'ddmc-guides-'))
  temps.push(root)
  mkdirSync(join(root, 'docs/guides'), { recursive: true })
  for (const [name, text] of Object.entries(files)) writeFileSync(join(root, 'docs/guides', name), text)
  return root
}

describe('collectGuides', () => {
  it('仓库里的指南与 GUIDE_ORDER 一一对应，标题与小节标题取自文件', () => {
    const guides = collectGuides(REPO_ROOT)
    expect(guides.map((g) => g.slug)).toEqual([...GUIDE_ORDER])
    expect(guides.find((g) => g.slug === 'getting-started')!.title).toBe('快速上手')
    expect(guides.find((g) => g.slug === 'page-config')!.headings).toContain('四种引用')
    expect(guides.find((g) => g.slug === 'figma-writeback')!.title.length).toBeGreaterThan(0)
  })

  it('文件与顺序表对不上时报错：多出来的、缺少的都点名', () => {
    const root = fixtureRepo({ 'a.mdx': '# 甲\n', 'extra.md': '# 多余\n' })
    expect(() => collectGuides(root, ['a', 'missing'])).toThrow(/extra/)
    expect(() => collectGuides(root, ['a', 'missing'])).toThrow(/missing/)
  })

  it('没有一级标题时报错', () => {
    const root = fixtureRepo({ 'a.mdx': '正文\n' })
    expect(() => collectGuides(root, ['a'])).toThrow('一级标题')
  })
})
```

在 `apps/docs/test/search-index.test.ts` 的用例末尾追加：

```ts
    expect(docs.find((d) => d.href === '/guides/page-config')).toMatchObject({ group: 'guide', title: '写页面配置' })
```

- [ ] **Step 3: 写失败的浏览器测试 `apps/docs/test/browser/guides.test.tsx`**

```tsx
// 指南栏目（方案 §7.2）：四篇都能打开，一级标题正确，二级标题进入本页目录；不存在的指南显示未找到。
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('指南', () => {
  it.each([
    ['getting-started', '快速上手'],
    ['tokens', '设计变量怎么用'],
    ['page-config', '写页面配置'],
  ])('%s：标题「%s」，本页目录列出二级标题', async (slug, title) => {
    const screen = await renderAt(`/guides/${slug}`)
    await expect.element(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument()
    await expect.poll(() => document.querySelectorAll('nav[aria-label="本页目录"] a').length).toBeGreaterThan(1)
    await expect.element(screen.getByRole('navigation', { name: '栏目' }).getByRole('link', { name: '指南' })).toHaveAttribute('aria-current', 'page')
  })

  it('现有的 figma-writeback.md 原样进栏目', async () => {
    await renderAt('/guides/figma-writeback')
    await expect.poll(() => document.querySelector('[data-docs-article] h1')?.textContent ?? '').not.toBe('')
  })

  it('不存在的指南：显示未找到', async () => {
    const screen = await renderAt('/guides/not-exist')
    await expect.element(screen.getByText('未找到指南「not-exist」。')).toBeInTheDocument()
  })
})
```

- [ ] **Step 4: 运行，确认失败**

Run: `pnpm --filter @ddmc-ds/docs exec vitest run --project unit test/guides.test.ts test/search-index.test.ts`
Expected: FAIL，报找不到 `guides-source.js`、`guides-order.js`。

- [ ] **Step 5: 顺序表、构建期读取与插件**

`apps/docs/src/data/guides-order.ts`：

```ts
// 指南在栏目里的顺序（方案 §7.2）。docs/guides 下每个 .md/.mdx 都必须出现在这里，不能多也不能少
// （scripts/guides-source.ts 校验）。新增指南时在这里登记。
export const GUIDE_ORDER = ['getting-started', 'tokens', 'page-config', 'figma-writeback'] as const
```

`apps/docs/scripts/guides-source.ts`：

```ts
// 指南（方案 §7.2）：读 docs/guides 下的 .md/.mdx，标题取第一个一级标题，小节标题（二、三级）给搜索用。
// 文件集合必须与 GUIDE_ORDER 完全一致，多出或缺少都报错并点名。
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { GUIDE_ORDER } from '../src/data/guides-order.js'

export interface GuideSource {
  slug: string
  title: string
  headings: string[]
  /** 相对仓库根 */
  file: string
}

const GUIDE_FILE = /^(.+)\.mdx?$/

export function collectGuides(repoRoot: string, order: readonly string[] = GUIDE_ORDER): GuideSource[] {
  const dir = join(repoRoot, 'docs/guides')
  const files = new Map(
    readdirSync(dir)
      .map((name) => [name.match(GUIDE_FILE)?.[1], name] as const)
      .filter((pair): pair is readonly [string, string] => pair[0] !== undefined),
  )
  const extra = [...files.keys()].filter((slug) => !order.includes(slug))
  const missing = order.filter((slug) => !files.has(slug))
  if (extra.length > 0 || missing.length > 0) {
    throw new Error(`docs/guides 与 GUIDE_ORDER 对不上：多出 ${extra.join('、') || '无'}，缺少 ${missing.join('、') || '无'}（apps/docs/src/data/guides-order.ts）`)
  }
  return order.map((slug) => {
    const name = files.get(slug)!
    const lines = readFileSync(join(dir, name), 'utf8').split('\n')
    const title = lines.find((line) => line.startsWith('# '))?.slice(2).trim()
    if (!title) throw new Error(`docs/guides/${name} 没有一级标题（# 标题），无法作为指南标题`)
    const headings = lines.filter((line) => /^#{2,3} /.test(line)).map((line) => line.replace(/^#{2,3} /, '').trim())
    return { slug, title, headings, file: `docs/guides/${name}` }
  })
}
```

`apps/docs/scripts/guides-plugin.ts`：

```ts
// virtual:ddmc-guides：左侧目录与指南页需要的指南列表（slug、标题）。正文本身由 MDX 插件按需编译。
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'
import { collectGuides } from './guides-source.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
export const GUIDES_VIRTUAL_ID = 'virtual:ddmc-guides'
const RESOLVED_ID = '\0' + GUIDES_VIRTUAL_ID

export function guidesPlugin(): Plugin {
  return {
    name: 'ddmc-docs-guides',
    resolveId(id) {
      if (id === GUIDES_VIRTUAL_ID) return RESOLVED_ID
    },
    load(id) {
      if (id !== RESOLVED_ID) return
      const guides = collectGuides(REPO_ROOT).map(({ slug, title }) => ({ slug, title }))
      return `export const guides = ${JSON.stringify(guides)}\n`
    },
  }
}
```

`docs-plugins.ts`：
- 新增 `import mdx from '@mdx-js/rollup'`；
- 清单开头加 `{ enforce: 'pre', ...mdx({ include: ['**/docs/guides/*.md', '**/docs/guides/*.mdx'] }) }`：`.md` 按普通 Markdown 编译，因为插件默认 `format: 'detect'`；
- 末尾追加 `guidesPlugin()`。

`search-index-plugin.ts` 的 `buildSearchDocs` 在页面循环之后追加：

```ts
  for (const guide of collectGuides(repoRoot)) {
    docs.push({ group: 'guide', title: guide.title, subtitle: '指南', href: `/guides/${guide.slug}`, keywords: guide.headings })
  }
```

同时补上 `import { collectGuides } from './guides-source.js'`。

`virtual-modules.d.ts` 末尾追加：

```ts
declare module 'virtual:ddmc-guides' {
  export const guides: { slug: string; title: string }[]
}

declare module '*.mdx' {
  import type { ComponentType } from 'react'
  const MDXContent: ComponentType
  export default MDXContent
}
```

- [ ] **Step 6: 运行时数据与指南页**

`apps/docs/src/data/guides.ts`：

```ts
// 指南运行时数据：列表来自 virtual:ddmc-guides；正文按 slug 按需加载，由 MDX 插件编译成 React 组件。
import type { ComponentType } from 'react'
import { guides } from 'virtual:ddmc-guides'

const guideLoaders = import.meta.glob('../../../../docs/guides/*.{md,mdx}') as Record<string, () => Promise<{ default: ComponentType }>>

export const allGuides: { slug: string; title: string }[] = guides

export async function loadGuide(slug: string): Promise<ComponentType | undefined> {
  const key = Object.keys(guideLoaders).find((k) => k.endsWith(`/docs/guides/${slug}.mdx`) || k.endsWith(`/docs/guides/${slug}.md`))
  return key ? (await guideLoaders[key]!()).default : undefined
}
```

`apps/docs/src/pages/guides/GuidePage.tsx`：

```tsx
// 路由 `/guides/:slug`（方案 §7.2）：按需加载并渲染一篇指南；标题交给 .docs-prose 排版，二、三级标题进入本页目录。
import { useEffect, useState } from 'react'
import type { ComponentType } from 'react'
import { useParams } from 'react-router'
import { allGuides, loadGuide } from '../../data/guides.js'

export function GuidePage() {
  const { slug = '' } = useParams<{ slug: string }>()
  const known = allGuides.some((g) => g.slug === slug)
  const [Content, setContent] = useState<ComponentType | null | undefined>(undefined)

  useEffect(() => {
    setContent(undefined)
    if (!known) return
    let cancelled = false
    void loadGuide(slug).then((component) => {
      if (!cancelled) setContent(() => component ?? null)
    })
    return () => {
      cancelled = true
    }
  }, [slug, known])

  if (!known || Content === null) return <p className="docs-text-body docs-fg-muted">未找到指南「{slug}」。</p>
  if (Content === undefined) return <p className="docs-text-body docs-fg-muted">加载中…</p>
  return (
    <article className="docs-prose">
      <Content />
    </article>
  )
}
```

- **`App.tsx`**：
  - 加 `const GuidePage = lazy(() => import('./pages/guides/GuidePage.js').then((m) => ({ default: m.GuidePage })))`；
  - 加 `<Route path="/guides/:slug" element={<ShellRoute><GuidePage /></ShellRoute>} />`。
- **`layout/sections.ts`**：在 `SECTIONS` 末尾追加 `{ key: 'guides', label: '指南', to: '/guides/getting-started', prefix: '/guides' }`。
- **`layout/Sidebar.tsx`**：
  - 加 `import { allGuides } from '../data/guides.js'`（`data/guides.ts` 静态引入的只有指南列表；正文经 glob 按需加载，不进首屏）；
  - 在 `section.key === 'pages'` 那段之后加：

```tsx
      {section.key === 'guides' && (
        <Group title="指南">
          {allGuides.map((g) => (
            <Item key={g.slug} to={`/guides/${g.slug}`} onNavigate={onNavigate}>
              {g.title}
            </Item>
          ))}
        </Group>
      )}
```

- [ ] **Step 7: 三篇指南**

`docs/guides/getting-started.mdx`：

~~~~md
# 快速上手

这篇介绍文档站怎么看，以及组件页每一节是什么意思。

## 栏目

- **设计变量**：颜色、文字、间距等全部设计变量。每一条都能看到中文名、取值和「暂定」标记，点复制按钮能拿到 CSS 变量写法。
- **组件**：基础组件、业务组件、楼层和骨架。「全部组件」页按分组列出卡片，点进去是详情页。
- **页面**：用页面配置搭出来的完整页面。「全部页面」按卡片列出，进入后可以切换页面状态。
- **指南**：你正在看的这类说明文章。

按 ⌘K（Windows 上是 Ctrl+K）随时打开搜索，组件、设计变量、页面、指南都能搜，中文名和英文名都行。

## 组件页的六节

1. **头部**：中文名、英文名和状态。右上角「复制为 Markdown」会把这个组件的说明整理成 Markdown，方便贴给 AI。
2. **用法**：基础组件和业务组件给出引入代码；楼层和骨架给出一段真实页面配置里的写法，并注明出自哪个页面。
3. **示例**：每个示例一张卡片，上面是 375 宽的手机预览，下面是代码，长代码默认折叠。
4. **使用规则**：什么时候用、怎么用、不要怎么用。
5. **API 参考**：参数、回调、事件、变体、状态几张表。
6. **设计变量**：这个组件用到的全部设计变量和当前取值。

## 状态标记

- **稳定**：接口、视觉、示例、交互测试都经过核对，可以放心用。
- **草稿**：还有没核对完的地方，组件的使用规则里写明了原因和转为稳定的条件。
- **暂定**（设计变量）：取值还要等设计负责人最终确认。组件只引用设计变量，以后调整取值不需要改组件代码。

## 深浅色

右上角可以选浅色、深色或跟随系统，只影响文档站本身。组件预览始终是浅色，因为组件目前只有浅色。
~~~~

`docs/guides/tokens.mdx`：

~~~~md
# 设计变量怎么用

设计变量是设计系统里全部颜色、字号、间距、圆角等取值的唯一来源。组件、楼层和应用代码只引用设计变量，不写具体数值。

## 四个级别

| 级别 | 放在哪里 | 用途 | 例子 |
|---|---|---|---|
| 原始值 | `packages/tokens/src/primitive/` | 色板、字号、行高等原料，组件不直接用 | `color.green.500` |
| 语义值 | `packages/tokens/src/semantic/` | 按用途命名，组件优先用这一级 | `color.text.primary`、`space.12`、`text.standard.14` |
| 组件值 | `packages/tokens/src/component/` | 只服务某一个组件或楼层的专属数值 | `button.label-md` |
| 应用级 | `packages/tokens/src/app/` | 文档站、导出查看器自己用，不进 Figma 回写 | `docs.sidebar-width` |

## 在代码里怎么用

- **Tailwind 工具类**：颜色用 `text-primary`、`bg-card` 这类语义类，文字样式用 `type-standard-14`，间距用 `px-12`、`gap-8`。
- **TypeScript**：`import { vars } from '@ddmc-ds/tokens'`，写 `vars.color.text.primary`，得到的是 CSS 变量引用。
- **CSS**：直接写 `var(--color-text-primary)`。

## 零写死数值

组件、楼层和应用代码里不能出现颜色字面量、带单位的长度、Tailwind 任意值（如 `w-[13px]`）。`pnpm lint:tokens` 会拦下来，不加豁免。

缺的值登记为组件值：写在 `packages/tokens/src/component/` 下以组件目录名命名的 JSON 里，中文 `label` 和写明出处的 `$description` 必填，标 `provisional: true`，然后运行 `pnpm tokens:build` 并提交 `dist/`。

## 暂定与弃用

- 「暂定」表示取值还没经设计负责人最终确认。
- 已发布的变量不直接改名或删除：先标 `deprecated` 并写明替代变量，再运行 `pnpm tokens:migrate` 把引用改过去。
~~~~

`docs/guides/page-config.mdx`：

~~~~md
# 写页面配置

页面配置是一份 JSON，放在 `content/pages/页面id/page.json`。文档站的「页面」栏目和单文件导出都用它渲染页面。

## 结构

```json
{
  "id": "product-detail",
  "title": "商品详情",
  "dsVersion": "0.1.0",
  "template": { "type": "secondary", "props": { "header": "immersive" } },
  "vars": { "cartCount": 2 },
  "slots": {
    "content": [
      { "id": "summary", "type": "ProductSummary", "props": { "$mock": "product.summary" } }
    ]
  }
}
```

- `template`：骨架。`type` 是骨架名，如 `primary`（一级页）、`secondary`（二级页）；`on` 给骨架事件绑定动作，如返回、分享、购物车。
- `slots`：骨架的插槽，每个插槽是一组楼层。楼层的 `type` 是楼层名，`props` 是参数，`on` 给楼层事件绑定动作，`visible` 控制显示或隐藏。
- `vars`：页面变量。动作可以改它们，参数里可以引用它们。
- `overlays`：浮层，如半屏弹层，用 `openOverlay` 动作打开。
- `states`：命名状态。切换状态时，变量、楼层参数补丁和打开的浮层会整体替换。文档站预览可以直接切换状态。

## 四种引用

| 写法 | 含义 |
|---|---|
| `{ "$mock": "文件名.路径" }` | 取 `content/mocks/` 下对应 JSON 文件里的数据，路径按点号逐级下钻 |
| `{ "$asset": "目录/文件名" }` | 取 `content/assets/` 下的图片等资源，只能用相对路径 |
| `{ "$var": "变量名" }` | 取页面变量的当前值 |
| `{ "$event": "字段" }` | 只在动作里使用，取触发事件的载荷字段；空字符串表示整个载荷 |

## 动作

一共 8 种：`navigate`、`toast`、`openOverlay`、`closeOverlay`、`set`、`increment`、`toggle`、`setState`。

## 校验

写完运行：

```bash
pnpm check:pages
```

它会检查骨架、插槽、楼层、参数、引用、动作和状态是否都对得上。报错是中文，带错误编号和 JSON 路径。完整的错误编号表见 `packages/page/README.md` 的「错误编号」一节。
~~~~

- [ ] **Step 8: 运行测试，确认通过**

Run: `pnpm --filter @ddmc-ds/docs exec vitest run --project unit test/guides.test.ts test/search-index.test.ts && pnpm --filter @ddmc-ds/docs exec vitest run --project browser test/browser/guides.test.tsx`
Expected: PASS。
- 如果 `figma-writeback.md` 按普通 Markdown 编译仍然失败，先确认插件的 `format` 是否确实按扩展名识别。
- 不要修改那篇文档的内容去迁就编译器；它被治理记录和验收记录引用。

- [ ] **Step 9: 全量检查与提交**

Run: `pnpm --filter @ddmc-ds/docs test && pnpm --filter @ddmc-ds/docs typecheck && pnpm lint:tokens && pnpm docs:build`
Expected: PASS。

```bash
git add apps/docs/package.json pnpm-lock.yaml apps/docs/scripts apps/docs/src/data/guides-order.ts apps/docs/src/data/guides.ts apps/docs/src/pages/guides apps/docs/src/virtual-modules.d.ts apps/docs/src/App.tsx apps/docs/src/layout/sections.ts apps/docs/src/layout/Sidebar.tsx docs/guides/getting-started.mdx docs/guides/tokens.mdx docs/guides/page-config.mdx apps/docs/test/guides.test.ts apps/docs/test/search-index.test.ts apps/docs/test/browser/guides.test.tsx
git commit -m "feat(docs): 指南栏目（MDX）与三篇起步指南"
```

如果 Step 1 改了 `pnpm-workspace.yaml`，把它也加进 `git add`。

---

### Task 11: 首屏守卫、全量验证、视觉对照与验收记录

**Files:**
- Modify: `apps/docs/test/build-lazy.test.ts`：只在现有测试体末尾追加断言，预算数字不动
- Create: `docs/superpowers/reports/2026-09-29-docs-heroui-shell-acceptance.md`
- Create: `docs/superpowers/reports/2026-09-29-docs-heroui-shell-evidence/*.png`（并排对照截图）
- Modify: `README.md`（文档站一节）、`docs/superpowers/roadmap.md`（把阶段 1 留下的「右侧本页目录、搜索、深浅色、指南、页面总览」标为已完成，「覆盖率」仍归修复波）

- [ ] **Step 1: 给首屏守卫补结构断言**

在任务 4 追加的那段之后继续追加：

```ts
      // HeroUI 外壳（任务 11）：按需加载的新模块都不应该出现在首屏入口里。判断依据是这些模块的字符串内容，
      // 压缩不会改写它们（对象键、函数名会被压缩，所以不用它们）：搜索索引里设计变量的链接前缀、
      // 「写页面配置」指南正文里的一句话、页面配置引用写法 $mock（楼层用法片段与页面引擎都含有）、
      // 图标 SVG 源码的 <svg。每条都附正向对照：dist 里别处确实有它。
      const markers: [string, string][] = [
        ['/tokens/color#token-color.', '搜索索引'],
        ['一共 8 种', 'MDX 指南正文'],
        ['$mock', '楼层用法片段'],
        ['<svg', '图标 SVG'],
      ]
      const everyJs = allJsFiles.map((f) => readFileSync(join(distDir, 'assets', f), 'utf8'))
      for (const [marker, what] of markers) {
        expect(entryContent, `首屏入口不应该包含${what}`).not.toContain(marker)
        expect(everyJs.some((text) => text.includes(marker)), `产物里别处应该能找到${what}（正向对照）`).toBe(true)
      }
```

写完先运行一次 `pnpm docs:build`，再用 `grep -l -F '<标记>' apps/docs/dist/assets/*.js` 逐个确认四个标记都只出现在按需加载的 chunk 里，并把结果记进验收记录。

- [ ] **Step 2: 运行首屏守卫**

Run: `pnpm --filter @ddmc-ds/docs exec vitest run --project unit test/build-lazy.test.ts`
Expected: PASS。把输出里的首屏字节数与任务 4 记下的数字一起写进验收记录。
- 如果超出预算，按方案 §8 把缩略图映射移出首屏；
- 或者找出新引入首屏的模块改为按需加载；
- 不改预算。

- [ ] **Step 3: 交接文档 §4.3 的全量验证**

依次运行，每条都要 exit 0。把每条的摘要（测试文件数与用例数、检查的文件数、导出体积）抄进验收记录，注明提交号：

```bash
pnpm tokens:build
pnpm -r run typecheck
pnpm -r run test
pnpm lint:tokens
pnpm check:pages
pnpm manifest
pnpm export product-detail
pnpm docs:build
git status --short
```

`git status` 应该只有无关的生成物；按交接文档 §4.3 删掉测试产生的失败截图（`__screenshots__` 下名字很长的 `*-1.png`）。

- [ ] **Step 4: 并排视觉对照**

1. 在工作树里运行 `pnpm docs:dev`（后台运行），记下端口。
2. 用浏览器工具，视口设为 1440×900，分别截图，放进 `docs/superpowers/reports/2026-09-29-docs-heroui-shell-evidence/`：
   - HeroUI：`https://www.heroui.com/docs/components/button` 与 `https://www.heroui.com/docs/components`；
   - 我们：`/components/Button` 与 `/components`；
   - 浅色、深色各一组，文件名如 `button-heroui-light.png`、`button-ddmc-light.png`。
3. 截完关掉开发服务器，并把视口恢复默认。
4. 逐项对照方案 §3、§5 的版式与交互，差异写进验收记录的「已知差异」：
   - 深浅色切换用文字而不是图标；
   - 代码没有语法高亮；
   - 本页目录点击是瞬时滚动，不是平滑滚动；
   - 示例预览进入视口才加载，没有提前量；
   - 以及对照中发现的其他差异。

- [ ] **Step 5: 写验收记录 `docs/superpowers/reports/2026-09-29-docs-heroui-shell-acceptance.md`**

必须包含以下几节：
1. 范围与依据（方案、计划、分支、提交区间）。
2. 命令实测结果：Step 3 的逐条摘要与首屏字节数；数字来自当次输出，注明提交号。
3. 交付清单：栏目、页面、组件、测试文件与用例数。
4. 视觉对照（截图文件列表）与已知差异。
5. 决定汇总，格式为「决定｜理由｜代价」：
   - 设计负责人 2026-09-29 的 DS-1、DS-2、DS-3；
   - 执行中代为做出的决定：
     - 深浅色切换用文字；
     - 不做语法高亮；
     - 深色 `fg-muted` 取白 65%；
     - 新增 `docs.color.stage`；
     - 缩略图用截图基准图，glob 会把全部基准图放进 dist；
     - 外壳图标按需加载；
     - 组件页二级标题「API 参考」（方案写的是「参数」）；
     - 首页去掉左侧目录；
     - `index.html` 首绘脚本；
     - 以及执行中新增的其他决定。
6. 与修复波的合并注意事项：方案 §11 的重叠表，写明每一处实际冲突的文件与处理方式。
7. 待确认项：如有。

- [ ] **Step 6: 更新 README 与路线图，提交**

- `README.md` 的文档站一节：
  - 栏目：设计变量、组件、页面、指南；覆盖率由修复波补上；
  - ⌘K 搜索、深浅色、本页目录；
  - 按需加载的边界。
- `docs/superpowers/roadmap.md`：阶段 1 留下的文档站事项标为完成，注明分支与验收记录。

```bash
git add apps/docs/test/build-lazy.test.ts docs/superpowers/reports/2026-09-29-docs-heroui-shell-acceptance.md docs/superpowers/reports/2026-09-29-docs-heroui-shell-evidence README.md docs/superpowers/roadmap.md
git commit -m "test(docs): 首屏守卫覆盖新增的按需模块；docs: 文档站 HeroUI 版式重做验收记录"
```

- [ ] **Step 7: 交回主会话**

不合并到 main。向设计负责人报告：
- 验收结论与已知差异；
- 首屏字节数；
- 合并前还要做的事：等修复波 Task 5.5、7.1 落地后，按方案 §11 同步 main、解决冲突、重新构建设计变量、跑全部关卡。

---

## 方案勘误（与本计划同一提交）

写计划时核对代码，发现方案里有几处需要改正或补充。已直接改进方案文件：

| 方案位置 | 原写法 | 改为 | 原因 |
|---|---|---|---|
| §3.1 | 深浅色切换没说控件形式 | 三段文字切换「浅色 / 深色 / 跟随系统」 | 叮咚图标库没有太阳、月亮图标，按规则不自造 |
| §3.2 | 组件顺序沿用契约登记顺序 | 沿用现在的排序（按中文名） | 现有 `contractsByLayer` 本来就按中文名排序 |
| §4 | 用 `@theme` 生成 Tailwind 工具类 | 普通 CSS 类 `docs-*` | 写死数值检查只认 ui 主题里的工具类和项目 CSS 里的类选择器，文档站自己的 `@theme` 会被判为未知类 |
| §4 | 10 个颜色变量 | 12 个，加 `on-accent`（强调色上的文字）与 `stage`（预览舞台，深色时仍为浅色） | 迁移现有页面需要前者；深色外壳里预览区保持浅色需要后者 |
| §4 | 未提 | 新增 `docs.viewport-height`（`100dvh`） | 吸顶侧边栏要限高，源码里不能写带单位的长度 |
| §5.2 | 参数一节的二级标题「参数」 | 「API 参考」 | 避免与其下三级标题「参数」重名 |
| §8 | 导航索引里加 `thumbnail` | 导航索引加 `figma`、`pageNav`、`dsVersion`；缩略图单独成 `virtual:ddmc-thumbnails`，只给总览页 | 让外壳不再引入 `data/content.ts`；缩略图不进首屏 |
| §9 | 未提 | 外壳图标经 `ShellIcon` 按需加载 | 实测直接引入 `Icon`，首屏从 604,191 字节涨到 724,859 字节 |
| §14 | 未提 | 补充搜索弹窗、分段切换、目录分组标题、小标记、代码折叠高度、总览卡片、搜索框快捷键提示等实测值 | 计划里用到的每个数值都要有出处 |
