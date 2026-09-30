# 分类页头部（CategoryHeader）设计规范

## 设计目标
承接分类页顶部的全功能导航：状态栏区域渐变浸润、全局商品搜索入口、一级高频分类横向滑动胶囊与“全部”分类展开入口。

## 关键参数
- `searchPlaceholder`: 搜索框占位引导词，默认“请输入商品名称”。
- `categories`: 一级分类列表，包含 `id`、`label` 与可选切图。
- `selectedId`: 当前选中的一级分类 ID。

## 交互事件
- `categorySelect`: 点击分类胶囊切换当前一级分类，载荷 `{ id, label }`。
- `searchPress`: 点击搜索框跳转至搜索页。
- `allPress`: 点击“全部”按钮展开全部分类抽屉/弹窗。

## 视觉与实现对照
- 顶层使用 `vars.homeHeader.bgGradient` 作为统一的叮咚品牌绿色渐变浸润背景。
- 搜索条圆角使用 `vars.radius.full`，与首页搜索栏保持设计语言一致。
- 零硬编码像素与字号，全部消费 `@ddmc-ds/tokens`。

## 触控热区

搜索条视觉高 32px，和下面的分类行紧挨着，纵向扩展的下沿会被分类行抢走（CONVENTIONS §8.3），所以搜索条不挂 `hit-area-*`。横向已经超过 44px。「全部」用 `hit-area-min-s`，只往左扩。
