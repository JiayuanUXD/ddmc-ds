# 配料标识（IngredientBadge）调用规则

> Figma node: `25708:143037`「配料干净标识」（主组件 `18716:9979`）

## 组件状态：stable

判定依据（交接文档 §5.3）：
- (a) API 符合 CONVENTIONS（回调单个对象载荷、`onPress` 命名、`OptionalPressable` 无障碍守卫）；
- (b) 视觉经 ddds 对照、有源码逐项依据；
- (c) 示例覆盖变体 `clean` 与状态 `default`；
- (d) 有点击和键盘操作测试。

## 用这个组件的条件
商品详情「配料营养」楼层的配料表标题行右侧，展示配料认证/配料卖点标识，点击可查看说明。

## 不用这个组件的条件
- 商品卡片、标题行内的通用文字卖点 → 用 `Tag`
- 商品图上的角标 → 用 `ProductImageTag`
- 会员等级标识 → 用 `MemberBadge`

## ddds 对照表

基准：`~/App/ddds/src/components/配料标识/配料标识.tsx`

| 属性 / 元素 | ddds 取值（文件:行） | 新设计变量 / 实现 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 容器高度 | `h-[18px]` (配料标识.tsx:17) | `vars.ingredientBadge.height` | 18px | 一致 |
| 左内边距 | `pl-[19px]` (配料标识.tsx:17) | `vars.ingredientBadge.contentPaddingLeft` | 19px | 一致 |
| 右内边距 | `pr-[2px]` (配料标识.tsx:17) | `vars.space['2']` | 2px | 一致 |
| 上内边距 | `pt-[4px]` (配料标识.tsx:17) | `vars.space['1']` | 1px | 视觉微调对齐文字垂直居中 |
| 绿底背景左偏移 | `left-[9.24px]` (配料标识.tsx:20) | `vars.ingredientBadge.bgOffsetLeft` | 9.24px | 一致 |
| 绿底背景高度 | `h-[15px]` (配料标识.tsx:20) | `vars.ingredientBadge.bgHeight` | 15px | 一致 |
| 绿底背景上偏移 | `top-[3px]` (配料标识.tsx:20) | `vars.space['3']` | 3px | 一致 |
| 盾牌宽度 | `w-[14.5px]` (配料标识.tsx:26) | `vars.ingredientBadge.shieldWidth` | 14.5px | 一致 |
| 盾牌高度 | `h-[17.06px]` (配料标识.tsx:26) | `vars.ingredientBadge.shieldHeight` | 17.06px | 一致 |
| 认证文字排版 | 12px/13px semibold (配料标识.tsx:22) | `vars.ingredientBadge.text` | Roboto 12px/13px semibold | 一致 |
| 认证文字颜色 | `text-light-white` (配料标识.tsx:21) | `vars.color.text.inverse` | #FFFFFF | 一致 |
| 右箭头图标 | `<Icon name="Right 2" size={12}>` (配料标识.tsx:24) | `<Icon name="Right 2" size={12}>` | 12px Icon | 一致 |
| 交互容器 | `<div role="button">` (配料标识.tsx:14) | `OptionalPressable`（无 onPress 时为普通 span） | 语义化原生元素 | 改进（消除 P1-R11 假按钮） |

## 示例

```tsx
<IngredientBadge label="配料干净" onPress={() => console.log('打开配料说明')} />
```
