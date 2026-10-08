# T1 re-review 1: fix round 1 (`d8c87ab..08d8d7d`)

Scope: the seven required items from `task-T1-review.md`, plus new breakage introduced by the fix diff. Nothing else was reviewed.

What I ran. All of it was read-only, and `git status --short` is empty at `08d8d7d` afterwards.
- `pnpm --filter @ddmc-ds/governance test`: 5 files / 81 tests, exit 0.
- `pnpm --filter @ddmc-ds/governance typecheck`: exit 0.
- `git ls-tree` screenshot counts for 8 commits × 4 packages.
- Two committed evidence scripts, `t01-screenshot-counts.sh` and `t01-provisional-drift-history.mjs`. Both read git objects only. Their output is identical to the committed `fix1/*.log` files.
- Scratch-only checks under the session scratchpad:
  - A `git archive 08d8d7d` replica of `tools/governance`, `governance/` and `packages/tokens/dist/tokens.json`.
  - The old test (`d8c87ab`) and the new test run side by side against edited copies.
  - A tsx script that drives the real `cli.run` / `mergeItems` / `resolveItems` on temp copies of `governance/`.
  - All scratch was removed, symlinks first.

### Item Verdicts

**1. I-1, screenshot counts: ADDRESSED.**

My own `git ls-tree` counts (baseline `-chromium-darwin.png` / failure `-N.png` / all):

| Commit | ui | biz | blocks | docs |
|---|---|---|---|---|
| `197222a` | 175 / 0 / 175 | 34 / 3 / 37 | 56 / 7 / 63 | 0 / 1 / 1 |
| `0ebfd28` | 175 / 0 / 175 | 34 / 3 / 37 | 63 / 7 / 70 | 0 / 1 / 1 |
| `ec2de0d` and `a303f37` | 175 | 31 | 56 | none |
| `d3e00a3` and `08d8d7d` | 175 / 0 / 175 | 34 / 0 / 34 | 63 / 0 / 63 | none |

- The record's `find` numbers at `197222a` are 175 / 37 / 63 = 275. The real baselines are 175 / 34 / 56 = 265.
- The line was written in `197222a` and unchanged through `3757f07` (`git log -S'合计 275'`, and `git show <c>:…fix-wave.md`).
- `0ebfd28` has 272 real baselines. `find` would give 282 there, and the corrected line no longer claims that.
- `fix-wave.md:53-60`, errata row `:9` and §6 row 5 (`:342`) all use these numbers and name the commit each one belongs to.
- The 「blocks 净增 7 张」 sentence (`:57-60`) is struck through and corrected:
  - The three ProductCard examples are biz's +3 (biz 31 → 34).
  - `04d11c8` is the only commit that added the 7 blocks failure screenshots. `git log --diff-filter=A` on `*-1.png` returns only that commit.
  - blocks baselines stay 56 until `f330ac0` (`06d40e0` is still 56). The real +7 are `order-action-bar-*`, `order-item-*` and `order-item-corridor-*`.
  - The `M` entries are only the `template-primary-*` and the two bottom-bar baselines, as the note says.
- The commands and outputs are in `t01-gates/fix1/screenshot-counts.log`, with the script at `scripts/t01-screenshot-counts.sh`. Re-running the script reproduces the log byte for byte.

**2. I-2, drift guard compares fields: ADDRESSED.**

The code, `repo-drift.test.ts`:
- `pendingTextDrift` compares `phase, kind, title, summary, ref, detail, digest, values` of every fixed seed still in `pending.items` against `itemSchema.parse(seed)`, which is exactly what `mergeItems` writes.
- Decided items keep the digest-only comparison. This is correct: `mergeItems` skips a decided item whose digest is unchanged, so its text is frozen.
- The 16 fixed seeds in the real repo match on all fields. None of them lives in both pending and decisions.

RED and non-vacuity, reproduced independently. I used a `git archive` replica, the unmodified new test, the old `d8c87ab` test, and the real CLI:

| Scenario | Old test | New test |
|---|---|---|
| R1: hand-edit `pending/phase-1.json`, `rules.figmaWriteback.summary` | 6/6 green (the hole) | 阶段 1 red |
| R2: edit `seeds-phase3.ts`, `rules.antdWrappers.summary`, no re-seed | green | 阶段 3 red |
| R3: hand-edit `tokens.provisional.detail`, digest kept | green | 阶段 1 red (and the counterproof, see Minor 2) |
| R4: hand-edit `conventions.naming.title` in phase-0 pending | green | 阶段 0 red |
| R5: mutation `drift.push(...)` → `void field` | n/a | only the counterproof goes red (`expected [] to deeply equal [ Array(1) ]`) |

- The committed `fix1/drift-guard-red.log` says the same. Its line numbers (`:66`, `:84`) match the committed test file.
- The test contains no hard-coded digests, counts or commit ids. The counterproof picks its target dynamically (the first digest-less phase-1 seed) and asserts the precondition.

**3. I-3, handoff part: ADDRESSED.**

- Handoff §4.3 is now typecheck → `pnpm manifest` → test → lint:tokens → check:pages → export → docs:build. The old trailing `pnpm manifest` is removed.
- The paragraph below the code block gives the reason. The docs browser test reads the git-ignored `dist-manifest/`, so a clean checkout fails 1 test. It also says the step can move back once the docs branch adds a globalSetup.
- That matches plan P1 g2b (`d8c87ab`): g2b runs before g3 and g6 stays.
- The `p1-gates.sh` diff is comment-only. The header now says g02b = the plan's g2b, and `P1_PURE=1` = the order before `d8c87ab`. The script body agrees: g02b runs before g03 unless `P1_PURE=1`.

**4. M-1, first baseline run and widened normalizer: ADDRESSED.**

- README line 7 records these points:
  - The baseline ran twice.
  - g11b flagged the `coverage.md` title date (「设计变量覆盖率报告（YYYY-MM-DD）」).
  - The normalizer was widened.
  - Only the second run is archived, and its start time is 20:36:17.
- The times match the logs: `baseline/g00-install.log` starts at 20:36:17, and `tdd/5` shows `Start at 20:33:28`. The README says `tdd/5` came from the first, unarchived clone.
- `normalize()` in `p1-gates.sh` contains the title-date rule.
- The optional isolated control was added:
  - A: no `dist-manifest/`, 1 failed / 53 passed. The failure is the same `component-page.test.tsx:390`.
  - B: after `pnpm manifest`, 54 passed.
  - Both ran on one clean `d8c87ab` clone.
- Residual inconsistency: Minor 1.

**5. M-2, D-5 notes: ADDRESSED.**

- `phase5-acceptance.md:15`: says 2.2 MB is the design lead's decision D-5, not the executor's.
- `plans/2026-09-29-phase4-5-fixes.md:26`:
  - It says the budget raise was not the executor's decision to make.
  - It says the `export.ts` comment was rewritten, so the pointer is stale.
  - The claim holds. `export.ts:28` now has only 2125 KB, and 2043 → 2125 KB lives in fix-wave §2 (`:62`, which points to §5.7) and §5.7 (`:310-312`).
- `handoff:131`: now 「约 0.7 MB（阶段 3 时），`d3e00a3` 上为 968 KB」.
  - 968 KB is confirmed at `final/g07-export-pd.log:20`.
  - "约 0.7 MB (阶段 3)" is fair: phase-3 acceptance shows 721 KB and 661 KB.

**6. M-3, wording: ADDRESSED.**

- `fix-wave.md:10` (errata row) and `:116` (body; it was `:112`) now read 「从 `e9b3f36` 到 `f330ac0` 之前成立」, and both mention `b868d9e` re-seeding.
- I recomputed the history with the committed script. Output is identical to the committed log:

| Commit | Provisional variables | Digest | State |
|---|---|---|---|
| `e9b3f36` | 763 | `1e63e8398977` | no drift |
| `b868d9e` | 731 | `deaeab245997` | no drift |
| `f330ac0` | 748 | fresh `43ae63679a6f` vs stored `deaeab245997` | drift |
| `be28cad` | 748 | fresh `43ae63679a6f` vs stored `deaeab245997` | drift |
| `905f9a6` | 749 | `442073b07202` | no drift |

- The moved pointers 「现第 115 行」 and 「现第 363 行」 point at the right lines.

**7. M-4, STATUS: ADDRESSED.**

- The `STATUS.md` diff is one line, the 20:44 entry. It now reads 「门禁在干净检出上复绿（`d3e00a3` 干净检出终验，见 `t01-gates/final/`）」. This is the first of the review's two options.
- `STATUS: BLOCKED`, `OWNER`, `HANDOFF_READY`, `UPDATED_AT` and `HEAD_AT_UPDATE` are untouched. G14 is respected.
- The stamp and header are noted under Out-of-Scope.

### New Breakage

**Critical: none. Important: none.**

Checked and clean:
- **No spurious failures from the stronger guard.**
  - I drove the real `run(['seed'|'resolve'…])` on temp copies of `governance/`.
  - Then I ran the real, unmodified test plus the real CLI in the replica.
  - The T3 flow stays green:
    - Add `SEEDS[5]` and the guard goes red, listing the ids that are not seeded yet.
    - After `seed --phase 5` it is green.
    - After `resolve` on 7 items it is green.
    - The 4 undecided items stay in pending.
  - T3 Step 4 (append to `rules.antdWrappers`, `seed --phase 3`) is red before the seed and green after.
  - P7 updates stay green:
    - Editing a decided seed's summary and re-seeding is green, with no duplicate pending copy.
    - Editing a pending seed is red until re-seeded, then green.
    - Appending a new id is red until seeded, then green.
    - Editing a seed after it was resolved as `modified`, then re-seeding, is green.
  - Phase 1 `tokens.provisional`: resolve it, grow the token list → digest drift is reported; `seed --phase 1` re-raises it into pending → green.
  - `governance/decisions/phase-{1,3,4,5}.json` do not exist today (only phases 0 and 2 have one). `loadDecisions` returns empty, which is fine.
- **Records are consistent with each other.** I checked these against each other and against git:
  - the fix-wave errata, §2 and §6 rows,
  - `screenshot-counts.log`,
  - the README's baseline / `tdd/5` / g02b statements,
  - STATUS, the handoff, plan P1 and `p1-gates.sh`,
  - the `export.ts` comment and the phase-5 and fixes-plan D-5 notes.
  - The exceptions are Minors 1 and 3.
  - No test or tool reads the changed docs (`tools/structure/test` reads only source and `rules.md`).
- **No secrets.** I scanned the full diff for key prefixes, `*_KEY=`, `Bearer`, `.env` values and long high-entropy strings. The only hits are local scratch paths, the session UUID, an env-var name inside existing errata text, and the existing rule text about `FIGMA_TOKEN`.
- **Commit hygiene** is fine:
  - One commit, parent `d8c87ab`. The reflog is linear, with no amend or rebase.
  - The message is Chinese with no attribution line.
  - Only T1 paths changed. `apps/docs` is untouched (G15). The fix report lives in the git-ignored `.superpowers/`, and the fix diff contains no reference to it.
  - File modes are 100644, the same as `p1-gates.sh`.
  - `git diff --check` flags trailing whitespace only inside raw tool logs.

**Minor (3):**

1. **Evidence README line 3 still says 「基线一次、T1 修复提交之后终验一次」**, while the M-1 text on line 7 says the baseline ran twice (only the second run is archived). Suggested wording: 「基线一次（实际跑了两次，只归档第二次，见下）」.
2. **The counterproof loads the live phase-1 pending and decisions files.**
   - Any genuine phase-1 drift, for example "changed tokens, forgot `governance seed --phase 1`", turns the phase-1 test and the counterproof red together (R3 above).
   - The counterproof's label 「这正是修复轮 1 补上的漏洞」 then suggests the hole has reappeared, and "修复轮 1" means nothing outside this session.
   - It does not fail on clean data. It just doubles the red signal and can mislead the person reading it.
   - Cheaper and more independent: build the temp pending file from the fresh seeds (`SEEDS[1].map(s => itemSchema.parse(s))`) plus the hand-edit, and use an empty decisions file.
3. **The handoff §4.3 hint is one digit short.**
   - It says `.gitignore` hides these files and tells the reader to use `find … -name '*-[0-9].png'`.
   - But `.gitignore:18-19` and g12b also cover `*-[0-9][0-9].png`. A `-10.png` would be invisible to both `git status` and the hint.
   - Plan P1's pass criteria (`:79`) use the same one-digit pattern. Making the hint `-name '*-[0-9]*.png'` would be too broad, since it would also match baselines like `…-1-chromium-darwin.png`. Use two `-name` clauses with `-o`, like g12b.

### Out-of-Scope Observations

- The plan's T1 text still holds the pre-fix versions:
  - the digest-only test body (`plans/2026-09-30-phase4-5-takeover.md:199-219`),
  - the Step 7 errata row for counts (`:298`, 「blocks 63 … biz 的 37 里有 3 张失败截图」),
  - the Review-Focus 4 description of the guard (`:122`, "摘要不漂移").
  - This is harmless unless someone regenerates T1. It is the main session's document.
- Hypothetical anomaly:
  - A fixed seed that sits in both pending and decisions (only reachable by hand-writing a decision, which G6 forbids) cannot be repaired by `seed` or `prune`.
  - `mergeItems` skips it, and `prune` needs digests on both sides. The guard would keep asking for `seed`.
  - I reproduced this with `conventions.naming`. No such item exists today, and no CLI-only flow creates one.
- `SEEDED_FIELDS` is a hard-coded list. If `itemSchema` gains a field, it is silently not compared. Deriving it from `Object.keys(itemSchema.shape)` would avoid that.
- `t01-drift-guard-red.sh` does not check that `$1` is a throwaway clone. It runs `sed -i` and `git checkout -q -- <files>` there. Pointed at the real worktree it would discard uncommitted edits to `governance/pending/phase-1.json` and `seeds-phase3.ts`. A clean-tree precondition would be cheap.
- STATUS bookkeeping:
  - The M-4 entry is stamped 20:44 but cites a verification that finished at about 20:52.
  - `UPDATED_AT` (20:53) and `HEAD_AT_UPDATE` (`d3e00a3`) were not advanced by the 21:32 edit.
  - This is consistent with the review's allowed fix and with `HEAD_AT_UPDATE` meaning "last commit verified on a clean checkout". Consider restamping when T2 appends its entry.
- The fix-wave errata table points at its own body by line number (「现第 115 行」, 「现第 363 行」). This round had to renumber both (111 → 115, 359 → 363), and every later edit above them will do it again. A section reference would be sturdier.
- The test comment and assertion label cite 「评审 I-2」 and 「修复轮 1」, and the plan cites 「T1 评审 I-3」. These resolve only in the git-ignored `.superpowers/sdd`. The repo already does this elsewhere (`roadmap.md:9`), so it is low priority.

### Verdict

**PASS.** All 7 required items are ADDRESSED, and none is NOT ADDRESSED. There is no new Critical or Important breakage, and there are 3 Minor items. The main session can accept the fix round. Minors 1 and 3 are one-line edits; Minor 2 is cheap and is best done together with the next change to that test, or with T3, which first exercises phase-5 seeds.
