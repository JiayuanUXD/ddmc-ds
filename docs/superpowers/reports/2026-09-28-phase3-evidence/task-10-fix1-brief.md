# Task 10 — fix round 1 brief (controller)

The Task 10 review (a9e64fd..e6ddac9) returned "Needs fixes". The report is `task-10-report.md`.

## Ruling P3-R18: the self-built Dialog is accepted, but the report and docs need correcting
The reviewer showed that a thinner antd path existed: `CenterPopup` + `Mask` with our own composition and a11y. The controller still accepts the self-build, for these reasons:
- antd's `Dialog` export has no a11y/focus/tone hooks.
- ddds 弹窗 has no enter/exit animation and locks scroll with `document.body.style.overflow` (`弹窗.tsx:76-81`). The self-build matches that 1:1. Going through `CenterPopup` would add a spring animation that ddds doesn't have, and we would still have to build all the composition and a11y ourselves.
- The §5.3 exit condition permits this.
- Cost: no iOS-aware scroll lock (antd's `useLockScroll`). This is acceptable for prototypes; revisit it in phase 5 for production.

Required edits:
1. `packages/ui/src/dialog/rules.md` needs a short "决策：自研而非封装 antd" section. It must say the `CenterPopup`+`Mask` alternative was considered and why it was rejected (the reasons above). Add explicit lines stating there is no enter/exit transition and that scroll lock uses body overflow, both matching ddds (cite the lines).
2. Correct the evidence row about `data-ddmc-component` in `task-10-report.md` and in any `Dialog.tsx` header comment that repeats it:
   - The citation belongs to `docs/superpowers/specs/2026-09-24-ds-architecture-design.md:391`, not "task-10-rulings.md 裁决 3".
   - `withNativeProps` does forward any `data-*`/`aria-*` prop, so the marker was not the blocker.
   - `Toast.tsx:27-30` shows the placeholder-marker precedent.

   Keep the other evidence rows; they are verified.

## 1. (Important) The input-type Dialog focuses the wrong element on open
`Dialog.tsx:169` always focuses the last action button, so the "修改备注" demo opens with focus on "保存". The WAI-ARIA APG says a data-entry dialog focuses its first field.

Fix: when custom `children` are present (`hasCustomContent`), focus the first focusable element inside the content slot. Fall back to the current rule when the content has nothing focusable.

Add a browser test that opens the actual input demo and asserts `document.activeElement` is the input. Update `rules.md`.

## 2. (Important) The provenance of `menu.top` is wrong; derive it from tokens
86px = `layout.safe-area.top` (44px) + the nav-bar height (42px). The nav-bar height is stated directly in `~/App/ddds/src/components/标题栏/标题栏.tsx:4` ("高度 42px（px-9 + 24px 内容）"). It is not an estimate.

Fix:
- Register `nav-bar.height` = 42px in `packages/tokens/src/component/nav-bar.json`. Give it a Chinese label and description, cite `标题栏.tsx:4`, and set `provisional: true`.
- Remove `menu.top` from `menu.json`. It was added in this task and has no other consumer, so delete it directly; no deprecation needed.
- In `Menu.tsx`, compute the offset as `calc(var(--layout-safe-area-top) + var(--nav-bar-height))` through the `vars.*` references, with no literals.
- Update `menu/rules.md` (remove the "唯一推算值" framing and cite the sources) and the report.
- Run `pnpm tokens:build` and commit `dist/`.
- Menu screenshots must stay byte-identical, since the value is still 86px. Verify with `git diff --stat e6ddac9 HEAD -- '*.png'`.
- Don't change NavBar's layout in this fix. You may add a comment in `NavBar.tsx` pointing to the new token, for future reuse.

## Constraints
- `global-constraints.md` and `component-standard.md` apply.
- Use TDD for item 1.
- Before committing, run the full list in `component-standard.md` §9.
- Commits: Chinese messages, no trailers, `git add` of specific paths only.
- Delete any stray failure PNGs.
- Append a "Fix round 1" section to `task-10-report.md`.
