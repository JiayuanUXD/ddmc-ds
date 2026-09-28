### Task 13: 输入框 `Input`、多行输入 `TextArea`、键盘 `Keyboard`；antd 封装 `Swiper`、`ImageViewer`、`InfiniteScroll`

`Input`/`TextArea`：受控、占位、清除按钮、字数统计（TextArea）、禁用；视觉参考 ddds 搜索栏与 Figma「备注」屏的输入样式（取值登记为组件值）。`Keyboard`：参考 ddds `键盘`，只用于 mockup（契约 `summary` 写明）。`Swiper`（`base: 'antd-mobile/Swiper'`，指示器样式映射设计变量）、`ImageViewer`（挂到设备容器，打开/关闭/切换）、`InfiniteScroll`（`hasMore`、`loadMore`，加载中/没有更多文案中文）。每个封装组件有交互测试。
- [ ] 写失败测试 → 实现 → 测试与类型检查 → `pnpm lint:tokens` → 提交（可分两次提交：自研三件、antd 封装三件）

