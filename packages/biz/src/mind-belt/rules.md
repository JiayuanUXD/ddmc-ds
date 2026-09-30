# 心智腰封（MindBelt）使用规则

## 什么时候用

商品详情首屏信息卡顶部，展示"品质之爱"心智及对应专区入口时使用。

## 什么时候不用

- 首页的叮咚特色楼层 → 用 `叮咚特色`（尚未迁移）
- 非心智类的活动横幅 → 不用本组件

## 变体选择

| 场景 | 用法 |
|------|------|
| 商品属于某心智专区 | 传 `label` 为专区名（如 "有机汇"） |

## 关键 Props

- `label`：专区名，点击整个右侧区域触发 `onPress`

## 视觉规范

- 高度固定 52px（`mind-belt.height` 组件值，不在通用 dimension 阶梯里）
- 顶部圆角复用 `radius.card`（12px），与下方紧贴的信息卡圆角一致
- 背景与左侧 logo 是两张迁移自 ddds 的资源图（`assets/bg.svg`、`assets/logo.svg`），不是可替换的设计变量
- 右侧文字用 `text.standard.12`、颜色 `color.text.inverse`（反白）

## 常见误用

- 放在卡片中间 → 只能作为首屏信息卡的顶边，下方紧贴白色卡片
- 自己再包一层圆角/裁切 → 组件已经处理好顶部圆角与溢出裁切

## 可替代组件

`叮咚特色`（首页品质之爱楼层，尚未迁移）

## 示例

```tsx
import { MindBelt } from '@ddmc-ds/biz'

<MindBelt label="有机汇" onPress={goZone} />
```

## 触控热区

右侧入口视觉约 49×14，贴在 52px 高、`overflow-hidden` 的腰封右上角，下沿又被上叠的信息卡盖住。纵向扩到 44px 会被裁掉或点到标题（CONVENTIONS §8.4），所以不挂 `hit-area-*`。横向已经超过 44px。
