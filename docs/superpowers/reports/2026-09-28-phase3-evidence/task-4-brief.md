### Task 4: 工具——覆盖率归属、计划组件元数据、去重、文档站图标包

**Files:** `tools/figma/src/{coverage,color,compare-figma}.ts`、`tools/figma/src/proxy/design-context.ts`、`census/proxy/config.json`、`packages/tokens/scripts/build.ts`、`packages/tokens/src/component/*.json`、`packages/tokens/src/manifest.ts`、`apps/docs/src/**`
**Requirements:**
1. 覆盖率：组件值在间距、圆角、透明度、渐变类别也按 `componentMap` 归属；补全 `componentMap`；重算覆盖率后撤销两条例外 `exception.component-scoped-values-outside-category-matching`、`exception.insufficient-attribution-evidence`（用 `pnpm governance resolve … --status rejected --by 主会话（代为决定） --note …`），报告前后变化。
2. 预先登记的组件值加结构化元数据 `$extensions["com.ddmc"].plannedComponent = { name, phase }`（清单透出 `plannedComponent`），文档站「组件值」页改读这个字段。
3. 颜色解析合并为一处（`tools/figma/src/color.ts`），`coverage.ts`、`compare-figma.ts`、`design-context.ts` 复用；文档站的覆盖率类型与普查目录选择改为复用 `tools/figma` 导出的纯函数模块（浏览器可用，不含 `node:*`）。
4. 文档站：Icon 组件页按需加载全部图标，其他页面只打包用到的图标；报告首屏与共享包体积前后变化。
- [ ] 写失败测试 → 实现 → 测试 → `pnpm tokens:coverage`、`pnpm docs:build` → 提交

