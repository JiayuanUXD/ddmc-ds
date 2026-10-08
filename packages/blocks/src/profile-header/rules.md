# 个人中心头部（ProfileHeader）设计与实现规范

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；(d) 等由接手 T4 同日按新增的测试更新；只写仓库里能核实的内容）：
- (a) API：符合。事件 `avatarPress`（`{ nickname }`）、`settingsPress`（无载荷）、`memberCardPress`（`{ memberType }`）；`memberType` 是英文键；
- (b) 视觉证据：对照表 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md` §3.18（第 390–392 行）3 行；复验收逐行核对（`docs/superpowers/reports/2026-09-30-phase4-5-reacceptance-evidence/ra-logs/table-verify.txt`）：用户信息行不符（`我的.tsx:85`），黑金卡两行没有出处。black-gold 变体与 3 个黑金变量在 ddds 里查不到（`grep -rn 黑金 ~/App/ddds/src` 为空），治理项 `component.profileMemberStatesWithoutSource`：设计负责人授权按推荐执行，取 A（删除无来源的变体、状态与变量，接手 T9 执行）。计算样式用例 `packages/blocks/test/browser/blocks.test.tsx:460` 只断言黑金卡不是会员绿；
- (c) 示例：契约变体 3 个（default、regular、black-gold），示例 3 个（`profile-header.demos.tsx:8`、`:27`、`:46`），一一对应；ddds `我的.tsx` 第 2 行注明只做了过期会员态，其它会员态有没有来源由接手 T9 核对；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:103`–`:105`（`avatarPress` `{ nickname: '叮咚优质会员' }`、`settingsPress`、`memberCardPress` `{ memberType: 'green-card' }`），由同文件「真实点击 → 事件与载荷」（`:221`）与「键盘触发」（`:231`，聚焦后按 Enter）两组逐条执行，断言恰好发出一次、载荷符合契约（接手 T4）；
- 转为 stable 的条件：按上述治理项删除无来源的变体与变量；对照表按 ddds 逐行重做。

## 1. 结构与排版
- 顶部展示用户头像、昵称、身份标签、脱敏手机号与设置入口。
- 下方承接会员权益特权卡片（支持普通用户开卡引导、绿卡会员续费、黑金会员特权三种主题状态）。

## 2. 状态与交互
- 点击头像触发 `avatarPress`。
- 点击设置触发 `settingsPress`。
- 点击会员卡片触发 `memberCardPress`。
- 页面里这三个事件打开的都是占位浮层（接手 T5，D-6：浮层保留并标注；三者都没有设计来源，本原型不实现）：「我的」页 `avatarPress` 打开 `memberBenefits`（会员特权），`settingsPress` 打开 `settingsPanel`（设置），`memberCardPress` 打开 `memberUpgrade`（会员升级）；面板里只有 SheetTemplate 的 `placeholder` 说明（`content/pages/profile/page.json`）。

## 3. 变量约束
- 使用 `vars.size.avatar.md` 约束头像尺寸。
- 使用 `vars.color.bg.card`、`vars.color.bg.brandSubtle`、`vars.color.memberAux['900']` 与 `vars.color.member.gold`。
- 文本使用 `type-header-18`、`type-header-14`、`type-standard-12`、`type-standard-11`、`type-standard-10`。
- 尺寸间距统一使用设计变量，严格禁止硬编码。

## 触控热区

设置图标用 `hit-area-min`。它贴着头像行上沿，热区上沿有 2 个探针落在同层容器上（CONVENTIONS §8.4），有效命中盒大约 44×36。
