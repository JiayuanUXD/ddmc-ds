# T2 review: reference device 375×812 → 390×844 (D-7)

Reviewed range: `08d8d7d..3a59be2` on `fix/phase45-takeover`.
- `3b76a1d` is the implementation: tokens, tests, the viewer, 272 baselines and evidence.
- `3a59be2` adds the clean-checkout gate logs.
- The evidence directory is `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t02-device/`.

The review was read-only. What I ran locally, in the worktree, one command at a time (arm64, Node 24.14.0, pnpm 11.7.0):
- `pnpm --filter @ddmc-ds/structure exec vitest run test/device-viewport.test.ts`: 3/3 passed.
- `pnpm --filter @ddmc-ds/blocks exec vitest run --project browser test/browser/blocks.test.tsx -t "卡片宽度|标记落在|faq：|quality-traceability："`: 8 passed. These are the PromoBar/ServiceBar/QualityTraceability width tests, the three template-marker tests (including the new 390×844 assertions), and the faq and quality-traceability screenshots.
- I pulled old and new baselines with `git show` into my scratchpad and opened 16 of them across ui, biz, blocks, templates and full-screen overlays. A small sharp script measured text-line extents in two of them. The scratch files were deleted afterwards.

`git status --short` was empty before and after.

### Spec Compliance

**Verdict: compliant.** All nine steps are done. Every departure from the plan text is disclosed and backed by evidence, and I accept all of them.

| Step | Result | What I verified |
|---|---|---|
| 1 Failing tests | ✅ | `device-size.test.tsx` is the plan text, plus a header comment and multi-line JSX. `device-viewport.test.ts` is the plan text plus the docs-shell allowance and a third test that pins the rule. Also present: the two template assertions (`blocks.test.tsx:128-130`, `:142-144`), the export viewer test (`export.test.ts:120-138`) and the thumbnail assertion (`pages-overview.test.tsx:133-135`). |
| 2 RED | ✅ | `tdd/1-red-*`: device-size fails twice (375×812). The viewport guard lists exactly 19 `viewport(375, 812)` (ui 9, biz 1, blocks 9). The templates show [375, 812]. The export test says `expected 375 to be 390`. Timestamps are in the right order: RED 22:00 → coverage-before 22:01 → build 22:02 → GREEN 22:07. |
| 3 Tokens | ✅ | The `layout.json` descriptions for screen.width, screen.height and safe-area.bottom match the plan text character for character. safe-area.top is written in its decided form (Q1 = A under the recorded authorization), which is acceptable. `viewer.screen-width-375` is added as provisional with the plan text. `viewer.screen-width-390` is deprecated correctly: alias `{layout.screen.width}`, `deprecated {replacedBy, since}`, and the repo's 「原说明」 convention (cf. `component/tab.json:13`). `tokens:migrate` found no references. The phase-1 seed being a no-op is correct: `loadProvisionalPaths` (`tools/governance/src/seeds-phase1.ts:31-33`) digests paths only and skips the app tier and deprecated tokens. The clean-checkout g01b shows only `generatedAt` changes. In dist, `tokens.json`, `tokens.css` (`--layout-screen-width: 390px`, `--layout-screen-height: 844px`, `--viewer-screen-width-375: 375px`) and `index.js` agree with the source. |
| 4 Viewports, demos, comments | ✅ | 19 viewports now use `DEVICE`. Also changed: `touch-target.ts`; preview-rendering 812/375/812 → `DEVICE`; 7 places in 5 biz demos → `vars.layout.screen.width`; swiper width and image-viewer width×height → `values`; every comment the plan lists (`ExampleCard.tsx:44` was already correct). The two extra README corrections are right. The `apps/docs/src` diffs touch comments only (G15). The 7 named consumers read tokens only (`consumers.txt`). My grep of `packages/*/src`, `packages/*/test`, `apps/*`, `tools/*` and `content/` found no other device-size literal; the leftovers are listed under Assessment. |
| 5 Viewer | ✅ with deviation ② | `Viewer.tsx:13,18,39-42,92`, `viewer.css:14-22`. |
| 6 Baselines | ✅ | ui 175, biz 34, blocks 63 before and after. All 272 are `M`, none added or deleted. All 272 PNGs are 390 wide, 23 are 844 high, and 6 grew in height proportionally (home-banner, gallery ×2, waterfall, review-area, rich-text). The runs before `-u` failed only on dimension mismatches, 175/34/63, which equals the counts. There are no `*-N.png` on disk. `classify.txt` shows 272 resized. The commit message says the change is intentional and points to `baselines.md`. The images were sampled (52/272, authorized by the main session) instead of all opened as P5 asks; this is disclosed. |
| 7 Export, coverage | ✅ | All 7 pages ≤ 2253 KB (home 2130). `coverage-before.txt` and `coverage-after.txt` differ only in the end timestamp, so Q2 is not needed. |
| 8 Records | ✅ | The README covers the decision source, the Figma lines, Q1, Q2, the ddds note and why `shell.test.tsx` is unchanged. I checked the Figma lines against `ra-logs/figma-nodes.txt:3,8,422,426,1343` and the ddds references `DESIGN.md:129/131/132`, `Viewer.tsx:57,97-98` and `HomeIndicator.tsx:12`. The STATUS entry (`STATUS.md:28-29`) is the plan text word for word plus one 「补充」 line, and `STATUS: BLOCKED` is unchanged. |
| 9 Gates, commit | ✅ | Clean checkout of `3b76a1d`: g0–g9 exit 0. My recount of `g03-test.log` gives 178 files / 5773 tests / 0 failures. g10 shows no drift and no unseeded items. g11 is 99.5% (1810/1819). g12 is empty. The commit subject is the plan text. |

**Judgment on the declared deviations**

1. **Guard scope: accepted.**
   - apps/docs has 32 numeric viewports; the smallest first argument is 500 (`components-overview.test.tsx:109`). All of them are in files G15 protects, so the literal plan regex could never pass.
   - The narrowed rule still forbids phone widths (<500) in apps/docs and any number anywhere else. The third test pins the rule.
   - One limitation remains: only the first argument is checked (M-6).
2. **Viewer label: accepted.**
   - `tools/token-lint/exemptions.json`: `valuesCheck` includes `apps/*/src/**`, and the TL_VALUES exemption does not cover `apps/export/src`.
   - `plan-literal-values-import.log` shows the TL_VALUES error at `Viewer.tsx:6:10`. With the plan's version the pages would weigh 901/1590/858/2194/866/1031/732 KB, about +64 KB each, leaving home only 59 KB of headroom. The file was restored and checked with `cmp`.
   - `@ddmc-ds/tokens/numeric` has no layout or viewer group, so reading the resolved CSS variable is the least invasive option. `PagesOverview.tsx:23` already does the same.
   - The export test clicks buttons named 「375」 and 「390」, so a missing variable (which would render the label NaN) would fail it.
3. **safe-area.top wording: accepted.** The plan's 「已决定」 note voids the pre-decision column.
4. **QualityTraceability fix: accepted.** Step 6.4 authorizes it; see Strengths.
5. **Sampling baselines: accepted as authorized.** The limit of the right-margin screen shows in I-1: it measures width only and cannot see alignment.
6. **The two extra README corrections: accepted.**

**Constraint checks**
- **G12:** I scanned the non-PNG diff for figd_/sk-/ghp_/AKIA/Bearer/`*_KEY=` patterns and found nothing. No evidence file is larger than 5 MB.
- **G13:** the reflog is linear (08d8d7d → 3b76a1d → 3a59be2), there are no stashes, and no attribution lines. Only T2 paths are committed.
- **G14:** the `STATUS:` line is unchanged.
- **G15:** in `apps/docs` only comments changed in `src`, and test edits are limited to the two allowed files.
- **Other branches:** I did not touch other worktrees. The branch `docs/heroui-followups` has no commits beyond the merge base `f2792c7`; I checked through git objects only.

### Strengths

- **The token change is exact and traceable.** The descriptions are the plan text, every Figma and ddds reference checks out, the deprecation follows the documented flow, and dist agrees with the source on a clean checkout.
- **The guard has real teeth.** It caught all 19 hard-coded viewports. Its self-test pins the allowance so it cannot quietly widen. The narrowing needed by G15 is minimal and explained, and the evidence file lists the 32 docs-shell viewports.
- **The TDD trail is solid.** Five RED/GREEN pairs have timestamps in the right order. The new assertions use literals, so they could go RED at all.
- **The QualityTraceability fix is correct and tested properly.**
  - It matches ddds `src/blocks/品控溯源/index.tsx:60-62`: a block `<div role="button">` with `margin: '9px 9px 0'`.
  - The fix follows the same pattern as P3-R15, and `text-left` puts the title back beside the shield.
  - The RED test measures the real `<button>`, not the wrapper: 91.2 → 372.
  - In the new baseline the card is full width with the steps spread out; before, it was a 262-wide card with the step labels run together.
- **The baseline work is rigorous.** Counts are unchanged and every image is classified by script. The 6 proportional-height images and the 23 full-screen images are explained. Pre-update runs prove that only dimensions failed. There are no stray failure screenshots.
- **The deviations are backed by measurement.** The lint error and the +64 KB were each reproduced, logged, and the file restored and checked with `cmp`.
- **The report is honest about what was not done:** 372 left to T11, the 357 demo wrappers, the docs-branch wording, and the stale STATUS fields.

### Issues

#### Critical

None.

#### Important

**I-1 — Two cards still inherit the `<button>` default `text-align: center`, and the committed record says Faq shows no symptom when its baseline does.**

- **Where:**
  - `packages/blocks/src/faq/index.tsx:30-34`: the page margin sits on the `OptionalPressable`, with no `w-full` and no `text-left`.
  - `packages/blocks/src/soul-recipe/index.tsx:38-42`: the recipe-card `OptionalPressable` has no `text-left`.
  - The record: `t02-device/baselines.md:80` says 「FAQ 有同样的隐患，但当前没有表现出来」. Task report §10.3 says 「它在截图里没有表现」.
- **What:**
  - When a handler is bound, `OptionalPressable` renders a `<button>`. The Tailwind 4 preflight does not reset `text-align`, so the browser default `text-align: center` is inherited by the card's text.
  - **`faq-default`**, in both `08d8d7d` and `3b76a1d`: the wrapped answer lines are centered.
    - On the new baseline the answer paragraph starts at x≈52, but the last line 「天。」 spans x 193–210. On the old baseline 「7–10天。」 spans x 170–218.
    - In ddds, `src/blocks/常见问题/index.tsx:25,41` is a block `<div role="button">` with a left-aligned `<p>`.
  - **`soul-recipe-default`**: the recipe title spans x 109–233, centered on the 306-wide card (card center x = 171).
    - In ddds, `src/blocks/灵魂菜谱/index.tsx:44,79` is a `<div role="button">` card with a left-aligned title.
  - **Real pages:** `content/pages/product-detail/page.json` binds `press` on Faq (order-detail does too) and `recipePress` on SoulRecipe, so the published pages show the same thing.
  - Faq is also the last block that still puts the page margin on the pressable, against the binding rule P3-R15 (handoff §5.5). With short content it would shrink the same way QualityTraceability did.
- **Why it matters:**
  - It is the same class of defect T2 just fixed in QualityTraceability.
  - A committed record states the opposite of what the baseline shows (Review Focus 1).
  - It is visible on real pages (Review Focus 5).
  - Leaving it means re-recording these two baselines again later.
- **Fix** (recommended in this task's fix round; about 10 lines and 2 baselines):
  1. **Faq:** same as QualityTraceability. Move the margin to an outer `<div style={{ margin: \`${gutter} ${gutter} 0\` }}>` and give the `OptionalPressable` `w-full text-left`.
  2. **SoulRecipe:** add `text-left` to the card's `OptionalPressable` class list.
  3. **Tests first:**
     - Add Faq to the 「卡片宽度铺满容器」 group with a short question and answer; it goes RED by shrinking.
     - Assert that `getComputedStyle(card).textAlign` is `left` for the QualityTraceability, Faq and SoulRecipe cards. The width test cannot see alignment.
  4. **Baselines and records:** update only `faq-default` and `soul-recipe-default`, open both, and add a line for each to `baselines.md`. Correct `baselines.md:80` and the report.
- **If the controller keeps T2 narrow:** at minimum correct `baselines.md:80` to describe the centered answer text, and hand both blocks to T4 explicitly. A matching guard would be something like 「块级 OptionalPressable 卡片不得居中文字、页边距不得写在它身上」.

**I-2 — The binding handoff rule still prescribes `page.viewport(375, 812)`.**

- **Where:** `docs/handoff/2026-09-28-antigravity-handoff.md:249`, in §5.6 测试, which sits under §5 「必须遵守的规则（绑定）」. The line reads 「截图固定 1:1，`page.viewport(375, 812)`。」
- **Why:**
  - The plan's Spec says handoff §5 binds Claude Code too, and every later implementer reads it.
  - The line now contradicts D-7 and G9. Following it literally fails the new guard `tools/structure/test/device-viewport.test.ts`.
  - The file is not restricted by G15; T1 edited it twice. The T2 file list missed it, but T2 already corrected two READMEs for the same reason.
- **Fix:** reword the line, for example 「截图固定 1:1；视口一律取 `layout.screen`：`page.viewport(DEVICE.width, DEVICE.height)`（`DEVICE` 由 `values.layout.screen` 换算，D-7 起 390×844；守卫 `tools/structure/test/device-viewport.test.ts`）」, and mention the change in the evidence README §6 ④.

#### Minor

**M-1 — The STATUS machine-readable fields are stale.**
- **Where:** `docs/handoff/STATUS.md:7` still says `UPDATED_AT: 2026-09-30 20:53 CST` and `:11` says `HEAD_AT_UPDATE: d3e00a3`, while the newest entry (`:28`) is 22:30.
- **Why:** the plan only asks for the entry, so this is allowed. But T1 set `HEAD_AT_UPDATE` to its verified commit, and the header says pollers read these lines.
- **Fix:** set them to T2's time and verified commit (`3b76a1d`), or let the main session fix a convention. Nothing breaks while STATUS is BLOCKED. The implementer raised this.

**M-2 — The comment in `packages/ui/test/browser/device-size.test.tsx:1-3` is untrue.**
- **What it says:** this is 「全仓库唯一写着 390×844 这两个数的测试」 and 「参考机型再变时只改设计变量和这里」.
- **What is actually there:** the plan-mandated literals at `blocks.test.tsx:130,144`, `pages-overview.test.tsx:135` and `export.test.ts:129-133`, plus the docs-branch `component-page.test.tsx:239-258`. All of them would also need changing.
- **Fix:** list these places in the comment. The literals themselves are correct: the plan asks for them and they are what makes RED possible.

**M-3 — A token description still states 375/812, and the README gives the wrong reason for leaving it.**
- **Where:** `packages/tokens/src/app/docs.json:139` says 「layout.screen.height（812）」 and 「layout.screen.width（375）」. The evidence README §6 ④ files it under 「这些文件属于文档站分支（G15）」.
- **Why:** G15 covers `apps/docs` files only, not `packages/tokens`. The report's real reason (the docs branch also registers values in this file, so it was left to avoid a conflict) is plausible. The docs branch plan does add `docs.*` values here. But the claim in the README is imprecise.
- **Fix:** either change the one sentence now (then `tokens:build` and commit dist), or have the main session hand it to the docs branch explicitly. In both cases, correct the README wording.

**M-4 — A docs-branch test became vacuous after D-7; relay to the docs branch.**
- **Where:** `apps/docs/test/browser/component-page.test.tsx:239-262`, 「宽高跟着 layout.screen：换成 390×844…」.
- **What:** the test overrides the variables with 390×844, which is now the default. It can therefore no longer tell a preview that follows `layout.screen` from one hard-coded to 390×844. `lint:tokens` still blocks hard-coded px in `apps/docs/src`, so this is only a loss of test strength.
- **Fix:** the docs branch should override to a size different from the default, for example 375×812. T2 cannot edit this file (G15).

**M-5 — The report's description of the order floors at 390 is not right.**
- **Where:** task report §10.5 says 「390 下它与 Figma 恰好一致，所以截图上看不出问题；375 下仍然缺 9px 页边距」.
- **What actually happens:** at 390 the card is 372 wide but flush left, with no 9px inset: it runs x 0–372 with 18px on the right. `order-item/index.tsx:19-28` has no margin, and in the new `order-item-default` baseline the divider spans x≈15–357.
- **Note:** `baselines.md` item 2 is accurate. T11's 390-width test will correctly go RED. Just do not relay 「390 matches Figma」.

**M-6 — The viewport guard checks only the first argument.**
- **Where:** `tools/structure/test/device-viewport.test.ts:21`, regex `/\.viewport\(\s*(\d+)/`.
- **What:** in `packages/*`, `page.viewport(DEVICE.width, 812)` would pass. Nothing like that exists today, and the plan's regex had the same limit.
- **Fix (optional hardening):** outside apps/docs, also reject a numeric literal as the second argument, and extend the third test to cover it.

**M-7 — Optional follow-up: derive the 357 demo wrappers from the device width.**
- **What they are:** coupon-card ×4, mind-belt, and product-card single-col/swimlane use 357. This is ddds's own 「357 宽」 demo width (ddds `src/dev/component-docs/业务组件.tsx:24-25,42-48,77-78`), which was 375 − 18.
- **Not a layout bug at 390:**
  - The components are fluid.
  - Real pages add the gutter themselves (`coupon-list/index.tsx:13` uses `px-page-gutter`).
  - The waterfall columns are `flex: 1`.
- **Optional:** derive the wrapper from `calc(layout.screen.width - 2 × space.page.gutter)` so docs demos show the true 372 in-page width.
- **182 and 115 are not 375-derived:**
  - 182 ≈ the waterfall column at 390: (390 − 27) / 2 = 181.5.
  - 115 is narrower than the three-col card's fixed 120 (ddds `商品卡片.tsx:569`), so the card overflows its wrapper. This is a pre-existing demo inconsistency outside T2.

### Assessment

**Answers to the specific checks**

- **`layout.screen` consumers and remaining 375/812 assumptions.** Everything in scope is updated or justified. The leftovers are:
  - wording in docs-branch files (`IconGallery.tsx:5`, `component-page.css:75`, `component-page.test.tsx:660,676`, `shell.test.tsx:65,995,1002`). G15 applies; relay these together with M-3 and M-4.
  - `shell.test.tsx:944` `PHONE = 375×812`: a deliberate check at narrow phone width, per the plan.
  - `order-action-bar/rules.md:134`: a historical measurement condition; T11 rewrites the file.
  - the handoff doc: I-2.
  - `apps/export/scripts/images.ts:25` `DEFAULT_MAX_EDGE = 750` (2×375): a fixed value from the phase-1 task brief. At 390, full-bleed images end up at 1.92× instead of 2×. No action unless the design lead wants 780.
  - historical specs (`ds-architecture-design.md:151`, `phase5-pages-ai-design.md:51`, `phase4-biz-blocks-design.md:27`, docs-heroui spec `:161`): records of past decisions, superseded by D-7, which STATUS records and T3 will enter into governance.
- **Hard-coded 357/182/115/320.** These are demo framing, not layout bugs at 390, and T2 does not need to fix them (M-7). 372 in the order floors is a real layout bug and belongs to T11 as planned; at 390 the card is flush left (M-5).
- **Baselines.** Counts, format and classification are all correct and there are no stray files. I spot-checked 16 images: templates primary-home and secondary-immersive, sheet-max85, swiper, keyboard, tab-bar, coupon-card, three-col, search-bar, waterfall, order-item, soul-recipe, review-area, faq and quality-traceability. The width changes are exactly what D-7 intends. The only defects I found predate T2 (I-1).
- **Token provenance, governance, dist.** All correct (Spec table, step 3).
- **Deviations.** Both are accepted; the lint rule and the 64 KB are real.
- **QualityTraceability and Faq.**
  - The QualityTraceability fix is correct.
  - Faq's problem is not latent: its answer text is already centered in the baseline and on product-detail. SoulRecipe has the same alignment problem. Fix both now (I-1).
- **Records.** The STATUS entry is correct. The handoff binding rule is stale (I-2), the STATUS fields are stale (M-1), and so is the `docs.json` description (M-3).
- **Heads-up for T3.** Clearing `provisional` on `layout.screen.width/height` changes the `tokens.provisional` list. That needs `pnpm tokens:build`, `pnpm governance seed --phase 1`, and committing `governance/pending/phase-1.json`, otherwise the T1 repo-drift guard fails. The token descriptions should cite D-7 via the STATUS entry of 2026-09-30 22:30.

**Verdicts**
- **Spec compliance:** ✅ compliant.
- **Quality:** needs fixes. I-1 is about ten lines plus two re-recorded baselines and two corrected records; I-2 is one line. After those, T2 can be approved.
- **Minor issues:** 7, none blocking.
