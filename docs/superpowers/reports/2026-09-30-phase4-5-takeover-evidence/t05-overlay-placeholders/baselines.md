# 接手 T5 截图基准变化

| 基准 | 变化 | 原因 |
|---|---|---|
| `packages/blocks/test/browser/__screenshots__/blocks.test.tsx/template-sheet-placeholder-chromium-darwin.png` | 新增（390×844，已用 Read 打开检查） | SheetTemplate 新增契约变体与示例 `placeholder`（D-6）：底部半屏面板，标题「选择配送时段」、右上角关闭图标，正文是一段三级灰色 14 号说明「占位：选择配送时段需要时间选择器，尚未封装（D-6：选择器封装推迟）」，四周留 `space.15`；没有插槽内容。真实视觉变化（新示例），不是容器高度变化 |

其余基准都没有变化：更新前不带 `-u` 跑 blocks 全量浏览器测试（`p5-blocks-browser-before-u.log`）只有这一张因「No existing reference screenshot」失败，402 条通过；`-u` 只对 `-t "sheet：placeholder"` 运行（`p5-blocks-update.log`）。
