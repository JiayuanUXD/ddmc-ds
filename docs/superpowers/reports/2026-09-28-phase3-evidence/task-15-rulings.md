# Task 15 — controller rulings (binding additions to task-15-brief.md)

1. **Decision summary.** Use `phase3-decisions.md` (this folder) verbatim as the acceptance record's 「决定汇总」 section. It covers the spec-level decisions, P3-R1…P3-R23, and the parked items. Extra detail may come from `progress.md`, but don't drop or rephrase any decision's 理由/代价.
2. **Component status.** Build the component list from Task 14's status table (`task-14-report.md`), then apply the controller correction in commit 677649d: Swiper, ImageViewer and InfiniteScroll are back to **draft**, which makes **21 stable / 14 draft**. Re-derive the counts from the contracts themselves (`status` field in `packages/ui/src/**/*.contract.ts`). Don't trust numbers written in the reports. List every ui component with its status and one-line evidence or reason. Keep biz and blocks as draft (phase 4).
3. **Governance** (`tools/governance`; never hand-edit the JSON; use the CLI).
   - Re-decide the 5 re-raised `scale.*` items in `governance/pending/phase-2.json` with `pnpm governance resolve <id> --status accepted|rejected|modified --by 主会话（代为决定） --note "<中文依据>"`. Base each note on the final data: `governance/census/2026-09-26-proxy-5/coverage.md` (overall 99.7%, recomputed in Task 4) plus the category numbers. Check `pnpm governance --help` / the CLI source for the `--phase` flag.
   - `tokens.provisional` (phase 1) has drifted: the digest differs because tokens were added. The tool says to re-run `pnpm governance seed --phase 1`. Do that, then leave the refreshed item pending for the design owner; it isn't ours to decide.
   - Write `governance/evidence/phase-3-candidates.md` per the brief and add the SEEDS[3] items (brief item 2). Also add a SEEDS[3] item listing the **derived icon families not from the Figma icon library**: `Minuses`, `Checks`, `TriangleUp`, `TriangleDown`, `Emoji`, `Shift`, `Shift filled`, `Backspace` (verify the exact list with `git log` over the phase and `packages/ui/src/icon/svg/`). They need Figma write-back or confirmation.
   - Add one more SEEDS[3] item listing the visual normalizations the owner may want to overturn: P3-R8 (NavBar badge), P3-R13 (PromoBar chips), P3-R14 (ΔE merges).
   - Then run `pnpm governance check --phase 3` and include its output.
4. **Small bug.** `pnpm governance check` prints a stray `undefined` line before exiting 1, for example `check --phase 1`. Find the cause in `tools/governance/src/cli.ts`, fix it test-first, and keep the non-zero exit when items are pending if that's the documented intent (check the README/help).
5. **Acceptance record.** `docs/superpowers/reports/2026-09-28-phase3-acceptance.md`, in Chinese, following the structure of `docs/superpowers/reports/2026-09-26-phase2-acceptance.md`. Include:
   - excerpts of the command output (brief item 3);
   - the component list with statuses;
   - the count of screenshot baselines, derived from files under `**/__screenshots__/**`, split per package;
   - the decision summary;
   - pending items;
   - a section 「并行会话落地的提交」 listing commits that the user's parallel sessions landed on main during this phase. At least 8332b32 and be6e091 (status-bar letterSpacing). Check `git log` for others, e.g. the Toast blur fix, the Cyrillic icon name, the page test temp-dir cleanup and the design-context font weight. Describe each in one line with its verification status, and don't take credit for them.
   - a section 「待阶段末修复波处理」 listing P3-PARK-1, P3-PARK-2 and P3-PARK-4 (P3-PARK-3 is resolved).
6. **README and roadmap.**
   - `README.md`: the phase 3 components list and status.
   - `docs/superpowers/roadmap.md`: mark phase 3 as 验收中 (the final review and fix wave are still pending), not 完成. Add a table 「阶段 3 遗留到后续阶段的事项」 with at least these items:
     - iOS-aware scroll lock for Dialog (phase 5);
     - Figma evidence needed to make Swiper, ImageViewer and InfiniteScroll stable;
     - ddds comparison tables for the 11 phase-1 components;
     - the #FFFFFF@0.5 缺货公告 overlay value for phase 4 ProductCard;
     - antd wrappers deferred to phase 5 (date/cascade/picker/pull-to-refresh/index bar);
     - the parked items.
7. **Concurrency.** Other user sessions may commit to main while you work. Add only specific paths, never add others' changes, and retry on `index.lock`. `packages/page/test/node-safe-core.test.ts` is another session's uncommitted change: leave it.
