// 阶段 3 的固定待确认项。与阶段 2 的 scale.*（由 `pnpm census proxy` 从普查结果自动生成）不同，
// 这里的六项都是没有普查产物可以自动生成、需要设计负责人另外确认的静态文案（阶段方案 §6、任务简报
// 第 2 条）：候选组件识别的替代做法、契约 v2 迁移确认、antd 封装组件名单与退出条件、组件 status
// 标注规则、衍生图标族（非 Figma 图标库资产）、以及三处可能想推翻的视觉归一化裁决。
// 都是静态文案、不读任何构建产物，可以像阶段 2 一样直接放进对象字面量（不需要阶段 1 那种懒加载 getter）。
import type { PendingItem } from './pending.js'

export const PHASE_3: PendingItem[] = [
  {
    id: 'component.candidates',
    phase: 3,
    kind: 'component',
    title: '候选组件识别',
    summary:
      '代理普查的结构指纹没有产生候选组件（governance/census/2026-09-26-proxy-5/structures.json 的 candidates 为空：' +
      '24 份设计上下文各是不同节点，达不到总体方案 §5.4「结构指纹一致且出现 ≥3 次」的门槛）。本阶段的组件优先级' +
      '改用全链路 53 屏的组件使用频次代替（阶段方案 §2、§6），原因、替代做法与局限见 governance/evidence/phase-3-candidates.md。' +
      '真正的候选组件识别（结构指纹聚类）留到 REST 普查到位、pnpm census run 基于全链路页面重新计算后再做；' +
      '发现候选组件后按总体方案 §5.4 的流程处理（设计负责人批量决定：组件化，或维持现状）。',
    ref: 'governance/evidence/phase-3-candidates.md',
  },
  {
    id: 'rules.contractV2Migration',
    phase: 3,
    kind: 'rule',
    title: '契约 v2 迁移确认',
    summary:
      '契约从 v1 一次性迁移到 v2，不留兼容层（阶段方案 §3）：事件带载荷定义（events[].payload，$event 引用按载荷' +
      '字段校验，新增错误编号 E_EVENT_FIELD）；状态改为带中文名的对象（states[].label，可带 props，示例按状态' +
      '自动覆盖）；回调从 props 拆分为独立的 callbacks[]（className/style 不再进契约，只有回调名与中文 label/说明）；' +
      '嵌套参数递归检查每层都有中文 label；新增 source 字段（组件目录，供清单生成与图标子集直接读取，不再靠正则' +
      '猜测目录）；status 如实标注（见 rules.componentStatus）。全部现有 ui/biz/blocks 契约（Task 1）与本阶段新增的' +
      '全部契约均已是 v2；页面配置校验器、清单生成、文档站参数表（参数/回调/事件三块）均已随之更新。设计负责人' +
      '确认这套契约结构是否符合预期，或是否需要进一步调整字段。',
    ref: 'docs/superpowers/specs/2026-09-27-phase3-ui-components-design.md',
  },
  {
    id: 'rules.antdWrappers',
    phase: 3,
    kind: 'rule',
    title: 'antd-mobile 封装组件名单与退出条件',
    summary:
      '总体方案 §5.3 的候选清单（日期选择、级联选择、选择器、下拉刷新、无限滚动、轮播、图片预览、索引栏、' +
      '底部弹出层、对话框、Toast）在阶段 3 逐个确定：最终落地 5 个封装组件——Sheet（antd-mobile Popup，阶段 1）、' +
      'Toast（antd-mobile Toast，阶段 1）、Swiper（antd-mobile Swiper）、ImageViewer（antd-mobile ImageViewer.Multi）、' +
      'InfiniteScroll（antd-mobile InfiniteScroll）。对话框（Dialog）与菜单（Menu）在方案里是候选，但触发了 §5.3 的' +
      '退出条件——「为达到还原效果需要大面积覆盖内部结构，就改为自研，对外接口不变」：antd Dialog 缺少焦点管理/' +
      '无障碍/色调钩子，改为自研并 1:1 还原 ddds 弹窗（P3-R18）；Menu 从一开始就按方案 §2 的决定不封装（ddds 里是' +
      '固定在右上角的简单布局，自研更容易还原）。日期选择、级联选择、选择器、下拉刷新、索引栏这 5 个候选本阶段' +
      '完全未做（YAGNI，方案 §2 的决定），留到阶段 5 页面确实需要时再加（如提单选择时间、地址选择）。每个已落地' +
      '的封装组件都遵守 §5.3 的规则：只有 ui 包依赖 antd-mobile、包装层翻译参数并把设计变量映射到 antd CSS 变量、' +
      '结构覆盖只写在包装层作用域（复合选择器，参照 sheet.css/toast.css）、中文语言包统一由 DeviceProvider 设置、' +
      '都有交互测试（component-standard.md 规则 11：antd 封装组件的浏览器测试独立成文件，避免 antd 全局样式' +
      '污染同文件里其它组件的截图）。设计负责人确认这份名单与退出条件的判断是否符合预期。' +
      '2026-09-30 设计负责人决定（D-6）：日期、级联、选择器等按需封装推迟。推迟的理由（执行方整理的事实，供设计负责人核对）：' +
      '两个页面只有入口、没有选择器的设计细节，原型阶段（D1）以视觉还原与可演示为主。代价：提单页「选择收货地址」「选择配送时段」' +
      '只能打开写明原因的占位浮层，演示不了真实选择；另外 6 个占位浮层同样只说明原因。何时做：设计负责人给出选择器设计，' +
      '或决定按 antd 默认样式封装时。',
    ref: 'docs/superpowers/specs/2026-09-27-phase3-ui-components-design.md',
  },
  {
    id: 'rules.componentStatus',
    phase: 3,
    kind: 'rule',
    title: '组件 status 标注规则',
    summary:
      '契约 v2 的 status 字段如实标注（阶段方案 §3）：ui 层组件必须同时满足三条才能标 stable——' +
      '(a) 视觉已与 ddds 逐项对照（证据是各任务报告里的对照表，或阶段 1 证据；找不到对照证据即为 draft）；' +
      '(b) 示例覆盖每个变体/状态（目录测试强制）；(c) 可交互组件有点击与键盘的浏览器测试。视觉仍含未核实推断的' +
      '组件（如轮播指示器的颜色/尺寸取自最相近的同类证据而非直接测量）同样保持 draft；已有明确裁决记录的视觉' +
      '归一化（如 P3-R8、P3-R13、P3-R18 与已记录的图标尺寸偏差）不因此阻塞 stable。biz、blocks 契约在阶段 3' +
      '一律保持 draft（业务组件与楼层的验收留到阶段 4）。按这条规则逐一核对 packages/ui/src/**/*.contract.ts 的' +
      'status 字段得到的最终结果是 21 个 stable、14 个 draft（35 个 ui 契约全部覆盖），每个 draft 契约的 rules.md' +
      '都有「## 组件状态：draft」小节写明缺什么证据、如何才能转 stable；完整清单见验收记录' +
      '（docs/superpowers/reports/2026-09-28-phase3-acceptance.md）。设计负责人确认这套标准是否符合预期，尤其是' +
      '「完全没有 ddds/Figma 视觉来源的抽象组件（如 Pressable）是否也要受此规则约束」这一悬而未决的问题。',
    ref: 'docs/superpowers/specs/2026-09-27-phase3-ui-components-design.md',
  },
  {
    id: 'component.derivedIconFamilies',
    phase: 3,
    kind: 'component',
    title: '衍生图标族（非 Figma 图标库资产）',
    summary:
      '阶段 3 新增了 8 个不在 Figma 图标库（DDMC APP UI Kits 组件库）里的图标族，全部是按 ddds 源码几何路径重新' +
      '绘制的裸图形，用来替换早期「套用已有带外框/带圆环图标」的近似方案：Minuses（裸横杠，替代步进器减号的' +
      '带外框 Minus，P3-R10，源自 加减号.tsx）、Checks（裸对勾，替代选择按钮的带圆环 Check 2，P3-R12，源自' +
      '选择按钮.tsx 第 46 行）、TriangleUp/TriangleDown（分段筛选器排序箭头，Task 12，避免复用描边/填充不一致的' +
      'Sorter）、Shift/Shift filled/Backspace（键盘 Shift 与删除键的描边/实心两态，P3-R22，源自 键盘.tsx 第 26-47 行）、' +
      'Emoji（键盘表情键，图标库里没有任何笑脸类图形，源自 键盘.tsx 第 49-58 行）。每个族均为 12/16/24/32 四个' +
      '尺寸，几何与描边宽度推导过程见对应组件的 rules.md（stepper、select-button、segmented-filter、keyboard）与' +
      'packages/ui/src/icon/rules.md「组件状态：draft」一节。这些资产目前只存在于代码仓库，Figma 图标库里没有' +
      '对应节点——需要设计负责人二选一：把它们回写进 Figma 图标库使其成为正式资产，或者确认现状（代码是唯一' +
      '来源）可以接受。',
    ref: 'packages/ui/src/icon/rules.md',
  },
  {
    id: 'component.visualNormalizations',
    phase: 3,
    kind: 'component',
    title: '视觉归一化——设计负责人可能想推翻的裁决',
    summary:
      '阶段 3 有三处主会话代为裁决的视觉归一化，与 Figma/ddds 原始设计有可感知的像素级出入：' +
      'P3-R8——标题栏购物车角标统一为 Badge 小号（12px/10px），不保留 ddds 标题栏自绘的 14px/9px semibold，' +
      '比标题栏 Figma 小 2px（推翻代价：加一档 Badge 中号即可恢复）；' +
      'P3-R13——促销栏的标签统一为 Tag 的 18 尺寸（Figma 组件库有依据，但 ddds 标签本身只定义 4 种尺寸，促销栏' +
      '手写的 4/2/12 不在其中），比商详 Figma 内边距多 2px、圆角多 1px、字号小 1px（推翻代价：加一档 Tag 尺寸' +
      '即可恢复）；' +
      'P3-R14——两处 ΔE 2.19、2.61 的浅粉色合并到已有变量，超出取舍规则的自动吸附阈值（<2），人工判定合并，' +
      '颜色有轻微偏移（推翻代价：拆回独立变量）。三条裁决完整的理由与代价见验收记录「决定汇总」' +
      '（docs/superpowers/reports/2026-09-28-phase3-acceptance.md）。这三条本身不是 governance 的决策记录' +
      '（不是用 pnpm governance resolve 做的决定），是组件/设计变量实现里的裁决，推翻需要设计负责人指示具体的' +
      '代码改动，不是一条 resolve 命令能处理的。',
    ref: 'docs/superpowers/reports/2026-09-28-phase3-acceptance.md',
  },
]
