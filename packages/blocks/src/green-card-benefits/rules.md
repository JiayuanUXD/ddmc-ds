# GreenCardBenefits 绿卡会员权益大厅

## 什么时候用

绿卡会员页的核心滚动主体，展示绿卡专享价精选商品、免费领菜、绿卡专享券以及会员日、免配送费、专属客服等权益卡片。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 已领取的券（`claimed: true`）→ 按钮只是变灰、文案变「已领取」，点击仍会发 `couponClaim`
- 生活特权的「立即领取」（会员）→ 点击后按钮原地变灰、文案变「已领取」，同卡不再重复发 `lifeClaim`；非会员/过期会员点的是 `enroll`。已领取状态只存在组件内，切分类再切回来仍保留，刷新页面重置
- `featured`（主推商品）是必填；`freePicks` 为空时免费领菜分组整块不渲染
- `productAdd`、`freePickPress`、`couponClaim`、`privilegePress` 的载荷都是 `{ id }`；`viewAllVip` 没有载荷
- `freePicks[].buttonText` 不传默认「0元领」

## 组件状态：draft

本楼层为 App 全链路页面第 3 批新增的草稿态楼层（出处：`Figma AJikPirZmrpaP59L6Gqhnn 25699:43007`）。待设计负责人验收后转为 `stable`。


## 已登记、尚未使用的设计变量

| 设计变量 | 取值 | 保留原因 |
|---|---|---|
| `green-card-benefits.privilege` | `#0B6C67 0% → #197F54 50% → #16872E 100%` | 原稿渐变背景登记；页面已复用公共会员样式，保留原有取值供负责人按覆盖率规则确认清理。 |
