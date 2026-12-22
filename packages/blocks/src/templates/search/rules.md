# 搜索页骨架

## 活动头部

appearance与SearchHeader共享plain／dome／campaign-light／campaign-dark；二者绑定同一页面变量，headerImage也共用同一值。状态栏区域绘制同源背景，复用库StatusBar并按头图选择图标明暗。穹顶在图片快筛前增加一段展示区拖动渐隐和松手吸附，拖动穹顶时搜索行固定。参见SearchHeader规则及Figma 10149:101212。

## 什么时候用

搜索页（发现、联想、结果）的页面骨架：紧凑状态栏、随滚动分段收起的固定头部、独立滚动的内容区、底部 HomeIndicator。非搜索的页面不用这个。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 用在非搜索页 → 只给搜索页（发现、联想、结果）用；有 `header`、`content`、`footer` 三个插槽，搜索头部楼层放 `header`
- `statusBarDensity` 默认 `compact`（44px 紧凑状态栏）；iPhone 样机用 `default`（59px）
- 带快筛时按「穹顶（如有）→ 图片快筛与活动入口 → 搜索和排序」分段收起，文字标签吸顶，页面不用自行处理
- `HomeIndicator` 绝对叠在内容上、背景透明，内容可以从它下方经过；浮层打开时骨架会锁定内容滚动

## 组件状态：draft

为搜索2026页组合库已有StatusBar、HomeIndicator、NightDim。待外观审核和Apple芯片Mac正式截图基准；不自行转stable。

## 来源与结构

Figma SqyZjJ4dOJ6cPnzsD5iDFP 11840:216935 / 11840:217943，已读取上下文。44px紧凑状态栏、固定header、独立滚动content、底部HomeIndicator；浮层打开时使用useDeviceScrollLocked锁定滚动。

## 主题

语义变量控制颜色，不按主题分支；NightDim复用设备容器单层夜间蒙层。

状态栏与SearchHeader共享上滑后的表面进度。氛围头图退出后使用普通搜结页的bg-card和当前主题文字色，穹顶沿用本段收起进度。深处反向浏览保持普通表面，回到顶部才重新展示活动头图。详见SearchHeader的「上滑后的顶部表面」。

搜索页HomeIndicator绝对叠在内容上、背景透明，内容可从其下方经过。头部为滚动容器内的零高度sticky层，内容使用不变的展开高度占位，避免收起过程改变视口高度导致滚动跳动。发现和联想不执行收起。

按 Figma SqyZjJ4dOJ6cPnzsD5iDFP 10149:92705 和 10149:92718，快筛收起后保留文字标签。按实测展开高度与简略高度之差计算快筛行程，搜索和排序作为一组移出。反向滚动仅带回该组，商品回到首行后依次展开图片和穹顶。拖动时直接跟手，松手按各段50%吸附。列表深处吸附不改变商品位置。无快筛的普通结果页仍按原顺序收起，反向整组恢复。系统设置减少动态效果时取消过渡。
