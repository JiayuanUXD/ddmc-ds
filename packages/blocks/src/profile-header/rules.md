# 个人中心头部（ProfileHeader）设计与实现规范

## 1. 结构与排版
- 顶部展示用户头像、昵称、身份标签、脱敏手机号与设置入口。
- 下方承接会员权益特权卡片（支持普通用户开卡引导、绿卡会员续费、黑金会员特权三种主题状态）。

## 2. 状态与交互
- 点击头像触发 `avatarPress`。
- 点击设置触发 `settingsPress`。
- 点击会员卡片触发 `memberCardPress`。

## 3. 变量约束
- 使用 `vars.size.avatar.md` 约束头像尺寸。
- 使用 `vars.color.bg.card`、`vars.color.bg.brandSubtle`、`vars.color.memberAux['900']` 与 `vars.color.member.gold`。
- 文本使用 `type-header-18`、`type-header-14`、`type-standard-12`、`type-standard-11`、`type-standard-10`。
- 尺寸间距统一使用设计变量，严格禁止硬编码。

## 触控热区

设置图标用 `hit-area-min`。它贴着头像行上沿，热区上沿有 2 个探针落在同层容器上（CONVENTIONS §8.4），有效命中盒大约 44×36。
