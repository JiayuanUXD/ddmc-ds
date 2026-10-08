# T3 re-review 1: fix round 1 (`3d31a8f..7c293a5`)

Scope: the seven required items from `task-T3-review.md` (as restated by the controller), plus new breakage introduced by the fix diff. Nothing else was reviewed.

Reviewed commit: `7c293a5` on `fix/phase45-takeover`, one commit on top of `3d31a8f`. 37 files, +692 / −54: 13 source, doc and governance files and 24 evidence files; no PNGs, no renames, no deletions. The branch head moved while I worked (`4e07f36`, `b815b30`: plan-only commits). `git diff --stat 7c293a5 HEAD` touches only `docs/superpowers/plans/2026-09-30-phase4-5-takeover.md`, so every check below was anchored on a `git archive 7c293a5` snapshot, not on the moving head.

What I ran. All of it was read-only with respect to the repository: every mutation, replay and `tokens:coverage` run happened in scratch copies under the session scratchpad (`t3rr1/`, made with `git archive` plus APFS clones of the existing `node_modules`).
- In the real worktree: `pnpm --filter @ddmc-ds/governance exec vitest run` (7 files / 95 tests) and `pnpm governance check --phase 2` and `--phase 5`. `git status --short` was empty before and after, and the ignored set is unchanged (`.env.local`, `.superpowers/`, `apps/docs/dist/`, `dist-html/`, `dist-manifest/`). I did not read `.env.local`. Two scratch files that I wrote to `/tmp` by mistake (`/tmp/__x`, `/tmp/__noop`) were deleted at once.
- In the `7c293a5` snapshot:
  - governance tests, three more runs: 7 files / 95 tests each time, no flakiness, no `gov-authorized-*` temp directory left behind;
  - `pnpm governance check --phase 0…5`: exits 1/1/1/1/0/0; the output bodies are identical to `fix1/verify/2-governance-check-p0…p5.log`; no 「内容已经漂移」 and no 「尚未写入阶段」 line in any phase;
  - `pnpm tokens:coverage` (in the snapshot, because it rewrites the census coverage files): 99.5% (1810/1819), color 277/277, gradient 35/41, typography 310/313;
  - `tsc` for `@ddmc-ds/governance`, `@ddmc-ds/figma-tools`, `@ddmc-ds/structure`: exit 0. `pnpm lint:tokens`: 494 files, nothing;
  - `@ddmc-ds/figma-tools`: 22 files / 379 tests. `@ddmc-ds/docs` `test/coverage.test.ts`: 16 tests. Both read the real decisions JSON. `@ddmc-ds/structure`: 5 files / 1260 tests, run in a snapshot that I `git init`-ed (the first run in a non-git copy failed three `screenshots.test.ts` cases on `git ls-files`, which is an artifact of my copy, not of the fix).
- Scratch experiments, described under the items: a CLI replay of the governance JSON; a 21-case mutation matrix on the mirror test; four mutations of the authorized-decisions pin; four re-open experiments for the handoff §5.7 recipes.
- `git diff --check 3d31a8f 7c293a5`: clean. A scan of the added lines for `figd_`, `sk-`, `AKIA`, private-key headers, `DEEPSEEK_API_KEY=`, `Bearer`: nothing.
- ddds read for the cited lines (read-only).

### Item Verdicts

**1. Q5 → A′ applied via the CLI: ADDRESSED.**

The governance JSON was produced by the CLI, not by hand.
- Replay: scratch tree = `7c293a5` code with `governance/` taken from `3d31a8f`. I pulled the three commands out of `fix1/cli/01-seed-p5.log`, `02-resolve-exception-p2.log`, `03-resolve-p3r9Residual.log`, checked the argv shape strictly (`seed --phase 5`, or `resolve <id> --phase {2,5} --status accepted --by 'Claude Code（设计负责人授权）' --note …`), parsed them with `shlex` and ran them without a shell. Outputs: 「当前共 1 条待确认」, 「已记录 1 条决定（accepted）；还剩 5 条待确认」, 「已记录 1 条决定（accepted）；还剩 0 条待确认」.
- `diff -r` of the replayed `governance/` against `git archive 7c293a5 governance` is empty. The two trees are byte-identical, including `decidedAt` 2026-10-01 (today's local date).
- Against `3d31a8f` only three governance files changed, and all changes are appends: `decisions/phase-2.json` 27 → 28 decisions (the old list is an exact prefix), `decisions/phase-5.json` +1, `pending/phase-5.json` now `{"version":1,"items":[]}`. The census coverage files were restored and are not in the diff.

The record for `exception.insufficient-attribution-evidence` (phase 2):
- It is `accepted`, `decidedBy` `Claude Code（设计负责人授权）`, `decidedAt` 2026-10-01. Compared with the previous latest decision of the same id (`accepted`, 「主会话（代为决定）」, 2026-09-26), exactly `note`, `decidedAt` and `decidedBy` differ. `title`, `summary`, `ref`, `digest` (`4dae6ece5219`), `detail` and the four `values` are the same, so `latestDecisionsById` and the coverage code see the same exception.
- The note states the scope honestly. It says the record ratifies the whole exception; it lists the four values (`#999999`, `#FFFFFF@0.5` and the two gradients); it says only the decider label changed and the status is still `accepted`; it says `#999999` (「关联一级分类」) and the two gradients are unrelated to P3-R9 and were not checked one by one; it says the design lead should still cover this record when confirming `rules.phase2Exceptions`; it says `#FFFFFF@0.5` is tokenized as `product-card.out-of-stock-mask` but coverage still relies on the exception, because the census sample's frameName is the bare id `22765:49778`; and it says the CLI cannot edit the value list, so the list still contains the value.
- The facts behind those sentences check out. `product-card.out-of-stock-mask` is `rgba(255,255,255,0.5)` (`packages/tokens/src/component/product-card.json`). `22765:49778` occurs only in census `sources.json` and in governance text, never in the `tools/figma` componentMap.
- After the record, `check --phase 2` lists 19 delegated decisions instead of 20. I diffed the latest-decision sets: the only id that left is this exception. The five pending items are unchanged.

`rules.p3r9Residual` (phase 5): `accepted`, same `decidedBy`. Its note says the ruling is A′, that the frozen summary describes the state before the ruling and the 「决定前的做法」, that the command was run, and points to the latest decision of that id in `governance/decisions/phase-2.json`. It repeats that the value list still contains `#FFFFFF@0.5` and that the roadmap keeps 「未闭环」, and gives 99.5% (1810/1819). The frozen summary carries the corrected script and log paths (Minor 8a): both files exist (`scripts/t03-q5-coverage-sim.mts`, `t03-governance/q5-coverage-sim.log`). `check --phase 5`: 「阶段 5 没有待确认项。」, exit 0.

Coverage, run by me: 99.5% (1810/1819), color 277/277, so `#FFFFFF@0.5` and `#999999` are still covered (the Q5-A run would have given 99.4% / 275/277, as the T3 review reproduced; I got the same two numbers in the values-less re-open experiment under New Breakage).

The prose:
- `roadmap.md:31` (item 13) now says that A was not executed by T3 (conflict with D-4), that A′ was ruled and entered in fix round 1 through the CLI, that the exception is still `accepted` with only the decider label changed, that the list still contains the value (「见下方阶段 3 遗留表「未闭环」」) and that coverage is still 99.5%.
- `roadmap.md:67` keeps **未闭环** and adds the A′ sentence. `roadmap.md:24` (item 6) changes 20 to 19 and says why. The `:67` row is in the 「阶段 3 遗留…」 table, as item 13 says.
- `seeds-phase5.ts:5-13` (header) explains the Q5 history. It says T3 did not execute A, the summary is the state at that time, A′ went in through the CLI, and the pin test exists.
- The T3 evidence README: §1 (Q5 bullet), the end of §2, the file list, and a new §7 that walks through the five steps.

The three points that the original Minor 5 asked for are all in: (a) the note names the whole-exception scope, including the unrelated values; (b) the roadmap, the seed header and the README were synced, and 「未闭环」 was kept; (c) the `rules.p3r9Residual` note says the ruling was executed and where to find it.

**2. Minor 1, `cart-item-group/rules.md:6`: ADDRESSED.**

The sentence now ends 「多选应为 checkbox 语义（复验收 §4 次要-6）」; the `交接 §5.5` citation is gone (one-clause diff). `reacceptance.md:186` supports it: 「商品勾选和全选是 `button role="radio"` … 多选应为 checkbox 语义」. `grep -rn "交接 §5\.5" packages/*/src --include=rules.md` is empty, so no other section carries the false citation, and the handoff still has no `checkbox` or `多选` (the controller's `4e07f36` corrects the plan's G8 instead).

**3. Minor 2, `profile-service-grid/rules.md:7`: ADDRESSED.**

The `部分一致` label and the `我的.tsx:210` reference are gone. The new text says 「对照表 §3.20（第 413 行）只有 1 行，写的出处行号不是服务宫格所在的位置（ddds `src/dev/pages/我的.tsx` 的服务栏从第 470 行起）」. I checked all three parts. The table has exactly one row at line 413, it cites `我的.tsx:210`, and it is labelled 「一致」 in the table itself. ddds `我的.tsx:210` is the comment 「昵称行 + 账号行」, and `:470` is `{/* ── 服务栏 ── */}`. Nothing unverifiable is left.

**4. Minor 3, the touch-exception mirror test: ADDRESSED (RED shown, and I reproduced it).**

`tools/governance/test/seeds-phase5.test.ts:61-115` parses `TOUCH_EXCEPTIONS` with the TypeScript compiler (`typescript ~5.9.3` is a declared devDependency of `@ddmc-ds/governance`, so nothing relies on hoisting). It reads `match`, `axis`, `allowMisses` and `reason` by property name and throws on anything it cannot read.

Evidence logs: `0-bug-regex-mirror-passes-with-reordered.log` (the old regex version passes 9/9 with a planted field-swapped entry), `1-red-mirror-reordered.log` (the new version fails 2 tests and the diff names `NewBlockSwappedOrder`), `1b-restore-check.txt`, `2-green-mirror.log` (9/9). The planted entry is not in the commit (`touch-targets.test.tsx` is not in the diff).

My own mutation matrix: each case edits a fresh copy of `touch-targets.test.tsx` in a scratch tree and runs `test/seeds-phase5.test.ts`.

| Mutation | Result |
|---|---|
| none (control) | 9 passed |
| new block whose entry has `reason` before `match` (the original counter-example) | 2 failed (mirror ≠ parsed, and `detail` lacks the reason) |
| new entry, swapped order, inside an existing block | 1 failed |
| new entry, swapped order, multi-line, trailing commas | 2 failed |
| new entry in canonical order | 2 failed |
| existing `reason` edited / `allowMisses` 1 → 2 / a whole block removed | 2 / 1 / 1 failed |
| new block with an empty array | 1 failed (the every-block-has-an-entry check) |
| unknown field; spread; `'a' + 'b'` reason; non-array value; numeric `match`; computed key; shorthand property; renamed constant | the file fails at collection with a named message (e.g. 「NewBlockFoo 的例外里有不认识的字段 foo」): fail-closed, never a silent pass |
| comments between fields; fields reordered in an existing entry; template-literal reason; double quotes | 9 passed (robust, as asked) |

The old counter-example now fails, and every form the parser cannot read fails loudly.

**5. Minor 4, pin and docs: ADDRESSED.**

The pin: `tools/governance/test/authorized-decisions.test.ts:16` lists five `phase:id` keys with reasons (Q1, Q3, Q4, Q5 A′ and the phase-2 exception). The test at `:38` requires that the set of decisions carrying `Claude Code（设计负责人授权）` in `governance/decisions/phase-*.json` equals that list exactly, and `:42` is a fixture counter-proof that a name outside the list is found. The logs: RED (`3-red-authorized-ids.log`, 3 found vs 5 expected, before A′ was entered) and GREEN (`4-green-authorized-ids.log`, 2/2).

I mutated it in a scratch tree: an extra id written with the value fails (6 vs 5); Q1 rewritten to 「设计负责人」 fails (4 vs 5); the same id placed in a different phase file fails; the control passes 2/2. So the pin catches additions, history rewrites and wrong-phase copies.

The docs: `docs/handoff/2026-09-28-antigravity-handoff.md:257-261` (§5.7) names the pin test, says that `resolve` cannot re-open a decided item, and gives a recipe for each case. `pending.ts:12-15` points there. I tested every claim in a scratch tree:
- `resolve rules.statusBarModel …` on the decided Q1 fails with 「没有匹配的待确认项：rules.statusBarModel」. This matches `resolveItems` (`pending.ts:185`), which only finds pending items and ids whose latest decision is 「主会话（代为决定）」.
- No-digest item: re-seeding the same id with a changed summary gives 「当前共 0 条待确认」 (skipped). A new id (`rules.statusBarModelRevisit`) goes into pending, `resolve … modified` works, and the old decision is kept.
- Digest item in phase 5 (`rules.touchTargetExceptions`): changing one reason changes the digest (`c12ff7e76581` → `908d50d47b85`); `seed` puts it back in pending, `check --phase 5` lists it, `resolve` works, and both decisions are kept.
- Phase-2 exception: a same-id item added to `PHASE_2` (with `values` and a digest from `computeItemDigest({ detail, values })`) goes back to pending after `seed --phase 2`, and `resolve` works. All 20 phase-2 decision ids carry a digest, so 「带 digest 的项（…阶段 2 的例外）」 is accurate. This recipe has one trap; see New Breakage, Minor 1.

**6. Minor 6, `category-header/rules.md:26`: ADDRESSED.**

The line now says 「顶层使用 `vars.categoryHeader.bgGradient`（分类页顶部淡色渐变 #E1FCEC → #FFE9ED，出处 ddds `src/dev/pages/分类页.tsx` 第 250 行）作为浸润背景」, and the sentence that flagged the stale name in the status section is removed. All of it checks out: `index.tsx:18` uses `vars.categoryHeader.bgGradient`; `category-header.json` `bg-gradient` is `#E1FCEC` (0) → `#FFE9ED` with the description 「来自 ddds src/dev/pages/分类页.tsx 第 250 行」; ddds `分类页.tsx:250` is `background: 'linear-gradient(153deg, #E1FCEC 0%, #FFE9ED 102%)'`. The old 「叮咚品牌绿色渐变」 wording, which did not match a green-to-pink gradient, is gone too. When T8 deletes `home-header.bg-gradient`, nothing in this file will point at it.

**7. Minor 8 nits: ADDRESSED.**

- (a) `seeds-phase5.ts` summary: 「脚本 …/scripts/t03-q5-coverage-sim.mts，输出 …/t03-governance/q5-coverage-sim.log」; both files exist, and the corrected text is what got frozen in the decision (the item was still pending when it was re-seeded).
- (b) `seeds-phase5.test.ts:15`: `PENDING` → `Q_ITEMS`, with a comment saying why.
- (c) `pending.ts:6,10,15` export `DESIGN_LEAD`, `DELEGATED`, `AUTHORIZED`. They are used in the enum (`:46`), in the delegated path's default (`:192`), in `checkPhase` (`:211`), and in the `cli.ts` usage text (`:31`, `:35`; I printed the usage and the interpolation renders correctly). The literals that remain in `src` are prose in comments, usage sentences and the frozen Q5 summary, not values that code compares.

### New Breakage

**Critical: none. Important: none.**

Checked and clean:
- **Behaviour.** The enum values are unchanged. `tools/governance/src/index.ts` re-exports `pending.js`, so the three constants are now public; there is no name clash (typecheck passes for governance, figma-tools and structure). The tests that read the real decisions JSON (figma-tools 379, docs coverage 16) pass. The docs page keeps showing the exception once: `latestAcceptedExceptions` takes the last record per id, and its `id` sort is stable, so the new record stays after the old one.
- **Gates.** Governance 95/95 (three runs, no flakiness), structure 1260, lint 494 files, typecheck exit 0, coverage 99.5%, `check` 0–5 with no drift. The new pin test builds its fixture in `os.tmpdir()` and removes it; none was left behind.
- **Commit hygiene.** Changed paths are exactly the expected ones (evidence dir, `governance/`, three `rules.md`, `tools/governance/{src,test}`, handoff, roadmap). The message is Chinese, carries no attribution line, and has the same author as the earlier commits. The reflog since `3d31a8f` holds only `commit` entries (no amend, reset or rebase). `git diff --check`, the secrets scan and the no-binary check are clean. G14: `STATUS.md` is untouched.
- **Stale counts.** The only living place that states the delegated count is `roadmap.md:24`, and it was updated. The phase 2 and 3 acceptance reports keep their dated 「20 条」; that is history, not an error. No living doc quotes the governance test counts.

**Minor (1):**

1. **The §5.7 recipe for re-opening a phase-2 exception omits that the seed must carry `values`.** The bullet names 「阶段 2 的例外」 as a digest item and says to put a same-id item with a different `detail` into the stage's seeds and run `seed --phase N`. That works, but phase-2 exceptions have no seed today (`SEEDS[2]` has only four `rules.*`/`conventions.*` items), so the maintainer writes the item from scratch, and `values` is exactly what the coverage code reads. I reproduced the failure mode in a scratch tree. With a same-id seed item that has a new `detail` and a digest, but no `values`, `seed --phase 2` and `resolve … --status accepted` both succeed, and then `pnpm tokens:coverage` gives **99.4% (1808/1819), color 275/277**. That is the same silent drop that Q5-A would have caused. A seed item with no digest at all would be skipped silently (`mergeItems` treats a missing digest as unchanged; read from the code, I did not run that case), which is at least visible as 「当前共 0 条待确认」.
   Cheap fix: one clause in §5.7: for an exception, copy `values` from the existing decision, compute `digest` with `computeItemDigest({ detail, values })` (`digest.ts` includes `values` in the hash), and check `pnpm tokens:coverage` afterwards.

### Out-of-Scope Observations

- **Known and accepted, not a finding:** `rules.phase2Exceptions` (`seeds-phase2.ts:19-21`) still says `check --phase 2` lists the delegated exceptions; after A′ that is no longer true for `exception.insufficient-attribution-evidence`. T4 re-seeds that text. The plan's G8 misattribution was fixed by the controller in `4e07f36`.
- **The residue is now tracked by prose only.** With `rules.p3r9Residual` decided and the exception off the delegated list, nothing in `check` reminds anyone that the value list still holds `#FFFFFF@0.5`. What is left is `roadmap.md:67`, `handoff.md:341`, the decision note, and the `rules.phase2Exceptions` review. The docs page 「普查与覆盖」 still lists the exception, because it is still accepted. This follows from A′ and the original review accepted it. If the controller wants a CLI-visible closure, option B (a command that edits exception values, plus mapping the frame `22765:49778` to product-card) is still the only one.
- **Re-open hint.** `resolve` on an already-decided id answers only 「没有匹配的待确认项：…」. A pointer to handoff §5.7 in that message would make the recipe discoverable. Cheap, optional.
- **The pin checks ids, not notes.** The usage text says the `--note` of an authorized decision must name the chosen option; nothing enforces it (a non-empty-note assertion in the pin test would). Optional.
- **Collection-time failures.** An unparseable `TOUCH_EXCEPTIONS` makes `seeds-phase5.test.ts` fail as a file with no tests, which also hides the six unrelated tests in it until the parse is fixed. The message names the cause, and fail-closed is the right default; I note it only for whoever hits it in T4.
- **Verification level.** The fix round's logs are in-tree runs (headers: `3d31a8f + 修复轮 1`). There was no clean-checkout P1 at `7c293a5`, which matches how the T1 and T2 fix rounds were handled. My own run on a `git archive` snapshot covers the touched packages, but the T16 final acceptance still needs a fresh clean checkout.
- **Follow-ups from the T3 review that are not yet in the plan.** The Files list of plan T4 (`:602` ff.) has no `tools/governance/src/seeds-phase5.ts` (when T4 rewrites the OrderActionBar reason, the AST mirror will now fail first, then `TOUCH_TARGET_EXCEPTIONS` has to be synced, re-seeded and re-resolved with the authorized value), no sync of the 「组件状态」 (d) lines for the 11 floors and PrimaryTemplate, and no guard for the handoff §5.5 `text-left` / `w-full` rule. New this round: any task that enters another decision with `Claude Code（设计负责人授权）` (Q6–Q10 via T9 and T11–T13) must add its `phase:id` to `authorized-decisions.test.ts` in the same commit. None of this belongs to the fix round.

### Verdict

**PASS.** All 7 required items are ADDRESSED and none is NOT ADDRESSED. There is no new Critical or Important breakage, and there is 1 Minor item, non-blocking (one clause in handoff §5.7). The governance JSON is a byte-for-byte CLI replay, coverage is still 99.5% (1810/1819), and `check` 0–5 shows no drift. The main session can accept the fix round and approve T3.
