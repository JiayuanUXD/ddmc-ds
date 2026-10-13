# 深色预览画布与舞台同色（设计负责人 2026-10-13）

要求：文档站深色模式下，组件预览的设备框画布（`docs.color.preview-canvas`，原来深色取页面底 `#0C0C0C`）在舞台（`docs.color.preview-stage`，`#1A1A1A`）上显出一块黑色圆角底，去掉。
这取代组件暗黑模式 D5 评审「深色画布改成页面底」的裁定。实现提交 `ee7e3616`（分支 `docs/dark-canvas-transparent`，基于 main `6ed16005`）。

## 改了什么

- `packages/tokens/src/app/docs.dark.json`：`preview-canvas` 改为引用 `{docs.color.preview-stage}`（深色 `#1A1A1A`），浅色不动（浅色下画布本来就与舞台同为白色）。
  只引用文档站自己的变量，不再引用组件的页面底，所以不再跟着组件暗色变；tokens 的守卫 `test/dark-mode.test.ts` 恢复成 D5 之前的样子（文档站深色块逐字节相同，没有例外）。
- 预览文档里组件示例的外层没有另外画页面底：`html`、`body`、设备容器 `[data-ddmc-device]`、示例的外层都是透明（`preview-theme.test.tsx` 新增断言），所以 iframe 左上角的真实像素就是舞台色。
  页面预览是整页，骨架自己画页面底 `#0C0C0C`，那是页面本身，保留（断言照旧）。

## 前后对比

`before-after-dark-button-usage.png`：按钮组件页「用法」预览，深色外壳。分开的两张是 `before-dark-button-usage.png`、`after-dark-button-usage.png`。

「前」不是旧提交的构建，而是同一份构建里只把 `--docs-color-preview-canvas` 在 `<html>` 上覆盖回旧值 `#0C0C0C` 后截的（旧 token 的取值就是它；脚本 `scripts/shot.mjs`，Playwright，1280×960，2 倍像素）。
脚本里的计算样式读数：后 舞台 rgb(26, 26, 26)、设备框 rgb(26, 26, 26)；前（覆盖后）设备框 rgb(12, 12, 12)。

## 测试

先 RED（`red/docs-6-files-red.txt`：6 个文件跑出 10 条失败，另有 tokens 的 `dark-mode.test.ts` 1 条失败，失败原因都是深色画布仍是 `#0C0C0C`），再改实现：

- `pnpm tokens:build`（dist 提交）、`pnpm -r run typecheck`、`pnpm lint:tokens`（543 个文件，没有写死的数值）：exit 0。
- `pnpm --filter @ddmc-ds/docs test`：58 个测试文件、1316 条用例全过（一次通过，没有重跑）。
- `pnpm docs:build`：exit 0（首屏预算在 docs 测试的 `build-lazy.test.ts` 里，通过）。
- 顺带：tokens 10 个文件 389 条、`tools/*` 与 `apps/export` 的测试全过；治理阶段 0–6 没有漂移；失败截图已删。
