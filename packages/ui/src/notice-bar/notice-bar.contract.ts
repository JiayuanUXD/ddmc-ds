import { z } from 'zod'
import { defineContract } from '../contract/index.js'
import { ICON_NAMES } from '../icon/names.js'
import { noticeBarMeta } from './notice-bar.meta.js'

const TYPES = ['general', 'important', 'green-card', 'white', 'white-neutral'] as const
const LAYOUTS = ['default', 'close-first'] as const

export const noticeBarContract = defineContract({
  ...noticeBarMeta,
  label: '通知条',
  layer: 'ui',
  status: 'stable',
  summary: '页面顶部通知条，传递系统消息、活动提醒、会员续费等信息',
  source: 'packages/ui/src/notice-bar',
  figma: { file: 'An7YbG0EWIpL2ha3r1Wd0B', node: '8284:16421' },
  props: z.object({
    type: z.enum(TYPES).optional().meta({
      label: '类型',
      description:
        '设计稿 NoticeBar「类型」变体的子集（task-9-brief.md 只落地一般/重要/绿卡三种）：general=深色底白字（原「一般」，默认），important=浅黄底深黄棕字（原「重要」；浅色文字取 notice-bar.important-text，夜间保持警示黄），green-card=浅灰底深字（原「绿卡」）。「红包」「倒计时」两种未落地（需要倒计时实时刷新与专属图片资源，超出本任务静态展示范围，见 rules.md）。' +
        'white=白底品牌绿字、r=12、内边距 9、高 34（接手 T12 新增：Figma AJikPirZmrpaP59L6Gqhnn 通知条组件 10139:52293「颜色=白色」，提单页帧实例 25720:188906）。' +
        'white-neutral=白底深灰字（接手 T13 新增：Figma 通知条组件 10079:54927「颜色=白色」的配色，订单详情帧实例 25708:176002；2026-10-28 从 white-button 拆出，原 white-button 迁移为 type=white-neutral + layout=close-first，不留别名）。' +
        '2026-10-28 起 type 只管配色；白色两种（white / white-neutral）自带白色卡片外框（r=12、内边距 9），深色/浅灰三种用通栏外框',
    }),
    layout: z.enum(LAYOUTS).optional().meta({
      label: '排版',
      description:
        'default=图标·文字·按钮·关闭（默认，现状）；close-first=关闭在最左、不画左侧图标（iconName / imageSrc 不生效）、文字 14、右侧渐变按钮（actionText）高 24、内边距上下 6 左右 9、高 36' +
        '（接手 T13：Figma 通知条组件 10079:54927「左边=关闭+文字信息, 右边=按钮, 颜色=白色」，订单详情帧实例 25708:176002；2026-10-28 从原 type=white-button 拆出）。' +
        '只有 type=white-neutral 有 close-first 的设计稿；其它配色搭 close-first 时退回 default 排版（开发环境控制台提示一次），不会画出没有设计稿的组合',
    }),
    text: z.string().meta({ label: '文案', description: '单行展示，不换行；超出宽度时停顿滚动（开头停住、匀速滚到末尾、末尾停住、回到开头；完整滚 notice-bar.marquee-rounds 轮（暂定 3）后停在开头，恢复省略号；速度、停顿、轮数都是暂定值）。没超出宽度、或用户开了「减少动态效果」时，超出部分用省略号截断' }),
    iconName: z
      .enum(ICON_NAMES as unknown as [string, ...string[]])
      .optional()
      .meta({ label: '左侧图标名', description: '适用于 type=general/important；与 imageSrc 同时传入时 imageSrc 优先' }),
    imageSrc: z.string().optional().meta({ label: '左侧图片地址', description: '适用于 type=general 的自定义图，以及 green-card 的会员卡 logo；绿卡态显示为 30px 圆形，其余 18px' }),
    actionText: z.string().optional().meta({ label: 'CTA 按钮文案', description: '传入时才画出按钮（如"去续费"）；不传则不显示，与是否有 onActionPress 无关' }),
    closable: z.boolean().optional().meta({ label: '可关闭', description: '是否画出关闭图标，默认 true；与是否有 onClose 无关——onClose 缺席时图标仍画出但不可交互' }),
    closeAriaLabel: z
      .string()
      .optional()
      .meta({ label: '关闭图标无障碍名称', description: '关闭图标本身只是一个裸 Close 图标，没有可读文字；默认「关闭通知」，可覆盖（CONVENTIONS.md §5，Track B 收口）' }),
  }),
  callbacks: [
    {
      name: 'onActionPress',
      label: 'CTA 按钮点击回调',
      description: '点击/键盘激活 CTA 按钮时触发；缺席时按钮区域不可交互（OptionalPressable），仅当 actionText 有值时才有意义（原名 onAction）',
    },
    { name: 'onClose', label: '关闭回调', description: '点击/键盘激活关闭图标时触发；缺席时关闭图标不可交互（OptionalPressable），无障碍名称取 closeAriaLabel（默认「关闭通知」）' },
  ],
  variants: [
    { name: 'general', label: '一般（默认，深色底）', props: { text: '12:06前您可在「我的订单」中追加商品' } },
    { name: 'general-icon', label: '一般 + 图标', props: { text: '您有新的系统消息', iconName: 'Notice' } },
    { name: 'important', label: '重要 + 图标（不可关闭）', props: { type: 'important', text: '请在截止时间前完成支付', iconName: 'Notice', closable: false } },
    { name: 'green-card', label: '绿卡续费（CTA + 可关闭）', props: { type: 'green-card', text: '剩28天到期，续费平均省1728元/年', actionText: '去续费' } },
    { name: 'white', label: '白色（提单页，Figma 10139:52293）', props: { type: 'white', iconName: 'Notice', text: '开启消息通知，及时获取订单配送信息' } },
    {
      name: 'white-neutral-close-first',
      label: '白色·左关闭右按钮（订单详情，Figma 10079:54927）',
      props: { type: 'white-neutral', layout: 'close-first', text: '开启消息通知，及时获取订单配送信息', actionText: '去开启' },
    },
    { name: 'marquee', label: '文案过长时自动滚动', props: { text: '12:06前您可在「我的订单」中追加商品，满 99 元免运费，更多优惠活动请前往活动页查看' } },
    {
      name: 'no-callbacks',
      label: '无回调（mockup：CTA 与关闭均不可交互）',
      props: { type: 'green-card', text: '示例：没有 onActionPress/onClose 时不可交互', actionText: '去续费', closable: true },
    },
  ],
})
