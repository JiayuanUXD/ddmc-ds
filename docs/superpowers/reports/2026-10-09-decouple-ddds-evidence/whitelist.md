# 解耦守卫白名单与排除范围（tools/structure/test/independent-repo.test.ts）

> 修复轮 1（评审 I-3、M-4）起：扫描范围是 git 跟踪的全部文件加上未被忽略的新文件，只排除历史记录目录；
> 白名单从「整文件放行 + 子串匹配」改为**逐行、整行精确匹配**（比对整行文字的 sha256，含缩进）。
> 下面每一行改一个字、或在这些文件里新加一行提到旧仓库，守卫都会报出来。

## 逐行白名单（31 行）

| 文件 | 行 | sha256（前 16 位） | 理由 |
|---|---|---|---|
| `tools/governance/src/seeds-phase1.ts` | 52 | `d929d7b383644662` | 治理种子原文 |
| `tools/governance/src/seeds-phase3.ts` | 48 | `3dbc2e861891eb6e` | 治理种子原文 |
| `tools/governance/src/seeds-phase3.ts` | 68 | `cf0a910c81166a0f` | 治理种子原文 |
| `tools/governance/src/seeds-phase3.ts` | 76 | `a4d4d62b0584ab6e` | 治理种子原文 |
| `tools/governance/src/seeds-phase3.ts` | 85 | `3360b92317f6ac7c` | 治理种子原文 |
| `tools/governance/src/seeds-phase3.ts` | 103 | `a831e57a75d774dc` | 治理种子原文 |
| `tools/governance/src/seeds-phase3.ts` | 104 | `1208d6c50d2cec87` | 治理种子原文 |
| `tools/governance/src/seeds-phase3.ts` | 106 | `3ef4e9bffbc1dd21` | 治理种子原文 |
| `tools/governance/src/seeds-phase5.ts` | 64 | `4d28fdca93d1d9b3` | 治理种子原文 |
| `tools/governance/src/seeds-phase5.ts` | 65 | `741847b6c26248e6` | 治理种子原文 |
| `tools/governance/src/seeds-phase5.ts` | 71 | `7f3286e57f84049f` | 治理种子原文 |
| `tools/governance/src/seeds-phase5.ts` | 72 | `2ced100a81a64a1d` | 治理种子原文 |
| `tools/governance/src/seeds-phase5.ts` | 74 | `6293d1569164e024` | 治理种子原文 |
| `tools/governance/src/seeds-phase5.ts` | 86 | `ddeb1ce0a23d8a14` | 治理种子原文 |
| `tools/governance/src/seeds-phase5.ts` | 87 | `c6782d943446e071` | 治理种子原文 |
| `tools/governance/src/seeds-phase5.ts` | 119 | `27dfd9286bfeaec6` | 治理种子原文 |
| `tools/governance/src/seeds-phase5.ts` | 124 | `36a586b0fa9f27d2` | 治理种子原文 |
| `tools/governance/src/seeds-phase5.ts` | 248 | `f1f815c1ab0413fc` | 治理种子原文 |
| `tools/governance/src/seeds-phase5.ts` | 249 | `21f092ff5685d514` | 治理种子原文 |
| `tools/governance/src/seeds-phase5.ts` | 250 | `7dc9ccf4928cc2dd` | 治理种子原文 |
| `tools/governance/src/seeds-phase5.ts` | 260 | `6b99b56b64e83553` | 治理种子原文 |
| `tools/governance/src/seeds-phase5.ts` | 261 | `9c975a7daea7d4a1` | 治理种子原文 |
| `tools/governance/src/seeds-phase5.ts` | 269 | `3adad13ffb4047d0` | 治理种子原文 |
| `tools/governance/src/seeds-phase5.ts` | 293 | `cbea25e7c166690b` | 治理种子原文 |
| `tools/governance/src/seeds-phase5.ts` | 363 | `25caefbbdad69dc4` | 治理种子原文 |
| `tools/governance/src/seeds-phase5.ts` | 365 | `4d6115109c823783` | 治理种子原文 |
| `tools/governance/src/seeds-phase5.ts` | 377 | `1e52b20642f3c788` | 治理种子原文 |
| `packages/blocks/test/browser/touch-targets.test.tsx` | 79 | `cf7881c298618294` | reason 与 seeds-phase5.ts 的 TOUCH_TARGET_EXCEPTIONS 逐字相同 |
| `packages/blocks/test/browser/touch-targets.test.tsx` | 86 | `7f20bc6fea09b841` | reason 与 seeds-phase5.ts 的 TOUCH_TARGET_EXCEPTIONS 逐字相同 |
| `packages/blocks/test/browser/touch-targets.test.tsx` | 91 | `fb05e46110ad060c` | reason 与 seeds-phase5.ts 的 TOUCH_TARGET_EXCEPTIONS 逐字相同 |
| `packages/blocks/test/browser/touch-targets.test.tsx` | 123 | `7cc9a699a723dbf7` | reason 与 seeds-phase5.ts 的 TOUCH_TARGET_EXCEPTIONS 逐字相同 |

理由细节：
- 治理种子：种子文字是历史决定与待确认项的原文，`pnpm governance check` 拿它与 governance/ 里记录在案的内容比对摘要——改一个字，已决定的项可能回到待确认、漂移守卫会报警；种子里以后新加的文字照常检查。
- 触控热区测试：`reason` 字符串必须与 `seeds-phase5.ts` 的 `TOUCH_TARGET_EXCEPTIONS` 逐字相同（`tools/governance/test/seeds-phase5.test.ts` 逐条比对）。

### 原文（逐行，完整哈希）

- `tools/governance/src/seeds-phase1.ts`:52（`d929d7b383644662e85ae8b1b9dc2cc45f5a9212cd359eb6a906844f05798972`）：`阶段 0 的真实普查因等待设计负责人提供 Figma 令牌尚未执行（任务被阻塞），阶段 1 全部设计变量先取旧仓库 ddds 的值作为暂定值：` +
- `tools/governance/src/seeds-phase3.ts`:48（`3dbc2e861891eb6ef3e4175b3fad5bc8ef94af658a5a90d76257058b6ffd25fd`）：'无障碍/色调钩子，改为自研并 1:1 还原 ddds 弹窗（P3-R18）；Menu 从一开始就按方案 §2 的决定不封装（ddds 里是' +
- `tools/governance/src/seeds-phase3.ts`:68（`cf0a910c81166a0f37b68668f19aaafe7de8dfc8d810234dc39f991e08c47cc0`）：'(a) 视觉已与 ddds 逐项对照（证据是各任务报告里的对照表，或阶段 1 证据；找不到对照证据即为 draft）；' +
- `tools/governance/src/seeds-phase3.ts`:76（`a4d4d62b0584ab6e1300aeee76a109e8164e2716922d743ea12e39a42869dbc0`）：'「完全没有 ddds/Figma 视觉来源的抽象组件（如 Pressable）是否也要受此规则约束」这一悬而未决的问题。',
- `tools/governance/src/seeds-phase3.ts`:85（`3360b92317f6ac7c9ef3bf1f5c87c3890a04e6e8a44dcdced6c13e3a16b2544b`）：'阶段 3 新增了 8 个不在 Figma 图标库（DDMC APP UI Kits 组件库）里的图标族，全部是按 ddds 源码几何路径重新' +
- `tools/governance/src/seeds-phase3.ts`:103（`a831e57a75d774dc1a39fd7b1198af46aa72a0dcbdaae2a289267ebc2252449b`）：'阶段 3 有三处主会话代为裁决的视觉归一化，与 Figma/ddds 原始设计有可感知的像素级出入：' +
- `tools/governance/src/seeds-phase3.ts`:104（`1208d6c50d2cec87730734e67437569686445e7fe153012969fc8605bceb9fee`）：'P3-R8——标题栏购物车角标统一为 Badge 小号（12px/10px），不保留 ddds 标题栏自绘的 14px/9px semibold，' +
- `tools/governance/src/seeds-phase3.ts`:106（`3ef4e9bffbc1dd2190e43ccdf1054d55f2814780ef432961111d1ddad4fea7ad`）：'P3-R13——促销栏的标签统一为 Tag 的 18 尺寸（Figma 组件库有依据，但 ddds 标签本身只定义 4 种尺寸，促销栏' +
- `tools/governance/src/seeds-phase5.ts`:64（`4d28fdca93d1d9b3645156a267c20754254189e0235b6bb597dac15f657ef6e5`）：reason: '搜索条视觉高 32px，与下面的分类行只隔 5px（ddds 分类页.tsx:261），纵向扩展的下沿会被分类行抢走（§8.3）。横向已超过 44px',
- `tools/governance/src/seeds-phase5.ts`:65（`741847b6c26248e6f1b78165416d3db27646c12dad586a149d57af60f1f548b8`）：note: '接手整修 A 按 ddds 分类页.tsx:261 把搜索区上下内边距由 2 改为 5 后改写原因（原文：与下面的分类行紧邻）',
- `tools/governance/src/seeds-phase5.ts`:71（`7f3286e57f84049f71d9807d49d98a016be79dff245a0fbeae280ea33094e1cc`）：reason: '三级胶囊行祖先 overflow-x-auto 会纵向裁剪，胶囊之间只隔 space.6（ddds 分类页.tsx:420），视觉约 38×22，两向都扩不到 44px（§8.3/§8.4）',
- `tools/governance/src/seeds-phase5.ts`:72（`2ced100a81a64a1d704f50679e012056cbd864ea03bd4c638849d5e2b17249be`）：note: '接手整修 A 按 ddds 分类页.tsx 还原三级标签（高 22、间距 6）后改写原因里的数字（原文：胶囊之间只隔 space.2，视觉约 38×24）',
- `tools/governance/src/seeds-phase5.ts`:74（`6293d1569164e0247c6bf2d74ddfd0c6d1723c00954a378300d3a81c40d85f56`）：{ block: 'CategoryView', match: '崇明好菜', axis: 'height', reason: '同上，胶囊视觉高 22px（ddds 分类页.tsx:431），横向已超过 44px', note: '接手整修 A 改写数字（原文：胶囊视觉高 24px）' },
- `tools/governance/src/seeds-phase5.ts`:86（`ddeb1ce0a23d8a14fade410c8707fa93e90b5681d8dc88768ca3b76d3487beb1`）：reason: '设置与通知两个 22px 图标只隔 space.15（ddds 我的.tsx:228），中心距 37px，两个 44px 热区横向必然重叠，设置热区右侧 2 个探针落在通知按钮上（§8.3）',
- `tools/governance/src/seeds-phase5.ts`:87（`c6782d943446e0710cbc11de4a10d6754010261e5187a9a3a640b31287983b4c`）：note: '接手 T9 按 ddds 重做「我的」页后按新布局改写原因（原因原文：设置图标贴着头像行的上沿，热区上沿落在同层容器上，有效命中盒 ≈ 44×36）；同时删除 ProfileOrderBelt「全部订单」一条——重做后没有这个目标',
- `tools/governance/src/seeds-phase5.ts`:119（`27dfd9286bfeaec6632938947b412e30af1b60ced3dead9865dfa73bce86e0d7`）：'已按 Q4 A 删除（设计负责人授权按推荐执行，接手 T9）：ddds src/dev/pages/我的.tsx 只有过期会员态（文件第 2 行注释），以下状态、变体与变量在 ddds 全仓库没有来源（grep -rn 黑金 ~/App/ddds/src 为空），一并删除：',
- `tools/governance/src/seeds-phase5.ts`:124（`36a586b0fa9f27d200ca1768d934340b8d3fb056d91b8b3fc7bd7e61082684bc`）：'删除后 ProfileHeader 只剩 ddds 的过期会员态（契约 default 一个变体，没有状态开关），按 ddds 我的.tsx:179-370 还原；「我的」页的命名状态改为 ddds 能推出的「订单入口无角标」（我的.tsx:416 的角标条件）'].join('\n')
- `tools/governance/src/seeds-phase5.ts`:248（`f1f815c1ab0413fca4dc6475c7073dce056c0c72e89a069080776ec4c393e4f4`）：'§1、§2，节点数据来自复验收证据 ra-logs/figma-nodes.txt）。仓库现状：status-bar.height = 59（ddds 状态栏 mockup 组件的高度），' +
- `tools/governance/src/seeds-phase5.ts`:249（`21f092ff5685d51496d1f1fbf20e6eea1e59a371feca354a0148035010b17979`）：'layout.safe-area.top = 44（ddds DESIGN.md:131）。选项：A 灵动岛 59（保持现状）；B 刘海 44；C StatusBar 两种都做成变体。' +
- `tools/governance/src/seeds-phase5.ts`:250（`7dc9ccf4928cc2dd85786f5fb568bbf53ee89c23c126664797c231f068fa5a92`）：'建议：A（改动最小，与 ddds 和较新的组件 19359:27982 一致）。决定前的做法：status-bar.height 59、layout.safe-area.top 44 都不变。',
- `tools/governance/src/seeds-phase5.ts`:260（`6b99b56b64e835539fcd56c85c9be85c9f07530c8e40b20f4b82ea29be7583b8`）：`${fixWaveTouch.length} 条（D-3 要求逐条提请）；接手 T4 把其中 OrderActionBar 那条的原因按实情改写（原写「Figma 与 ddds 一致」不实）；` +
- `tools/governance/src/seeds-phase5.ts`:261（`9c975a7daea7d4a163a87ed6b073dc5d3f919b6ebef729fe64c1e2f2e7e08fb9`）：'接手 T9 按 ddds 我的.tsx 重做「我的」页后删除 ProfileOrderBelt「全部订单」一条（重做后没有这个目标），ProfileHeader「设置」一条按新布局改写原因；' +
- `tools/governance/src/seeds-phase5.ts`:269（`3adad13ffb4047d0bd58f73fff8470e9f97fced1e19cbd3066001d8a46ef87d5`）：'接手整修 A 按 ddds 分类页.tsx 还原 CategoryHeader、CategoryView 后改写三条原因里的数字（搜索区与分类行相隔 5、三级标签高 22 间距 6），' +
- `tools/governance/src/seeds-phase5.ts`:293（`cbea25e7c166690b5b9d6c2f113234e51d6e468d2d169788737c025899c2a5d8`）：'这些在 ddds 全仓库查不到（grep -rn 黑金 ~/App/ddds/src 为空），变量描述原写「来自 ddds 「我的」黑金卡视觉规范」（复验收 C2、§4 严重-2）；ddds 我的.tsx 只有过期会员态（文件第 2 行注释）。' +
- `tools/governance/src/seeds-phase5.ts`:363（`25caefbbdad69dc47cc37fe88f1f14c5cf5cbf6cabd8f628c08723efe0f4b485`）：'现状：订单详情帧的 TitleBar（AJikPirZmrpaP59L6Gqhnn 25708:176038）高 42，与 ddds 标题栏（src/components/标题栏/标题栏.tsx:4「高度 42px」）、组件值 nav-bar.height 一致；' +
- `tools/governance/src/seeds-phase5.ts`:365（`4d6115109c823783b3cc6c7617ca872a8035e603439bc7c2ada9951256bf7752`）：'选项：A 保持 42；B 提单页单独 44（给 NavBar 加高度档位或页面自己画标题行）。建议：A（与 ddds、订单详情帧一致，改动最小）。' +
- `tools/governance/src/seeds-phase5.ts`:377（`1e52b20642f3c788e9d4a15974dbd275ed3c4c67e6c16dec342a86bbf0b8c8f7`）：'现状：OrderTimeline 是阶段 5 自创的楼层，没有设计来源（ddds 与 Figma 订单详情帧 AJikPirZmrpaP59L6Gqhnn 25708:175995 都没有时间轴）；接手 T13 按帧重做订单详情页后，没有任何页面使用它。' +
- `packages/blocks/test/browser/touch-targets.test.tsx`:79（`cf7881c298618294e5cf46724e3f781bec81098b2416eff4c0512538d95b614e`）：reason: '搜索条视觉高 32px，与下面的分类行只隔 5px（ddds 分类页.tsx:261），纵向扩展的下沿会被分类行抢走（§8.3）。横向已超过 44px',
- `packages/blocks/test/browser/touch-targets.test.tsx`:86（`7f20bc6fea09b841e05569da2f24e42310f6488ef79e55faf4d5017a4dd71ab6`）：reason: '三级胶囊行祖先 overflow-x-auto 会纵向裁剪，胶囊之间只隔 space.6（ddds 分类页.tsx:420），视觉约 38×22，两向都扩不到 44px（§8.3/§8.4）',
- `packages/blocks/test/browser/touch-targets.test.tsx`:91（`fb05e46110ad060c9e631fcd05b0cf839ec960a578343ef6b127ffa67bb161cb`）：reason: '同上，胶囊视觉高 22px（ddds 分类页.tsx:431），横向已超过 44px',
- `packages/blocks/test/browser/touch-targets.test.tsx`:123（`7cc9a699a723dbf7437beab2a4ea83d4950549e318ef58ef6c07778c14d7647b`）：ProfileHeader: [{ match: '设置', allowMisses: 2, reason: '设置与通知两个 22px 图标只隔 space.15（ddds 我的.tsx:228），中心距 37px，两个 44px 热区横向必然重叠，设置热区右侧 2 个探针落在通知按钮上（§8.3）' }],

## 排除的历史记录目录（tools/structure/test/current-files.ts 的 HISTORY）

| 目录 | 是什么 | 文件数 | 其中提到旧仓库名的 |
|---|---|---|---|
| `docs/superpowers/` | 各阶段的方案、计划、评审、报告与证据（过程记录） | 1730 | 369 |
| `docs/handoff/` | 交接记录 | 2 | 2 |
| `governance/census/` | 已提交的普查目录 | 28 | 14 |
| `governance/decisions/` | 已决定项（只经 pnpm governance CLI 写入） | 4 | 2 |
| `governance/pending/` | 待确认项（只经 pnpm governance CLI 写入） | 6 | 3 |
| `governance/evidence/` | 治理决定引用的证据原文 | 2 | 2 |

governance/ 只排除这四个记录目录，governance/ 根目录以后新增的说明文件照常检查。

### 按文件列出：排除范围里提到旧仓库名的文件

**`docs/superpowers/`**（369 个）

- `docs/superpowers/plans/2026-09-24-phase0-census.md`
- `docs/superpowers/plans/2026-09-25-phase1-pdp-slice.md`
- `docs/superpowers/plans/2026-09-26-phase2-tokens.md`
- `docs/superpowers/plans/2026-09-27-phase3-ui-components.md`
- `docs/superpowers/plans/2026-09-28-phase4-biz-blocks.md`
- `docs/superpowers/plans/2026-09-29-phase4-5-fixes.md`
- `docs/superpowers/plans/2026-09-30-phase4-5-takeover.md`
- `docs/superpowers/reports/2026-09-25-phase1-acceptance.md`
- `docs/superpowers/reports/2026-09-26-phase2-acceptance.md`
- `docs/superpowers/reports/2026-09-28-phase3-acceptance.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/README.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/component-standard.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/fix-wave-report.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/fix-wave.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/global-constraints.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/phase3-decisions.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/progress.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-10-brief.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-10-fix1-brief.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-10-report.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-10-rulings.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-11-brief.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-11-fix1-brief.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-11-report.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-11-rulings.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-12-brief.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-12-report.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-12-rulings.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-13-brief.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-13-rulings.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-13a-fix1-brief.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-13a-report.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-13b-report.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-14-brief.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-14-report.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-14-rulings.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-15-report.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-15-rulings.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-4-report.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-5-brief.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-5-fix1-brief.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-5-report.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-5-rulings.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-6-brief.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-6-fix1-brief.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-6-report.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-6-rulings.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-7-brief.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-7-fix1-brief.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-7-report.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-7-rulings.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-8-brief.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-8-fix1-brief.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-8-report.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-8-rulings.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-9-brief.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-9-report.md`
- `docs/superpowers/reports/2026-09-28-phase3-evidence/task-9-rulings.md`
- `docs/superpowers/reports/2026-09-29-docs-heroui-shell-acceptance.md`
- `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md`
- `docs/superpowers/reports/2026-09-29-phase4-5-fix-wave.md`
- `docs/superpowers/reports/2026-09-29-phase4-5-review.md`
- `docs/superpowers/reports/2026-09-29-phase4-acceptance.md`
- `docs/superpowers/reports/2026-09-29-phase5-acceptance.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-reacceptance-evidence/ra-logs/ddds-md5.txt`
- `docs/superpowers/reports/2026-09-30-phase4-5-reacceptance-evidence/ra-logs/table-verify.txt`
- `docs/superpowers/reports/2026-09-30-phase4-5-reacceptance-evidence/ra-logs/x3-governance-phases.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-reacceptance-evidence/scripts/ra-verify-table.py`
- `docs/superpowers/reports/2026-09-30-phase4-5-reacceptance.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/scripts/t02-baselines-table.mjs`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/scripts/t03-facts-grep.sh`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/scripts/t09-provenance-candidates.mjs`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/scripts/t14-verify-counterproof.sh`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/scripts/verify-table.mjs`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t01-gates/baseline/g09-docs-build.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t01-gates/baseline/g10-governance-check-p1.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t01-gates/baseline/g10-governance-check-p2.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t01-gates/baseline/g10-governance-check-p3.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t01-gates/final/g09-docs-build.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t01-gates/final/g10-governance-check-p1.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t01-gates/final/g10-governance-check-p2.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t01-gates/final/g10-governance-check-p3.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t01-gates/fix1/screenshot-counts.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t02-device/README.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t02-device/baselines-run/1-ui-browser-before-u.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t02-device/baselines.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t02-device/classify.txt`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t02-device/docs-prod-build.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t02-device/gates/g09-docs-build.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t02-device/gates/g10-governance-check-p1.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t02-device/gates/g10-governance-check-p2.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t02-device/gates/g10-governance-check-p3.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t02-device/right-margin.txt`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t03-governance/cli/15-check-p3.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t03-governance/facts/facts-grep.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t03-governance/fix1/cli/04-check-p2.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t03-governance/fix1/tdd/1-red-mirror-reordered.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t03-governance/fix1/verify/2-governance-check-p1.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t03-governance/fix1/verify/2-governance-check-p2.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t03-governance/fix1/verify/2-governance-check-p3.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t03-governance/gates/g09-docs-build.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t03-governance/gates/g10-governance-check-p1.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t03-governance/gates/g10-governance-check-p2.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t03-governance/gates/g10-governance-check-p3.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t03-governance/tdd/1-red-status-pass.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t04-guards/baselines/baselines.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t04-guards/cli/01-check-p2-before.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t04-guards/cli/03-check-p2-after.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t04-guards/cli/06-check-p5-pending.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t04-guards/cli/07-resolve-touchTargetExceptions.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t04-guards/fix1/gates/g09-docs-build.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t04-guards/fix1/gates/g10-governance-check-p1.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t04-guards/fix1/gates/g10-governance-check-p2.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t04-guards/fix1/gates/g10-governance-check-p3.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t04-guards/gates/g09-docs-build.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t04-guards/gates/g10-governance-check-p1.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t04-guards/gates/g10-governance-check-p2.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t04-guards/gates/g10-governance-check-p3.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t04-guards/tdd/1-red-governance.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t05-overlay-placeholders/README.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t05-overlay-placeholders/gates/g09-docs-build.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t05-overlay-placeholders/gates/g10-governance-check-p1.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t05-overlay-placeholders/gates/g10-governance-check-p2.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t05-overlay-placeholders/gates/g10-governance-check-p3.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t05-overlay-placeholders/red-page.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t05-overlay-placeholders/sources-verify.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t06-ai/gates/g09-docs-build.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t06-ai/gates/g10-governance-check-p1.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t06-ai/gates/g10-governance-check-p2.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t06-ai/gates/g10-governance-check-p3.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t07-interactions/README.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t07-interactions/gates/g09-docs-build.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t07-interactions/gates/g10-governance-check-p1.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t07-interactions/gates/g10-governance-check-p2.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t07-interactions/gates/g10-governance-check-p3.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t07-interactions/red-t6-leftovers.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t08-visual/README.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t08-visual/baselines.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t08-visual/gates/g09-docs-build.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t08-visual/gates/g10-governance-check-p1.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t08-visual/gates/g10-governance-check-p2.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t08-visual/gates/g10-governance-check-p3.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t08-visual/mutation-provenance.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t08-visual/red-t8.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t09-profile-assets/README.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t09-profile-assets/baselines.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t09-profile-assets/fix1/gates/g09-docs-build.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t09-profile-assets/fix1/gates/g10-governance-check-p1.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t09-profile-assets/fix1/gates/g10-governance-check-p2.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t09-profile-assets/fix1/gates/g10-governance-check-p3.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t09-profile-assets/fix1/mutation-adrow.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t09-profile-assets/fix1/red-prompt.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t09-profile-assets/gates/g09-docs-build.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t09-profile-assets/gates/g10-governance-check-p1.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t09-profile-assets/gates/g10-governance-check-p2.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t09-profile-assets/gates/g10-governance-check-p3.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t09-profile-assets/governance/resolve-touch.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t09-profile-assets/t8-minor3-mutation.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t09-profile-assets/tdd/red-blocks-browser.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t09-profile-assets/tdd/red-provenance.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t10-figma/fix1/gates/g09-docs-build.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t10-figma/fix1/gates/g10-governance-check-p1.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t10-figma/fix1/gates/g10-governance-check-p2.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t10-figma/fix1/gates/g10-governance-check-p3.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t10-figma/gates/g09-docs-build.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t10-figma/gates/g10-governance-check-p1.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t10-figma/gates/g10-governance-check-p2.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t10-figma/gates/g10-governance-check-p3.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t11-order-blocks/README.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t11-order-blocks/gates/g09-docs-build.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t11-order-blocks/gates/g10-governance-check.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t11-order-blocks/tdd/red-governance-seeds.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t11-order-blocks/tdd/red-provenance.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t12-checkout/fix1/gates/g10-governance.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t12-checkout/fix1/gates/g9-docs-build.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t12-checkout/gates/g10-governance.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t12-checkout/gates/g9-docs-build.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t12-checkout/tdd/red-provenance.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t13-order-detail/README.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t13-order-detail/gates/g09-docs-build.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t13-order-detail/gates/g10-governance-check-p1.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t13-order-detail/gates/g10-governance-check-p2.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t13-order-detail/gates/g10-governance-check-p3.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t13-order-detail/tdd/red-provenance.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/README.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/fix1/gates/g09-docs-build.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/fix1/gates/g10-governance-check-p1.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/fix1/gates/g10-governance-check-p2.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/fix1/gates/g10-governance-check-p3.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/fix1/gates/g13-verify-table.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/gates/g09-docs-build.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/gates/g10-governance-check-p1.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/gates/g10-governance-check-p2.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/gates/g10-governance-check-p3.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/gates/g13-verify-table.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/manual-check.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/verify.txt`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15b-fixes/README.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15b-fixes/b/gates/g09-docs-build.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15b-fixes/b/gates/g10-governance-check-p1.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15b-fixes/b/gates/g10-governance-check-p2.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15b-fixes/b/gates/g10-governance-check-p3.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15b-fixes/b/red-p9.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15b-fixes/baselines.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15b-fixes/counterproof-sidebar-keyboard.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15b-fixes/gates/g10-governance-phase1.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15b-fixes/gates/g10-governance-phase2.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15b-fixes/gates/g10-governance-phase3.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15b-fixes/gates/g13-verify-table.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15b-fixes/gates/g9-docs-build.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15b-fixes/green-blocks-ddds-restore.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15b-fixes/red-blocks-ddds-restore.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15b-fixes/verify.txt`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15fix/gates/g09-docs-build.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15fix/gates/g10-governance-check-p1.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15fix/gates/g10-governance-check-p2.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15fix/gates/g10-governance-check-p3.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15fix/red-2-stub.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/click-through-593ad0d.txt`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/click-through-5c67b69-before-empty-state.txt`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/click-through-run1-before-fixes.txt`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/click-through.txt`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/components.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/gates-593ad0d/g09-docs-build.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/gates-593ad0d/g10-governance-check-p1.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/gates-593ad0d/g10-governance-check-p2.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/gates-593ad0d/g10-governance-check-p3.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/gates/g09-docs-build.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/gates/g10-governance-check-p1.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/gates/g10-governance-check-p2.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/gates/g10-governance-check-p3.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/process/final-review.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/process/progress.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/process/task-T12-review.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/process/task-T13-review.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/process/task-T14-review.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/process/task-T15bA-review.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/process/task-T2-rereview-1.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/process/task-T2-review.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/process/task-T3-rereview-1.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/process/task-T3-review.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/process/task-T4-rereview-1.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/process/task-T4-review.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/process/task-T5-review.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/process/task-T6-review.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/process/task-T7-review.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/process/task-T8-review.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/process/task-T9-review.md`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/red-category-sidebar-shadow.log`
- `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t16-final/verify-table.txt`
- `docs/superpowers/reports/2026-10-08-phase4-5-takeover-acceptance.md`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/README.md`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/figma-map.md`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/final-grep.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/fix1/figma-file-check.md`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/fix1/i1-green-figma-nodes.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/fix1/i1-key-changes.txt`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/fix1/i1-red-figma-nodes.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/fix1/i2-remaining-design-mentions.txt`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/fix1/i2-scan-after.txt`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/fix1/i2-scan-before.txt`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/fix1/i3-new-guard-fails-on-counterexamples.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/fix1/i3-red-old-guard-passes.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/gates/arch.txt`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/gates/g00-install.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/gates/g01-tokens-build.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/gates/g01b-tokens-build-diff.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/gates/g02-typecheck.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/gates/g02b-manifest-before-test.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/gates/g03-test.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/gates/g04-lint-tokens.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/gates/g05-check-pages.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/gates/g06-manifest.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/gates/g07-export-pd.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/gates/g08-export-all.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/gates/g09-docs-build.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/gates/g10-governance-check-p0.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/gates/g10-governance-check-p1.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/gates/g10-governance-check-p2.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/gates/g10-governance-check-p3.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/gates/g10-governance-check-p4.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/gates/g10-governance-check-p5.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/gates/g11-tokens-coverage.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/gates/g11b-coverage-diff.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/gates/g12-git-status.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/gates/g12b-failure-screenshots.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/gates/run.out`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/home-empty-test.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/lookup-filekeys.txt`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/lookup-notes.txt`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part1/blocks-restore.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part1/coverage-diff-normalized.txt`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part1/docs-coverage-page.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part1/green-figma-tools.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part1/grep-read-paths.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part1/guard-after-part1.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part1/proxy-run-test.diff`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part1/red-guard.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part1/red-proxy-run.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part1/tokens-coverage.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part1/typecheck-all.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part1/typecheck-figma-tools.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part2-apps/green-structure.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part2-biz/spot-check.md`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part2-biz/test-biz.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part2-biz/typecheck-biz.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part2-blocks/spot-check.md`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part2-blocks/test-blocks.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part2-blocks/typecheck-blocks.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part2-page/ai-prompt-length.txt`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part2-page/check-pages.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part2-page/green-sources.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part2-page/manifest.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part2-page/red-sources.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part2-page/spot-check.md`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part2-page/test-page.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part2-page/typecheck-page.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part2-tokens/green-provenance.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part2-tokens/green-tokens-tests.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part2-tokens/red-provenance.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part2-tokens/spot-check.md`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part2-tokens/tokens-build.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part2-tokens/value-check.txt`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part2-ui/spot-check.md`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part2-ui/test-ui.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/part2-ui/typecheck-ui.log`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/rewrite-list.md`
- `docs/superpowers/reports/2026-10-09-decouple-ddds-evidence/whitelist.md`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/baseline/governance-check-p1.log`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/baseline/governance-check-p2.log`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/baseline/governance-check-p3.log`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/baseline/verify-table.log`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/gates/g09-docs-build.log`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/gates/g10-governance-check-p1.log`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/gates/g10-governance-check-p2.log`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/gates/g10-governance-check-p3.log`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/gates/g13-verify-table.log`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/governance/after-seed-check-p1.log`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/governance/after-seed-check-p2.log`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/governance/after-seed-check-p3.log`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/governance/before-seed-check-p1.log`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/governance/before-seed-check-p2.log`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/governance/before-seed-check-p3.log`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/review-fix/after-seed-check-p1.log`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/review-fix/after-seed-check-p2.log`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/review-fix/after-seed-check-p3.log`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/review-fix/before-seed-check-p1.log`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/review-fix/gates/g09-docs-build.log`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/review-fix/gates/g10-governance-check-p1.log`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/review-fix/gates/g10-governance-check-p2.log`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/review-fix/gates/g10-governance-check-p3.log`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/review-fix/gates/g13-verify-table.log`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/review/reference-scan.txt`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/ruling/after-seed-check-p1.log`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/ruling/after-seed-check-p2.log`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/ruling/after-seed-check-p3.log`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/ruling/before-seed-check-p1.log`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/ruling/gates/g09-docs-build.log`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/ruling/gates/g10-governance-check-p1.log`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/ruling/gates/g10-governance-check-p2.log`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/ruling/gates/g10-governance-check-p3.log`
- `docs/superpowers/reports/2026-10-09-drop-component-values-evidence/ruling/gates/g13-verify-table.log`
- `docs/superpowers/roadmap.md`
- `docs/superpowers/specs/2026-09-24-ds-architecture-design.md`
- `docs/superpowers/specs/2026-09-25-phase1-pdp-slice-design.md`
- `docs/superpowers/specs/2026-09-26-phase2-tokens-design.md`
- `docs/superpowers/specs/2026-09-27-phase3-ui-components-design.md`
- `docs/superpowers/specs/2026-09-28-phase4-biz-blocks-design.md`
- `docs/superpowers/specs/2026-09-29-phase5-pages-ai-design.md`

**`docs/handoff/`**（2 个）

- `docs/handoff/2026-09-28-antigravity-handoff.md`
- `docs/handoff/STATUS.md`

**`governance/census/`**（14 个）

- `governance/census/2026-09-26-proxy-3/coverage.md`
- `governance/census/2026-09-26-proxy-3/report.html`
- `governance/census/2026-09-26-proxy-3/report.md`
- `governance/census/2026-09-26-proxy-3/sources.json`
- `governance/census/2026-09-26-proxy-3/values.json`
- `governance/census/2026-09-26-proxy-5/report.html`
- `governance/census/2026-09-26-proxy-5/report.md`
- `governance/census/2026-09-26-proxy-5/sources.json`
- `governance/census/2026-09-26-proxy-5/values.json`
- `governance/census/2026-09-26-proxy/coverage.md`
- `governance/census/2026-09-26-proxy/report.html`
- `governance/census/2026-09-26-proxy/report.md`
- `governance/census/2026-09-26-proxy/sources.json`
- `governance/census/2026-09-26-proxy/values.json`

**`governance/decisions/`**（2 个）

- `governance/decisions/phase-2.json`
- `governance/decisions/phase-5.json`

**`governance/pending/`**（3 个）

- `governance/pending/phase-1.json`
- `governance/pending/phase-2.json`
- `governance/pending/phase-3.json`

**`governance/evidence/`**（2 个）

- `governance/evidence/phase-2-exceptions.md`
- `governance/evidence/phase-3-candidates.md`
