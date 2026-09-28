# Task 13a — fix round 1 brief (controller)

The Task 13a review (4ad2e8f..8f63587) found two Important issues and one Minor. The report is `task-13a-report.md`.

## 1. (Important) Input/TextArea background and radius do have ddds evidence
ddds `~/App/ddds/src/components/弹窗/弹窗.tsx:212-214` wraps its input with:
- `backgroundColor: dark.black4`, which is `#F5F5F5` per `~/App/ddds/src/tokens/colors.ts:24`. That equals `color.bg.page`, whose lineage is documented in `packages/tokens/src/primitive/color.json:4-13`.
- `borderRadius: 6`, which equals `rounded-6`.

The implementation is already pixel-correct. The documentation is wrong: correct `packages/ui/src/input/rules.md:56` and `packages/ui/src/text-area/rules.md:38-42` to cite this evidence, and remove the "待核实/unverified" flag for background and radius. The padding difference (ddds 12px vs Figma 备注 9px) is already explained, so leave it.

## 2. (Important) Keyboard Shift glyph is neither shape-faithful nor state-distinguishing
The ddds Shift glyph (`~/App/ddds/src/components/键盘/键盘.tsx:26-38`) is a house/arrow shape with a roof and a stem: `M9.5 0.5L18.5 9.5H13.5V15.5H5.5V9.5H0.5L9.5 0.5Z` in a 19×16 box. It is solid fill when active (uppercase) and stroke-only outline when inactive (lowercase). `TriangleUp` has no stem, and it renders identically in `keyboard-upper` and `keyboard-lower`.

**Ruling P3-R22.** Add two bare-glyph icon families derived from that exact path:
- **`Shift`**: stroke-only outline, for inactive.
- **`Shift filled`**: solid fill, for active.

Follow the corrected P3-R10/P3-R12 rules:
- Choose the size where ddds renders the glyph natively, and place the ddds geometry there unscaled. For example, at 24, centre the 19×16 box in 24×24 and take the stroke width from ddds. Scale the other 3 sizes proportionally.
- Every icon needs all 4 size files, because the docs/export subset plugins import every size.
- Keep the `#1A1A1A` stroke/fill convention so `<Icon>` can recolour it.
- Regenerate `names.ts` with `pnpm --filter @ddmc-ds/ui gen:icons`, and update any icon counts in tests or docs.
- Switch the Keyboard to `Shift` in lowercase mode and `Shift filled` in uppercase mode.
- The Keyboard baselines will change as intended. Open them at zoom and confirm the house shape and the fill/outline difference.

## 3. (Minor → fix now, same pattern) The Delete/backspace glyph
The Keyboard currently substitutes `Close` (a plain X) for ddds's bubble+X backspace glyph (find its path in `键盘.tsx`). Add a **`Backspace`** bare-glyph family derived from the ddds geometry the same way (4 sizes), and use it. Record it in the comparison table.

## Constraints
- `global-constraints.md` and `component-standard.md` apply.
- Before committing, run the full list in `component-standard.md` §9.
- Only Keyboard baselines may change.
- Commits: Chinese messages, no trailers, `git add` specific paths only.
- Delete stray failure PNGs.
- No task chips.
- Append a "Fix round 1" section to `task-13a-report.md`, with the derived SVG content per size and the zoom-check notes.
