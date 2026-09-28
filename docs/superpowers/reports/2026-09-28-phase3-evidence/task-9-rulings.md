# Task 9 — controller rulings (binding additions to task-9-brief.md and component-standard.md)

1. **Static display.** The phase spec §2 says NoticeBar is "静态展示". Text is a single line with ellipsis, or whatever ddds does. No marquee or auto-scroll unless ddds implements one (YAGNI).
2. **Close and arrow interaction.**
   - The visual flags (`closable`, `arrow` or whatever ddds names them) are data props, and they decide whether the glyph is drawn.
   - The callbacks (`onClose`, and the arrow/press callback) decide whether the area is interactive, through `OptionalPressable`. A glyph drawn without a callback is non-interactive and non-focusable. That's the mockup case.
   - With a callback, the area is a real button with a Chinese accessible name ("关闭通知", "查看详情", or what ddds implies).
   - The touch target is at least `size.touch.min` (44), reached through padding or an expanded hit area, with no visual change. Browser tests cover click, Enter and Space, and no interaction without a callback.
   - If ddds makes the whole bar pressable rather than only the arrow area, follow ddds and document it.
3. **Tokens.** Use the pre-registered `notice-bar.*` group. Check its names against the final contract; rename through the deprecation flow if they don't match, as in the Task 8 precedent. Remove `plannedComponent` when NoticeBar lands. Notification gets new component tokens as needed.
4. **Icons.** Glyphs go through `<Icon>`. If a ddds glyph has no faithful library icon, derive a bare-glyph family from the ddds path geometry (P3-R10/P3-R12 as corrected: from ddds geometry, not from another icon's inner glyph). It needs all 4 sizes, because the docs and export subset plugins import every size: 12px (or the size used) faithful, the rest proportional.
5. **Semantics.** NoticeBar and Notification are status messages. Use `role="status"` for 一般/默认, and consider `role="alert"` for 重要 only if ddds indicates urgency. Otherwise keep `status` for all and document it. Don't make the container focusable.
