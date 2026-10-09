# 心智腰封（MindBelt）使用规则

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；只写仓库里能核实的内容）：
- (a) API：符合。唯一回调 `onPress`，可选、没有载荷（`MindBelt.tsx:11`）；
- (b) 视觉证据：没有逐项对照表（`docs/superpowers/reports/` 下没有本组件的「属性｜设计取值｜设计变量｜解析值｜是否一致」表）；设计稿对应「心智腰封」（Figma AJikPirZmrpaP59L6Gqhnn 25708:142905），本文件「视觉规范」列了高度、圆角与两张资源图的来源；
- (c) 示例：契约变体 1 个（default），示例 1 个（`mind-belt.demos.tsx:9`），一一对应；
- (d) 测试：本组件没有浏览器点击测试——`packages/biz/test/components.test.tsx:55`、`:62` 只用静态渲染检查有无 `onPress` 时是否渲染成按钮；ProductSummary 的点击用例 `packages/blocks/test/browser/blocks.test.tsx:185` 经由腰封间接点到它。键盘测试：无；
- 转为 stable 的条件：补逐项对照表；补本组件自己的点击与键盘测试。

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
- 背景与左侧 logo 是两张来自设计导出的资源图（`assets/bg.svg`、`assets/logo.svg`），不是可替换的设计变量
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
