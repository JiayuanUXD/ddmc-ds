# 快速开始

这篇带你从零把文档站跑起来，再让 AI 帮你做出第一个高保真原型。

## 开始前

- 一台 Apple 芯片的 Mac。Windows 和 Intel Mac 也能改，但跑不了截图检查。
- Node 24 和 pnpm 11.7：装好 Node 后运行 `corepack enable`，pnpm 的版本会自动对上。
- 仓库在 GitLab 上的访问权限，以及在 GitLab 里添加好的 SSH 公钥。
- 一个能读写本地文件的 AI 工具，比如 Claude Code 或 WorkBuddy。

## 让 AI 帮你装

把下面这段话发给 AI 工具，把方括号里的内容换成你自己的：

```text
请帮我把叮咚设计系统的本地环境搭好。
仓库地址是【粘贴 GitLab 项目页「使用 SSH 克隆」的地址】。
1. 先检查 Node 是不是 24、pnpm 是不是 11.7。
   缺什么先告诉我怎么装，不要擅自装。
2. 用 git clone --filter=blob:none 克隆仓库，进入目录后：
   先运行 pnpm install，
   再运行 pnpm --filter @ddmc-ds/ui exec playwright install chromium。
3. 运行 pnpm docs:dev 启动文档站，告诉我该打开哪个地址。
4. 全程用中文，每一步说清楚做了什么。
   碰到报错先告诉我原因，不要自己改仓库里的文件。
```

## 自己动手装

1. 克隆仓库。`--filter=blob:none` 只下载当前版本用到的文件，比普通克隆小得多，请不要省掉：

   ```bash
   git clone --filter=blob:none 仓库地址
   ```

2. 进入克隆下来的目录，装依赖和截图用的浏览器：

   ```bash
   pnpm install
   ```

   ```bash
   pnpm --filter @ddmc-ds/ui exec playwright install chromium
   ```

3. 启动文档站：

   ```bash
   pnpm docs:dev
   ```

   打开 `http://localhost:5173`。用 Claude 桌面版的话，直接让 Claude「启动文档站」，右侧的浏览器面板会打开它（地址是 `http://localhost:5180`）。

4. 可选：运行 `pnpm gates` 检查环境是否完全正常，约 3 分钟，最后一行显示「✓ 门禁全部通过」就没问题。

## 做出第一个原型

高保真原型在这里就是一份页面配置：AI 用仓库里已有的楼层和设计变量拼出来，放在 `content/pages/页面id/page.json`。

1. **先看一眼现有的东西**：在文档站的「页面」栏目看现成的页面，在「组件」栏目看有哪些楼层。AI 只能用这些拼，你心里有数，需求才好提。
2. **把需求告诉 AI**。例如：

   ```text
   我想做一个「会员日专题页」的高保真原型，页面 id 用 member-day。
   请照 .claude/skills/ddmc-prototype/SKILL.md 的流程做：
   只用仓库里已有的楼层和设计变量；
   做完运行 pnpm check:pages 校验，
   通过后告诉我在文档站哪里看。
   ```

3. **校验**：AI 会运行 `pnpm check:pages`。报错是中文，带错误编号和位置，把报错原样交给 AI，它会改。
4. **预览**：在文档站「页面」栏目里打开新页面，可以切换页面状态和深浅色。如果 AI 说需要一个仓库里没有的楼层，它会停下来问你，不会自己编一个：新楼层要走单独的流程。
5. **导出分享**：运行下面的命令，得到 `dist-html/member-day.html`，一个单独的 HTML 文件，发给同事用浏览器打开就能讨论：

   ```bash
   pnpm export member-day
   ```

还有一条备选路径：`pnpm page:generate` 用大模型一条命令生成页面配置，但它只接 DeepSeek，需要先在 `.env.local` 里填密钥和模型名，没填时只会按关键词拼一个粗糙的页面。怎么填见[命令行](/start/cli)。

## 接下来

- 想知道每条命令是干什么的：[命令行](/start/cli)。
- 想知道这套系统背后的规矩：[设计原则](/start/design-principles)。
- 要把改动提交、请同事审阅：看指南里的[多人协作怎么保持代码最新](/guides/collaboration)。
