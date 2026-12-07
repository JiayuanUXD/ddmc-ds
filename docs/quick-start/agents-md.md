# AGENTS.md

`AGENTS.md` 是给所有 AI 编程助手（Codex、Cursor、WorkBuddy、Windsurf、Antigravity 等）阅读的项目操作契约，用来约束 AI **怎么改代码、跑哪些命令、遵守哪些红线**。

## 三个指令文件的分工

| 文件 | 谁来读 | 管什么 |
|---|---|---|
| `AGENTS.md` | 通用 AI 编程助手（Codex、Cursor、WorkBuddy 等） | 项目结构、操作流程、命令清单、硬性规则与提交门禁 |
| [CLAUDE.md](/start/claude-md) | Claude Code | Claude Code 的自动入口，通过 `@AGENTS.md` 复用同一份规则 |
| [DESIGN.md](/start/design-md) | 所有 AI 工具（由 `AGENTS.md` / `CLAUDE.md` 引导阅读） | 视觉语言、语义颜色、字体间距圆角、暗黑模式与交互底线 |

## 在本仓库内使用

本仓库根目录已经提供维护好的 `AGENTS.md`，在仓库中启动 AI 工具时会自动生效，不需要额外配置。里面写明了：

- **开工前流程**：同步最新 `main`、拉新分支、核对 `.gitlab/CODEOWNERS` 代码归属、阅读旁边的 `rules.md` 与 `CONVENTIONS.md`。
- **设计变量与组件红线**：禁止写死颜色与尺寸、新增组件先标 `draft`、图标统一用 `<Icon>`、按归属规则决定业务组件放楼层目录还是 `packages/biz`。
- **暗黑模式与交互要求**：组件不判断主题、区分外框描边与分割线、不许只弹 Toast 冒充操作成功。
- **治理与提交门禁**：不代设计负责人做决定、不泄露 `.env.local` 密钥、提交前运行 `pnpm gates`。

## 在外部项目里接入叮咚设计系统

如果你的外部 React 项目安装了公司内部源的 [npm 包](/start/npm)（`@ddmc-ds/sdk`），可以把下面这段模板放进该项目的 `AGENTS.md`：

```markdown
# 叮咚设计系统使用规则

- 本项目通过公司内部 npm 仓库（https://npm.ddxq.mobi/）安装 `@ddmc-ds/sdk`。
- 界面视觉、颜色、排版、间距、圆角与暗黑模式请遵循项目根目录的 `DESIGN.md`。
- 搭建或修改叮咚移动端页面时，只使用 `@ddmc-ds/sdk` 导出的楼层、组件和校验能力，不要手写或编造设计系统组件。
- 先从 `@ddmc-ds/sdk/catalog` 读取 `PAGE_TEMPLATES`、`getBasePage(id)` 与 `BLOCKS_INDEX`（优先选 `ready === true` 的楼层），图片路径从 `ASSETS_PROVENANCE` 选取，模拟数据从 `MOCKS` 读取。
- 每次生成或修改页面配置后，必须使用 `@ddmc-ds/sdk/contracts` 的 `validatePage` 校验，把所有 `level === 'error'` 的报错修复到 0 个。
- 前端预览统一引入 `@ddmc-ds/sdk/styles.css`，并使用 `@ddmc-ds/sdk/client` 的 `DeviceShell` 与 `PageView` 渲染。
```

## 相关文档

- 想知道 Claude Code 如何自动接入这份规则：看 [CLAUDE.md](/start/claude-md)。
- 想让 AI 掌握完整的颜色、字体、间距与暗黑视觉规范：看 [DESIGN.md](/start/design-md)。
- 想零仓库依赖快速出离线 HTML 原型：看 [Agent Skills](/start/agent-skills)。
- 想给网页版 AI 或外部工具喂完整文档：看 [LLM 文档](/start/llms-txt)。
