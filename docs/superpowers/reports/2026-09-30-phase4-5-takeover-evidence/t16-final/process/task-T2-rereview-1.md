# T2 re-review 1: fix round 1 (`3a59be2..2abaee8`)

Scope: the eight required items from `task-T2-review.md`, plus new breakage introduced by the fix diff. Nothing else was reviewed.

Reviewed commit: `2abaee8` on `fix/phase45-takeover` (one commit on top of `3a59be2`; 21 M + 19 A, no D, no renames, no mode changes; 40 files, of which 9 PNGs).

What I ran. All of it was read-only (arm64, Node 24.14.0, pnpm 11.7.0). `git status --short` was empty before and after, and `git status --short --ignored` (node_modules filtered) was unchanged: only the pre-existing `.env.local`, `.superpowers/`, `apps/docs/dist/`, `dist-html/`, `dist-manifest/`. No `.vitest-attachments/` and no `*-N.png` were left behind.
- `pnpm --filter @ddmc-ds/structure exec vitest run test/device-viewport.test.ts`: 3/3 passed.
- `pnpm --filter @ddmc-ds/structure test`: 5 files / 1207 tests. `pnpm --filter @ddmc-ds/blocks test`: 11 files / 560 tests.
- `pnpm --filter @ddmc-ds/blocks exec vitest run --project browser test/browser/blocks.test.tsx -t "卡片宽度铺满容器|卡片的文字靠左|faq：|soul-recipe：|quality-traceability："`: 10 passed (4 width tests, 3 text-align tests, 3 screenshots).
- `pnpm --filter @ddmc-ds/biz exec vitest run --project browser -t "mind-belt：|coupon-card：|product-card："`: 12 passed (the 7 re-recorded ones plus the 5 untouched product-card ones).
- `pnpm lint:tokens`: 493 files, no hard-coded values. `run typecheck` for ui, biz, blocks and structure: exit 0.
- Scratch checks in the session scratchpad (removed afterwards):
  - old (`3a59be2`) and new (`2abaee8`) PNGs pulled with `git show`; a sharp script for changed-pixel counts and bounding boxes; 9 old|new side-by-side images opened;
  - the old and the new viewport guard logic run side by side over all 419 test files, plus hypothetical inputs;
  - an in-memory replay of the fix report's counterproof;
  - a pixel scan of the `order-item-default` baseline;
  - `~/App/ddds` read for the cited lines (read-only).
- One stray file that a shell redirect in my first command wrote to `/tmp` was deleted at once. I did not read `.env.local`.

### Item Verdicts

**1. I-1, Faq and SoulRecipe: ADDRESSED.**

The code:
- `packages/blocks/src/faq/index.tsx:34`, `:37`, `:98`: the page margin moves to an outer `<div>`; the `OptionalPressable` gets `flex w-full flex-col cursor-pointer overflow-hidden text-left`. This is the same shape as `quality-traceability/index.tsx:50,53,127`. `git diff -w` shows only four comment lines, the wrapper, the class change and the removed margin.
- `packages/blocks/src/soul-recipe/index.tsx:43`: `text-left` on the recipe card, nothing else.
- The ddds citations check out in `~/App/ddds`: `常见问题/index.tsx:25` (`<div role="button"`), `:26` (`margin: '9px 9px 0'`), `:41` (answer `<p>`, no `textAlign`); `灵魂菜谱/index.tsx:44` (`<div … role="button">`), `:79` (name `<div>`, no `textAlign`).
- With no handler, `OptionalPressable` renders a `<span>` with the same classes (`Pressable.tsx`). `w-full` on a block-level flex box inside the margin `<div>` gives the same geometry as before, and the existing 「Faq：press 未绑定」 test passes.

The tests, RED then GREEN:
- `blocks.test.tsx:267-272` adds Faq to the 「卡片宽度铺满容器」 group with a short question and answer. `:279-310` adds three `getComputedStyle(card).textAlign` tests (QualityTraceability, Faq, SoulRecipe), which is what I asked for.
- `fix1/1-red-faq-soul-recipe.log` (23:06:48): 3 failed / 4 passed. Faq width `110.8125px` against `372px`; Faq and SoulRecipe `text-align` `center` against `left`. The QualityTraceability tests pass, so they act as regression guards.
- `fix1/2-green-faq-soul-recipe.log` (23:07:13): 7/7. My own run at HEAD: 10 passed.
- Each of the three blocks renders exactly one `<button>` in the test data, so `[data-ddmc-block=X] button` reaches the card.

Baselines re-recorded for I-1: only `blocks/faq-default` and `blocks/soul-recipe-default`.
- Pixel diff: `faq-default` changed 6468 px inside x 49–360, y 83–140. That is the answer paragraph; the title bar and the 问/答 tags are untouched. `soul-recipe-default` changed 2228 px inside x 26–234, y 297–312, which is the recipe-title row. Dimensions are unchanged (390×169 and 390×390).
- Opened side by side: the wrapped answer's last line 「天。」 now sits under 「膜包裹严实」 instead of being centred, and the recipe title 「白萝卜排骨养生汤」 now starts at the left edge, in line with the meta row below it. The `quality-traceability-default` baseline is byte-identical (same sha256).

The record: `t02-device/baselines.md:80-85` (item 5) is retitled 「Faq 与 SoulRecipe 的文字居中（修复轮 1 已修）」. It says the old line was **不实**, explains why the right-margin screen could not see it (it measures width only), and gives the RED number and the ddds lines. Task report §10.3 is struck through and corrected. README §12 and the commit message agree.

**2. I-2, handoff viewport rule: ADDRESSED.**

`docs/handoff/2026-09-28-antigravity-handoff.md:249` now reads 「截图固定 1:1；视口一律取 `layout.screen`：`page.viewport(DEVICE.width, DEVICE.height)`（`DEVICE` 由 `values.layout.screen` 换算，设计负责人 2026-09-30 决定 D-7 起为 390×844；守卫 `tools/structure/test/device-viewport.test.ts`，不许写死数字）」. This follows my suggested wording, and it matches how the tests build `DEVICE`. A grep of the file for `viewport|375|812|390|844` returns only this line. README §6 ④ (`README.md:82`) records the change, as I asked.

**3. M-1, STATUS machine-readable fields: ADDRESSED.**

`STATUS.md:7` is `UPDATED_AT: 2026-09-30 22:30 CST`, the time of the T2 entry at `:28`. `:11` is `HEAD_AT_UPDATE: 3b76a1d`. The diff is exactly these two lines. `STATUS: BLOCKED` (`:4`), `HANDOFF_READY`, `OWNER` and the rest are untouched (G14). No code or test reads these fields (`git grep` finds nothing outside the file itself).

**4. M-2, device-size header: ADDRESSED.**

`device-size.test.tsx:1-11` no longer claims to be the only place. It lists:
- the design-variable source `packages/tokens/src/semantic/layout.json`;
- the two assertions in the file itself;
- `blocks.test.tsx:130` and `:144`;
- `pages-overview.test.tsx:135`;
- `export.test.ts:122`, `:129`, `:132-133`;
- `component-page.test.tsx:239-258`, flagged as the docs-branch file whose override is now vacuous (M-4);
- the DEVICE-constant comments and the guard's sample inputs, marked as harmless.

I grepped `\b(390|844)\b` and `(390|844)px` over `packages/*/test`, `packages/*/*.ts`, `apps/*/test`, `apps/*/scripts`, `tools/*/test`, `packages/*/src` and `apps/*/src`. Every assertion literal falls under this list, and the cited line numbers are right at HEAD. The rest are comments or the guard's sample inputs.

**5. M-3, README reason for `docs.json:139`: ADDRESSED.**

`README.md:84-86` (§6 ④) now splits the leftovers into two classes.
- The G15 class lists the docs-shell files and the vacuous `component-page.test.tsx:239-262`, all handed to the docs branch.
- The second bullet is titled 「为免冲突：不是 G15 的限制」. It says G15 covers only `apps/docs`, that `docs.json` lives in `packages/tokens` and could be edited, and that it was left because the docs branch also registers `docs.*` values there, so the main session hands it over.

That reason is supported: `plans/2026-09-30-docs-heroui-followups.md:17` says new docs values go into `packages/tokens/src/app/docs.json`. `docs.json:139` is unchanged and still says 812/375. That is intended, and it is the second of the two options I offered.

**6. M-5, order floors in the task report: ADDRESSED.**

Report §10.5 now says the card is 372 wide at 390 but flush left, with no 9px inset (x 0–372, 18 on the right), that `order-item/index.tsx:19-28` has no margin, and that at 375 it is also flush left with 3 on the right. §2.5.2 carries the same correction and points to §10.5. I checked it independently. `order-item/index.tsx:19-28` has `width: vars.orderItem.cardWidth`, the padding and the gap, and no margin. In the new `order-item-default` baseline (scanned from `2abaee8`), the divider row spans x 15–356, so the card content runs 15..357 and the card is x 0–372. A 9px inset would put the divider at 24–366. The wrong claim 「恰好一致…看不出问题」 now survives only as the quoted retraction in §10.5 and in the fix table's M-5 row. `baselines.md:74` says only that the width equals the Figma 372 and that the right side has 15 more blank, which is true.

**7. M-6, second viewport argument: ADDRESSED** (with Minor 1).

- `tools/structure/test/device-viewport.test.ts:21-35`: `VIEWPORT_CALL` captures the first two arguments of the whole `.viewport(…)` call, across lines. Outside `apps/docs`, a numeric literal in either argument is flagged. In `apps/docs`, only a first argument below 500 is flagged.
- Rule cases `:66-72` add five assertions: `(DEVICE.width, 812)` in ui, `(DEVICE.width, 844)` in export, two multi-line forms, and the docs allowance `viewport(original.width, 600)`.
- RED (`3-red-…`, 23:07:43): the old implementation fails at the first new assertion (`:56` at that time). GREEN (`4-…`): 3/3, and my own run: 3/3.
- Counterproof: I replayed it in memory. Planting `page.viewport(\n DEVICE.width,\n 812,\n)` in `screenshot-scale.test.tsx` gives `[{"line":22,"call":".viewport( DEVICE.width, 812,"}]`, identical to `5-counterproof-….log`. The real file is unchanged at HEAD (empty stat `3a59be2..2abaee8`).
- Differential over the tree: 419 test files, 80 `.viewport(` calls. The new regex matches all 80, and there are 0 offenders (old: 0). The stated limitation, arguments with parentheses, does not occur in the tree today.

**8. M-7, 357 demo wrappers: ADDRESSED.**

- Seven wrappers now use `calc(${vars.layout.screen.width} - 2 * ${vars.space.page.gutter})`: `coupon-card.demos.tsx:12,30,46,65`, `mind-belt.demos.tsx:12`, `product-card.demos.tsx:63,121`. Each file adds the `vars` import (`@ddmc-ds/tokens` is a declared dependency of biz). That is 390 − 2×9 = 372.
- No `357` literal is left in `packages/*/src`, only in the explanatory comments. 182, 115 and 320 are untouched, as M-7 said they should be.
- The comments cite ddds `业务组件.tsx:24-25` and `:42-48`. Both are correct: the 「357 宽」 mind-belt row, and the three coupon rows. The product-card comment says truthfully that ddds's product-card docs do not use this width.
- Baselines: exactly the 7 biz images for those demos changed, and no others.
  - The biz pre-`-u` run (`fix1/7-…`) fails exactly those 7 and passes the other 100. My biz run passes all of them.
  - Pixel diffs sit on the widened part: the four coupon cards change inside x 116–371, 278–371, 281–371 and 116–371, the mind-belt across the whole card (x 0–371), and the product-card cart buttons at x 322–362 (single-col) and 329–365 (swimlane).
  - In the images the card grows 15 px, the right-hand button follows, and the left side is identical.
  - The right blank goes 33→18, 42→27 and 39→24, as `right-margin.txt` says.

### New Breakage

**Critical: none. Important: none.**

Checked and clean:
- **Zero hard-coded values.**
  - `pnpm lint:tokens` finds none in 493 files.
  - The only non-demo `packages/*/src` changes are `faq/index.tsx` and `soul-recipe/index.tsx`. They add Tailwind utilities (`w-full`, `text-left`) and a wrapper whose margin uses `vars.space.page.gutter`. No new literal, arbitrary value or unit.
  - The new demo widths come from `vars` (demos are not linted, and G4 asks for exactly this).
- **Baselines.**
  - Exactly nine PNGs changed (`M` ×9: 7 biz, 2 blocks). No file was added or deleted, there is no `-N.png` anywhere, and the counts stay ui 175, biz 34, blocks 63.
  - Sizes are unchanged for all nine (`fix1/classify.txt`: 9 repainted).
  - I opened all nine old|new images: faq, soul-recipe, four coupon cards, mind-belt and two product cards. Every change is the intended one.
  - No ui PNG changed, and the fix's own logs show the ui suite green at the fix commit (1639 tests, `fix1/11-test-ui.log`; I did not re-run it). I re-ran blocks in full (560) and the biz screenshot tests for the changed demos (12); the fix log has biz in full (304, `fix1/12-test-biz.log`).
- **No other block's layout changed.** Only two block sources changed. The blocks suite is 560/560 and structure 1207/1207 at HEAD. `fix1/17-test-all.log` shows the full run: 178 files, 5777 tests, exit 0. Per package: 133+81+124+1639+379+304+560+1207+304+75+971. The docs run's 「text.replace is not a function」 line is pre-existing (also in T2's `gates/g03-test.log`).
- **Commit hygiene.**
  - One commit on `3a59be2`; the reflog since `08d8d7d` holds only `commit` entries (no amend, rebase or reset); no stash.
  - The message is Chinese, has no attribution line, and follows the T1 pattern. The author is the same as the earlier commits.
  - The scan of the non-PNG diff for `figd_`, `sk-`, `ghp_`, `AKIA`, `Bearer` and `_KEY=` finds nothing.
  - G14: `STATUS:` is unchanged. G15: nothing under `apps/docs`. G7: faq, soul-recipe and quality-traceability contracts are all still `draft` at `1.0.0`. No token source changed, so no `tokens:build` or seed was due.
  - `git diff --check` flags only trailing whitespace inside raw tool logs and one blank line at the end of the evidence README (cosmetic).

**Minor (2):**

1. **The guard lost some strictness for calls with a literal first argument, and the header over-claims.**
   - The new regex (`[^,()]*?` for both captured arguments) cannot match an argument that contains parentheses, and `NUMBER_LITERAL` accepts only a bare number. So:
     - `page.viewport(390, Math.round(DEVICE.height))`: old guard flags it, new guard does not;
     - `page.viewport(375 * 1, DEVICE.height)` and `page.viewport(375 + 0, 812 + 0)`: same, old flags, new does not.
   - I ran both implementations on these inputs. The plan's original `/\.viewport\(\s*\d/` would also have flagged them.
   - Nothing like it exists today (80/80 calls are matched), and the fix report discloses the first-argument-with-parentheses case (concern 3). But the header says 「宽、高两个参数只要有一个写死数字就拦」, and the disclosure does not cover a literal first argument.
   - Cheap fix: keep the old prefix rule as a floor (outside docs, any argument whose text starts with a digit), or split the top-level arguments with a small paren-aware scan. At least word the header as a limitation.
2. **`baselines.md` top summary is now first-round only, and only the per-image table is labelled that way.**
   - The by-nature counts (`:37-46`) and the meanings (`:49-53`) still say biz 仅容器变宽 23 / 示例内容变化 7, blocks 仅容器变宽 1 / 实现修复 1, and 「实现修复：QualityTraceability 1 张」.
   - After this round, 7 biz images changed from 仅容器变宽 to 示例内容变化, `soul-recipe-default` changed from 仅容器变宽 to 实现修复, and `faq-default` gained a fix. The addendum (`:366` on) says so image by image, so no wrong statement is made about any single image.
   - The caveat at `:89` covers only the per-image table. One clause on `:33` (「以下计数为首轮（`3b76a1d` 相对 `08d8d7d`），修复轮 1 的变化见文末」) would close it.

### Out-of-Scope Observations

- **Other pressable cards without `text-left`.** 22 blocks render `OptionalPressable`; only `cart-item-group`, `faq`, `order-item`, `profile-header`, `quality-traceability` and `soul-recipe` mention `text-left`. I opened the `promo-bar`, `service-bar` and `review-area` baselines and their text is left-aligned, so I saw no symptom. The fix report already lists this (concern 2) and defers it to the T4 generic guard. The handoff §5.5 rule (`:245`) still names only the `w-full` shrink problem, not the centred-text side of the same `<button>` default (concern 1).
- **Old conventions in historical documents.** Phase 2 and 3 plans and `docs/superpowers/reports/2026-09-28-phase3-evidence/global-constraints.md:12` still say `page.viewport(375, 812)`. The handoff does not reference them, so this is harmless, but one supersession line would remove the last stale copies.
- **Verification level of the fix commit.** The fix round's logs are in-tree runs (headers: `3a59be2 + 修复轮 1`). The clean-checkout P1 was not re-run on `2abaee8`. `HEAD_AT_UPDATE: 3b76a1d` therefore still names the last commit verified on a clean checkout, which is consistent with the T1 convention. The final acceptance (T16) needs a fresh clean checkout.
- **Docs branch items stay open,** as intended: `component-page.test.tsx:239-262` (M-4) and `packages/tokens/src/app/docs.json:139` (M-3), plus the leftover 「375 宽」 wording in docs-branch files.
- **From my first review, unchanged and not a fix-round matter:** `apps/export/scripts/images.ts:25` `DEFAULT_MAX_EDGE = 750`, which is 2×375, so full-bleed images end up at about 1.92× at 390.

### Verdict

**PASS.** All 8 required items are ADDRESSED and none is NOT ADDRESSED. There is no new Critical or Important breakage, and there are 2 Minor items, neither blocking. The main session can accept the fix round and approve T2. Minor 1 is a few lines in the guard, or one sentence in its header. Minor 2 is one clause in `baselines.md`.
