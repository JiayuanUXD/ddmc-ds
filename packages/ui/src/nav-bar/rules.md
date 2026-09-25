# 标题栏（NavBar）使用规则

## 什么时候用

二级及以下页面的顶部导航栏（商品详情、订单详情、设置页等）。

## 什么时候不用

- 一级页面（有底部导航的页面）→ 通常不需要标题栏，或使用页面自定义的特殊头部
- 弹窗内部标题 → 用弹窗的 `title` prop（尚未迁移）
- 首页顶部地址栏 → 用 `定位`（尚未迁移）

## 变体选择

**`leftAction`（左侧操作，互斥）：**

| 场景 | leftAction |
|------|--------|
| 普通返回上一页 | `back`（默认） |
| 全屏弹层/模态页关闭 | `close` |
| 首页等无需返回的页面 | `none` |

**`appearance`（外观）：**

| 场景 | appearance |
|------|------|
| 常规二级页面，白底深色图标 | `standard`（默认） |
| 叠在商品主图等大图上，透明背景+反白图标 | `immersive` |

**右侧（`rightText` 与图标入口互斥）：**

| 右侧内容 | 使用场景 |
|---------|---------|
| `rightText` | 编辑、筛选、重置等文字操作 |
| `showCart` | 商品详情页、搜索页 |
| `showShare` | 商品详情页 |

> `showCart`/`showShare` 可以同时存在（商详页常见）；真正互斥的是「`rightText`」与「整组图标入口」二选一。

## 决策：本阶段的取舍

- **不迁移「用户信息」左侧操作**：这个变体用于个人主页/用户中心头部，不属于阶段 1 商详纵向切片的范围，且它依赖的头像占位色是一个额外的 Figma 专属值。等后续有页面需要时再评估补充。
- **不迁移「图片」标题样式**（用图片替代文字标题，如品牌 Logo 头）：同样不是本阶段商详页需要的场景。
- **不迁移「小程序」入口按钮**：87×32 的整张图片资源，属于特定业务场景，不在商详纵向切片范围内。
- **沉浸式的滚动渐变行为放到阶段 4**：`appearance="immersive"` 目前只做静态的透明背景+反白图标；标题栏叠在主图上、随滚动渐变过渡到 `standard` 外观的交互行为按阶段方案 §4.1 放到阶段 4 实现。
- **不再用自定义像素定位还原图标**：ddds 参考实现里每个图标是手工定位在 24×24 容器内的局部 SVG 切片；新实现统一改用 `<Icon>`（`Left 2`=返回、`Close`=关闭、`Share`=分享、`Cart`=购物车），图标自身已经是居中、自适应尺寸的 24×24 元素，不需要再手工定位。
- **左侧/分享/购物车三个图标入口用 `<Pressable>` 包裹**（而不是手写 `<span onClick>`），并各自带 `aria-label`（"返回"/"关闭"/"分享"/"购物车"）：图标本身没有可读文字，`Pressable` 是原生 `<button>`，键盘 Tab 能聚焦、Enter/Space 能触发，`aria-label` 供屏幕阅读器朗读。右侧文案（`rightText`）本身是文字，`Pressable` 不需要再传 `aria-label`。

## 关键 Props 与约定

- `title`：居中、单行，超长省略号截断；左右操作区固定宽度（组件值 `nav-bar.side-width`，125px）
- 高度：由内边距（9px）与图标尺寸（24px）撑开，组件本身不设置固定高度
- `onBack`：返回 / 关闭回调由调用方传（如路由返回），组件不内置路由
- 背景：`standard` 白底深色图标；`immersive` 透明背景+反白图标

## 示例

```tsx
import { NavBar } from '@ddmc-ds/ui'

// 商品详情页
<NavBar
  title="商品详情"
  showCart
  cartBadge={cartCount}
  onCartPress={() => navigate('/cart')}
  showShare
  onSharePress={handleShare}
/>

// 叠在主图上的沉浸式标题栏
<NavBar appearance="immersive" showCart cartBadge={cartCount} showShare />

// 筛选面板
<NavBar leftAction="close" title="筛选" rightText="重置" onRightTextPress={handleReset} />
```

## 常见误用

- 一级页面（有底部导航）也加标题栏，造成双重导航
- 弹窗内部放标题栏（弹窗有自己的 `title` prop）
- 右侧同时传 `rightText` 和图标入口（两者不可共存）

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 首页顶部地址栏 | `定位`（尚未迁移） |
| 弹窗标题 | `弹窗` 的 `title` prop（尚未迁移） |
