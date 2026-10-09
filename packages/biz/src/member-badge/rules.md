# 会员标识（MemberBadge）调用规则

> 来源：Figma 评价卡会员年限实例（Figma AJikPirZmrpaP59L6Gqhnn 25708:143098）

## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 键盘测试已补齐：已在 `badges.test.tsx` 补充 Tab 聚焦与 Enter 激活交互测试；
- 转为 stable 的条件：归档阶段性任务测试证据，并通过全量视觉回归审查。

## 用这个组件的条件
在评价区用户昵称旁、个人中心卡片、会员专区展示会员等级与年限（如“3年”、“1年”）。

## 不用这个组件的条件
- 通用商品营销角标 → 用 `Tag` 或 `Badge`
- 配料认证 → 用 `IngredientBadge`

## 设计稿对照表

基准：「评价区」里的会员年限角标（Figma AJikPirZmrpaP59L6Gqhnn 25708:143098；此前逐行核对的记录见历史报告）

| 属性 / 元素 | 设计取值 | 新设计变量 / 实现 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 图标尺寸 | `width: 16, height: 16` | `vars.size.icon['16']` | 16px × 16px | 一致 |
| 图标与胶囊间距 | `gap: 0.9` | `vars.memberBadge.iconGap` | 0.9px | 一致 |
| 胶囊高度 | `height: 9` | `vars.dimension['9']` | 9px | 一致 |
| 胶囊内边距 | `padding: '0 1px 0 3px'` | `0 / vars.space['1'] / 0 / vars.space['3']` | 0 1px 0 3px | 一致 |
| 数字排版 | `fontFamily: DdmcSans, fontWeight: 700, fontSize: 9, lineHeight: '8px', letterSpacing: 0.63` | `vars.memberBadge.numberText` | DdmcSans 9px/8px bold, ls: 0.63px | 一致 |
| 单位字排版 | `fontWeight: 600, fontSize: 8, lineHeight: '8px', letterSpacing: 0.56` | `vars.memberBadge.unitText` | 8px/8px semibold, ls: 0.56px | 一致 |
| 文字颜色 | `color: accentGreen2.primary` | `vars.color.member.default` | #218F47 | 一致 |
| 胶囊背景 | `url("${会员年限底Img}")` | `assets/pill-bg.svg` | Figma 专属金色渐变底 | 一致 |

## 示例

```tsx
<MemberBadge level="3年" onPress={() => console.log('查看会员权益')} />
```
