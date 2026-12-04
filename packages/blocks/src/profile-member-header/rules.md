# ProfileMemberHeader（我的页会员态头部）

设计来源：`Figma AJikPirZmrpaP59L6Gqhnn 25723:196433`（我的页-会员）。

## 组件状态：draft

- 草稿原因：为「我的」页有效绿卡会员状态新建的业务楼层，尚缺逐项视觉对照表。
- 转稳定条件：补齐视觉对照表并经设计负责人确认。

## 什么时候用

「我的」页绿卡会员态的顶部：头像和 V 标年限、客服/设置/通知入口、累计已省和三项权益卡。与访客态的 `ProfileHeader` 二选一：个人页用变量 `isMember` 显示本楼层，`isGuest` 显示 `ProfileHeader`。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 不传昵称、手机号等 → 全部是示例默认值（「豆芽儿」「130****8876」「3年」「1000.09」「¥68续年卡」，通知未读数默认 1），页面里要传真实值
- `avatar`、`freeVegImage` 没有默认值，是必填
- `servicePress`、`settingsPress`、`noticePress`、`renewPress` 都没有载荷
