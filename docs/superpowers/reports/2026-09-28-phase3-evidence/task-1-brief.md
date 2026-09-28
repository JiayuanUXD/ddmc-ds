### Task 1: 契约 v2——类型、`defineContract`、全部现有契约迁移

**Files:**
- Modify: `packages/ui/src/contract/{define-contract,index}.ts`
- Modify: 全部现有契约 `packages/{ui,biz,blocks}/src/**/*.contract.ts`（及 blocks 的 `define.ts` 里骨架/楼层契约类型）
- Modify: 目录测试、结构测试、各包 `contracts.test.ts`
- Test: `packages/ui/test/contract.test.ts` 等

**Requirements:**
1. 按共享接口 B2 实现：`events`/`callbacks` 的载荷 schema、`states` 对象、`source`、嵌套参数中文名递归检查（缺 label 抛中文错误，指出路径）、变体 props 严格校验（阶段 1 已有）改为只校验 `props`。
2. 迁移：每个契约把回调移到 `callbacks`，删掉 `className`/`style`，`states` 改为带中文名的对象，补 `source`；楼层契约的 `events` 补 `payload`（按各楼层 `rules.md` 里写的载荷，如 CouponList `claim` → `{ couponId: string }`）。
3. `status` 按阶段方案 §3 的规则如实标注（本阶段先把现有组件全部标 `draft`，Task 14 再逐个核对后改 `stable`）。
4. 目录测试：状态的示例覆盖检查改为按 `states[].name`；回调组件的示例要传回调（阶段 1 已有约定）。
5. 所有测试、类型检查、全部示例截图保持通过（契约改动不影响视觉）。

- [ ] 写失败测试 → 实现与迁移 → 各包测试与类型检查 → 提交 `feat(ui): 契约 v2——事件与回调带载荷、状态带中文名、声明源码目录，全部现有契约迁移`

