# 搜索输入栏

## 头图叠加外观

appearance=overlay使用固定白色输入表面、浅灰词条，不画品牌描边，外部图标深色；overlay-inverse仅反白外部图标。输入内文字和搜索图标保留原样。头图模式右侧图标间隔按 Figma SqyZjJ4dOJ6cPnzsD5iDFP 11787:178650 复用space.9，default仍使用space.15。appearance表达背景适配，不判断主题。

## 组件状态：draft

保持草稿，等待设计负责人视觉与专属配色确认；正式浅深色截图基准在Apple芯片Mac生成并复核后方可提交合并。

## 来源与复用

Figma SqyZjJ4dOJ6cPnzsD5iDFP 12692:5333。标准版以layout.screen.width（390px）为排版画布，宽度由宿主提供；保留44/38px行高及原稿主题组合，不再以375px旧稿宽作为标准版。复用Input、Button、Tag、Badge、Icon，theme由宿主data-theme控制；默认首页SearchBar的代码与视觉保留原状。

## 数据与交互

回调可选、载荷为单个对象。无回调动作不生成可用按钮。图片、关键词与价格由props提供，独立点击目标不嵌套；背景、字体、圆角与间距引用已有语义值或已登记组件值。主题由data-theme与变量驱动，不由组件判断。

## 本轮已确认

2026-11-17用户确认05/06/07保留原稿；夜间输入底#2D2D2D映射color.neutral.800，结果词底#515151映射color.neutral.675，均为额外夜间对应色。

2026-11-17再次对照 Figma SqyZjJ4dOJ6cPnzsD5iDFP 11840:220097：返回为Left 2，购物车为Cart2，均直接复用库Icon的24px规格；不套用通用NavBar的Cart。右侧图标组gap15，数字角标复用Badge large（16px高），定位bottom12/left14。布局切换使用Category2/Category，搜索与关闭使用Search/Close。

## 本轮提交范围（2026-11-20）

商品搜索支持 idle、editing、results，菜谱搜索不在本组件范围。

输入清除按钮使用库 Icon 的 circle-Close-filled / 16 面性版本；结果词条内的 Close / 12 仍为普通叉号。Input 默认清除图标不变，由 SearchField 显式选择面性版本。点击清除后保留输入焦点并触发 onChange({value:''})。

穹顶与氛围头部收起时传surfaceProgress（0至1），品牌描边随进度渐显，输入底色过渡到普通SearchField的input-bg。进度到1时结果词胶囊也使用普通SearchField的term-bg，外部图标使用当前主题主文字色。全部复用现有变量，浅深主题均与普通搜结页一致。
