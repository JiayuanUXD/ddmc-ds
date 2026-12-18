# 收货地址分组列表（AddressSectionList）使用规则

> 视觉源：Figma `AJikPirZmrpaP59L6Gqhnn`（DDMC APP UI Kits）首页选择地址 `25699:55933`。

## 组件状态：draft

本楼层为全链路页面第 1 批新建草稿楼层：
- 还原「我的收货地址」「当前地址」「附近地址」三段式分组卡片，支持默认/常用/公司/家/最近使用/暂未开通标签、单选切换与重新定位。
- 暂未开通条目自动渲染为不可交互态（不传 `onPress`）。
- 转为 `stable` 的条件：设计负责人完成视觉与暗黑模式走查。

## 什么时候用

用于 `address-select` 页面主体，也可在后续批次复用到购物车/提单页的收货地址半屏浮层中。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 不传 `selectedId` → 默认值是 `addr-1`（注意和 AddressSelectSheet 的 `addr1` 不同），地址 id 不叫它时一个都不会选中
- 以为点击后选中态会自己切换 → 楼层没有内部状态，只发 `select`（`{ id }`），选中态由页面改 `selectedId`
- `disabled: true` 的已保存地址和附近地址 → 文字置灰、点击不发 `select`；但当前定位地址（`currentAddress`）的点击不看 `disabled`
- 三个分组按数据出现：`savedAddresses` 为空、没传 `currentAddress`、`nearbyAddresses` 为空时，对应分组整块不渲染
- 标签配色按 `tone` 字段（`brand-solid`、`warning-subtle` 等），不按标签文案
