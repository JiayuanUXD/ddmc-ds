# TodayFrenzy 今日疯抢组件

> 设计来源：设计稿组件「今日疯抢」（没有可对上的 Figma 节点 id）

## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 契约与实现载荷一致性：Track 3 正在规范 `onProductPress` 事件载荷声明；
- 视觉偏差校正：删除线为 `<s>` 语义标签，颜色恢复设计取值 #C0C0C0（变量 `today-frenzy.original-price-text`；接手 T8 更正——此前写的 #808080 不是划线价的颜色，是别的文字的颜色），测试 `packages/biz/test/browser/today-frenzy.test.tsx:97`；内联 SVG 箭头已替换为 `<Icon name="Right 2" size={12} />`；
- 证据：此前逐行核对的记录见历史报告；
- 转为 stable 的条件：完成事件载荷一致性校验，归档完整变体与状态截图基准。

## 对照表

| 功能点 / 结构 | ddmc-ds 重构实现（`TodayFrenzy.tsx`） | 差异与重构理由 |
|-------------|-------------------------------------|---------------|
| 模块背景 | `vars.todayFrenzy.moduleBgFade` + `vars.todayFrenzy.moduleBgBase` | 消除硬编码，改用 tokens |
| 标题区与副标题 | 复用 `@ddmc-ds/biz` 的 `ModuleTitle`，右侧副标题使用语义化原生 button | 统一原子组件依赖，增强 a11y |
| 箭头图标 | `<Icon name="Right 2" size={12} />` | 规范化图标调用，消除内联 SVG（C2） |
| 原价删除线 | `<s>` 标签 + `line-through` + `vars.todayFrenzy.originalPriceText` (#C0C0C0) | 语义化删除线标签；色值恢复设计取值 #C0C0C0（接手 T8，复验收重要-1：此前误用 `text.tertiary` #808080） |
| 倒计时样式 | `vars.todayFrenzy.countdownDigit*` 组件 tokens 与 `DdmcSans` 价格字体 | 消除硬编码并精准对齐设计规范 |
| 翻牌卡 | 原生 button，使用 `vars.todayFrenzy.flip*` tokens | 规范化样式并消除硬编码 |
| 商品项 | `ProductItem`: `data-part="疯抢商品"`，原生 button 包装支持键盘激活 | 满足 a11y 与可观测性标准 |
| 价格标签 | 复用 `@ddmc-ds/ui` 的 `FrenzyPriceTag` / `PriceTextTag` | 遵循 tokens <- ui <- biz 单向依赖图 |
| 回调签名 | 单一对象规范入参：`onMoreClick?: (payload: Record<string, never>) => void` 等 | 遵循单一对象参数契约 |
