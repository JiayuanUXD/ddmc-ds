# T15 修复证据说明

T15 首次执行（`099965d`）三条真实生成全部失败（模型编造图片资源名）。修复提交 `064fadc`：系统提示词加「可用图片」一节（构建上下文时从 `content/assets/PROVENANCE.json` 读取），E_ASSET_MISSING 回传附最多 10 个候选。重跑结果在 `../t15-llm/`。

- `red-1-no-module.log`：先写的测试 `packages/page/test/ai-assets.test.ts`，实现模块不存在时整文件加载失败。
- `red-2-stub.log`：放入只导出名字的空桩后，9 条失败、3 条通过（候选上限常量、源码不写死路径、空清单时「给满候选」0=0 这三条在空桩下也成立）。
- `green-ai-assets.log`：实现后 12/12 通过；`green-page-all.log`：`@ddmc-ds/page` 全部 29 个测试文件 435 条通过。
- `gates/`：P2 干净检出（`d0d12c0`，见 `gates/commit.txt`）上按 P1 跑的 g0–g12 原始日志（`scripts/p1-gates.sh`）与汇总 `gates/summary.md`（`scripts/p1-summary.mjs`）：g0–g9 exit 0；g3 212 个测试文件 6962 条全部通过（相对 T14 修复轮 1 的 211/6948：page +12 条与 1 个文件，structure +2 条）；g10 阶段 4、5 没有待确认项，阶段 0–3 是原有待确认项，没有「内容已经漂移」「尚未写入阶段」；g11 99.5%（1810/1819）；g12、g12b 为空。
- 密钥扫描（`sk-`、`figd_`）对本目录为空。
