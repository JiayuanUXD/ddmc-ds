# T15 证据说明

DeepSeek 真实生成 3 条非关键词描述（计划 T15）。结果：6 次运行（每条 2 次）全部失败，原因是模型编造不存在的图片资源名，提示词没有给资源清单；详见 `review.md`。

- 模型选择：`GET https://api.deepseek.com/models` 返回 `deepseek-flash`、`deepseek-v4-pro`（`models.txt`），没有 `deepseek-chat`。选 `deepseek-flash`：两者里名字不带 pro、没有推理模型标识的通用对话模型；该选择无法从列表确认其是否为推理模型，仅为合理推断。经命令前缀 `DEEPSEEK_MODEL=deepseek-flash` 传入，未改 `.env.local`。
- `precheck.txt`：配置检查（只有「有/没有」）。
- `gen-1.log`、`gen-2.log`、`gen-3.log`：首次运行；`gen-N-retry.log`：各重跑 1 次。
- `check-pages.log`：对 scratchpad 副本（仅原有 7 页，生成均未写盘）的检查，exit=0，不代表生成结果通过。
- 没有 `ai-demo-N.page.json`：生成失败，未写盘。
- 密钥扫描（`sk-`、`figd_`）对本目录为空。
