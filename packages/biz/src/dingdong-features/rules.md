# DingdongFeatures 叮咚特色组件

> 对应 ddds 源实现：`~/App/ddds/src/components/叮咚特色/`（Figma node: `22716:25478` / `22716:25520`）

## 对照表

| 功能点 / 结构 | ddds 原实现（`叮咚特色.tsx`） | ddmc-ds 重构实现（`DingdongFeatures.tsx`） | 差异与重构理由 |
|-------------|-----------------------------|------------------------------------------|---------------|
| 标题栏与 Logo | `logoText` 图标 + 紧跟活动入口按钮 | 尺寸提取为 `vars.dingdongFeatures.logo*` 组件 tokens | 消除硬编码 |
| 活动入口按钮 | 渐变与阴影行内硬编码 | `vars.dingdongFeatures.activityButton*` 组件 tokens，规范化无障碍原生 button | 消除硬编码，提升 a11y 标准 |
| 磁贴排版 | 衬线宋体文字（12px bold） | `vars.dingdongFeatures.tileLabelText` 专用字族与字重规范 | 精准对齐品牌装饰性字体 |
| 磁贴样式 | `width: 74, height: 85`, 浅灰渐变底 | `vars.dingdongFeatures.tileWidth` 与 `cardGradient` tokens | 规范化样式并消除硬编码 |
| 回调签名 | `onActivityClick?: () => void`, `onTileClick?: (label: string) => void` | 单一对象规范入参：`onTilePress?: (payload: { label: string }) => void` | 遵循单一对象参数契约与 `on*Press` 命名规范 |
