# MCP Server

> **目前没有。** 叮咚设计系统还没有提供 MCP 服务。

想让 AI 知道设计系统里有什么、怎么用，现在靠下面这些办法。在仓库里工作的 AI 工具都能直接读到，不需要另外的服务：

| 想查什么 | 现在怎么查 |
|---|---|
| 这个仓库的规矩：能做什么、不能做什么 | AI 读仓库根的 `AGENTS.md`（Claude Code 通过 `CLAUDE.md` 自动读到，其它工具也认这个文件） |
| 有哪些楼层、什么时候用 | 运行 `pnpm manifest`，让 AI 读生成的清单，里面有每个楼层的参数和使用规则摘要；或者读各楼层目录里的 `rules.md` |
| 某个组件怎么用、有哪些参数 | 组件页右上角点「复制为 Markdown」，贴给 AI；或者让 AI 读组件目录里的契约文件 |
| 设计变量有哪些、取值是什么 | 文档站「设计变量」栏目；或者让 AI 读 `packages/tokens/dist/` 下生成的清单 |
| 页面配置怎么写 | 指南「写页面配置」；格式定义在 `packages/page/schema/page.schema.json` |
| 写出来的页面对不对 | 运行 `pnpm check:pages`，报错是中文，带错误编号和位置 |

不在仓库里工作的 AI（比如网页版聊天工具）读不到这些文件。给它们用的是 [LLM 文档](/start/llms-txt)。

如果你想让 AI 照固定的流程做原型，看 [Agent Skills](/start/agent-skills)。
