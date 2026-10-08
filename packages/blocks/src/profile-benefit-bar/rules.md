# 权益栏（ProfileBenefitBar）设计与实现规范

> 对应 ddds `src/dev/pages/我的.tsx` 的权益栏（第 372–404 行）。它是独立的白卡容器（自己的 margin 9 9 0、白底、圆角 12，`:373`），不在会员栏里，所以单独成楼层（接手 T9 新建）。

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T9 新建；只写仓库里能核实的内容）：
- (a) API：符合。参数 `items[]`：`{ key, value, label, badge? }`（`badge` 是 Badge 数据形状，CONVENTIONS §7，默认小红点）；事件 `itemPress`（`{ key, label }`）（接手 T9，提交 `435a2af`）；
- (b) 视觉证据：计算样式断言 `packages/blocks/test/browser/profile-blocks.test.tsx:153` 起 3 条（卡片外边距/圆角/白底与上下内边距 9/15、数值 DdmcSans 20/20 粗体与标签 12/16、三项等分），用例名写 ddds 行号；取值全部复用已有设计变量，没有组件值；逐项对照见对照表 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md` §5.1 共 5 行（一致 5、偏差 0），`verify-table.mjs` 0 失败、不能自动核对的行有人工结论（接手 T14，证据 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/`）；偏差逐行写在表的「结论」列；
- (c) 示例：契约变体 1 个（default），示例 1 个（`profile-benefit-bar.demos.tsx:7`）；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:110`（`itemPress` `{ key: 'coupon', label: '优惠券' }`），由同文件「真实点击」（`:221`）与「键盘触发」（`:231`）两组执行；
- 转为 stable 的条件：全局对照表按 ddds 逐行重做（接手 T14）；页面去向有设计来源后再绑定。

## 什么时候用
「我的」页会员栏下面的资产数值行：优惠券、福利·积分、余额·充值，数字在上、名称在下，三项等分。

## 常见误用
- 不要把它塞进会员卡里：ddds 里它是独立白卡；
- ddds 的权益项不可点击（没有 cursor），「我的」页没有绑定 `itemPress`，渲染成不可交互；有设计来源的去向后再绑定。

## 1. 结构与排版（ddds 行号均指 `src/dev/pages/我的.tsx`）
- 卡片：外边距 9 9 0、白底、圆角 12（`:373`）；一行等分，上 9、下 15（`:374`）。
- 每项纵向居中、间距 6、上内边距 6（`:376-377`、`:387`、`:393`）；数值 DdmcSans 20/20 粗体主文字色（`:378`、`:388`、`:394-397`，`text.price.20`）；名称 12/16 主文字色（`:383`、`:389`、`:398-401`，`text.paragraph.12`）。
- 角标：数值右上 top −2 / right −8 的小红点（`:379-381`，ddds 条件是优惠券数大于 0；用 `Badge` 小尺寸，`badge` 不传不显示）。ddds「余额·充值(元)」一项写的是 `alignItems: flex-start` 加文字 `width: 100%` 居中（`:393-401`），与另外两项的居中视觉相同，这里统一居中。

## 2. 状态与交互
- 点权益项触发 `itemPress`（`{ key, label }`）；不绑定时渲染成不可交互元素。
