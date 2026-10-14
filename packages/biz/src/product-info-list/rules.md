# ProductInfoList 商品信息列表组件

> 设计来源：Figma AJikPirZmrpaP59L6Gqhnn 25708:143257

## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 细线颜色校正：已校正虚线边框颜色为 `vars.color.border.divider`（#E6E6E6，即色板 dark.black10；原来用 `color.border.default`，浅色同值。分割线夜间 #515151，设计负责人 2026-10-14）；
- 证据：此前逐行核对的记录见历史报告；
- 转为 stable 的条件：补齐单元与交互测试，归档完整变体与状态截图基准。

## 对照表

| 功能点 / 结构 | ddmc-ds 重构实现（`ProductInfoList.tsx`） | 差异与重构理由 |
|-------------|-----------------------------------------|---------------|
| 容器结构 | `vars.color.bg.card`, `vars.radius['12']`, `vars.space['18']` | 消除硬编码，改用 tokens |
| 标题区域 | `vars.size['1'] dashed vars.color.border.divider` (#E6E6E6), `type-header-16` | 规范化虚线边框（#E6E6E6）与排版样式（C2 修复） |
| 左列参数名 | `vars.productInfoList.labelWidth`, `type-standard-14` | 宽度由 token 控制 |
| 虚线行分割 | 索引判断 `i < rows.length - 1`，`border.divider` 虚线 | 精准还原虚线分割与色值 |
| 备注与说明 | 纯语义化渲染，继承排版与颜色规范 | 统一文本排版体系 |
