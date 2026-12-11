# ddmc-ds · 叮咚设计系统

叮咚移动端的设计系统：设计变量 → 组件 → 楼层 → 页面。**代码是唯一标准**，Figma 变量从这里回写。

## 从哪里开始

| 你想 | 看这里 |
|---|---|
| 第一次参与：分工、流程、准备环境 | [CONTRIBUTING.md](CONTRIBUTING.md) |
| 让 AI 改仓库 | [AGENTS.md](AGENTS.md)（AI 遵守的规则；Claude Code 通过 `CLAUDE.md` 自动读到） |
| 看组件、设计变量、页面 | 本地文档站：`pnpm docs:dev`，先读「指南」栏目的快速上手 |
| 命名规范 | [docs/conventions/naming.md](docs/conventions/naming.md) |
| 暗黑模式怎么用 | [docs/guides/dark-mode.md](docs/guides/dark-mode.md) |
| 把设计变量回写到 Figma | [docs/guides/figma-writeback.md](docs/guides/figma-writeback.md) |
| 以前的方案、计划、验收记录 | [docs/superpowers/README.md](docs/superpowers/README.md)（不在仓库里，写了去哪找） |

## 现在有什么

截至 2026-10-15：

- **设计变量 984 个**：原始值 180、语义值 219、组件值 478、文档站 107。
- **组件 95 个**：基础组件 35、业务组件 14、楼层 43、骨架 3。其中 21 个是稳定版，其余是草稿；每个草稿的使用规则里写了转稳定还差什么。完整清单看文档站「组件」总览。
- **页面 7 个**：首页 `home`、分类 `category`、购物车 `cart`、我的 `profile`、商品详情 `product-detail`、结算 `checkout`、订单详情 `order-detail`。
- **全部支持浅色、深色**，页面可以导出成单文件 HTML（每页不超过 2.2 MB）。
- **待设计负责人确认的事**：阶段 4–5 的验收、暗黑模式里推不出的夜间取值等，用 `pnpm governance list --phase <阶段>` 查看。

## 目录

```text
packages/
  tokens/    设计变量（src 是源文件，dist 是生成的）
  ui/        基础组件
  biz/       业务组件
  blocks/    楼层与骨架
  page/      页面配置的校验、渲染与 AI 生成
content/
  pages/     22 个页面配置
  assets/    页面素材图片
  mocks/     模拟数据
apps/
  docs/      文档站
  export/    单文件 HTML 导出
docs/        指南与命名规范
governance/  普查、待确认项与决定
tools/       门禁、普查、治理、结构检查
```

各包、文档站的细节写在它们自己的 `README.md` 里。

## 常用命令

```bash
pnpm install                       # 安装依赖
pnpm docs:dev                      # 本地文档站
pnpm gates                         # 门禁全套（约 3 分钟），提合并请求前必须跑通
pnpm images:optimize <文件或目录>   # 把超标的图片压到合规，并改好引用
pnpm export <页面 id>               # 导出单文件 HTML 页面，不带 id 导出全部
```

其它命令：

| 命令 | 做什么 |
|---|---|
| `pnpm test`、`pnpm typecheck` | 全部测试、类型检查 |
| `pnpm lint:tokens` | 检查代码里写死的颜色、长度 |
| `pnpm check:pages` | 校验页面配置（错误编号见 `packages/page/README.md`） |
| `pnpm tokens:build` | 改了设计变量源文件后重新生成 |
| `pnpm tokens:coverage` | 设计变量覆盖了 Figma 普查取值的多少 |
| `pnpm tokens:migrate` | 把已弃用变量的用法改成替代变量 |
| `pnpm tokens:compare-figma <文件…>` | 核对设计变量与 Figma 导出的变量是否一致 |
| `pnpm census proxy` / `run` / `pages` | 普查 Figma 里用到的取值（`run`、`pages` 要 Figma 令牌，`proxy` 不要） |
| `pnpm governance list` / `check --phase <阶段>` | 待设计负责人确认的事项（`check` 有待确认项时以非 0 退出，末尾的 `ERR_PNPM_…` 是 pnpm 自己的输出，不是报错） |
| `pnpm page:generate <意图>` | 用 AI 生成页面配置 |
| `pnpm eval:pages` | 页面生成评测：自检（离线，21 条参考页面应全部通过）；加 `--generate` 让生成管道真跑一遍打分，说明见 `packages/page/README.md` |
| `pnpm manifest` | 生成文档站用的组件、页面清单 |
| `pnpm docs:build`、`pnpm docs:thumbnails` | 构建文档站、重新生成组件缩略图（只能在 macOS 上） |

要用 Figma 令牌或 AI 生成页面时，复制 `.env.example` 为 `.env.local` 再填，说明见 [CONTRIBUTING.md](CONTRIBUTING.md) 第 8 节。
