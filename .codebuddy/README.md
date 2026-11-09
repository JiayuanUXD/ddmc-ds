# 会话启动钩子

`settings.json` 里的 `SessionStart` 钩子会在**每个新建的 WorkBuddy 任务开始时执行一次**（同一任务里连续追问不重复跑）：

```bash
python3 $CODEBUDDY_PROJECT_DIR/.codebuddy/hooks/session-sync.py
```

它做两件事：

1. `git fetch --prune origin` —— 只更新远端引用，不动工作区。
2. 只在**工作区干净、不会造成分叉、可以快进**时，把当前分支推进到最新。

以下情况一律只报告、不改动：工作区有未提交改动或有未跟踪文件、本地 `main` 有远端没有的提交、detached HEAD、快进失败、连不上远端。功能分支只快进自己的远端分支，不自动合并 `main`（避免冲突和改写历史）。

检查结果通过 `additionalContext` 注入会话开头，形如：

```
[会话启动 · 仓库同步] 已快进 2 个提交到 a1b2c3d4
分支：main    工作区：干净
远端 main：a1b2c3d4（本次有更新）
```

## 手动跑一次

```bash
echo '{"cwd":"'"$PWD"'"}' | python3 .codebuddy/hooks/session-sync.py
```

脚本只依赖 `python3` 和 `git`，不依赖 Node 或 `pnpm`，因此在装依赖之前也能用。任何异常都以退出码 0 结束，不会阻断会话。

## 临时跳过 / 关闭

- 想让某个项目不启用：删掉该项目 `.codebuddy/settings.json` 里的 `SessionStart` 一段（只删这一段，别删整个文件）。
- 想给所有项目关掉：把用户级配置 `~/.codebuddy/settings.json` 里同名的一段删掉，或在 WorkBuddy 的钩子面板里停用。
- 配置文件改动**要新建任务（新会话）才生效**，当前会话不会重新加载。

## 说明

- 项目级 `.codebuddy/settings.json` 优先级高于用户级 `~/.codebuddy/settings.json`；本目录随仓库入库，克隆下来就能用。
- 这套检查是「开工时顺手看一眼」，不能替代合并请求前的 `pnpm gates`，也不替代 `.githooks/pre-push` 的落后提示。完整协作流程见文档站「多人协作怎么保持代码最新」。
