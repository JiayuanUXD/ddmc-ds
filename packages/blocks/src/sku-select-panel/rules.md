# SkuSelectPanel（商详加购规格面板）

设计来源：`Figma AJikPirZmrpaP59L6Gqhnn 25708:143940`（加购/聚合面板）。

## 组件状态：draft

- 草稿原因：为商品详情加购与规格聚合浮层新建的业务楼层，尚缺逐项视觉对照表。
- 转稳定条件：补齐视觉对照表并经设计负责人确认。

## 什么时候用

商品详情点击加购或选规格后展开的面板，作为 `sheet` 浮层的 `content`：购买数量、多规格、贮存/处理方式和配件加购，点确定触发 `confirm`、切换规格触发 `selectSku`。目前只有商详页的 `skuSelect` 浮层使用。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 选中的规格取 `skuOptions` 里第一个 `selected: true`，都没有就取第一项；`disabled: true` 的规格即使 `selected` 也不显示选中、点击不发 `selectSku`
- 以为属性分组（`chipGroups`）、加购配件（`addons`）能点 → 楼层只有 `selectSku`（`{ id }`）和 `confirm`（无载荷）两个事件，这两处只显示传入的 `selected`、`qty`
- `addons` 为空 → 加购配件区整块不渲染；`quantity` 默认 1，`confirmText` 默认「确定」
- 放进 `sheet` 以外的骨架 → 只放 `sheet` 浮层的 `content`
