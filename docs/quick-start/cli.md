# 命令行

这个仓库没有独立的命令行工具包，日常用的是 `pnpm` 命令，都在仓库根目录运行。这篇列设计师最常用的，其余命令见仓库根的 `README.md`。

## 看和跑

| 命令 | 做什么 |
|---|---|
| `pnpm install` | 安装依赖。第一次克隆之后、依赖变了之后运行 |
| `pnpm docs:dev` | 启动本地文档站，默认地址 `http://localhost:5173` |
| `pnpm docs:build` | 构建文档站的静态产物 |

## 做页面

| 命令 | 做什么 |
|---|---|
| `pnpm manifest` | 生成组件、楼层、页面的清单（放在 `dist-manifest/`）。AI 读它来了解有哪些楼层可用 |
| `pnpm check:pages` | 校验 `content/pages/` 下的全部页面配置，报错是中文，带错误编号和位置 |
| `pnpm export 页面id` | 把页面导出成单个 HTML 文件，放在 `dist-html/`；不带页面 id 就导出全部 |
| `pnpm page:generate "需求"` | 用大模型生成页面配置，需要先配 DeepSeek 密钥，见下面的「密钥」 |
| `pnpm images:optimize 文件或目录` | 把超标的图片压到合规，并改好引用 |

`pnpm page:generate` 默认只打印结果；加 `--output 页面id --write` 才会写进 `content/pages/页面id/page.json`，目标页面已存在时需要再加 `--force` 才允许覆盖。

## 提交前

| 命令 | 做什么 |
|---|---|
| `pnpm gates` | 门禁全套，约 3 分钟。提合并请求前必须本地跑通，最后一行是「✓ 门禁全部通过」 |
| `pnpm lint:tokens` | 检查代码里有没有写死的颜色、长度 |
| `pnpm test` | 运行全部测试 |
| `pnpm typecheck` | 类型检查 |

## Figma 与设计变量

| 命令 | 做什么 |
|---|---|
| `pnpm tokens:build` | 改了设计变量源文件后，重新生成产物 |
| `pnpm tokens:coverage` | 看设计变量覆盖了 Figma 普查取值的多少 |
| `pnpm tokens:compare-figma 文件` | 核对设计变量和 Figma 导出的变量是否一致 |
| `pnpm tokens:migrate` | 把已弃用变量的用法改成替代变量 |
| `pnpm census proxy` | 普查 Figma 里用到的取值（`run`、`pages` 两个子命令需要 Figma 令牌） |
| `pnpm governance list --phase 阶段` | 看待设计负责人确认的事项 |

## 密钥

需要从 Figma 取数，或者用 `pnpm page:generate` 让大模型生成页面时，才需要密钥。复制仓库根的 `.env.example` 为 `.env.local`，再填：

| 变量 | 用在哪 |
|---|---|
| `FIGMA_TOKEN` | 从 Figma 取数（需要 Dev 或 Full 席位账号生成） |
| `DEEPSEEK_API_KEY` | `pnpm page:generate` 的大模型密钥 |
| `DEEPSEEK_MODEL` | 有密钥时必填，模型名 |
| `DEEPSEEK_BASE_URL` | 可选，不填用官方地址 |

`.env.local` 不会被提交。不要把它的内容打印出来，也不要贴进聊天、需求卡或合并请求。
