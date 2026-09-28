# Task 15 report — governance items, phase-3 acceptance record, README/roadmap updates

Repo `~/App/ddmc-ds`, branch `main`. Started at `677649d` (Task 14 complete, clean tree except the peer session's uncommitted `packages/page/test/node-safe-core.test.ts`, left untouched throughout per ruling 7).

Commits (chronological):

1. `a777428` test(governance): 排查 check 命令末尾的孤立 undefined 并补回归测试（裁决 4）
2. `91c7931` feat(governance): 阶段 3 治理——重新代为决定 5 条候选阶梯，刷新阶段 1 暂定变量摘要，新增 SEEDS[3]
3. `5b08174` docs: 阶段 3 验收记录——8 条命令摘录、21/14 组件状态表、205 张截图基准、决定汇总、并行会话核对
4. `3be991e` docs: README/路线图更新——阶段 3 组件清单与状态，标注验收中，新增遗留事项表

## 1. Governance actions (ruling 3)

### 1.1 Re-decided the 5 re-raised `scale.*` items

All 5 lived in `governance/pending/phase-2.json` (phase field `2`), so `--phase 2` was required on every `resolve` call. Ran individually (one call per id, since each needed a distinct evidence note):

```
pnpm governance resolve scale.color --phase 2 --status accepted --by "主会话（代为决定）" --note "…"
pnpm governance resolve scale.radius --phase 2 --status accepted --by "主会话（代为决定）" --note "…"
pnpm governance resolve scale.size.strokeWeight --phase 2 --status accepted --by "主会话（代为决定）" --note "…"
pnpm governance resolve scale.spacing --phase 2 --status accepted --by "主会话（代为决定）" --note "…"
pnpm governance resolve scale.textStyles --phase 2 --status accepted --by "主会话（代为决定）" --note "…"
```

Each note cited (a) the candidate-ladder coverage already recorded in the re-raised pending item (from `governance/census/2026-09-26-proxy-5/report.html`), and (b) the final measured category coverage recomputed directly from `governance/census/2026-09-26-proxy-5/coverage.json`'s `values[]` array (summed by `group`+`status`, since `coverage.md`/`byCategory` only gives per-category totals, not the exact/snapped/exception split):

| id | status | final coverage (exact + snapped + exception / total) |
|---|---|---|
| `scale.color` | accepted | 100% (261 + 13 + 3 / 277) |
| `scale.radius` | accepted | 100% (156 + 13 + 10 / 179) |
| `scale.size.strokeWeight` | accepted | 100% (48 + 0 + 2 / 50) |
| `scale.spacing` | accepted | 100% (926 + 23 + 1 / 950) |
| `scale.textStyles` | accepted | 100% (288 + 2 + 23 / 313) |

Each note also states the old proxy directory's denominator for comparison and that the substantive conclusion (accept the ladder, no new steps) is unchanged from the prior decision — only the denominators shifted because of adapter/coverage-tool fixes made earlier in the phase. Full note text is in `governance/decisions/phase-2.json` (each id now has 2 decision records: the original one from phase 2, plus this task's new one, both `decidedBy: "主会话（代为决定）"`, dated `2026-09-28`).

Result: `governance/pending/phase-2.json` went from 10 → 5 items (the 5 remaining are phase-2-native fixed items unrelated to this task: `conventions.modes`, `rules.deprecationFlow`, `rules.figmaCompare`, `rules.phase2Exceptions`, `tokens.yellow50Placeholder`).

### 1.2 Reseeded phase 1 (`tokens.provisional` drift)

```
pnpm governance seed --phase 1
已写入阶段 1 的固定待确认项，当前共 3 条待确认。
```

This regenerated the dynamic `tokens.provisional` item's `summary`/`detail`/`digest` from the current `packages/tokens/dist/tokens.json` (512 → 588 provisional variables — phase 3 landed a lot of pre-registered component tokens that are still `provisional`). The item stays **pending** (not resolved) — the mark itself is left for the design owner per the ruling ("it isn't ours to decide"). Verified `pnpm governance check --phase 1` no longer prints a drift warning.

### 1.3 New evidence file and SEEDS[3]

- `governance/evidence/phase-3-candidates.md` (new): explains why the proxy census's structural-fingerprint pass produced zero component candidates (`governance/census/2026-09-26-proxy-5/structures.json` → `{"candidates": [], "detached": [], "libraryUsage": []}`, verified by reading the raw JSON — 24 design-context samples, each a distinct node, never reach the "fingerprint repeats ≥3 times" threshold from spec §5.4), and documents the fallback (rank by the 53-screen usage frequency from spec §2).
- `tools/governance/src/seeds-phase3.ts` (new): defines `PHASE_3`, 6 static items — `component.candidates`, `rules.contractV2Migration`, `rules.antdWrappers`, `rules.componentStatus`, `component.derivedIconFamilies`, `component.visualNormalizations`. Wired into `tools/governance/src/seeds.ts` (`SEEDS = { 0: PHASE_0, 2: PHASE_2, 3: PHASE_3 }`).
- Added a test in `tools/governance/test/pending.test.ts` asserting `SEEDS[3]`'s id list and that every item has `phase === 3` (mirrors the existing `SEEDS[2]` test).
- Ran `pnpm governance seed --phase 3` → created `governance/pending/phase-3.json` with the 6 items.
- Verified the derived-icon-families list (Minuses, Checks, TriangleUp, TriangleDown, Emoji, Shift, "Shift filled", Backspace) against `git log` and `packages/ui/src/icon/svg/`: all 8 exist with 4 sizes each; all 8 were added in commits within this phase (`0770a78`/Minuses, `bb01522`/Checks, `ae65ea2`/TriangleUp+TriangleDown, `8845289`+`f4e6d01`/Shift+Shift filled+Backspace+Emoji); confirmed via `keyboard/rules.md` line 59 that `Emoji` specifically has no library counterpart ("图标库里没有任何笑脸/表情类图形").

Ran `pnpm governance check --phase 3` (documented in the acceptance record §1.8, exit 1, 6 pending items as expected).

## 2. Bug fix (ruling 4) — investigation result: not a cli.ts defect

**Finding, with reproduction**: the stray `undefined` line is not printed by `tools/governance/src/cli.ts`. Proven three independent ways:
1. `node --import tsx src/cli.ts check --phase 0` (bypassing pnpm) — no `undefined` line, for phases 0/1/2 all tested.
2. The exact same `pnpm --filter @ddmc-ds/governance exec tsx src/cli.ts check --phase 0` — line appears.
3. Replaced cli.ts with a throwaway, logic-free `console.log('hello'); process.exit(1)` script (`probe.mjs`, created then deleted, never committed) and ran it via `pnpm --filter @ddmc-ds/governance exec node probe.mjs` — same `undefined` + `[ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL]` pair. Repeated with `process.exitCode = 1` instead of `process.exit(1)` — same result.

Conclusion: this is `pnpm@11.7`'s own `--filter <pkg> exec` reporter printing a fixed line whenever the wrapped command exits non-zero, regardless of that command's own output. It is not something `cli.ts`'s code can produce or suppress — `check`'s "exit non-zero when items are pending" is the documented intent (the `USAGE` string in cli.ts itself), so making it always exit 0 to hide this line would be wrong. This matches what the phase-2 acceptance record already concluded about this exact three-line pattern (§1.8 there).

**TDD evidence**: wrote the test first (`tools/governance/test/cli.test.ts`, two new `it` blocks under a new `describe`), asserting `run()`'s own `out.log`/`out.error` output — for `check --phase 0/1/2/3`, including a phase with pending items exiting 1 — never contains a bare `undefined` token. Ran it immediately: green on the first run (no red phase possible, because there is no defect in `run()` to fix — this is a "genuine finding, not a process skip," the same pattern already used in `task-14-report.md` for a token-invariant test that also passed cold). Full governance suite: 74 tests green (was 70 before this task: +2 from this test, +2 from the SEEDS[3] test).

**Escalation** (per "Before You Begin" — a ruling asked for something the tooling genuinely can't do as literally specified): ruling 4 says "find the cause in `tools/governance/src/cli.ts`... fix it test-first," but the cause is external to that file. I did not modify `package.json`'s `governance` script (which — separately verified — *would* eliminate the line, since bypassing `pnpm --filter ... exec` removes it) because that's a different file/mechanism than the ruling named, is a wider-blast-radius change (every root script uses the same `pnpm --filter <pkg> exec` pattern), and isn't "test-first" in the sense the ruling asked for. Documented fully in the acceptance record §1.8 and §10, with the specific question surfaced there and in this report's Concerns.

## 3. Acceptance record

Path: `docs/superpowers/reports/2026-09-28-phase3-acceptance.md` (389 lines).

Sections: §0 scope caveat (proxy census, unchanged from phase 2) · §1 the 8 required commands, each run for real in this task with output pasted verbatim (`pnpm test` 3286 tests/11 packages, `pnpm typecheck` 11/11 Done, `pnpm lint:tokens` 285 files, `pnpm check:pages` 1 page, `pnpm manifest` 608 tokens/39 components/10 blocks/1 page, `pnpm export product-detail` 721 KB/2048 KB, `pnpm docs:build` success incl. the new per-icon-size chunks, `pnpm governance check --phase 3` exit 1/6 pending) · §2 spec §1's 5 acceptance criteria cross-checked against §1's command results · §3 the component status table (21 stable / 14 draft, with one-line evidence per component) · §4 screenshot baseline counts (205 total: ui 174, biz 12, blocks 19) · §5 the governance work from this task (§5.1 the 5 re-decided scale.* items with before/after coverage, §5.2 the phase-1 reseed, §5.3 the new evidence file + SEEDS[3]) · §6 a consolidated pending-items summary across phases 0–3 (15 open + 22 delegated-awaiting-ratification) · §7 the decision summary, quoted verbatim from `phase3-decisions.md` (P3-R1…P3-R23 plus P3-PARK-1/2/3), with this task's own two additions (the ruling-4 finding, and a note that the six SEEDS[3] items are registrations of existing facts/rulings, not new rulings) appended outside the verbatim block · §8 「并行会话落地的提交」· §9 「待阶段末修复波处理」(P3-PARK-1/2/4; P3-PARK-3 marked resolved) · §10 a rollup of everything the design owner needs to act on.

The record explicitly states phase 3 is **验收中 (under review), not 完成 (done)** — unlike phases 1/2, no final review + final-fix wave has happened yet before this acceptance record.

## 4. Stable/draft counts, re-derived from contracts

Ran `grep -rn "^\s*status:" packages/ui/src --include="*.contract.ts"` directly (not trusting any report's stated numbers, per ruling 2) → **21 stable / 14 draft**, 35 ui contracts total. Confirms the `677649d` controller correction (which flipped Swiper/ImageViewer/InfiniteScroll from `stable` back to `draft`) is reflected correctly in the current tree. `packages/biz` (4 contracts) + `packages/blocks` (10 contracts) = 14, all `draft`, untouched (phase 4 scope).

Stable (21): Badge, CartButton, Dialog, FrenzyPriceTag, Input, Keyboard, LocationBar, Menu, NoticeBar, Notification, PriceTextTag, ProductImageTag, QuantityControl, SegmentedFilter, SelectButton, Stepper, Switch, TabBar, Tabs, Tag, TextArea.

Draft (14): Button, Cell, HomeIndicator, Icon, ImageViewer, InfiniteScroll, NavBar, Pressable, Sheet, Squircle, StatusBar, Swiper, TitleTag, Toast. Full one-line reasons are in the acceptance record §3 and in this task's report §3 above (11 are phase-1 carryovers lacking a ddds comparison table; 3 — Swiper/ImageViewer/InfiniteScroll — were this phase's own additions flipped back to draft for insufficient/inferred visual evidence).

## 5. Baseline counts

Counted via `find <pkg> -path "*__screenshots__*" -name "*.png"`, excluding `node_modules/` and `.claude/worktrees/` (the latter holds three *other* sessions' independent git worktrees on separate branches — not part of this repo's working tree; including them inflated a naive whole-repo count to 814 before I excluded them):

| package | count |
|---|---|
| `packages/ui` | 174 |
| `packages/biz` | 12 |
| `packages/blocks` | 19 |
| `packages/page` / `apps/docs` / `apps/export` | 0 |
| **total** | **205** |

## 6. Peer-session commits found

Verified with `git merge-base --is-ancestor <commit> main` for every candidate, not just presence in `git log --all` (which also surfaces commits from unmerged branches).

**Actually landed on `main`** (both already known from `progress.md`, confirmed as ancestors):
- `8332b32` fix(tokens): 状态栏时间文字补上字间距 -0.41px，更正错误说明
- `be6e091` fix(ui): StatusBar 读取字间距变量，与 ddds 状态栏一致 — reflog shows this landed as a fast-forward merge of `fix/status-bar-time-text-letter-spacing`. Together these resolve P3-PARK-3.

**Named in the task brief but NOT on `main`** (exist only on separate, still-open branches/worktrees; not adopted, not credited as landed):
- Toast/Notification `-webkit-backdrop-filter` prefix fix — **two independent, competing** unmerged commits: `8551d90` on branch `claude/jovial-herschel-e79b66` (fixes the docs BlurScale demo) and `1156ce7` on branch `claude/priceless-rosalind-46ecba` (fixes the actual Notification component). Neither is an ancestor of `main`.
- `componentMap` follows the deprecation flow / coverage recompute — 3 unmerged commits (`2c0d27a`, `f76152e`, `924df19`) on branch `claude/wonderful-dijkstra-30f80d`. This branch also rewrites `governance/census/2026-09-26-proxy-5/coverage.json`/`coverage.md` in place and adds its own `governance/decisions/phase-3.json` + `governance/evidence/phase-3-exceptions.md` — flagged as a merge-order concern below.
- Cyrillic icon name (`"Сalculator 1"`/`"Сalculator 2"` in `packages/ui/src/icon/names.ts` still use Cyrillic С as of this task's final commit — checked), `packages/page` test temp-dir cleanup, and `design-context.ts` ancestor font-weight inheritance: searched all local branches and `git log --all` by keyword; found no commit anywhere addressing these as new phase-3 work (the two temp-dir-cleanup and font-weight-inheritance commits that do exist, `8f2e805`/`fc4b333` and `fe4b780`/`d1915ca`, are dated phase 0/1/2 and already merged — unrelated to the phase-3 peer sessions `progress.md` names). Recorded as "no evidence found," not claimed as done.

## 7. Files changed

- `tools/governance/src/seeds-phase3.ts` (new)
- `tools/governance/src/seeds.ts`
- `tools/governance/test/cli.test.ts`
- `tools/governance/test/pending.test.ts`
- `governance/evidence/phase-3-candidates.md` (new)
- `governance/pending/phase-1.json`
- `governance/pending/phase-2.json`
- `governance/pending/phase-3.json` (new)
- `governance/decisions/phase-2.json`
- `docs/superpowers/reports/2026-09-28-phase3-acceptance.md` (new)
- `README.md`
- `docs/superpowers/roadmap.md`

None overlap with `packages/page/test/node-safe-core.test.ts` (left untouched throughout, per ruling 7). No other main-branch commits landed while this task ran (checked `git log` before the final commit — HEAD was still `677649d` at start and only this task's 4 commits sit on top of it).

## 8. Concerns

1. **Ruling 4's literal instruction can't be carried out as written.** The `undefined` line is emitted by `pnpm`'s own `--filter <pkg> exec`, not by `tools/governance/src/cli.ts` (three-way reproduction in §2 above). There is no cli.ts defect to fix test-first. I added a regression-guard test instead of a fix, and left the actual visual noise in place (documented, matching phase-2's precedent). **Open question for the controller/design owner**: is it acceptable to instead change the root `package.json` `governance` script to call `tsx tools/governance/src/cli.ts` directly (bypassing `pnpm --filter ... exec`), which *would* eliminate the line — knowing that's a different file than ruling 4 named and touches the invocation path documented in the README's "常用命令"? I did not make this change unilaterally.
2. **A peer branch (`claude/wonderful-dijkstra-30f80d`) will collide with this task's governance files if/when it merges.** It rewrites `governance/census/2026-09-26-proxy-5/coverage.json`/`coverage.md` in place and adds its own `governance/decisions/phase-3.json` + `governance/evidence/phase-3-exceptions.md`. Not a content conflict with this task's `governance/pending/phase-3.json` (different ids), but (a) whoever merges it should rerun `pnpm governance check --phase 3` afterward, and (b) the fine-grained exact/snapped/exception breakdowns this task cited in the 5 `scale.*` resolve notes and in the acceptance record §5.1 were computed against the *current* `coverage.json` and may shift slightly (not the 99.7%/1813/1819 total, which that branch's own commit message says stays the same) once that branch lands.
3. **Two competing, unmerged fixes for the same bug.** `claude/jovial-herschel-e79b66` and `claude/priceless-rosalind-46ecba` both address the Safari/iOS backdrop-filter prefix issue independently — worth the design owner's/controller's attention before both get merged or one silently duplicates the other's fix.
4. **Three named peer-session topics have produced no commit anywhere** (Cyrillic icon name, page-test temp-dir cleanup, design-context font-weight) — see §6. The Cyrillic name bug in particular is still live in `main`'s current tree (`names.ts` lines 210-211/419-420).
5. **`governance/pending/phase-1.json`'s `tokens.provisional` count (588) is a live number** — it will keep drifting as later phases register more component tokens; nothing to do here, just noting it wasn't frozen by this task (per the ruling, deliberately).
