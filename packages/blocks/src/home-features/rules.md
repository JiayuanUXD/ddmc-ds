# HomeFeatures 首页叮咚特色楼层


## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 底层组件依赖：依赖的 DingdongFeatures 处于 draft 状态；
- 转为 stable 的条件：底层 DingdongFeatures 转正后，归档楼层点击事件与横滑测试证据。

## 什么时候用

首页的品质之爱与特色金刚位：品牌特色标、天天赢免单入口和横滑的精选瓷片。放在首页 `content` 里，位于 `HomeHeader` 之后、`HomeIconGrid` 之前。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- `tiles` 传空数组 → 不合法（至少 1 项）
- `activityText` 不传 → 默认「天天赢免单」；`activityPress` 没有载荷
- `tilePress` 的载荷 `{ key }` 来自底层瓷片组件，原样透传

## 视觉与实现对照

| 属性 / 区域 | ddmc-ds 设计变量 / 组件 | 取值 / 还原说明 |
|---|---|---|
| 顶部外边距 | `vars.space['9']` | `9px` 上方外边距 |
| 叮咚特色核心组件 | `<DingdongFeatures />` (`@ddmc-ds/biz`) | 品质之爱 logo、天天赢免单入口、精选特色瓷片横滑 |

## 事件交互

- `activityPress`: 点击天天赢免单等营销活动入口
- `tilePress`: 点击特定特色瓷片，携带 `{ label: string }`

## 触控热区

「天天赢免单」视觉高 18px、宽约 67px。它和下面的功能胶囊只隔 `space.8`，纵向扩到 44px 会压到胶囊（CONVENTIONS §8.3），所以不挂 `hit-area-*`。横向已经超过 44px。

首页品牌标题与特色瓷片可通过 titlePress、tilePress 接入品质之爱频道（quality-love）；活动入口独立绑定。

组件预览复用 DingdongFeatures 的三种独立元素示例，整排特色专区与入口交互在首页页面预览中展示。
