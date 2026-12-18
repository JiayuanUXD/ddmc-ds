# 搜索页骨架

## 什么时候用

搜索页（发现、联想、结果）的页面骨架：紧凑状态栏、随滚动分段收起的固定头部、独立滚动的内容区、底部 HomeIndicator。非搜索的页面不用这个。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 用在非搜索页 → 只给搜索页（发现、联想、结果）用；有 `header`、`content`、`footer` 三个插槽，搜索头部楼层放 `header`
- `statusBarDensity` 默认 `compact`（44px 紧凑状态栏）；iPhone 样机用 `default`（59px）
- 头部不是固定不动的：向下滚动时按「快筛与活动按钮 → 搜索 → 筛选」分段收起，任意向上浏览整组恢复，页面里不用自己做
- `HomeIndicator` 绝对叠在内容上、背景透明，内容可以从它下方经过；浮层打开时骨架会锁定内容滚动

## 组件状态：draft

为搜索2026页组合库已有StatusBar、HomeIndicator、NightDim。待外观审核和Apple芯片Mac正式截图基准；不自行转stable。

## 来源与结构

Figma SqyZjJ4dOJ6cPnzsD5iDFP 11840:216935 / 11840:217943，已读取上下文。44px紧凑状态栏、固定header、独立滚动content、底部HomeIndicator；浮层打开时使用useDeviceScrollLocked锁定滚动。

## 主题

语义变量控制颜色，不按主题分支；NightDim复用设备容器单层夜间蒙层。

搜索页HomeIndicator绝对叠在内容上、背景透明，内容可从其下方经过。搜结顶部根据实测区域高度逐段收起：快筛与活动按钮→搜索→筛选；任意向上浏览立即整组恢复。头部为滚动容器内的零高度sticky层，内容使用不变的展开高度占位，避免收起过程改变视口高度导致滚动跳动。发现/联想不执行收起。

收起、展开的高度和内容位移复用motion.duration.normal（200ms）与motion.easing.standard。向上浏览时所有区域同时开始展开，过渡中始终裁切内容，避免一帧露出整块。系统设置减少动态效果时取消过渡。
