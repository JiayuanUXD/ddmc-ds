# T15 证据说明

DeepSeek 真实生成 3 条非关键词描述（计划 T15）。第一轮（提交 `099965d`）6 次运行全部失败（模型编造图片资源名）；T15 修复（提交 `064fadc`：提示词加「可用图片」清单、E_ASSET_MISSING 回传附候选）后重跑，**3 条全部成功，均 1 轮**，`check:pages` 覆盖 10 页（含 3 个生成页）exit=0。结构是否符合描述见 `review.md`（1 条符合、2 条部分符合，另记 toast-only 绑定问题）。

- 模型选择（沿用 T15）：`GET https://api.deepseek.com/models` 返回 `deepseek-flash`、`deepseek-v4-pro`（`models.txt`），没有 `deepseek-chat`；选 `deepseek-flash`（名字不带 pro、没有推理模型标识的通用对话模型，是推断）。经命令前缀 `DEEPSEEK_MODEL=deepseek-flash` 传入，未改 `.env.local`。本轮 3 条都成功，没有换 `deepseek-v4-pro`。
- 第 3 次运行（接手整修 B，提交 `bd4b7bb`：校验报 `E_TOAST_ONLY`、提示词写明 P9 事件绑定规则）：3 条仍全部成功、均 1 轮，三页没有只弹 toast 的绑定；`check:pages` 覆盖 10 页 exit=0。文件：`precheck-run3.txt`、`gen-1-run3.log`…`gen-3-run3.log`、`check-pages-run3.log`；`ai-demo-1..3.page.json` 已换成这次的结果；核对见 `review.md` 末尾「P9 之后」一节。
- 第 2 次运行（T15 修复后，提交 `064fadc`）：
  - `precheck.txt`：配置检查（只有「有/没有」）。
  - `gen-1.log`、`gen-2.log`、`gen-3.log`：三条生成的完整命令输出（含 `exit=`）。
  - `check-pages.log`：先列出 scratchpad 副本 `pages/` 的 10 个目录，再是 `pnpm check:pages --root <副本>` 的输出与 `exit=`。
  - `ai-demo-1.page.json`…`ai-demo-3.page.json`：生成的页面配置（从副本复制；没有进仓库 `content/`）。
  - `review.md`：逐条人工核对。
- 第一轮（`099965d`，改名保留）：`precheck-run1.txt`、`gen-N-run1.log`、`gen-N-retry-run1.log`、`check-pages-run1.log`（只覆盖原有 7 页）、`review-run1.md`。
- 修复的 RED/GREEN 日志在同级目录 `../t15fix/`。
- 密钥扫描（`sk-`、`figd_`）对本目录为空。
