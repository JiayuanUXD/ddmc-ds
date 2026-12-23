# SupermarketHeader 超市页头

## 组件状态：draft

- 为什么是草稿：叮咚超市页首版，吸顶与两级分类的交互还没经过设计验收
- 转为 stable 的条件：设计负责人确认吸顶高度、分类顺序与选中样式，并在真机上走查过滚动吸顶；由设计负责人批准。

## 什么时候用

叮咚超市页 `content` 插槽的**第一个**楼层。骨架用 `header: 'none'`，状态栏由本楼层画。

## 行为

- 默认高度为 0、浮在下一个楼层（头图）上面，只有状态栏和标题行可见。
- 一离开顶部，状态栏和标题行变白底，避免和下面的内容叠在一起。
- 页面上滑到商品流（`SupermarketFeed`）顶到页头位置时，再带出一级分类页签、二级分类胶囊。
- 吸顶状态下切换分类，新列表从头开始显示。
- `pinned: true` 直接按吸顶后的样子占位渲染，给页面状态「分类吸顶」演示用。
- 二级分类不支持左右滑动商品区来切换（设计稿标注），只能点。
- 单独预览（没有页面滚动区）时保持展开态。

## 视觉与实现对照

| 属性 / 区域 | 设计变量 / 组件 | 取值 / 还原说明 |
|---|---|---|
| 状态栏 | `<StatusBar density="compact" />` | 高 44 |
| 标题行 | `size.42`、左内边距 `space.18` | `type-header-20`；副标题 `supermarket-header.subtitle-text`（15/21） |
| 一级页签 | `supermarket-header.tab-width`（70） | `type-header-14`；指示条 `tab-indicator-width`×`size.3`，颜色 `tab-indicator` |
| 二级胶囊 | `rounded-3`、`type-standard-11` | 内边距 4×9、间距 6；选中 `chip-active-bg` / `chip-active-text`，未选中页面底色 |

设计稿标题字体是 Douyin Sans，仓库里没有这款字体，用系统字体的 `type-header-20`。

## 事件交互

- `categoryChange`：点一级分类，携带 `{ id }`
- `subCategoryChange`：点二级分类，携带 `{ name }`

没绑定时页签和胶囊渲染成不可交互。

## 触控热区

一级页签按钮 70×44（多出的 8 叠进标题行空白）。二级胶囊按钮宽不小于 44、高 44。

## 出处

Figma AJikPirZmrpaP59L6Gqhnn 27004:54446（吸顶态）、27004:54803（一级页签）、27004:54839（二级分类）、27004:55159（标题）。
