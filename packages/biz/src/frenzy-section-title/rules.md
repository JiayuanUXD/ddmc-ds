# 疯抢区块标题

## 组件状态：draft

来自 Figma qnVwwUMzep6qH9JTRcfC4m 4110:31335（2026-11-12 补充稿）。公共组件由刘家园审核。浅色布局和交互已实现，夜间营销资产及颜色未获设计确认；经负责人验收、门禁通过后才能转稳定。

## 边界与复用

省心价字形标题、营销标签和查看全部入口，可在楼层中复用。复用 Icon、OptionalPressable、共享浮层焦点与设备容器行为；不复制全局基础规范。仅新增组件级 provisional 变量，不改全局原始值或语义值。动态数据由调用方提供。回调缺席的业务入口保持不可交互。

## 2026-11-26 标题修正

按 Figma qnVwwUMzep6qH9JTRcfC4m 4369:31775 核对，标题换为4369:31792原始切图；营销标签使用11/14 Medium、左右4px、圆角4px；左右内容间隔复用space.2。

## 修改画板对齐

按 Figma qnVwwUMzep6qH9JTRcfC4m 4374:42693 换用原始矢量字形，移除预览下方的演示计数。

## 间接使用的设计变量

| 变量 | 取值 | 用途 |
|---|---|---|
| `frenzy-section.banner-height` | `40px` | 共享楼层横幅高度 |
| `frenzy-section.banner-width` | `253px` | 共享楼层横幅宽度 |
| `frenzy-section.header-height` | `46px` | 共享秒杀标题区高度 |
| `frenzy-section.warm-wash` | `#FFF8EF 5.0576% → rgba(255,255,255,0) 68.323%` | 共享省心价暖色渐变 |
| `frenzy-section.wash` | `#FFEFEC 0% → #FFFFFF 100%` | 共享省心价基础渐变 |

## 已登记、尚未使用的设计变量

| 变量 | 取值 | 用途 |
|---|---|---|
| `frenzy-section.tab-width` | `375px` | 原稿覆盖记录，当前宽度随设备容器 |

## 查看全部点击区域

标题行使用32px高度，查看全部使用 hit-area-min-y 纵向扩大到44px，并显式左对齐。省心价楼层原有顶部6px和商品前6px留白刚好容纳完整点击区，点击区不会压住下方商品；标题和商品之间的整体留白较原18px标题行增加14px。
