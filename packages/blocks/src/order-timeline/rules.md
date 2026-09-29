# 订单履约时间轴（OrderTimeline）设计与实现规范

## 1. 结构与排版
- 订单详情页顶部主状态区块，白色圆角卡片，包含订单整体状态大字标题、状态描述。
- 包含可选的骑士联系人卡片与拨打电话快捷按钮。
- 下方展示横向履约节点进度轴（小圆点、步骤名、完成时间点及连线）。

## 2. 状态与交互
- 点击联系骑士触发 `contactRider`，传递 `{ phone }`。
- 点击顶部状态区域触发 `statusDetailPress`。

## 3. 变量约束
- 背景使用 `vars.color.bg.card` 与 `vars.color.bg.brandSubtle`。
- 节点激活颜色使用 `vars.color.bg.brand` 与 `vars.color.brand.default`。
- 文本使用 `type-header-18 text-primary`、`type-header-14 text-brand`、`type-standard-12 text-secondary`、`type-standard-10 text-tertiary`。
- 尺寸间距统一使用 `vars.space` 与 `vars.size`。
