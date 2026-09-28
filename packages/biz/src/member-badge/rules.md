# 会员标识（MemberBadge）调用规则

> 来源：Figma 评价卡会员年限实例（`25708:143098`）；ddds `src/blocks/评价区/index.tsx:30-43`

## 组件状态：stable

判定依据（交接文档 §5.3）：
- (a) API 符合 CONVENTIONS（回调单个对象载荷、`onPress` 命名、`OptionalPressable` 交互守卫）；
- (b) 视觉经 ddds 对照、有源码逐项依据；
- (c) 示例覆盖变体 `three-years`、`one-year` 与状态 `default`；
- (d) 有点击和交互测试。

## 用这个组件的条件
在评价区用户昵称旁、个人中心卡片、会员专区展示会员等级与年限（如“3年”、“1年”）。

## 不用这个组件的条件
- 通用商品营销角标 → 用 `Tag` 或 `Badge`
- 配料认证 → 用 `IngredientBadge`

## ddds 对照表

基准：`~/App/ddds/src/blocks/评价区/index.tsx:30-43`（`会员年限` 子组件）

| 属性 / 元素 | ddds 取值（文件:行） | 新设计变量 / 实现 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 图标尺寸 | `width: 16, height: 16` (评价区/index.tsx:34) | `vars.size.icon['16']` | 16px × 16px | 一致 |
| 图标与胶囊间距 | `gap: 0.9` (评价区/index.tsx:33) | `vars.memberBadge.iconGap` | 0.9px | 一致 |
| 胶囊高度 | `height: 9` (评价区/index.tsx:36) | `vars.dimension['9']` | 9px | 一致 |
| 胶囊内边距 | `padding: '0 1px 0 3px'` (评价区/index.tsx:36) | `0 / vars.space['1'] / 0 / vars.space['3']` | 0 1px 0 3px | 一致 |
| 数字排版 | `fontFamily: DdmcSans, fontWeight: 700, fontSize: 9, lineHeight: '8px', letterSpacing: 0.63` (评价区/index.tsx:38) | `vars.memberBadge.numberText` | DdmcSans 9px/8px bold, ls: 0.63px | 一致 |
| 单位字排版 | `fontWeight: 600, fontSize: 8, lineHeight: '8px', letterSpacing: 0.56` (评价区/index.tsx:39) | `vars.memberBadge.unitText` | 8px/8px semibold, ls: 0.56px | 一致 |
| 文字颜色 | `color: accentGreen2.primary` (评价区/index.tsx:37) | `vars.color.member.default` | #218F47 | 一致 |
| 胶囊背景 | `url("${会员年限底Img}")` (评价区/index.tsx:37) | `assets/pill-bg.svg` | Figma 专属金色渐变底 | 一致 |

## 示例

```tsx
<MemberBadge level="3年" onPress={() => console.log('查看会员权益')} />
```
