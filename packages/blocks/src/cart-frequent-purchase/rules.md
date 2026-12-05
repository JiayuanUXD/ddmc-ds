# 购物车我常买

## 组件状态：draft

按 Figma fucM4mOhsEJgHxHLEqcnhd 8497:100337、8497:100336 补齐两种展示，待设计验收及真实算法数据接入后由设计负责人判断能否转稳定。

样式1（list）：42px筛选栏、单列常买商品、猜你喜欢；样式2（grouped）：现在就想买三列六卡、其他常买单列默认两卡、展开更多、猜你喜欢。导航与状态栏由页面现有CartHeader和PrimaryTemplate提供，不在楼层重复绘制，不展示购物车结算栏。触发条件由算法提供；当前用户明确要求仅在购物车页面外部状态选择处手动切换。

复用ProductCard的single-col/three-col、CartRecommendations、OptionalPressable和Icon。标签、价格、加购均使用既有组件实现，不另写一套。商品图由页面提供，沿用核对过的同款元气森林原图。筛选、排序方向、展开状态受控；未传事件时入口不生成假按钮；购买次数排序只重排传入列表，折扣排序依据discountRate，有货依据outOfStock。加购、查看详情保留事件，未接业务时不假装成功。

设计差异：源稿排序符号为细小4×6形状，复用基础Icon的12px Up 2/Down 2以维持图标体系；已复用的通用商卡保留既有尺寸与标签实现，不影响原购物车商卡。样式2源稿下方含一张旧页面截图和历史推荐卡，当前沿用设计系统CartRecommendations双列商品，不将历史截图当成可交互组件。

在interactiveCart会话内，加购直接累加共享购物车并更新商品卡上的数量角标；返回购物车后已有同价商品数量更新，或在新增商品区显示新行。没有启用会话的单组件示例仍保持通过add事件发出业务意图。

## 什么时候用

购物车页底部的「我常买」区，有 `list`（筛选列表）和 `grouped`（分组推荐）两种展示，由外部状态或算法选择。购物车页把它放在 `content` 的最后，在全部商品分组之后。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 以为筛选、排序是页面的事 → 楼层按传入的 `filter`、`ascending` 自己排：`purchase-count` 按 `purchaseCount` 降序（`ascending` 反转），`discount` 按 `discountRate` 升序，`in-stock` 过滤掉 `outOfStock`；缺少这些字段时按 0 或 1 处理
- 点筛选、展开后以为楼层会自己切 → 只发 `filterChange`（`{ filter }`）、`expandChange`（`{ expanded }`），状态由页面改 `filter`、`expanded`
- 「其他常买」收起时只显示前 `collapsedCount` 条（默认 2），商品数不超过它就没有「展开更多」
- `buyNowProducts`、`recommendations` 为空时对应分组不渲染；`cardPress`、`add` 的载荷是 `{ id }`
