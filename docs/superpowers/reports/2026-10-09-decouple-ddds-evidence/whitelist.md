# 解耦守卫白名单（tools/structure/test/independent-repo.test.ts）

## 整个文件放行（治理种子文字，历史决定与待确认项原文；改一个字会让 pnpm governance check 报漂移或让已决定项回到待确认）

| 文件 | 行 | 理由 |
|---|---|---|
| `tools/governance/src/seeds-phase1.ts` | 52 | 种子原文（见守卫 ALLOWLIST 的说明） |
| `tools/governance/src/seeds-phase3.ts` | 48,68,76,85,103,104,106 | 种子原文（见守卫 ALLOWLIST 的说明） |
| `tools/governance/src/seeds-phase5.ts` | 64,65,71,72,74,86,87,119,124,248,249,250,260,261,269,293,363,365,377 | 种子原文（见守卫 ALLOWLIST 的说明） |

## 逐行放行

| 文件 | 行 | 理由 |
|---|---|---|
| `packages/blocks/test/browser/touch-targets.test.tsx` | 79,86,91,123 | 触控热区例外的 reason 字符串必须与 seeds-phase5.ts 的 TOUCH_TARGET_EXCEPTIONS 逐字相同（tools/governance/test/seeds-phase5.test.ts 逐条比对）；守卫只放行原文也出现在种子文件里的 reason 行 |

## 种子里提到旧仓库的位置（原文摘录，未改）

- `tools/governance/src/seeds-phase1.ts`:52:      `阶段 0 的真实普查因等待设计负责人提供 Figma 令牌尚未执行（任务被阻塞），阶段 1 全部设计变量先取旧仓库 ddds
- `tools/governance/src/seeds-phase3.ts`:48:      '无障碍/色调钩子，改为自研并 1:1 还原 ddds 弹窗（P3-R18）；Menu 从一开始就按方案 §2 的决定不封装（ddds 里是' +
- `tools/governance/src/seeds-phase3.ts`:68:      '(a) 视觉已与 ddds 逐项对照（证据是各任务报告里的对照表，或阶段 1 证据；找不到对照证据即为 draft）；' +
- `tools/governance/src/seeds-phase3.ts`:76:      '「完全没有 ddds/Figma 视觉来源的抽象组件（如 Pressable）是否也要受此规则约束」这一悬而未决的问题。',
- `tools/governance/src/seeds-phase3.ts`:85:      '阶段 3 新增了 8 个不在 Figma 图标库（DDMC APP UI Kits 组件库）里的图标族，全部是按 ddds 源码几何路径重新' +
- `tools/governance/src/seeds-phase3.ts`:103:      '阶段 3 有三处主会话代为裁决的视觉归一化，与 Figma/ddds 原始设计有可感知的像素级出入：' +
- `tools/governance/src/seeds-phase3.ts`:104:      'P3-R8——标题栏购物车角标统一为 Badge 小号（12px/10px），不保留 ddds 标题栏自绘的 14px/9px semibold，' +
- `tools/governance/src/seeds-phase3.ts`:106:      'P3-R13——促销栏的标签统一为 Tag 的 18 尺寸（Figma 组件库有依据，但 ddds 标签本身只定义 4 种尺寸，促销栏' +
- `tools/governance/src/seeds-phase5.ts`:64:    reason: '搜索条视觉高 32px，与下面的分类行只隔 5px（ddds 分类页.tsx:261），纵向扩展的下沿会被分类行抢走（§8.3）。
- `tools/governance/src/seeds-phase5.ts`:65:    note: '接手整修 A 按 ddds 分类页.tsx:261 把搜索区上下内边距由 2 改为 5 后改写原因（原文：与下面的分类行紧邻）',
- `tools/governance/src/seeds-phase5.ts`:71:    reason: '三级胶囊行祖先 overflow-x-auto 会纵向裁剪，胶囊之间只隔 space.6（ddds 分类页.tsx:420），视觉约 38×22，两向都扩
- `tools/governance/src/seeds-phase5.ts`:72:    note: '接手整修 A 按 ddds 分类页.tsx 还原三级标签（高 22、间距 6）后改写原因里的数字（原文：胶囊之间只隔 space.2�
- `tools/governance/src/seeds-phase5.ts`:74:  { block: 'CategoryView', match: '崇明好菜', axis: 'height', reason: '同上，胶囊视觉高 22px（ddds 分类页.tsx:431），横向已超过 44px',
- `tools/governance/src/seeds-phase5.ts`:86:    reason: '设置与通知两个 22px 图标只隔 space.15（ddds 我的.tsx:228），中心距 37px，两个 44px 热区横向必然重叠，设置热区
- `tools/governance/src/seeds-phase5.ts`:87:    note: '接手 T9 按 ddds 重做「我的」页后按新布局改写原因（原因原文：设置图标贴着头像行的上沿，热区上沿落在同�
- `tools/governance/src/seeds-phase5.ts`:119:  '已按 Q4 A 删除（设计负责人授权按推荐执行，接手 T9）：ddds src/dev/pages/我的.tsx 只有过期会员态（文件第 2 行注释）
- `tools/governance/src/seeds-phase5.ts`:124:  '删除后 ProfileHeader 只剩 ddds 的过期会员态（契约 default 一个变体，没有状态开关），按 ddds 我的.tsx:179-370 还原；「�
- `tools/governance/src/seeds-phase5.ts`:248:      '§1、§2，节点数据来自复验收证据 ra-logs/figma-nodes.txt）。仓库现状：status-bar.height = 59（ddds 状态栏 mockup 组件的高
- `tools/governance/src/seeds-phase5.ts`:249:      'layout.safe-area.top = 44（ddds DESIGN.md:131）。选项：A 灵动岛 59（保持现状）；B 刘海 44；C StatusBar 两种都做成变体。' +
- `tools/governance/src/seeds-phase5.ts`:250:      '建议：A（改动最小，与 ddds 和较新的组件 19359:27982 一致）。决定前的做法：status-bar.height 59、layout.safe-area.top 44 �
- `tools/governance/src/seeds-phase5.ts`:260:      `${fixWaveTouch.length} 条（D-3 要求逐条提请）；接手 T4 把其中 OrderActionBar 那条的原因按实情改写（原写「Figma 与 ddds 
- `tools/governance/src/seeds-phase5.ts`:261:      '接手 T9 按 ddds 我的.tsx 重做「我的」页后删除 ProfileOrderBelt「全部订单」一条（重做后没有这个目标），ProfileHeade
- `tools/governance/src/seeds-phase5.ts`:269:      '接手整修 A 按 ddds 分类页.tsx 还原 CategoryHeader、CategoryView 后改写三条原因里的数字（搜索区与分类行相隔 5、三级
- `tools/governance/src/seeds-phase5.ts`:293:      '这些在 ddds 全仓库查不到（grep -rn 黑金 ~/App/ddds/src 为空），变量描述原写「来自 ddds 「我的」黑金卡视觉规范」�
- `tools/governance/src/seeds-phase5.ts`:363:      '现状：订单详情帧的 TitleBar（AJikPirZmrpaP59L6Gqhnn 25708:176038）高 42，与 ddds 标题栏（src/components/标题栏/标题栏.tsx:4�
- `tools/governance/src/seeds-phase5.ts`:365:      '选项：A 保持 42；B 提单页单独 44（给 NavBar 加高度档位或页面自己画标题行）。建议：A（与 ddds、订单详情帧一�
- `tools/governance/src/seeds-phase5.ts`:377:      '现状：OrderTimeline 是阶段 5 自创的楼层，没有设计来源（ddds 与 Figma 订单详情帧 AJikPirZmrpaP59L6Gqhnn 25708:175995 都没�
