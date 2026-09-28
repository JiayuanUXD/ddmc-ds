# Task 13 — controller rulings (binding additions to task-13-brief.md and component-standard.md)

Ruling P3-R21 splits the task into two sequential dispatches, each with its own review.
- **13a**: the self-built Input, TextArea and Keyboard, plus the Dialog input carry-forward.
- **13b**: the antd wrappers Swiper, ImageViewer and InfiniteScroll.

Why: six components with different risk profiles, and the brief already allows two commits.

## 13a — Input, TextArea, Keyboard
1. **Value semantics** (component-standard §6).
   - Controlled `value` + `onChange(value)`, and uncontrolled `defaultValue`.
   - `placeholder`, `disabled`, `maxLength`.
   - Input `type`: `text` or `search`, per the ddds 搜索栏 usage.
2. **Accessible names.** Each field needs either a visible `<label>` association or an `aria-label` prop, and the catalog demos must set one. A nameless field is an a11y defect.
3. **Clear button.**
   - It appears per ddds: typically when the value is non-empty.
   - It's a real `Pressable` named "清除" or "清除内容". Pressing it clears the value, calls `onChange('')`, and returns focus to the field.
   - Its touch target is at least 44px via token helpers, and it must not overlap other targets.
   - The glyph goes through `<Icon>`.
4. **TextArea count.**
   - `showCount` together with `maxLength` renders `n/max`.
   - Wire it up as `aria-describedby` from the field to the count.
   - Follow the Figma 「备注」 screen: search the census or material design-context dumps for 备注 and cite the node. If the dumps don't have it, use the ddds usage and say so.
5. **Values come from sources.** The ddds 搜索栏 component (`~/App/ddds/src/components/搜索栏/`) and the 备注 screen evidence. New values become component tokens with citations. No estimates.
6. **Keyboard is mockup-only.**
   - The contract `summary` says so explicitly (e.g. "仅用于原型示意，不是可输入的键盘").
   - It isn't interactive: no focusable keys.
   - It's exposed as one image-like element, e.g. `role="img"` + `aria-label="键盘（示意）"`, with its internals `aria-hidden`.
   - If ddds ships exported artwork for it, port it byte-for-byte (P3-R19) instead of redrawing.
7. **Dialog carry-forward.** Switch the Dialog input-structure demo, and any rules.md example, from the native `<input>` to `Input`, and remove the `// Task 13` note. Dialog baselines may change only if Input's look differs from the old native styling. List and explain each change.
8. **Carry-overs.**
   - Every value traces to ddds/Figma or derives from tokens.
   - Tests measure the real element.
   - A `<button>` shrink-wraps.
   - Every icon needs all 4 size files.
   - Delete stray failure PNGs.
   - Comparison tables need exact file:line.
   - No false "the schema can't do X" claims.
   - No task chips.

## 13b — Swiper, ImageViewer, InfiniteScroll (antd wrappers)
1. **Override discipline** (overall design §5.3).
   - Map tokens to antd CSS variables first.
   - Structural overrides go only in `<kebab>.css`, using compound selectors inside the wrapper scope.
   - If faithful behaviour needs heavy internal overrides, self-build behind the same API and justify it with source evidence. Task 10's review showed the lower-level antd building blocks must be considered before abandoning antd.
2. **Swiper.**
   - Base is `antd-mobile/Swiper`.
   - Map indicator styles to tokens, per ddds usage (home banner, PDP main image).
   - Carousel semantics: `aria-roledescription="carousel"` on the region, and each slide is `role="group"` + `aria-roledescription="slide"` + `aria-label="第 N 张，共 M 张"`.
   - Autoplay stays off in demos so screenshots are stable. If it's enabled, it pauses on focus or hover.
   - Browser tests cover swipe or programmatic navigation, and the indicator reflecting the current slide.
3. **ImageViewer.**
   - Base is `antd-mobile/ImageViewer` (single and multi), mounted into the device container.
   - Browser tests cover open, close (button and Escape), and switching images.
   - Focus moves in on open and is restored on close, following the Dialog lessons (P3-R18).
   - The demo renders the settled open state.
4. **InfiniteScroll.**
   - Base is `antd-mobile/InfiniteScroll`.
   - Props: `hasMore` plus `loadMore` (async).
   - Chinese texts: "加载中…" and "没有更多了", or per ddds.
   - It must work inside the device frame's scroll container, not the window. Test that `loadMore` fires when scrolled near the end inside a scroll container, and that it stops when `hasMore` is false.
5. **Carry-overs.** Same as 13a.
