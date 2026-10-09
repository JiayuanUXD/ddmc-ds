# SearchBar 搜索栏组件

> 设计来源：Figma AJikPirZmrpaP59L6Gqhnn 25699:17908（主组件 `22716:7794`）

## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 契约与实现载荷一致性：Track 3 正在规范 `onSearch` 事件载荷声明；
- 证据：此前逐行核对的记录见历史报告；
- 转为 stable 的条件：完成事件载荷一致性校验，并在阶段任务证据报告中归档视觉与交互测试。

## 对照表

| 功能点 / 结构 | ddmc-ds 重构实现（`SearchBar.tsx`） | 差异与重构理由 |
|-------------|-----------------------------------|---------------|
| 容器布局 | flex, `gap: vars.space['9']`, `paddingLeft: vars.space['9']`, `paddingRight: vars.space['9']` | 消除硬编码，改用 tokens |
| AI 入口 | 原生 button + `assets/layers.ts` 百分比 inset（P3-R20） | 图层位置不再登记成设计变量 |
| 扫码图标 | `<Icon name="Scanner" size={16}>` | 1:1 视觉保持，包装为原生语义 button |
| 分隔线 | `vars.searchBar.dividerBg` (#CCCCCC) | 消除硬编码，精准还原 #CCCCCC |
| 推荐热词 | `type-standard-14` 排版类与 `vars.color.text.secondary` | 使用统一排版与文本颜色 token |
| 搜索按钮 | 原生 button，`vars.searchBar.btnWidth` 等组件 token | 规范化样式并消除硬编码 |
| 回调签名 | `onSearch?: (payload: { keyword: string }) => void` | 遵循单一对象回调参数契约 |
