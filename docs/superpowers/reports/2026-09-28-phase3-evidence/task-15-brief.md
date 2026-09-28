### Task 15: 候选组件代为决定、阶段 3 待确认项、验收

1. 候选组件：代理普查没有产生候选组件（`structures.json` 的 `candidates` 为空）——在 `governance/evidence/phase-3-candidates.md` 记录原因与替代做法（按 53 屏使用频次排序，见阶段方案 §2、§6），并作为 `SEEDS[3]` 的一条待确认项。重新提请确认的 5 条 `scale.*`（`governance/pending/phase-2.json`）依据最终普查与覆盖率数据用 `pnpm governance resolve … --by 主会话（代为决定）` 重新决定，note 写依据。
2. `SEEDS[3]`：契约 v2 迁移确认、antd 封装组件名单与退出条件、组件 `status` 标注规则、未做的 antd 封装（日期选择、级联选择、选择器、下拉刷新、索引栏）留到页面需要时。
3. 验收记录 `docs/superpowers/reports/<日期>-phase3-acceptance.md`：各命令输出摘录（`pnpm test && pnpm typecheck`、`pnpm lint:tokens`、`pnpm check:pages`、`pnpm manifest`、`pnpm export product-detail`、`pnpm docs:build`、`pnpm governance check --phase 3`）、组件清单与状态、截图基准数量、决定汇总（主会话提供）。
4. `README.md` 与 `docs/superpowers/roadmap.md` 更新。
- [ ] 实现 → 运行验收 → 提交

---

## 规格对照

| 阶段方案 | 任务 |
|---|---|
| §2 组件清单 | Task 5–13 |
| §3 契约 v2 | Task 1–2 |
| §4 工具改进 | Task 3–4 |
| §5 现有组件改造 | Task 5（角标）、Task 8（Tag）、Task 14 |
| §6 候选组件 | Task 15 |
| §1 验收 | Task 15 |
