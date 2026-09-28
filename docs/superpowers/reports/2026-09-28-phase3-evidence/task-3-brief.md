### Task 3: 工具——未知工具类检查、清单按 `source` 扫描

**Files:** `tools/token-lint/src/*`、`packages/page/scripts/{manifest,component-scan}.ts`、`apps/export/scripts/icon-subset.ts`
**Requirements:**
1. `TL_UNKNOWN`：用 Tailwind 的编译接口（主题入口 `@ddmc-ds/ui/styles.css`）判断类名字符串里的每个类会不会生成样式，不会的报错（中文，指出类名与位置）；覆盖 `className` 字面量、`clsx`/数组拼接里的字符串字面量；变体前缀（`hover:` 等）与 `!` 正确处理。现有代码必须零报错（若发现真实的写错类名，修掉并在报告里列出）。
2. 清单与图标子集的组件目录索引改用契约 `source`；`knownComponentNames` 只保留一处推导，删掉三处正则目录索引。
- [ ] 写失败测试 → 实现 → 测试 → `pnpm lint:tokens` → 提交

