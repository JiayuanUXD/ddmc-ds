# ProductInfoList 商品信息列表组件

> 对应 ddds 源实现：`~/App/ddds/src/components/商品信息列表/商品信息列表.tsx`（Figma node: `25708:143257`）

## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 细线颜色校正：已校正虚线边框颜色为 `vars.color.border.default`（#E6E6E6，对齐 `商品信息列表.tsx:12,18` 的 `dark-black10`）；
- 证据与行号：已在对照表中补齐精准 ddds 行号引用（`商品信息列表.tsx:11-34`）；
- 转为 stable 的条件：补齐单元与交互测试，归档完整变体与状态截图基准。

## 对照表

| 功能点 / 结构 | ddds 原实现（`商品信息列表.tsx`） | ddmc-ds 重构实现（`ProductInfoList.tsx`） | 差异与重构理由 |
|-------------|---------------------------------|-----------------------------------------|---------------|
| 容器结构 | 白底、顶部圆角 12、pt/px 18 (商品信息列表.tsx:11) | `vars.color.bg.card`, `vars.radius['12']`, `vars.space['18']` | 消除硬编码，改用 tokens |
| 标题区域 | `border-dashed border-dark-black10 pb-[11px]` + 16px medium 标题 (商品信息列表.tsx:12-13) | `vars.size['1'] dashed vars.color.border.default` (#E6E6E6), `type-header-16` | 规范化虚线边框（#E6E6E6）与排版样式（C2 修复） |
| 左列参数名 | `w-[90px] shrink-0 text-[14px] leading-[18px]` (商品信息列表.tsx:20) | `vars.productInfoList.labelWidth`, `type-standard-14` | 宽度由 token 控制 |
| 虚线行分割 | 末行无底虚线，其他行内虚线 (商品信息列表.tsx:18) | 索引判断 `i < rows.length - 1`，`border.default` 虚线 | 精准还原虚线分割与色值 |
| 备注与说明 | 备注自动加全角括号，说明单独成行 (商品信息列表.tsx:26, 31) | 纯语义化渲染，继承排版与颜色规范 | 统一文本排版体系 |
