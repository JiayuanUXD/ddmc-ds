# HomeFeatures 首页叮咚特色楼层

## 视觉与实现对照

| 属性 / 区域 | ddds 原始位置 | ddmc-ds 设计变量 / 组件 | 取值 / 还原说明 | 是否一致 |
|---|---|---|---|---|
| 顶部外边距 | `src/blocks/叮咚特色区/index.tsx:13` | `vars.space['9']` | `9px` 上方外边距 | 一致 |
| 叮咚特色核心组件 | `src/blocks/叮咚特色区/index.tsx:14` | `<DingdongFeatures />` (`@ddmc-ds/biz`) | 品质之爱 logo、天天赢免单入口、精选特色瓷片横滑 | 一致 |

## 事件交互

- `activityPress`: 点击天天赢免单等营销活动入口
- `tilePress`: 点击特定特色瓷片，携带 `{ label: string }`
