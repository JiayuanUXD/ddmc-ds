# SDD ledger — plan: docs/superpowers/plans/2026-09-27-phase3-ui-components.md

Spec: docs/superpowers/specs/2026-09-27-phase3-ui-components-design.md (binding). Authority: design owner's 2026-09-24 goal. Phase 2 closed 2026-09-27.

## Pre-flight scan

| Pair / task | Produces → consumes | Finding |
|---|---|---|
| T1 → T2–T15 | contract v2 types (interface B2) → every new component and all consumers | Consistent; T1 must land first |
| T1 → T2 | migrated block contracts with event payloads → validator E_EVENT_FIELD, manifest, docs | Consistent |
| T1 → T3 | contract `source` → manifest/icon-subset directory index | Consistent |
| T3 ↔ T5–T13 | TL_UNKNOWN gate → every new component's classes | Consistent: new components must pass it (T3 before T5) |
| T4 | coverage componentMap, plannedComponent metadata, dedupe, docs icon chunk | Independent of T5–T13 except plannedComponent names checked in T14 |
| T5 → T11 | Badge → TabBar badges | Consistent (T5 before T11) |
| T5 ↔ T14 | NavBar/AddToCartBar adopt Badge (T5); T14 re-checks statuses | Consistent |
| T8 ↔ blocks | Tag API extension → PromoBar adopts Tag (blocks screenshots must stay) | Risk noted in brief |
| T10 | Dialog wraps antd (exit condition allowed) | Consistent with spec §2 |
| T13 | three antd wrappers + three self-built in one task | Large: allow two commits (brief says so) |
| T14 | pre-registered token names vs final contracts → deprecation renames | Consistent (after T5–T13) |
| T15 | re-decide 5 re-raised scale.* items; no candidate components exist (spec §6) | Consistent |
| each task | prose-level with pinned interfaces | Self-consistency checked by per-task review |

## Rulings

- P3-R1 Ruling: sonnet for implementers and task reviewers; opus only for the final review (design owner's quota rule); fresh implementers for fix rounds when the original implementer's context is large (>~500k tokens) — cost if wrong: escalate at rounds 4–5
- P3-R2 Ruling: small controller-verifiable fixes (a few lines with an objective check) may be applied by the controller directly with a ledger note, as in phases 1–2 — cost if wrong: minimal

## Progress
- Task 1: dispatched (BASE a0cec9c), implementer agent ad3a6323c5b6d2f25 (sonnet)
- Task 1: implementer DONE (4d8e4e5..68f94b4, 5 commits): 26 contracts migrated; 1844 tests; 2 new baselines (Button/Pressable default demos); concerns: ui/biz events dropped for callbacks, callback names = prop names, AddToCartBar state kebab-case, blocks catalog lacks states/callbacks block
- Task 1 review (sonnet a808907b0c5475d66): Approved, 0 Critical/0 Important. Concerns 1-5 judged reasonable (callbacks replace ui/biz events; names = prop names per B2 comment; kebab state; empty blocks catalog describe avoided; 2 new "default" demos needed by state coverage). Minor: B2 callbacks/events lack `description` → run-on labels; blocks catalog has no trip-wire if a block later declares callbacks/states. Unassigned spec item: §3 row 1 "ctx.handler/emit 按契约推导载荷类型" — no brief claims it.
- Task 1: complete (a0cec9c..68f94b4)
- Ruling (P3-R3): spec §3 row 1 second clause (ctx.handler/emit payload types derived from the contract) is folded into Task 2 — Task 2 is "contract v2 consumers" and the block runtime is one; no other brief claims it — cost if wrong: Task 2 grows ~1 file + type tests; generic-typing churn in define.ts (Registry must still accept Block<any>).
- Ruling (P3-R4): B2 extended with optional `description?: string` on ContractEvent/ContractCallback; Task 2 moves the parentheticals Task 1 folded into labels back into description and renders it in docs/manifest — labels are display names (docs/AI), run-on labels degrade both — cost: one optional field; trivially reversible.
- Task 2: dispatched (BASE 68f94b4)
- Task 2 implementer: a5adbfa38f1e317d5 (sonnet)
- Task 2: implementer DONE (22ff315..fbfe949, 5 commits): typed handler/emit, description split, E_EVENT_FIELD, manifest, docs tables; 1863 tests; no baseline change. Concern: $event runtime resolver is flat access while validator walks nested paths
- Task 2 review dispatched: sonnet a73af5795c47dd780 (package review-68f94b4..fbfe949.diff; rulings file task-2-rulings.md)
- Task 2 review (sonnet a73af5795c47dd780): Approved; Important: $event runtime (refs.ts flat access) disagreed with validator for nested ("a.b") AND bare ("") refs; Minor: 2 commented literal-restoring casts in define.ts (accepted).
- Ruling (P3-R5): runtime changes, not the validator — dotted walk + "" = whole payload matches ruling 1 and $mock's lookupMock; zero shipped $event usages — cost: a payload key literally containing "." becomes unreachable (none exist).
- Task 2 fix (controller, 2340511): lookupEvent in refs.ts + 3 tests (RED 2 failing → GREEN 43/43); page 232/232, typecheck, check:pages green.
- Task 2: complete (68f94b4..2340511)
- Task 3: dispatched (BASE 2340511)
- Task 3 implementer: af569730c82af2e2a (sonnet); rulings in task-3-rulings.md
- Task 3: implementer DONE_WITH_CONCERNS (f397c0e, 1 commit): TL_UNKNOWN + source-derived component index; 1903 tests; concerns: no cross-statement data flow, no @apply, no close-match suggestions, ddmc-sheet-body added to sheet.css selectors (claimed zero visual change), knownClassPrefixes []
- Task 3 review dispatched: sonnet a8d8999be41d6296f (review-2340511..f397c0e.diff)
- Task 3 review (sonnet a8d8999be41d6296f): Approved, 0 Critical/0 Important; whole-repo false-negative scan 0 hits; old/new dir index byte-identical (26 entries); icon subset unchanged (12 icons, 696 KB). Minors: knownClassPrefixes lives in exemptions.json (pre-existing naming debt, parked); plural Classes/ClassNames not matched; theme path literal vs package specifier (parked); component-scan refactor not strict TDD (disclosed).
- Task 3 fix (controller, 6336844): looksLikeClassName matches plural Classes/ClassNames + test (RED 1 → GREEN 124/124); lint:tokens 0.
- Task 3: complete (2340511..6336844)
- Task 4: dispatched (BASE 6336844)
- Task 4 rulings in task-4-rulings.md
- Task 4 implementer: a1fa7ea85e15b27b6 (sonnet)
- component-standard.md written (binding for Tasks 5–13; incl. ruling P3-R6: remove plannedComponent when a component lands; ddds comparison table per component as Task 14 evidence)
- Task 4: implementer DONE_WITH_CONCERNS (777fb96..f1e72f3, 6 commits): color merge, plannedComponent (20 groups), attribution widening (revoked component-scoped exception; kept insufficient-attribution with 2 residuals #999999 / #FFFFFF@0.5), browser-safe tools/figma subpath, docs icon subset + lazy full set; 1953 tests; shared docs chunk 692.66→39.98 KB; export unchanged 696 KB/12 icons. Concerns: lazy full-icon hook has no consumer (no gallery exists), dist total slightly larger, no interactive preview check (port 3080 held by the user's own ddds CLI web process from 2026-09-23 — left alone).
- Ruling (P3-R7): a docs-only icon gallery on the Icon component page (all icons, lazy-loaded, searchable by name) is part of spec §4 "Icon 组件页按需加载全部图标" — loading the full set only makes sense if the page shows it; designers/AI need the name list — cost: one docs component, plus possibly a docs browser test.
- Task 4 review dispatched: sonnet a3dd546965e30614d (review-6336844..f1e72f3.diff)
- Task 4 review (sonnet a3dd546965e30614d): Approved; Important: docs lacks zero-missing-icon safety net (export has one); Minor: no rgb(300,0,0) regression test; tools/figma exports only ./browser (fine). All numbers reproduced exactly (coverage exact 1704→1721, exception 53→41).
- Task 4 fix round 1: fresh sonnet implementer (P3-R1: original context 817k) — brief task-4-fix1-brief.md (gallery P3-R7 + docs missing-icon net + rgb test); BASE f1e72f3
- Task 4 fix1 implementer: af373f1d932ecf7eb (sonnet)
- Task 4 fix1: implementer DONE_WITH_CONCERNS (3e7de2c, cbe5bbd, 475ba10): gallery, docs missing-icon net (Icon unknown-fallback demo allowlisted), rgb range test (no alpha check exists); 2055 tests; ComponentPage +2.11 KB
- Task 4 fix1 re-review (sonnet aafe822045849ca67): Approved; gallery isolated to the Icon page (verified in the build artifacts); safety net uses the real subset + exact allowlist + strong counter-proof; Minor: gallery test doesn't count the 4 sizes per card (correct by construction, parked).
- Task 4: complete (6336844..475ba10)
- Task 5: dispatched (BASE 475ba10)
- Task 5 implementer: ae292f399cb0e50ce (sonnet); rulings task-5-rulings.md
- Task 5: implementer DONE_WITH_CONCERNS (ba22273..0380443, 4 commits): Badge, CartButton, NavBar/AddToCartBar adopt Badge; 2162 tests. Concerns: CartButton night variant reconstructed from phase-2 census evidence (not in ddds code); medium/small icon forced to 12px (Icon enum); NavBar badge intentionally not pixel-identical; out-of-stock ring via two squircles
- Ruling (P3-R8): NavBar cart badge normalized to Badge small (12px, 10px medium) instead of ddds 标题栏's hand-drawn 14px/9px semibold — spec §5 asks to unify the two host badges into one Badge; 14px matches no 徽标 variant; Figma is non-rigorous and tuning is sanctioned — cost: NavBar badge 2px smaller than 标题栏 Figma; reversible by adding Badge size="medium". Goes into the acceptance decision list.
- Task 5 review dispatched: sonnet a598197424be97da5 (review-475ba10..0380443.diff)
- Task 5 review (sonnet a598197424be97da5): Needs fixes. Important: the CartButton night variant rests on misattributed evidence (node 22765:49778 = product-card 缺货公告 overlay; the real property2="黑夜" only toggles a promo pill). Minor: the 12px icon deviation is asymmetric (medium smaller, small larger). Everything else verified (12 comparison rows, pixel-diff boxes confined to the badge, AddToCartBar byte-identical, ARIA tested).
- Ruling (P3-R9): drop the night variant and delete the cart-button.night-overlay token (provisional, zero consumers, evidence misattributed; the value stays tracked as a residual of exception.insufficient-attribution-evidence for phase 4 ProductCard) — cost if wrong: re-add one token plus a variant once Figma shows a real night visual.
- Task 5 fix round 1: fresh sonnet implementer (P3-R1: original context 600k); brief task-5-fix1-brief.md; BASE 0380443
- Task 5 fix1 implementer: a27c24c71956b1505 (sonnet)
- Task 5 fix1 (d4dcf30): controller-verified — night prop/demo/contract entries gone, token removed from src and dist, exactly one PNG deleted (night baseline), zero night/黑夜 remnants, no trailers, clean tree. The fix is a pure removal, so the controller verified it directly instead of a re-review.
- Task 5: complete (475ba10..d4dcf30)
- Task 6: dispatched (BASE d4dcf30)
- Task 6 implementer: adec9fa9e88207fe8 (sonnet); rulings task-6-rulings.md
- Task 6: implementer DONE_WITH_CONCERNS (6b1c472..89ee6da, 3 commits): QuantityControl + Stepper; 2273 tests; 11 new baselines, 0 changed. Concerns: Stepper large minus icon has an unwanted ring (no bare-minus asset; implementer spawned a user-facing follow-up chip task_3fd38886); QuantityControl disable-at-min chosen though ddds implements neither; Stepper min/max defaults 1/99 invented
- Task 6 review dispatched: sonnet aa79e7becf92a754f (review-d4dcf30..89ee6da.diff)
- Task 6 review (sonnet aa79e7becf92a754f): Needs fixes. Important: Stepper uses the ring-boxed `Minus` icon where ddds draws a bare bar (visible mismatch with the bare `Pluses`). Minors: max=99 default invented (make unbounded); Stepper lacks a browser step-overshoot test; report understated the evidence for disable-at-min (ddds 加减号 rules.md:27 "减号置灰"). Rulings 1–5 verified; 11 comparison rows exact.
- Ruling (P3-R10): add a bare-bar `Minuses` icon family (12/16/24/32, the bar half of `Pluses`) and use it in Stepper — the icon rules require <Icon> for glyphs; a CSS bar would bypass it — cost: icon library 199→200, one asset not from the Figma icon set (derived from Pluses), flagged for the Figma write-back list.
- Task 6 fix round 1: fresh sonnet (P3-R1); brief task-6-fix1-brief.md; BASE 89ee6da
- Task 6 fix1 implementer: ae396dea26777b515 (sonnet)
- Task 6 fix1 (0770a78, fb40c62, ca4cbd8): controller-verified — Minuses/{12,24}.svg are exactly the bar half of Pluses (same viewBox/stroke/cap); Stepper uses Minuses at both call sites; names.ts regenerated (200); only the 8 Stepper PNGs changed; zoomed before/after shows a bare minus matching the plus; 2275 tests; no trailers. User-facing chip task_3fd38886 dismissed (fixed in session).
- Task 6: complete (d4dcf30..ca4cbd8)
- Task 7: dispatched (BASE ca4cbd8)
- Task 7 implementer: ac895b0ee6b3caee9 (sonnet); rulings task-7-rulings.md
- Task 7: implementer DONE (9098b32, 8568485): SelectButton (+SelectButtonOption atom) + Switch; 2404 tests; 15 new baselines. Concerns: 'Check 2' icon has a bundled ring (recolored white), atom not yet used, group-disabled visual is a judgment call, Figma 16px SelectButton size unimplemented
- Task 7 review dispatched: sonnet abd6173758007d5e9 (review-ca4cbd8..8568485.diff; P3-R10 precedent given for icon rings)
- Task 7 review (sonnet abd6173758007d5e9): Needs fixes. Important: (1) `Check 2` ring visible despite white recolor (P3-R10 violation); no bare check exists in the library. (2) The Switch transition is invalid CSS (`var(--motion-duration-normal)ms` → computed 0s): root cause is motion.duration.* registered as unitless `number`. Minors: 16px Figma instance is a progress-node reuse (document it); SelectButtonOption atom has no consumer yet (Cell 单选按钮 intended).
- Ruling (P3-R11): fix the root cause — motion durations become DTCG `duration` (CSS var carries ms), the build supports it, the Figma export keeps plain ms numbers, docs display fixed, Switch uses var directly, and a browser test guards a non-zero transition — cost: token type change touching build, docs and the figma mapping; every later animated component benefits.
- Ruling (P3-R12): bare-glyph `Checks` family (the path of `Check 2` without the circle, grounded in ddds 选择按钮.tsx:46) replaces the recolored `Check 2` — cost: icons 200→201; flagged with Minuses for the Figma write-back list.
- Task 7 fix round 1: fresh sonnet (P3-R1); brief task-7-fix1-brief.md; BASE 8568485
- Task 7 fix1 implementer: a86c06e7f8060ecef (sonnet)
- Task 7 fix1 (0caf227, 1649f48): Switch transition fixed at root (motion durations now DTCG duration; CSS var carries ms; figma export numeric unchanged; browser test asserts non-zero transition). Checks icon added, but controller verification found it derived from Check 2's inner tick (≈3×2 px, 45° shape) → visibly smaller than ddds's check (≈7×8, steep).
- Controller fix (bb01522): Checks re-derived from ddds 选择按钮.tsx:46 geometry (12px: M3 6.5L6 10L10 2, stroke 1.5, positioned relative to the circle centre); 16/24/32 are proportional scalings (the icon pipeline requires all 4 sizes: docs/export subset plugins import every size, and deleting a size broke docs:build); 6 SelectButton baselines regenerated and zoom-checked; docs 226/226, full suite green, typecheck 0 errors, docs:build and check:pages OK. Lesson: bare-glyph families must be derived from the ddds geometry, not from a ringed icon's inner glyph; every icon needs all 4 sizes.
- Task 7: complete (ca4cbd8..bb01522)
- Task 8: dispatched (BASE bb01522)
- Task 8 implementer: a0ef0a702eeb47c0e (sonnet); rulings task-8-rulings.md
- Task 8: implementer DONE_WITH_CONCERNS (98a28c1..32de4d4, 4 commits): tokens path-utils + tokens-lite.json, Tag tone/gradient, 3 tags, PromoBar adopts Tag; 2561 tests. Concerns: docs entry budget 700K→760K; promo-bar-default baseline changed (4/5 chips 1–2px radius/padding/font diffs); ΔE2000 near-duplicate colour merges
- Task 8 review dispatched: sonnet a6475367e8882c868 (review-bb01522..32de4d4.diff). Controller observation: promo-bar-default chips wider and fonts smaller, and all chevrons shifted ~5px right (layout change unexplained); export 706→722 KB
- Task 8 review (sonnet a6475367e8882c868): Needs fixes. Important: (1) PromoBar chevrons +5px, root cause is OptionalPressable <button> shrink-wrapping to its widest row (a phase-1 bug; ServiceBar has the same pattern); the non-identity justification was false (sizes are additive, the real reason is Figma traceability). (2) tokens-lite.json and validation code ship in the export (manifest strings found in product-detail.html; 706→722 KB). (3) FrenzyPriceTag/PriceTextTag comparison tables have wrong ddds line citations. Minors: ΔE merges 2.19/2.61 exceed the snap threshold (<2), labelled imprecisely.
- Ruling (P3-R13): PromoBar chips normalize to Tag size 18 (Figma-backed; ddds 标签 has 4 sizes, the old 4/2/12 isn't one) — cost: chips 2px more padding, 1px more radius, 1px smaller font than the PDP Figma; reversible by adding a Tag size. Acceptance decision list.
- Ruling (P3-R14): keep both ΔE merges (2.19, 2.61), labelled as manual merges above the threshold — cost: two very light pinks shift slightly; reversible.
- Ruling (P3-R15): PromoBar + ServiceBar cards become full width (wrapper div + w-full, the Cell.tsx pattern), with a browser test — fixes the phase-1 shrink-wrap; baselines change as intended.
- Ruling (P3-R16): token-path existence/$type validation moves node-side (validator/check:pages); the runtime schema is syntactic; no manifest in runtime bundles — cost: a demo with a wrong path is caught by the node-side check, not the runtime parse.
- Task 8 fix round 1: fresh sonnet (P3-R1); brief task-8-fix1-brief.md; BASE 32de4d4
- Task 8 fix1 implementer: a85ad809555e8ec5d (sonnet)
- Task 8 fix1: implementer DONE_WITH_CONCERNS (35dbc32..cb06c6a, 4 commits): full-width cards, runtime manifest-free (export 710 KB, manifest grep 0), citations fixed, labels; 2632 tests; docs entry 706 KB (budget 710K). Concerns: build-lazy test measures differently from the CLI (pre-existing); PageCheck injection not used (Tag not page.json-reachable) → isTokenOfKind from @ddmc-ds/tokens/manifest in tests
- Task 8 fix1 controller check: the promo/service cards are now full width (chevrons at the right edge, matching ddds); the ServiceBar 服务 row's last chip is clipped at the edge, which is faithful: ddds 服务栏/index.tsx:40 uses a horizontally scrollable row (overflowX auto, hidden scrollbar), and ours matches (overflow-x-auto). Runtime is manifest-free (no tokens-lite import in src).
- Ruling (P3-R17): typed token paths (ColorTokenPath/GradientTokenPath unions emitted by the tokens build; TagTone/gradient typed) close the gap where a wrong path in block TSX would compile and render nothing — cost: generated d.ts grows by ~560 literals; zero runtime.
- Task 8 fix round 2: fresh sonnet; brief task-8-fix2-brief.md; BASE cb06c6a. One scoped re-review will cover 32de4d4..HEAD (both fix rounds).
- Task 8 fix2 implementer: a42acc9a6cefe7c86 (sonnet)
- Task 8 fix2: implementer DONE (1ddb5db, 1ec5d7d): ColorTokenPath/GradientTokenPath emitted; Tag typed; type tests; 710 KB unchanged
- Task 8 fix rounds re-review dispatched: sonnet a9e264242d0517415 (review-32de4d4..1ec5d7d.diff)
- Task 8 fix rounds re-review (sonnet a9e264242d0517415): all items ✓ except the full-width regression test, which measured the wrapper div (blind to a dropped w-full; verified live 305.9px undetected). Minors: fix1 summary count typo (2582 is correct), PAGE_GUTTER literal, the report's original decision text not reworded (workspace-only).
- Controller fix (2732186): width test now renders with press bound and measures the actual <button> card; expected = marker width − 2×computed --space-page-gutter (no literal); non-vacuity proven (w-full removed → 120 vs 357 fails; reverted; stray failure PNG deleted); blocks 138/138, typecheck OK.
- Task 8: complete (bb01522..2732186)
- Task 9: dispatched (BASE 2732186)
- Task 9 implementer: a8a70cdda24f2be70 (sonnet); rulings task-9-rulings.md
- Task 9: implementer DONE (783a2e1, 9f0d718): NoticeBar + Notification; 2707 tests; 11 new baselines. Concerns: ddds has a text CTA not an arrow (followed ddds); red-packet/countdown types out of scope; CTA and close hit areas overlap ~6px (close wins); docs entry budget 710→716K.
- PARKED (P3-PARK-1): the docs entry budget grows with every component (Tasks 8, 9 each bumped it). Demos are aggregated into the entry/shared chunk; per-component code-splitting of demos would stabilise it before phase 4 adds dozens of blocks. Assign to Task 14 or the phase-end fix wave.
- Task 9 review dispatched: sonnet a119e23a1841fc498 (review-2732186..9f0d718.diff)
- Task 9 review (sonnet a119e23a1841fc498): Needs fixes. Important: the close hit area overlapped the CTA by 6px (symmetric slop); a no-visual-change asymmetric fix exists. Minor: the report overstated pixel-identity between demo pairs. All 44 comparison rows exact; no manifest leak; ruling 5 (role=status) documented.
- Controller fix (3d276a6): close slop is asymmetric (left = min(slop, spaceToPx(ROW_GAP)), right = the remainder; padding/margin cancel per side, so there is no layout change) using token helpers, no literals; new browser test (RED: close.left 372 < cta.right 378 → GREEN); ui 750/750 with no baseline change; typecheck and lint:tokens OK; stray failure PNG removed.
- Task 9: complete (2732186..3d276a6)
- Task 10: dispatched (BASE 3d276a6)
- Task 10 implementer: a9d047a2d23ee9ad0 (sonnet); rulings task-10-rulings.md
- Task 10: implementer DONE_WITH_CONCERNS (a9e64fd, e6ddac9): Dialog self-built (§5.3 exit invoked: antd Dialog has no a11y/focus hooks or tone support), Menu self-built; ui 794 tests. Concerns: mask-click policy, input-dialog initial focus, menu.top 86px estimated (uncited), new z.dialog token; one flaky screenshot timeout under load
- Task 10 review dispatched: sonnet a274b24e4c0ac9be8 (review-3d276a6..e6ddac9.diff)
- Task 10 review (sonnet a274b24e4c0ac9be8): Needs fixes. Important: (1) the self-build under-explored a CenterPopup+Mask wrapper, and one evidence row is mislabeled/overstated; (2) the input dialog focuses the last action instead of the input (WAI-ARIA); (3) menu.top 86px is called "estimated" but ddds 标题栏.tsx:4 states 42px. Minors: no transition (matches ddds) undocumented; body-overflow scroll lock (matches ddds); z.dialog nesting untested. Everything else verified (10 comparison rows exact; 794 tests twice).
- Ruling (P3-R18): accept the self-built Dialog — antd Dialog lacks a11y/focus/tone hooks; ddds 弹窗 has no animation and uses a body overflow lock, which the self-build matches 1:1; CenterPopup would add an animation ddds lacks and still needs all composition/a11y — cost: no iOS-aware scroll lock (prototype-acceptable; revisit in phase 5). Acceptance decision list.
- Task 10 fix round 1: fresh sonnet; brief task-10-fix1-brief.md; BASE e6ddac9
- Task 10 fix1 implementer: a74005a45e30439f2 (sonnet)
- Task 10 fix1 (e87a95b, 0d24bed): controller-verified — menu top = calc(safe-area.top + nav-bar.height) (new nav-bar.height 42px cites 标题栏.tsx:4; menu.top token deleted); input dialog focuses the first field (browser test polls activeElement === input); P3-R18 docs/evidence corrected; zero PNG diffs; ui 795; no trailers.
- Task 10: complete (3d276a6..0d24bed)
- Task 11: dispatched (BASE 0d24bed)
- Task 11 implementer: a658880df15038cfd (sonnet); rulings task-11-rulings.md
- Task 11: implementer DONE_WITH_CONCERNS (2a62a40, 6d6b33b): TabBar + LocationBar; 2870 tests; 7 new baselines. Concerns: LocationBar welfare decoration simplified (gradient circle + generic Gift icon; stamp text lacks serif/letter-spacing); TabBar omits the ddds AI 广告位 centre slot and the multi-layer selected-state graphics (colour-only selection); selectedIcon prop unused.
- Controller check: ddds ships Figma-exported SVG assets for exactly these (底部导航/assets: *-default/*-sel-* per tab, ai-circle/ai-text/ai-accent; 定位/assets: welfare-outer1/2, welfare-inner(-icon), icon-map-pin, icon-message).
- Ruling (P3-R19): where ddds has exact Figma-exported assets, port them as component-owned assets (rendered as decorative images, composed with ddds-cited positions) instead of approximating with generic icons or colour-only states; implement the AI centre slot (ruling 2: ddds has one). Colours inside asset files are asset data (like the icon SVGs), not code literals. Cost: +SVG bytes in export/docs (measure), plus composition code.
- Task 11 review + asset-port plan dispatched: sonnet ac80c31fcb2325483 (review-0d24bed..6d6b33b.diff)
- Task 11 review (sonnet ac80c31fcb2325483): Needs fixes (P3-R19 not yet done). Part A all ✓ except Important: false "schema can't do letterSpacing/serif" claims (both supported; dingdong-features precedent) and the LocationBar static aria-label hiding the address; Minor: one citation off by one, no DOM right-wrap test. Part B plan copied into task-11-report.md.
- Ruling (P3-R20): asset layer geometry = asset-internal proportions (percent insets, exact conversions from ddds px, cited) in a colocated typed layer-spec module; no per-layer string tokens (overrides the reviewer's plan); container sizes use tokens. Don't copy dead ddds assets; no asset optimisation (fidelity first). AI slot = variant:'ai' item participating as a normal tab (ddds has no separate callback); iconAsset closed enum + generic icon fallback. Single-colour glyphs (map-pin, message) go through <Icon>: keep the library icon if the silhouette matches, else add a bare-glyph family from ddds geometry.
- Task 11 fix round 1: fresh sonnet; brief task-11-fix1-brief.md; BASE 6d6b33b
- Task 11 fix1 implementer: a6d99a7a619b96d46 (sonnet)
- Task 11 fix1: implementer DONE (ea332ac, 2041f73, a002eb4): 21 ddds assets ported, iconAsset + variant:'ai', LocationBar welfare layers + a11y name + letterSpacing/serif fix; 2896 tests; export unchanged 715 KB. The implementer again spawned a user-facing chip (status-bar.json has the same false "typography can't do X" claim) despite instructions; I don't have its id, so the item is tracked here for the fix wave.
- Controller (711f6c8): deleted the now-unconsumed location-bar.welfare-gradient (added in this task, never released; menu.top precedent) — tokens 124, docs unit 34, lint and typecheck OK.
- Task 11 fix re-review: dispatching (6d6b33b..711f6c8)
- Task 11 fix re-review dispatched: sonnet ad523cb8f09808d5d (review-6d6b33b..711f6c8.diff)
- Task 11 fix re-review (sonnet ad523cb8f09808d5d): all brief items ✓ (21+3 assets byte-identical, dead assets excluded, px→% conversions exact, LayerImg structure matched, AI tab participates, a11y name verified by real accessible-name query, glyph verdicts justified; ui 882; export 715 KB). Important: rules.md/report still claimed welfare-gradient "not deleted" after 711f6c8.
- Controller fix (6bddbcc): rules.md corrected (2 spots); report annotated.
- Task 11: complete (0d24bed..6bddbcc)
- Task 12: dispatched (BASE 6bddbcc)
- Task 12 implementer: ad4eaa48ef58e46f0 (sonnet); rulings task-12-rulings.md
- Task 12: implementer DONE (73c092a, ae65ea2, 4bb8028): Tabs + SegmentedFilter, tab→tabs deprecation; 2997 tests; 7 new baselines. Concerns: horizontal tabs capped at 2–4 (per brief); docs budget 728→736K (P3-PARK-1); existing Sorter icon has inconsistent stroke/fill across sizes (untouched)
- Task 12 review dispatched: sonnet a31c5c3b6f6ea162a (review-6bddbcc..4bb8028.diff)
- Task 12 review (sonnet a31c5c3b6f6ea162a): Approved, 0 Critical/0 Important. Rename flow clean (dry-run migrate: no stale refs); automatic activation incl. vertical verified; sort cycle = ddds 分段筛选器.tsx:48-49; new TriangleUp/TriangleDown families exact across 4 sizes (Sorter correctly avoided); no manifest leak; 8 comparison rows exact.
- PARKED (P3-PARK-2): SegmentedFilter state "selected + sortable + order=default" (both arrows green) has no baseline (SSR-tested only) — add a variant/demo in the fix wave.
- PARKED (P3-PARK-3): status-bar.json carries the same false "typography can't do X" claim (found by the Task 11 fix implementer, who spawned a user-facing chip) — correct it in the fix wave.
- Task 12: complete (6bddbcc..4bb8028)
- Task 13a: dispatched (BASE 4bb8028) — split per ruling P3-R21 (task-13-rulings.md)
- Task 13a implementer: aa631517386165a5c (sonnet)
- Task 13a: implementer DONE_WITH_CONCERNS (4ad2e8f..8f63587, 4 commits): Input, TextArea, Keyboard, Dialog switched to Input; ui 1062 tests; 12 new + 1 changed baselines. Concerns: text-input bg/radius lack Figma/ddds evidence (kept bg-page/rounded-6, flagged); Keyboard Shift loses ddds's filled/outline active distinction (reused fill-only TriangleUp)
- Task 13a review dispatched: sonnet ac4d48b6f29cb284b (review-4bb8028..8f63587.diff). Note: a ddmc-ds docs vite dev server (pid 54993, started 2026-09-27 14:38, cwd apps/docs) is listening on :5173 — possibly user-facing, left running.
- Task 13a review (sonnet ac4d48b6f29cb284b): Needs fixes. Important: (1) Input/TextArea bg/radius do have evidence (ddds 弹窗.tsx:212-214: dark.black4 = bg-page, radius 6) — a docs-only fix; (2) Keyboard Shift reused TriangleUp: wrong shape (no stem) and fill/outline states indistinguishable. Minor: Delete key substituted with Close. Everything else verified (20+ citations exact; a11y test-backed; Dialog carry-forward clean; no manifest leak).
- Ruling (P3-R22): Shift + Shift filled + Backspace bare-glyph families derived from the ddds 键盘.tsx paths (4 sizes each, native size unscaled) — cost: icons +3 (≈205); flagged with the other derived glyphs for the Figma write-back list.
- Task 13a fix round 1: fresh sonnet; brief task-13a-fix1-brief.md; BASE 8f63587
- Task 13a fix1 implementer: ad305088202e63f0b (sonnet)
- Task 13a fix1 (bf11883, 8845289): controller-verified — Shift/Shift filled/Backspace families each have 4 sizes; the Shift 24px path is exactly the ddds path translated by (+2.5,+4) into 24×24 (stroke-only vs fill); only the 3 Keyboard PNGs changed; input/text-area rules.md cite 弹窗.tsx:212-214; 3141 tests; export 720 KB; no trailers.
- Task 13a: complete (4bb8028..8845289)
- Task 13b: dispatched (BASE 8845289)
- Task 13b implementer: a8db330e5f29c9c52 (sonnet)
- Task 13b: implementer DONE_WITH_CONCERNS (6ebd179, 1cf2a28, e3ad9ef): Swiper, ImageViewer, InfiniteScroll wrappers; 3222 tests. Concerns: ImageViewer alt = raw URL (antd limitation); Swiper indicator inferred from ddds analogs (ddds has no carousel); InfiniteScroll retry branch untested; docs budget 744→748K; antd global CSS side effects forced separate test files per antd wrapper
- Task 13b review dispatched: sonnet a80eb52be89ee692a (review-8845289..e3ad9ef.diff)
- Task 13b review (sonnet a80eb52be89ee692a): Needs fixes. Important: (1) ImageViewer alt "can't fix" claim was false — imageRender keeps pinch/drag (gestures bind to controlRef); (2) the InfiniteScroll retry branch shipped untested; (3) the antd test-isolation rule lived only in test file headers. Everything else verified (carousel semantics, focus, scroll container, override discipline, no manifest leak).
- Controller fix (9ca36a1): imageRender with alt "图片 N/M" plus ref forwarding (RED: alts were URLs → GREEN); rules.md corrected; retry test added (reject → "加载失败" → click "重新加载" → second loadMore); packages/ui/README.md gained the antd test-isolation convention, mirrored as component-standard rule 11; ui 1111/1111, typecheck and lint OK; stray failure PNG removed.
- Task 13 (13a+13b): complete (4bb8028..9ca36a1)
- Task 14: dispatched (BASE 9ca36a1); rulings task-14-rulings.md (incl. P3-R23: Cell gains the deferred 开关/单选按钮 trailing types now that Switch/SelectButtonOption exist)
- Task 14 implementer: a06f34e8e5923052d (sonnet)
- Task 14 implementer a06f34e8e5923052d FAILED (API ECONNRESET) before writing anything: tree clean at 9ca36a1, no commits, no report. The user asked to retry.
- Context: the user started 6 suggested background sessions (worktrees under ~/App/ddds/.claude/worktrees/*): task_7ef97788 Cyrillic icon name Сalculator; task_30ed5e06 Toast glass blur broken in production build; task_21988d02 packages/page test temp-dir cleanup hooks; task_d1ef2760 legacy temp dirs; task_9e262994 design-context.ts ancestor font-weight inheritance; task_e27255c3 status-bar.json false letter-spacing claim (= P3-PARK-3, now owned by that session — don't duplicate). They may edit ~/App/ddmc-ds main concurrently: implementers must add specific paths only, never add others' changes, and retry on index.lock. Verify their outcomes at phase close.
- Task 14: re-dispatched (BASE 9ca36a1)
- Task 14 implementer (retry): a615778225865d2d7 (sonnet)
- Note: a peer session (the Сalculator icon check) reports the Figma desktop app is open with 「DDMC APP UI Kits」 as the active tab (MCP 127.0.0.1:3845). It is briefly switching tabs. Not in use here. Opportunity for later: desktop-MCP design-context collection could partly unblock phase 0 Tasks 13–14 and the census — evaluate at phase close.
- Note: the peer finished with Figma; the active tab is back on 「DDMC APP UI Kits」, and the 「Design System - Mobile」 (An7YbG0EWIpL2ha3r1Wd0B) tab is also loaded. Figma MCP tools here are disconnected; the local endpoint 127.0.0.1:3845 workaround (see memory reference-figma-mcp-workaround) may work. Evaluate after phase 3 closes: desktop-MCP design-context collection for phase 0 T13–14 / phase 4 evidence.
- P3-PARK-3 RESOLVED by the peer session task_e27255c3: 8332b32 (status-bar.time-text letterSpacing -0.41px from ddds 状态栏.tsx:62; description corrected; dist rebuilt) + be6e091 (StatusBar reads vars.statusBar.timeTextLetterSpacing; +1 unit test; 7 baselines changed: StatusBar×4 + SecondaryTemplate×3, diff confined to the time text). Fast-forwarded onto main during Task 14. Task 14's review must exclude these commits (review only the Task 14 commits). The uncommitted packages/page/test/node-safe-core.test.ts in main belongs to another peer session.
- Note (peer session, 2026-09-28, coverage follows deprecation): branch claude/wonderful-dijkstra-30f80d (2c0d27a, f76152e, 924df19 on top of be6e091; not yet on main). componentMap now points at product-image-tag / tabs and adds badge to 标题栏/加购栏/底部加购栏; new checkComponentMap + a real-repo test in tools/figma/test/coverage.test.ts FAIL `pnpm test` when a deprecation rename (group rename, or a token moved to another component group) leaves componentMap stale — Task 14 renames must update census/proxy/config.json. 2 delegated exceptions recorded in governance/decisions/phase-3.json (exception.nav-bar-badge-normalized-to-badge-small, exception.promo-bar-art-text-simplified; evidence governance/evidence/phase-3-exceptions.md) — include them in the Task 15 decision list. proxy-5 coverage recomputed: 99.7% (1813/1819; semantic 1646 / phase-1 comp 29 / later comp 94 / exception 44). Decision, reasons and costs: docs/superpowers/roadmap.md「覆盖率跟随弃用流程」.
- Task 14: implementer DONE_WITH_CONCERNS (c635d50, 1eb7227, b62d41a, 413c34b, 59e736e, 3f3e964): Cell rework plus switch/radio trailing, Sheet 44px close, token-group invariant test, status pass 24 stable / 11 draft (the 11 phase-1 components lack formal ddds comparison tables). Concerns: NavBar has no real interaction tests; Button lacks its own keyboard test; Icon fidelity verified only for a subset; Pressable has no ddds visual. cell-button baseline changed (9404→9428 B) — explanation needed. Review package: review-task14-commits.diff (Task 14 commits only).
- Task 14 review dispatched: sonnet af35280c94f486eb6 (review-task14-commits.diff)
- phase3-decisions.md written (decision summary for the Task 15 acceptance record)
- Task 14 review (sonnet af35280c94f486eb6): Needs fixes. Critical: Swiper (named in ruling 5 as a draft example), ImageViewer and InfiniteScroll (no ddds evidence, per their own report) were marked stable. Important: the token invariant test used the display-sanitized groups, which hide plannedComponent when a contract exists (a proven blind spot). Minor: Cell switch/radio trailing controls are below 44px (Switch 24/32px tall, SelectButtonOption 24px); the cell-button baseline diff is sub-pixel (verified imperceptible). The 11 phase-1 drafts are honest: no per-property comparison evidence exists in phase-1 docs.
- Controller fix (677649d): the three contracts flipped to draft with 「## 组件状态：draft」 reasons plus what would make them stable; the invariant test now scans raw componentTokens (plannedComponent names a landed contract OR the group kebab is a landed directory); non-vacuity proven by injecting plannedComponent on notice-bar.text in dist (fails with 'notice-bar.text → NoticeBar'), dist restored byte-identical. Status now 21 stable / 14 draft.
- PARKED (P3-PARK-4): Cell switch/radio trailing hit areas are below 44px (inherited from the Task 7 Switch/SelectButtonOption designs) — decide in the fix wave: expand the control hit area vs keep (design owner).
- Task 14: complete (9ca36a1..677649d, excluding peer commits 8332b32/be6e091)
- Task 15: dispatched (BASE 677649d); rulings task-15-rulings.md
- Task 15 implementer: a91eb36baca8e5a29 (sonnet)
- Task 15: implementer NEEDS_CONTEXT after commits (a777428, 91c7931, 5b08174, 3be991e): 5 scale.* re-accepted on proxy-5 evidence; phase-1 tokens.provisional reseeded (512→588, left pending); SEEDS[3] = 6 items + governance/evidence/phase-3-candidates.md; acceptance record docs/superpowers/reports/2026-09-28-phase3-acceptance.md (21/14 derived from contracts, 205 baselines); README/roadmap updated. Question: the stray "undefined" comes from pnpm --filter exec itself on non-zero exit, not cli.ts (3 reproductions); a regression test was added.
- Ruling (P3-R24): don't change the root governance script — the "undefined" is pnpm's own output; documented in README (controller commit a9b20ce). Cost: cosmetic noise remains.
- Peer state: ddmc-ds now has peer worktrees/branches claude/jovial-herschel-e79b66, claude/priceless-rosalind-46ecba, claude/wonderful-dijkstra-30f80d (detached; the implementer says it will collide with governance/*/phase-3.json if merged), fix/toast-backdrop-filter-guard (worktree in /private/tmp; two competing Toast blur fixes). The Cyrillic icon-name bug has no fix yet. These belong to the user's sessions — not merged or deleted here; reported to the user.
- Task 15 review dispatched: sonnet a18c71d3d2a3ebc82 (commits a777428, 91c7931, 5b08174, 3be991e)
- Task 15 review (sonnet a18c71d3d2a3ebc82): Approved; every re-derivable number matched (21/14, 205 baselines, digests, 588 provisional, 8 derived icon families). Important: §8 omitted the empty branch fix/toast-backdrop-filter-guard. The reviewer's shell hit an x86_64 native-addon mismatch (esbuild darwin-x64), environment-only — the controller's arm64 shell runs export at 721 KB fine.
- Controller fix (4a452fb): §8 lists the empty branch.
- Task 15: complete (677649d..4a452fb)
- ALL 15 TASKS COMPLETE. Next: final opus whole-branch review over the phase (BASE a0cec9c..HEAD, excluding peer commits 8332b32/be6e091 from judgment but noting them).
- FINAL REVIEW dispatched: opus a0d44f2a30777f349 (a0cec9c..HEAD, whole-phase lens incl. parked items + phase 4 readiness)
- FINAL REVIEW (opus a0d44f2a30777f349): close with fixes; 0 Critical, 8 Important (I1 callback payload model, I2 docs entry budget root cause = contracts in shell, I3 authoring data in runtime bundles, I4 token-path validation not wired, I5 no touch-target policy, I6 value controls violate P1-R11, I7 antd global CSS test env divergence, I8 hand-maintained screenshot lists) + many minors + plan-level notes. Condensed copy: final-review.md.
- FIX WAVE planned: fix-wave.md (tracks A→F sequential; ruling P3-R25 stable definition). Starting Track A.
- Fix wave Track A: dispatched (BASE 4a452fb), implementer ab1be671a2f14e1ef (sonnet)
- Track A agent hit a weekly-limit 429 (sonnet) mid-edit, leaving ~39 files uncommitted (CONVENTIONS.md + ui callbacks in progress). The user asked to retry; a probe showed sonnet available again → resumed the same agent via SendMessage to continue from its working tree.
- Fix wave Track A: DONE (1827ba1, 2ba8084, 8add6ce, 6470afb, 6a69a36): CONVENTIONS.md (9 sections), object payloads + optional onChange, P1-R11 for value controls, naming/disabled modelling, unified badge data shape across ui/biz/blocks/page; callback-signature type tests (ui+biz). Concerns: docs budget 748→752K (Track F fixes it structurally); hard-coded a11y names remain in NoticeBar/Notification/LocationBar/ImageViewer/Keyboard → added to Track B scope (CONVENTIONS §5).
- Fix wave Track B: dispatched (BASE 6a69a36)
- Track B implementer: ad6221f6a200f8ea4 (sonnet)
- Fix wave Track B: DONE_WITH_CONCERNS (a0da762, 4517ad9, dd0de5a, 31581fc, 6ceac8e): pure-CSS hit-area utilities (hit-area-min/-y/-e/-s) replace 9 JS-slop copies; applied to CartButton/Stepper/QuantityControl/Switch/SelectButtonOption; Cell value rows wrapped in <label> (PARK-4); 5 a11y-name props; elementFromPoint probes; zero screenshot/budget drift. Concerns: NoticeBar close area extends further past the edge; small Stepper/QC push all slack to the open side; ImageViewer keeps min-h-touch-min; LocationBar "消息" label and SelectButton group rows untouched.
- Fix wave Track C: dispatched (BASE 6ceac8e)
- Track C implementer: a10ab006e639f73a4 (sonnet)
- Fix wave Track C: DONE (78c437c, 54a1174, 05ae8de, 6812493): useRovingFocus/useOverlayFocus/useEscape shared hooks; Dialog/Menu/ImageViewer/Sheet migrated; Dialog device scroll lock; mock defaults removed; shared layered-image primitive; ui 1191. Concerns: 3 template-sheet baselines gained a :focus-visible ring (Sheet now focuses its close button on open); dialog-multi-actions screenshot flake exists from before (→ Track E); Sheet lacked device scroll lock.
- Ruling (P3-R26) + controller fix (72fe356): Sheet initial focus = title (tabIndex -1, no ring) → else first content focusable → else close. APG allows a static top element; this avoids focus rings in prototype screenshots/exports and auto-popping the keyboard on devices. Sheet also calls useDeviceScrollLock and gains a closeLabel prop. The 3 template-sheet baselines are byte-identical to pre-Track-C again; overlays 66/66, ui unit 782, typecheck and lint OK.
- Fix wave Track D: dispatched (BASE 72fe356)
- Track D implementer: a83c85888851b87e6 (sonnet)
- Fix wave Track D: DONE (1804b9b, 11ede06, 49647f7, 24e2efd, 4bd46ab): tokenKind meta + validator walk + E_TOKEN_PATH wired into check:pages and the export plugin; manifest enum for tokenKind fields; process notes removed; componentMap fixed (选项卡→tabs, 商品图标签-单→product-image-tag) + guard; badge/keyboard literals → aliases; TL_UNKNOWN @tailwindcss/node pinned 4.3.3. Export 725 KB. Concern: componentMap fix narrower than peer branch wonderful-dijkstra (manual reconcile on merge); found a Style Dictionary gotcha ({path} text in $description gets resolved).
- Fix wave Track E: dispatched (BASE 4bd46ab)
- Track E implementer: aa86ac7ad88291a34 (sonnet)
- Fix wave Track E: DONE (f1a5b1a, 310f398, 7830b1c): styles.css :root body typography converges envs; screenshot container lineHeight:0 (flex stretched width-less roots); demo screenshot loops derived from contracts (ui/biz/blocks) + completeness guards; icon four-size test; PARK-2 SegmentedFilter default-order state; dialog-multi-actions determinism (pointer click before screenshot). Concerns: Input/StatusBar/Notification roots lack explicit w-full (latent); ANTD_WRAPPER_SCREENSHOT_FILES is a hand list (could derive from contract base 'antd-mobile/*').
- Fix wave Track F: dispatched (BASE 7830b1c)
- Track F implementer: ae843631201cbd51e (sonnet). NOTE for the unified re-review: Track E changed 66 baseline PNGs (environment convergence); scrutinise the justification.
- Controller spot-check of Track E baselines: badge-text-large before 375×24 / after 375×16 — the badge pixels are identical at 8× zoom; only the screenshot container height changed (line-box strut removed by lineHeight:0). Harness effect, not a component change.
- Handoff: at the user's request (2026-09-28), phases 4–5 go to Antigravity after phase 3 closes. Handoff doc docs/handoff/2026-09-28-antigravity-handoff.md committed (641b33c); update its status sections at phase close. Memory updated.
- Fix wave Track F: DONE_WITH_CONCERNS (381fd96, 2cc6f2a, 2b9804f, 0e6a5ff, 2f9a702, ce9a3a1): *.meta.ts split (39 components), lazy jsonSchema, @ddmc-ds/tokens/numeric, antd-wrapper list derived from contract base, explicit w-full roots, generated nav index + per-source lazy ComponentPage, icon gallery 680→1 chunk. Sizes: export 725→661 KB; docs entry 752,301→663,390 B (budget reset to 668,000); ComponentPage 540 KB→61–86 KB. Concerns: PreviewComponent stays eager (the @vitest/mocker dynamic-import limitation); vite CLI vs programmatic build chunking differ; preview.html has more small modulepreload chunks.
- FIX WAVE COMPLETE (4a452fb..ce9a3a1). Next: unified re-review.
- Unified re-review dispatched: sonnet a576bbf99396cc278 (4a452fb..HEAD; I1–I8, PARK-2, in-scope minors, P3-R25/R26)
- docs/handoff/STATUS.md added (IN_PROGRESS) — Antigravity polls it at 24:00 CST per the user; update at each milestone and set READY at close (or BLOCKED with reason).
- Unified re-review (sonnet a576bbf99396cc278): **Phase 3 ready to close: Yes.** I1–I8, PARK-2, the in-scope minors and P3-R25/R26 were all verified with evidence (several temporary-edit-and-revert checks); all commands reproduced (typecheck 11/11; tests 4004 green; lint 332 files; check:pages clean; manifest 608/39/10/1; export 661 KB; docs:build OK). New issues: 0 Critical, 0 Important, 1 Minor (a bookkeeping miscount in the Track F report narrative). Residuals carried into the handoff: PreviewComponent eager, componentMap vs peer branch, NoticeBar close hit area, LocationBar 消息 label, pre-existing chunk warnings, token $description provenance wording.
- Closure: acceptance record §11 (4f5f60d); README + roadmap (05964f4); handoff doc final (8b1a887); evidence archived here (d3a069e); STATUS.md → READY; workspace deleted. Phases 4–5 are handed over to Antigravity (the user's decision, 2026-09-28).
- PHASE 3 COMPLETE (2026-09-28).
