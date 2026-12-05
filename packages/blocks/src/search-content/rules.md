# 搜索内容区

## 组件状态：draft

搜索页面组装草稿，复用已确认的业务组件。可先提交草稿供审阅；合并前完成页面外观审核、Apple芯片Mac正式截图基准与完整门禁，不自行转stable。

## 什么时候用

搜索页的内容区：按 `view` 切换搜索发现、搜索联想、搜索结果三种状态，含搜索历史、商品混排和无结果/纠错。放在 `search` 骨架的 `content` 插槽，与 `SearchHeader`（`header` 插槽）配套使用。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 放进 `header` 插槽 → 它只占 `content` 插槽，搜索头部是 SearchHeader（`header` 插槽）；两个楼层各有一份 `view`、`keyword`、`layout`、`sort`、`selectedFilters`、`promotionOnly`，要绑到同一批页面变量，否则头部和内容对不上
- 以为要自己过滤、排序商品 → 楼层会按 `keyword`（标题包含）、`selectedFilters`（按品牌）、`promotionOnly` 过滤，`sort.key` 为 `sales` 时按 `sales` 降序
- `refreshDiscovery` 只发事件、没有载荷 → 「换一换」要页面改 `discoveryOffset`，楼层按它轮转 `discovery` 词；`historyExpanded` 同理，展开状态由页面改，楼层只发 `historyExpansionChange`（`{ expanded }`）
- `boards[].items` 超过 6 条 → 每个榜单只显示前 6 条

## 来源与规则

Figma SqyZjJ4dOJ6cPnzsD5iDFP 11840:216968 / 11840:220094 / 11840:219672，本次已读取上下文。搜索页入口、联想、商品结果和混排按现有组件组合；业务色沿用用户本会话确认结论。

## 交互

楼层仅声明事件，通过ctx.handler接线。输入、搜索、排序、快筛、切换单双列、历史与商品详情都有页面配置动作；不使用toast假装成功。示例为本地数据，不请求后端或AI服务。主题只使用变量。

搜索发现词按实际换行最多展示三行；换词、字体就绪与容器宽度变化后重新计算，超出的词隐藏且不能获得焦点。叮咚热搜不显示“更多”；其他榜单由showMore控制。新品榜单背景按11840:217050/217051拆分为原稿底色、内阴影与遮罩装饰，圆角复用radius.card（12px），不拉伸带圆角的整组切图。

搜索历史默认两行，末尾预留28px、6px圆角的灰底展开按钮（11840:217002），箭头使用库Down 2/Up 2的16px规格。点击后最多三行，并可再次收起；不足两行不显示展开按钮。展开状态由historyExpanded及historyExpansionChange接页面配置，清空历史或返回发现页时复位。

新品榜单背景三项：ranking-background为整卡桃色渐变，ranking-inset-shadow为四边内柔光，ranking-ribbon-background为左上斜向装饰。2026-11-23用户确认当前夜间显示无颜色错误，按业务配色规则保持现有显示；仍由ImageDim应用原有背景压暗。这三项仅作组件业务值，不纳入全局色板，不再列为配色待确认。

查询联想保留42px连续行高；44px热区上下各1px与相邻查询冲突，按CONVENTIONS §8.3在触控守卫登记酸奶查询样例。短推荐标签最小宽度44px，复用既有尺寸，避免字宽差导致43px目标。
