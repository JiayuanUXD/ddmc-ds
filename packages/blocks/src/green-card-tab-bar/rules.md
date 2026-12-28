# GreenCardTabBar 绿卡会员底部导航

## 什么时候用

放置在 `SecondaryTemplate` 的 `footer` 插槽，提供绿卡会员频道内的四栏子页面切换（绿卡首页 / 专享价 / 省钱账单 / 我的绿卡）。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- `activeTab` 只能是 `home`、`price`、`bill`、`mine`，默认 `home`
- 以为点击后选中态会自己切换 → 只发 `tabChange`（`{ tab }`），选中态由页面改 `activeTab`；没绑定时渲染成不可交互

## 组件状态：draft

本楼层为 App 全链路页面第 3 批新增的草稿态楼层（出处：`Figma AJikPirZmrpaP59L6Gqhnn 25699:43007`）。待设计负责人验收后转为 `stable`。


## 间接使用的设计变量

| 设计变量 | 取值 | 使用位置 |
|---|---|---|
| `green-card-tab-bar.method-height` | `104px` | payment.tsx 支付方式选项卡高度，通过独立支付面板渲染。 |
