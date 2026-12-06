# DeliveryTimeSheet（选择送达时间面板）

设计来源：`Figma AJikPirZmrpaP59L6Gqhnn 25720:191016`（选择时间）。

## 组件状态：draft

- 草稿原因：替换原提单页 D-6 占位浮层的新建业务楼层，尚缺逐项视觉对照表。
- 转稳定条件：补齐视觉对照表并经设计负责人确认。

## 什么时候用

提单页选择送达时间的面板，作为 `sheet` 浮层的 `content`：左侧切换日期，右侧勾选尽快送达或预约时段，并区分已约满状态。选中时段触发 `select`。目前只有提单页的 `deliveryTime` 浮层使用。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 不传 `selectedDayId`、`selectedSlotId` → 默认是 `today`、`asap`，id 对不上时选中日期退回第一天（`days[0]`），选中时段没有高亮
- `disabled: true`（约满）的时段 → 点不了，即使 `selectedSlotId` 指向它也不显示选中；`disabledNote` 才是约满提示文字
- `select` 的载荷是 `{ dayId, slotId, label }`，选中态由页面改 `selectedDayId`、`selectedSlotId`
