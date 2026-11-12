---
name: ddmc-prototype
description: 用叮咚设计系统做高保真页面原型：新建或修改页面配置（content/pages/<id>/page.json），只用仓库里已有的楼层和设计变量，校验、预览并导出成单个 HTML 分享。用户说「做一个……页面」「搭原型」「出一版高保真」「改一下某个页面」时使用。
---

# 做高保真页面原型

高保真原型在这个仓库里就是一份页面配置（`content/pages/<页面id>/page.json`）：用现成的骨架和楼层拼出来，文档站「页面」栏目能直接预览，`pnpm export <页面id>` 能导出成单个 HTML 发给别人讨论。

用户多半是设计师：用中文，少用工程术语，说清楚改了什么、在文档站哪一页看、有哪些地方是你的假设。规则本身写在 `AGENTS.md` 和各组件的 `rules.md` 里，这里只讲流程，不重抄；规则有出入，以原文件为准。

## 步骤

1. **开工前**：按 `AGENTS.md`「开工前」做：看会话开头的「仓库同步」，`git status` 看清工作区；不在 `main` 上直接改，从最新的 `main` 拉分支（命名见 `AGENTS.md`「开工前」）；查 `.gitlab/CODEOWNERS`，页面目录不归当前用户就先告诉用户。
2. **弄清需求**：页面 id（沿用现有页面的写法，小写字母加短横线）、标题、要有哪些区块、有没有多个状态。拿不准就问用户，不猜。
3. **看有什么**：
   - 运行 `pnpm manifest`，读 `dist-manifest/blocks.json`：每个楼层的参数和使用规则摘要；
   - 读想用的楼层目录里的 `rules.md`，重点是「什么时候用」「常见误用」；
   - `content/pages/` 下的现有页面是最好的写法范例；
   - 格式见 `docs/guides/page-config.mdx`，格式定义在 `packages/page/schema/page.schema.json`。
4. **写页面配置**，放在 `content/pages/<页面id>/page.json`：
   - 头部照现有页面写：`$schema`、`id`（与目录名一致）、`title`、`dsVersion`（取 `packages/ui/package.json` 的版本号）。出处 `source` 只写核对过的 Figma 节点；原型没有设计稿出处就不写，不编造（`AGENTS.md`「出处」）；
   - 只用清单里存在的骨架和楼层，不编造。需要仓库里没有的楼层时**停下来告诉用户**，按 `AGENTS.md`「组件与楼层」走新楼层的流程，不自己造；
   - 数据用 `$mock` 引用 `content/mocks/` 下的模拟数据；图片用 `$asset`，只从 `content/assets/PROVENANCE.json` 登记过的里选，要新图时按 `AGENTS.md`「图片素材」处理；
   - 每个事件绑定真实的动作（跳转、打开浮层、改变量、切状态）；只弹提示的绑定会被校验器拦下，没有去向的事件就不绑定；跳转的目标只能是 `content/pages/` 下真实存在的页面；
   - 页面配置里不写颜色和带单位的数值，也不改 `packages/tokens/`（设计变量的新增和改值要设计负责人批准）。
5. **校验**：运行 `pnpm check:pages`。报错是中文，带错误编号和 JSON 路径，逐条改到通过；编号的含义见 `packages/page/README.md`「错误编号」。
6. **预览**：运行 `pnpm docs:dev` 打开文档站，在「页面」栏目看新页面，切换状态和深浅色逐个看。用 Claude 桌面版时让它启动文档站即可。
7. **导出**：需要发给别人时运行 `pnpm export <页面id>`，得到 `dist-html/<页面id>.html`，浏览器直接打开。
8. **收尾**：告诉用户在文档站哪里看、导出文件在哪、哪些是你的假设。用户没说要提交，就不提交、不推送；要提交时按 `AGENTS.md`「Git」与「提合并请求前」做。

## 护栏

- 不编造楼层、组件、设计变量、图片和出处。
- 不替设计负责人做决定：需要新楼层、新变量、例外时，写清问题和选项交给用户。
- 新建的楼层、组件一律是草稿（`AGENTS.md`「组件与楼层」）。
- 不打印、不提交 `.env.local`。
