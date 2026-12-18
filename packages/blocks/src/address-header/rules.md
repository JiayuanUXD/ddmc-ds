# 地址选择头部（AddressHeader）使用规则

> 视觉源：Figma `AJikPirZmrpaP59L6Gqhnn`（DDMC APP UI Kits）首页选择地址 `25699:55933`。

## 组件状态：draft

本楼层为全链路页面第 1 批新建草稿楼层：
- 还原选择收货地址顶部的返回、标题、新增地址入口以及城市选择+搜索栏。
- 转为 `stable` 的条件：设计负责人完成视觉与暗黑模式走查。

## 什么时候用

用于 `address-select` 页面顶部（配合 `SecondaryTemplate` 的 `header: "none"`）。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 以为城市会自动定位 → `city` 只是传入的文案，不传显示默认的「上海市」，定位要页面自己做
- `searchPress` 是「点击地址搜索栏」，楼层没有输入事件、没有输入内容的载荷
- `back`、`addPress`、`cityPress`、`searchPress` 都没有载荷；没绑定的位置渲染成不可交互
