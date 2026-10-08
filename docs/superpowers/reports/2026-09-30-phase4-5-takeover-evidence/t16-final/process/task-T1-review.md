# T1 review: gates green again, untrue records corrected

Reviewed range: `3757f07..d2ae938` on `fix/phase45-takeover`. `d3e00a3` is the fix commit and `d2ae938` adds the evidence. The evidence directory is `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/`.

The review was read-only. I ran only three things locally:
- the two new guard tests;
- `git check-ignore` probes;
- a read-only `tsx` script that compares the fixed seeds with the committed governance JSON.

The worktree `git status` was empty afterwards, and my scratch files have been deleted.

### Spec Compliance

**Verdict: compliant.** The declared deviations are all justified. The one change to how the gates run (g02b) is acceptable for now. Its follow-up belongs to the main session (I-3). One correction written into a record is itself inaccurate (I-1). That is a quality issue, not a missing step.

| Step | Result | What I verified |
|---|---|---|
| 1 Baseline on a clean checkout | ✅ Ran on `3757f07`, the branch HEAD after the two main syncs. The plan's `fc29499` is older, and the evidence README says so. Ran in pure P1 order (`P1_PURE=1`). | `baseline/*.log`: g3 exit 1 (174 files / 5756 tests, 1 failure at `apps/docs component-page.test.tsx:390`). g10 has no drift and no unseeded items. g12/g12b show 11 tracked failure screenshots plus 1 new one. I re-added the per-package numbers from the logs (174/5756, 176/5765); they match the README tables. |
| 2 Guard tests | ✅ Identical to the plan text (I diffed them). | `tools/governance/test/repo-drift.test.ts`, `tools/structure/test/screenshots.test.ts`, `.gitignore:16-19`. |
| 3 RED | ✅ screenshots: 2 of 3 tests fail, and the first lists the 11 paths (`tdd/1`). repo-drift cannot go red on `3757f07`, because main's `905f9a6` had already re-seeded. The RED is shown on `fc29499` instead (`tdd/2`): `deaeab245997 ≠ 43ae63679a6f`, the same pair reacceptance §2 reported. | `fc29499:governance/pending/phase-1.json` has digest `deaeab245997`. `905f9a6` changed it to `442073b07202`; its commit message says "731 → 749 (17 order values + neutral.600)". |
| 4 Fix | ✅ 11 files removed with `git rm`, ignore rule added, seed was a no-op (`tdd/3`), tests GREEN (`tdd/4`). | I re-ran both tests in the worktree: 6/6 and 3/3. |
| 5 Other baseline failures | ⚠️ The docs failure was not fixed at the root, because G15 forbids touching that test or its config. It was escalated, and g02b was added as a stopgap. | See the judgment below and I-3. |
| 6 D-5 wording | ✅ Changed in `export.ts:2,28`, `export.test.ts:15-16,56,233,306`, spec §6.5 `:388`, handoff `:92,131,401`, README `:11,75`. The constant is still `2.2 * 1024 * 1024`, and every g7/g8 log line shows `/ 2253 KB`. | Some records still describe the budget the old way (M-2). |
| 7 Fix-wave errata | ✅ The 11-row table has a 依据 (evidence) column. Every listed position has a strike-through or 「勘误见文首」 marker. The implementer wrote the Track 4 row as it actually happened instead of copying the plan, and correctly attributed §4.1 to `06d40e0`. | One correction is inaccurate: I-1. |
| 8 STATUS / README / roadmap / acceptance records / fixes plan | ✅ Uses the plan text. The `STATUS:` and `OWNER:` lines are unchanged (G14). | |
| 9–10 Commit, clean re-run, archive | ✅ `final/` was run on `d3e00a3`. | g0–g9 exit 0. 176 files / 5765 tests / 0 failures. g10 has no drift or unseeded items. g11 is 99.5% (1810/1819). g12 is empty; g12b finds no failure screenshots. `commit.txt` = `d3e00a3`; `HEAD_AT_UPDATE: d3e00a3`. |

**Judgment on the declared deviations**

1. Baseline on `3757f07` instead of `fc29499`: correct, and disclosed.
2. repo-drift RED shown on `fc29499`: credible, with the exact digest pair.
   - The guard hard-codes no digests. `SEEDS[1]` rebuilds the item from `packages/tokens/dist/tokens.json` (`seeds-phase1.ts:43-58`) and compares it with the committed pending/decisions files.
   - So a legitimate `pnpm governance seed` updates both sides and the test stays green.
3. `phase-1.json` was not committed, because the seed was a no-op: correct.
   - The commit message and the STATUS entry say so truthfully. They do not repeat the plan's claim that T1 re-ran the phase-1 seed.
4. §4.1 attributed to `06d40e0`: correct.
   - `06d40e0` created `touch-targets.test.tsx` (+284 lines); `f330ac0` added only 19 lines of order exceptions.
   - The plan's `git log -1` recipe would have given the wrong commit.
5. Extra D-5 edits (`export.ts:2`, handoff `:92`): within D-5's scope. The handoff is not one of the files G15 marks as shared.
6. Second roadmap 执行约定 bullet reworded: it is inside the plan's `36-37` range and removes a contradiction. Fine.
7. Evidence and scripts committed in `d3e00a3`: fine. The final run used the gate script from the commit being verified.
8. `TypeError: text.replace is not a function`: deliberate. `component-page.test.tsx:516-528` feeds `callbacks: [{ name: 5 }]` on purpose, and the same error appears in the passing `tdd/5` run.

**Judgment on running `pnpm manifest` before g3**

Acceptable for now, not as a permanent state.

Why it is acceptable:
- It adds a step. It does not weaken any assertion.
- The baseline is archived in pure P1 order, so the failure is still visible.
- The root cause is visible in the code:
  - `apps/docs/src/data/manifest.ts:21-31` reads the git-ignored `dist-manifest/` through an eager `import.meta.glob`.
  - Without it, `TokensTable.tsx:31-36` renders a one-line placeholder, so the page is too short for `#tokens` to scroll up to the header.
- The runs back this up:
  - without the manifest, the baseline g3 fails;
  - with it, both the final g3 and the isolated `tdd/5` run pass.
- The test predates the takeover: `b435048` is an ancestor of `fc29499`.
- G15 forbids editing that test, and the implementer escalated.

The proper fix and the plan changes it needs are in I-3.

**Constraint checks**

- **G1:** the scratch clones and the bundle are gone.
- **G3:** arm64, Node 24.14.0, pnpm 11.7.0, no `timeout`, gates run one after another.
- **G12:** I grepped the diff and all evidence files for `figd_` / `sk-` / `ghp_` / `AKIA` / `Bearer` / `*_KEY=` / `.env` values and scanned for long high-entropy strings. The only hits are local paths and the session UUID. No secrets.
- **G13:**
  - Commit messages are in Chinese with no attribution lines.
  - The reflog is linear: `fc29499` → plan → merge → `d3e00a3` → `d2ae938`. There was no amend or rebase, and there are no stashes.
  - Only T1 paths are in the commits.
- **G14:** `STATUS: BLOCKED` is kept.
- **G15:**
  - In `apps/docs`, the only change is deleting the one allowed failure screenshot.
  - In README and the roadmap, only the named paragraphs changed.

**Spot-checks of the corrections (Review Focus 1)**

I checked 16 corrections against git, the code and the logs. 15 are exact; 1 is wrong (I-1).

| # | Claim | Check | OK |
|---|---|---|---|
| 1 | `f330ac0` added 17 provisional values (3+6+8) and did not touch `governance/` | Counted `"provisional": true` in the three new component files; `--name-only` lists no governance files | ✅ |
| 2 | `905f9a6` re-seeded (`deaeab245997`→`442073b07202`, 731→749) | `git show` of the pending file and its commit message | ✅ |
| 3 | §4.1 = `06d40e0`; `-1` gives `f330ac0` | numstat 284/0 and 19/0; `--diff-filter=A` returns `06d40e0` | ✅ |
| 4 | §4.2 and §4.3 = `b868d9e` | `b868d9e` adds line references to search-bar and icon-grid descriptions and creates the 3 `layers.ts` files; `06d40e0` touches neither JSON file | ✅ |
| 5 | Phase 3 also used `proxy-5` (99.7%, 1813/1819) | `2026-09-28-phase3-acceptance.md:11,252` | ✅ |
| 6 | `98239ec` deprecates to `badge.label-text-small`; `98a28c1` deprecates promo-bar to `text.standard.11/12` | `git show` of both | ✅ |
| 7 | 1813→1810 at `51b8613` | `coverage.json` totals: `af3ede6` 1813/1819, `51b8613` 1810/1819 | ✅ |
| 8 | The 3 typography keys are `uncovered`, with samples `标题栏.tsx:84`, `促销栏/index.tsx:43`, `:60` | `proxy-5/coverage.json` | ✅ |
| 9 | M5: `census/proxy/config.json:29` changed by `875521c` | `sed -n 29p` and `git log -L29,29` | ✅ |
| 10 | M7 was never landed | `git log ec2de0d..0ebfd28 -- tokens-categories.test.tsx` is empty | ✅ |
| 11 | §7: `7e5c7f9` fails TS2307, and the order-block `rules.md` files are missing | `7e5c7f9:App.tsx:21` imports `CoveragePage.js`, whose tree is empty; `rules.md` absent at `7e5c7f9` and `0ebfd28`, present at `d98a757` | ✅ |
| 12 | 149 files / 5090 tests, 148 / 5087 passed at `0ebfd28` | Re-added the reacceptance `ra-logs/g2-test.log` per package | ✅ |
| 13 | Figma key `AJikPirZmrpaP59L6Gqhnn` (handoff §1.2) | `handoff:53` | ✅ |
| 14 | Roadmap Dialog `:150-176` has a test; 4 primary pages `tabChange`→`set activeTab`; `#FFFFFF@0.5` still in the phase-2 exception; `out-of-stock-mask` in use | Read the code, the 7 `page.json` files, `decisions/phase-2.json` and `ProductCard.tsx` | ✅ |
| 15 | Evidence README numbers (per-package tests, 7 export sizes, manifest 820/49/37/7, coverage, g10 summaries) | Compared with `baseline/` and `final/` logs | ✅ |
| 16 | Screenshot counts in fix-wave §2 | Real baselines at `0ebfd28` are 175 / 34 / 63, so the errata column is right. But the record was written at `197222a`, where its `find` count of 63 for blocks included 7 failure screenshots. | ❌ I-1 |

**Ignore-rule probe**

- Tracked screenshots: 272, and all are `*-chromium-darwin.png` (ui 175, biz 34, blocks 63).
- `git ls-files '*__screenshots__*' | git check-ignore --no-index --stdin` matches 0.
- `ls-files --cached --ignored --exclude-standard` returns nothing under `__screenshots__`.

Synthetic paths:

| Ignored (by `.gitignore:18/19`) | Not ignored |
|---|---|
| `b-1.png` | `b-chromium-darwin.png` |
| `b-2.png` | `b-1-chromium-darwin.png` |
| `b-12.png` | `step-2-chromium-darwin.png` |
| `__screenshots__/b-1.png` (no sub-directory) | `b-chromium-linux.png` |
| the real docs and blocks failure-screenshot names | `packages/ui/src/assets/icon-1.png` |
| | `content/assets/home/banner-1.png` |

`b-123.png` is not ignored. That doesn't matter: guard test 1 (`-\d+\.png$`) would still catch it if it were committed.

Guard behaviour:
- If a failure screenshot is committed (`git add -f`), test 1 fails.
- If the rule ever swallows a baseline, test 2 fails.

### Strengths

- **The records stay true even where the plan's wording was wrong.**
  - The implementer did not claim "T1 re-ran the seed" when `905f9a6` had already done it.
  - They proved the guard red on the commit where drift actually existed, with the reacceptance's exact digests.
  - They rejected the plan's naive `git log -1` result for §4.1.
- **The errata can be checked.** Every row names commits and gives a reproducible check command. The in-place strike-through keeps the original text, as the plan required.
- **The gate script is careful.**
  - Each command gets its own log with a header and an `exit=` line.
  - "Only timestamps changed" is proven by a normalized diff before anything is restored, instead of a blind `git restore`.
  - g12b uses `find`, so it still catches failure screenshots that the new ignore rule now hides from `git status`.
  - The final run used the script from the commit being verified.
- **The baseline shows the failure honestly.** It was archived in pure P1 order, so the docs failure is visible rather than worked around.
- **The ignore rule is safely narrow.** It avoids the tempting `*-[0-9]*.png`, which would also match `…-1-chromium-darwin.png`.
- **The drift guard needs no maintenance.** It has no hard-coded digests, so legitimate re-seeds keep it green.
- **Hygiene is clean.** G12, G13 and G15 all pass, and the scratch clones were cleaned up.

### Issues

#### Critical

None.

#### Important

**I-1. The fix-wave screenshot-count correction mixes two commits and leaves an untrue sentence.**
Location: `docs/superpowers/reports/2026-09-29-phase4-5-fix-wave.md:53-56`; also errata row `:9` and §6 row 5 `:338`.

*What:*
- The §2 line was written in `197222a` (`git log -S'合计 275'`).
- At `197222a`, `git ls-tree` shows these counts, which exactly reproduce the record's `find` numbers 175/37/63 = 275:
  - real baselines: ui 175, biz 34, **blocks 56**;
  - failure screenshots: biz 3, blocks 7. The blocks ones are the 6 `interactions.test.tsx/CategoryView-…-1.png` files plus `blocks.test.tsx/…category-view-default-1.png`, all added by `04d11c8`.
- T1 strikes only biz (37→34) and the total (275→272) and leaves "blocks 63" as if it were correct.
- 272 is the real-baseline count at `0ebfd28`. Blocks only reached 63 there because `f330ac0` added 7 order-block baselines.
- 272 is not what `find` would have printed at any commit. At `0ebfd28`, `find` gives 175/37/70 = 282. So the corrected line is internally inconsistent: it blames `find` for counting failure screenshots, yet presents a count that has none.
- The next sentence is left unmarked: 「其中 blocks 在修复波里净增 7 张（新增 ProductCard 的 three-col/swimlane/new-user 三个示例、…）」. It is false at both commits:
  - The three ProductCard examples are biz baselines (biz 31→34; `git diff --name-status ec2de0d 197222a -- packages/biz/test/browser/__screenshots__/`).
  - The blocks "+7" at `197222a` were the failure screenshots.
  - At `0ebfd28`, the real +7 are `order-action-bar-*`, `order-item-*` and `order-item-corridor-*`.
- Two related places have the same problem:
  - Errata row `:9` says only 「biz 的 37 里有 3 张失败截图」 and is silent on blocks.
  - §6 row 5 (`:338`) says 「修复波后 63 张」, which was equally inflated when it was written.

*Why:* Review Focus 1 requires a correction to match command output for a named commit. This one silently switches commits and leaves an untrue explanation right under it. The reacceptance's own wording (次要-3) is partly to blame, but the inline correction wording is T1's.

*Fix:* Name both commits explicitly:
1. Rewrite the inline note, for example: 「写本记录时（`197222a`）`find` 把失败截图也数进去了：真实基准 ui 175、biz 34、blocks 56（合计 265），失败截图 biz 3、blocks 7；`0ebfd28` 上 `f330ac0` 新增三个订单楼层 7 张基准后为 ui 175、biz 34、blocks 63（合计 272），另有 biz 3、blocks 7、docs 1 张失败截图，接手 T1 已删除」.
2. Strike and correct the 「净增 7 张（…）」 sentence: the three ProductCard examples are biz's +3, and blocks' +7 at the time were the failure screenshots added by `04d11c8`.
3. Align errata row `:9` with this.
4. Annotate `:338`.

**I-2. The drift guard misses text drift in every seed without a digest.**
Location: `tools/governance/test/repo-drift.test.ts:18`, via `tools/governance/src/pending.ts:250`.

*What:*
- `detectSeedDrift` skips any seed that has no digest: `if (!seed.digest) continue`.
- Only `tokens.provisional` has a digest (`seeds-phase1.ts:58`).
- So 15 of the 16 current fixed seeds (13 of them still pending), and every future `seeds-phase5.ts` item, are checked only for "the id exists".
- Two failures slip past this test, `governance check` (g10) and P1:
  - editing a seed's `summary` and forgetting `pnpm governance seed --phase N`;
  - hand-editing pending JSON text, which G6 forbids.

*Why:*
- The plan's Review Focus 4 assigns exactly 「改了…没重跑治理种子 / 治理 JSON 手改」 to this test.
- The very next users edit summaries of seeds without a digest: T3 Step 4 (`rules.antdWrappers` in `seeds-phase3.ts`) and the P7 updates in T9, T11 and T13.
- The test was copied verbatim from the plan, so the gap is in the plan. But it lives in T1's deliverable.

*Fix:*
- For each fixed seed still in `pending.items`, also assert that `{kind, title, summary, ref, detail, digest}` equal the fresh seed.
- Keep the digest-only comparison for decided items, whose text is intentionally frozen (`pending.ts:124`).
- This is compatible with legitimate re-seeds, because `mergeItems` replaces pending text on re-seed (`pending.ts:128`).
- I ran this comparison read-only against the current tree: all 16 fixed seeds match on every field, so the stronger guard is green today.
- If the main session prefers, it can move this into T3 instead, as long as it lands before T3 Step 4.

**I-3 (owner: main session). The plan still runs the manifest after the tests.**
Location: plan P1 (`2026-09-30-phase4-5-takeover.md:62-78`) and handoff §4.3 (`docs/handoff/2026-09-28-antigravity-handoff.md:137-147`).

*What:*
- Both still run `pnpm manifest` after the tests.
- Only `$EVI/scripts/p1-gates.sh:83-85` adds g02b, and the plan never mentions that script.
- Executors see only their own task plus the global sections.
- T16 Step 3 (`:1340`) runs P1 on a clean checkout, and T16's `check-record.mjs` (`:1363`) compares against logs. Both will differ from what T1 archived: there will be a g3 failure, or an unexpected `g02b` log.

*Why:* Without a change to the plan, T16's clean-checkout g3 fails again, or someone "fixes" the docs test in violation of G15.

*Fix:*
1. Before dispatching T2, change P1:
   - add g02b (`pnpm manifest`) before g3, or move g6 before g3;
   - point P1 to `p1-gates.sh`.
2. Tell T16 to expect `g02b-*.log`.
3. Ask the docs branch for the root-cause fix: make the `apps/docs` tests self-contained. Either:
   - add a Vitest `globalSetup` in `apps/docs/vitest.config.ts` that generates `dist-manifest/`. This also removes the risk of a stale manifest in worktrees. Note that pnpm does not run `pretest` hooks by default, so a `pretest` script is not a reliable alternative. Or:
   - stop `component-page.test.tsx:375-390` from depending on the page height that the manifest produces: mock `src/data/manifest.ts`, or guarantee enough scroll room.
4. After that fix, drop g02b and add a note to handoff §4.3.

#### Minor

**M-1. The evidence README doesn't record the discarded first baseline run.**
Location: `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t01-gates/README.md`.
- The baseline was run twice:
  - the first run's g11b flagged the title date in `coverage.md`;
  - the normalizer in `p1-gates.sh:49` was then widened;
  - only the second run was archived.
- `tdd/5-docs-component-page-with-manifest.log` (started 20:33:28) was taken on that first, unarchived clone. The archived baseline starts at 20:36:17.
- The implementer's report says all this, but the report is git-ignored.
- Fix: add two sentences to the evidence README. Optionally add an isolated control (the same file without `dist-manifest/` fails), so the root-cause proof changes only one variable.

**M-2. Records T1 edited still describe the budget the old way, or point to things that moved.**
- `docs/superpowers/reports/2026-09-29-phase5-acceptance.md:14` says 「预算已按根因调整为 2.2 MB」. It should say the design lead decided it (D-5).
- `docs/superpowers/plans/2026-09-29-phase4-5-fixes.md:22-25` has two problems:
  - It still presents the raise as the executor's decision.
  - It says the before/after values are in the `export.ts` comment. T1 replaced that comment, which now has only 2125 KB, so T1's own edit made this pointer stale.
- `docs/handoff/2026-09-28-antigravity-handoff.md:131` shows 「约 0.7 MB」 next to the 2026-09-30 D-5 date, while product-detail is 968 KB at `d3e00a3`. Line `:401` got 「（阶段 3 时）」 but `:131` didn't. This is the plan's text, but it needs the same fix.
- Fix: add a one-line D-5 note to each.

**M-3. The errata wording 「这句只在 `e9b3f36` 当时成立」 is imprecise.**
Location: `docs/superpowers/reports/2026-09-29-phase4-5-fix-wave.md:10` and `:112`.
- `b868d9e` also re-seeded (`1e63e8398977` → `deaeab245997`), so "no drift" held from `e9b3f36` until `f330ac0`, not only at `e9b3f36`.
- Fix: write 「从 `e9b3f36` 到 `f330ac0` 之前成立」.

**M-4. The STATUS entry claims clean-checkout green before that was verified.**
Location: `docs/handoff/STATUS.md:28`.
- The entry is stamped 20:44 and says 「门禁在干净检出上复绿」.
- The committed state was first verified on a clean checkout at 20:50–20:52 (`final/`, on `d3e00a3`, committed at 20:50:19).
- `d2ae938` updated only `HEAD_AT_UPDATE` and `UPDATED_AT`.
- The plan's step order caused this.
- Fix: append 「（`d3e00a3` 干净检出终验，见 `t01-gates/final/`）」, or restamp the entry.

### Assessment

**Task quality:** Needs fixes

The core work is solid, and I verified it independently:
- The gates are green on a clean `d3e00a3` checkout, with the openly documented g02b stopgap.
- The 11 failure screenshots are gone, and the ignore rule cannot match any of the 272 `-chromium-darwin.png` baselines.
- The drift guard has a credible RED and no hard-coded digests.
- The D-5 wording and the D-4 reason are corrected.
- G12, G13, G14 and G15 are all respected.
- 15 of 16 record spot-checks are exact.

One short fix round is needed:
- I-1: a small, T1-owned edit to the record.
- I-2: extend the guard now, or the main session explicitly moves it to T3, before T3 Step 4.
- The minors can go in the same round if convenient.

I-3 is an action for the main session: change P1 and T16 in the plan, and get the root-cause fix from the docs branch. It does not block T1.
