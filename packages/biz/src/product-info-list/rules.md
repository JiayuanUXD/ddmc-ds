# ProductInfoList 商品信息列表组件

> 对应 ddds 源实现：`~/App/ddds/src/components/商品信息列表/`（Figma node: `25708:143257`）

## 对照表

| 功能点 / 结构 | ddds 原实现（`商品信息列表.tsx`） | ddmc-ds 重构实现（`ProductInfoList.tsx`） | 差异与重构理由 |
|-------------|---------------------------------|-----------------------------------------|---------------|
| 容器结构 | 白底、顶部圆角 12、pt/px 18 | `vars.color.bg.card`, `vars.radius['12']`, `vars.space['18']` | 消除硬编码，改用 tokens |
| 标题区域 | `border-dashed border-dark-black10 pb-[11px]` + 16px medium 标题 | `vars.size['1'] dashed vars.color.border.subtle`, `type-header-16` | 规范化虚线边框与排版样式 |
| 左列参数名 | `w-[90px] shrink-0 text-[14px] leading-[18px]` | `vars.productInfoList.labelWidth`, `type-standard-14` | 宽度由 token 控制 |
| 虚线行分割 | 末行无底虚线，其他行内虚线 | 索引判断 `i < rows.length - 1`，精准控制 | 1:1 结构复刻 |
| 备注与说明 | 备注自动加全角括号，说明单独成行 | 纯语义化渲染，继承排版与颜色规范 | 统一文本排版体系 |
