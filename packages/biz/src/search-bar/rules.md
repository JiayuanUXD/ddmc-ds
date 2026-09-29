# SearchBar 搜索栏组件

> 对应 ddds 源实现：`~/App/ddds/src/components/搜索栏/搜索栏.tsx`（Figma node: `22716:7794`，参考实例 `25699:17908`）

## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 契约与实现载荷一致性：Track 3 正在规范 `onSearch` 事件载荷声明；
- 证据与行号：已在对照表中补齐精准 ddds 行号引用（`搜索栏.tsx:17-38`）；
- 转为 stable 的条件：完成事件载荷一致性校验，并在阶段任务证据报告中归档视觉与交互测试。

## 对照表

| 功能点 / 结构 | ddds 原实现（`搜索栏.tsx`） | ddmc-ds 重构实现（`SearchBar.tsx`） | 差异与重构理由 |
|-------------|--------------------------|-----------------------------------|---------------|
| 容器布局 | `flex w-full items-start gap-[9px] px-[9px]` (搜索栏.tsx:17) | flex, `gap: vars.space['9']`, `paddingLeft: vars.space['9']`, `paddingRight: vars.space['9']` | 消除硬编码，改用 tokens |
| AI 入口 | `div role="button"` 手写容器 + 绝对定位 3 图层 (搜索栏.tsx:19-23) | 原生 `button type="button"`，无障碍支持键盘 Tab 聚焦与 Enter 激活 | 提升 a11y 无障碍标准 |
| 扫码图标 | `<Icon name="Scanner" size={16}>` (搜索栏.tsx:27) | `<Icon name="Scanner" size={16}>` | 1:1 视觉保持，包装为原生语义 button |
| 分隔线 | `h-[18px] w-px bg-dark-black20` (搜索栏.tsx:29) | `vars.searchBar.dividerBg` (#CCCCCC) | 消除硬编码，精准还原 #CCCCCC |
| 推荐热词 | 文本单行省略 `text-[14px] leading-[16px]` (搜索栏.tsx:30) | `type-standard-14` 排版类与 `vars.color.text.secondary` | 使用统一排版与文本颜色 token |
| 搜索按钮 | `h-[28px] w-[52px] rounded-[31.2px] bg-[#2F2D30]` (搜索栏.tsx:34-36) | 原生 button，`vars.searchBar.btnWidth` 等组件 token | 规范化样式并消除硬编码 |
| 回调签名 | `onSearch?: () => void` (搜索栏.tsx:15) | `onSearch?: (payload: { keyword: string }) => void` | 遵循单一对象回调参数契约 |
