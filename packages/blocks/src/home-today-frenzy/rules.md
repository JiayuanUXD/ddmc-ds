# HomeTodayFrenzy 首页今日疯抢楼层


## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 底层组件依赖：依赖的 TodayFrenzy 处于 draft 状态；
- 转为 stable 的条件：底层 TodayFrenzy 转正后，归档楼层倒计时与事件交互测试证据。

## 视觉与实现对照

| 属性 / 区域 | ddds 原始位置 | ddmc-ds 设计变量 / 组件 | 取值 / 还原说明 | 是否一致 |
|---|---|---|---|---|
| 顶部外边距 | `src/blocks/今日疯抢区/index.tsx:13` | `vars.space['9']` | `9px` 上方外边距 | 一致 |
| 今日疯抢核心组件 | `src/blocks/今日疯抢区/index.tsx:14` | `<TodayFrenzy />` (`@ddmc-ds/biz`) | 场次倒计时、去翻牌互动卡、疯抢商品横滑列表 | 一致 |

## 事件交互

- `moreClick`: 点击右侧活动预告副标题
- `flipClick`: 点击去翻牌互动按钮
- `productPress`: 点击单个疯抢商品卡片，携带 `{ price: string }`
