# 一级页骨架模板（PrimaryTemplate）设计规范

## 设计目标
为移动端 App 一级常驻 Tab 页面（首页、分类、购物车、我的）提供标准化容器骨架，统一参考机型视口 layout.screen（390×844，设计负责人 2026-09-30 决定 D-7）、顶部状态栏排版、内容区独立滚动锁、底部常驻 TabBar 与 iOS HomeIndicator。

## 关键参数
- `activeTab`: 当前选中的 Tab 项（`'home' | 'category' | 'eat' | 'rank' | 'cart' | 'mine'`），默认为 `'home'`。
- `header`: 顶部状态栏形态，支持 `'standard'`（标准占位白底）、`'immersive'`（绝对悬浮）与 `'none'`（无模板状态栏，适合有专用浸润背景的首页头部）。
- `statusBarTheme`: 状态栏颜色模式，`'light'`（白字反白）与 `'dark'`（黑字深色），默认为 `'dark'`。
- `cartBadge`: 购物车图标右上角角标数值或文案。
- `showTabBar`: 是否渲染底部 TabBar（默认 `true`）。

## 事件
- `tabChange`: 底部 Tab 切换事件，载荷为 `{ key: string }`。

## 视觉与实现对照
- 底部 TabBar 图标采用 `TabBar` 内置的 `iconAsset`（`home`, `category`, `cart`, `mine`），1:1 还原 `~/App/ddds` 的原始多层切图与选中渐变底色效果。
- 零硬编码样式，所有尺寸与间距均来自 `@ddmc-ds/tokens`（`vars.layout.screen`、`vars.component['tab-bar']`）。
