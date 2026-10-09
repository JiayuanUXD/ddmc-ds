# 配料标识（IngredientBadge）调用规则

> Figma node: `25708:143037`「配料干净标识」（主组件 `18716:9979`）

## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 视觉偏差已校正：上内边距已校正为 4px，右箭头已应用 scale(0.8333) 缩放对齐（C2 修复）；
- 转为 stable 的条件：归档阶段性任务测试证据，并通过全量视觉回归审查。

## 用这个组件的条件
商品详情「配料营养」楼层的配料表标题行右侧，展示配料认证/配料卖点标识，点击可查看说明。

## 不用这个组件的条件
- 商品卡片、标题行内的通用文字卖点 → 用 `Tag`
- 商品图上的角标 → 用 `ProductImageTag`
- 会员等级标识 → 用 `MemberBadge`

## 实现取值

设计参考：Figma AJikPirZmrpaP59L6Gqhnn 25708:143037。下表列出各项用的设计变量与解析值；此前的逐项核对记录见历史报告。

| 属性 / 元素 | 设计变量 / 实现 | 解析值 | 说明 |
|---|---|---|---|
| 容器高度 | `vars.ingredientBadge.height` | 18px |  |
| 左内边距 | `vars.ingredientBadge.contentPaddingLeft` | 19px |  |
| 右内边距 | `vars.space['2']` | 2px |  |
| 上内边距 | `vars.space['4']` | 4px | C2 修复 |
| 绿底背景左偏移 | `vars.ingredientBadge.bgOffsetLeft` | 9.24px |  |
| 绿底背景高度 | `vars.ingredientBadge.bgHeight` | 15px |  |
| 绿底背景上偏移 | `vars.space['3']` | 3px |  |
| 盾牌宽度 | `vars.ingredientBadge.shieldWidth` | 14.5px |  |
| 盾牌高度 | `vars.ingredientBadge.shieldHeight` | 17.06px |  |
| 认证文字排版 | `vars.ingredientBadge.text` | Roboto 12px/13px semibold |  |
| 认证文字颜色 | `vars.color.text.inverse` | #FFFFFF |  |
| 右箭头图标 | `<Icon name="Right 2" size={12}> scale(0.8333)` | 10px 视觉（C2 修复） |  |
| 交互容器 | `OptionalPressable`（无 onPress 时为普通 span） | 语义化原生元素 | 不用假按钮（P1-R11） |

## 示例

```tsx
<IngredientBadge label="配料干净" onPress={() => console.log('打开配料说明')} />
```
