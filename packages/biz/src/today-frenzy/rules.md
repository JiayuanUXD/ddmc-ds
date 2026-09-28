# TodayFrenzy 今日疯抢组件

> 对应 ddds 源实现：`~/App/ddds/src/components/今日疯抢/`（Figma node: `今日疯抢`）

## 对照表

| 功能点 / 结构 | ddds 原实现（`今日疯抢.tsx`） | ddmc-ds 重构实现（`TodayFrenzy.tsx`） | 差异与重构理由 |
|-------------|----------------------------|-------------------------------------|---------------|
| 模块背景 | 渐隐层 + 纯白底叠加，行内硬编码渐变值 | `vars.todayFrenzy.moduleBgFade` + `vars.todayFrenzy.moduleBgBase` | 消除硬编码，改用 tokens |
| 倒计时样式 | `CountDigit`: `width: 17, height: 15, background: linear-gradient(...)` | `vars.todayFrenzy.countdownDigit*` 组件 tokens 与 `DdmcSans` 价格字体 | 消除硬编码并精准对齐设计规范 |
| 标题区 | `<模块标题 变体="今日疯抢" />` + 场次 + 倒计时 + 右侧副标题 | 复用 `@ddmc-ds/biz` 的 `ModuleTitle`，右侧副标题使用语义化原生 button | 统一原子组件依赖，增强 a11y |
| 翻牌卡 | 手写 div + button，硬编码尺寸 | 原生 button，使用 `vars.todayFrenzy.flip*` tokens | 规范化样式并消除硬编码 |
| 商品项 | `商品Item`: `width: 80, imgSize: 52/64` | `ProductItem`: `data-part="疯抢商品"`，原生 button 包装支持键盘激活 | 满足 a11y 与可观测性标准 |
| 价格标签 | 引用 `疯抢价标签` / `价格文字标签` | 复用 `@ddmc-ds/ui` 的 `FrenzyPriceTag` / `PriceTextTag` | 遵循 tokens <- ui <- biz 单向依赖图 |
| 回调签名 | `onMoreClick?: () => void`, `onClick?: () => void` | 单一对象规范入参：`onMoreClick?: (payload: Record<string, never>) => void` 等 | 遵循单一对象参数契约 |
