### Task 2: 契约 v2 的消费方——校验器、清单、文档站、JSON Schema

**Files:** `packages/page/src/{validate,schema}.ts`、`packages/page/scripts/{manifest,gen-schema}.ts`、`packages/page/schema/page.schema.json`、`apps/docs/src/pages/components/*`、`apps/docs/src/data/*`
**Requirements:**
1. 校验器：动作里 `$event` 引用的字段必须在该楼层事件的 `payload` 里声明，否则报 `E_EVENT_FIELD`（中文说明 + 可用字段提示）；更新 README 错误编号表。
2. 清单（`components.json`、`blocks.json`）写入回调、事件载荷（JSON Schema）、状态中文名、`source`。
3. 文档站组件页的参数表拆成「参数」「回调」「事件」三块，状态显示中文名。
4. 重新生成 `page.schema.json`（新鲜度测试通过）。
- [ ] 写失败测试 → 实现 → 测试与类型检查 → `pnpm check:pages && pnpm manifest && pnpm docs:build` → 提交

