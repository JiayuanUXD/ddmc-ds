# CLAUDE.md

`CLAUDE.md` 是 **Claude Code** 打开项目时自动加载的指令入口文件。为了让不同 AI 工具读到的规则始终一致，叮咚设计系统不在 `CLAUDE.md` 里重复抄写规则，而是直接引用 `AGENTS.md`。

## 本仓库里的做法

本仓库根目录的 `CLAUDE.md` 只有一行：

```markdown
@AGENTS.md
```

Claude Code 的 `@路径` 语法会自动展开并载入根目录的 `AGENTS.md`。这样做有两个好处：

1. **单一真相**：项目规则只维护一份（`AGENTS.md`），改一次就对 Claude Code、Codex、Cursor、WorkBuddy 等工具同时生效。
2. **避免漂移**：不会出现 `CLAUDE.md` 和 `AGENTS.md` 越改越不一致的情况。

## 在外部项目里配置 `CLAUDE.md`

### 方式一：复用项目里的 `AGENTS.md` 和 `DESIGN.md`（推荐）

如果你的外部项目已经配置了 `AGENTS.md` 和 `DESIGN.md`，在项目根目录新建 `CLAUDE.md` 写入两行即可：

```markdown
@AGENTS.md
@DESIGN.md
```

### 方式二：只用 Claude Code 时的独立模板

如果外部项目只使用 Claude Code、不想单独维护 `AGENTS.md`，可以直接把下面的内容放进项目根目录的 `CLAUDE.md`：

```markdown
# CLAUDE.md

本项目使用公司内部 npm 仓库（https://npm.ddxq.mobi/）的 `@ddmc-ds/sdk` 渲染与校验叮咚移动端页面。

## 必须遵守

1. 视觉与暗黑模式规范以 `@DESIGN.md` 为准，禁止写死颜色与尺寸。
2. 搭建或修改页面前，先从 `@ddmc-ds/sdk/catalog` 查询 `PAGE_TEMPLATES`、`BLOCKS_INDEX`（优先选 `ready === true` 的楼层）、`MOCKS` 与 `ASSETS_PROVENANCE`。
3. 每次改完页面配置后，必须用 `@ddmc-ds/sdk/contracts` 的 `validatePage` 校验，确认没有 `level === 'error'` 的问题。
4. 预览统一引入 `@ddmc-ds/sdk/styles.css`，通过 `@ddmc-ds/sdk/client` 的 `DeviceShell` 与 `PageView` 渲染。
5. 未经确认不要提交代码，也不要打印 `.env.local` 中的密钥。
```

## 和其它 AI 能力怎么配合

- **操作流程与红线**：统一维护在 [AGENTS.md](/start/agents-md)。
- **视觉语言与语义变量**：统一维护在 [DESIGN.md](/start/design-md)。
- **零仓库依赖出单文件 HTML 原型**：安装 `ddapp` 技能包，Claude Code 会按需求自动识别触发，见 [Agent Skills](/start/agent-skills)。
- **给无法读本地文件的对话补充背景**：提供文档站自动生成的 [LLM 文档](/start/llms-txt)。
