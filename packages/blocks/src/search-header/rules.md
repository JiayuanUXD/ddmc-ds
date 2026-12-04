# 搜索页头

## 组件状态：draft

搜索页面组装草稿，复用已确认的业务组件。可先提交草稿供审阅；合并前完成页面外观审核、Apple芯片Mac正式截图基准与完整门禁，不自行转stable。

## 什么时候用

搜索页的页头：类别页签、输入框、排序和图片快筛。放在 `search` 骨架的 `header` 插槽，与 `SearchContent`（`content` 插槽）配套使用；回调由页面配置接真实动作。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 按「什么时候用」放在 `search` 骨架的 `header` 插槽，内容区是 SearchContent；两个楼层的 `view`、`keyword`、`layout`、`sort`、`selectedFilters`、`promotionOnly` 要绑到同一批页面变量
- 以为点快筛、排序后选中态会自己切 → 只发 `filterChange`、`sortChange`、`layoutChange`、`promotionChange`，选中态由页面改对应的 prop
- `cartCount` 默认 0；输入变化发 `keywordChange`，提交搜索发 `search`

## 来源与规则

Figma SqyZjJ4dOJ6cPnzsD5iDFP 11840:216970 / 11840:220098，本次已读取上下文。搜索页入口、联想、商品结果和混排按现有组件组合；业务色沿用用户本会话确认结论。

## 交互

楼层仅声明事件，通过ctx.handler接线。输入、搜索、排序、快筛、切换单双列、历史与商品详情都有页面配置动作；不使用toast假装成功。搜索页不绑定cartPress，顶部购物车保持原样，按库OptionalPressable规则渲染不可点击、不能Tab聚焦的元素。示例为本地数据，不请求后端或AI服务。主题只使用变量。

## 原稿复核

Figma SqyZjJ4dOJ6cPnzsD5iDFP 11840:216970（发现）和11840:216935（联想）：顶部为Left 2与Cart2，24px，购物车无数字角标。结果栏11840:220097使用SearchField，不复刻通用NavBar。筛选栏使用搜索类SegmentedFilter（36px），排序箭头保持库已确认12px原生规格，不缩放重绘。

2026-11-17用户确认滚动规则：向下浏览先逐渐收起快筛与筛选商品按钮，再收起搜索栏，最后收起筛选栏；向上浏览时四部分一起出现。原组件由SearchHeaderRegion按实测高度裁切，不改组件本身尺寸、字号或业务内容。

## 紧凑触控边界

按原稿保留38px导航/搜索行和36px排序行。返回图标横向与页签相邻；页签、购物车、布局切换、清除胶囊与上下行相邻，44px热区的边角会被相邻目标或动画裁切区域约束，按CONVENTIONS §8.3/§8.4在触控守卫逐项登记，不扩张视觉布局。发现页关键词按内容宽显示（约29px）以紧邻0添加标签，纵向输入扩到44px，横向按Inline例外处理。
