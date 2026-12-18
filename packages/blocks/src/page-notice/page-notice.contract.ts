import { z } from 'zod'
import { noticeBarContract } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

/** 页面通知条楼层（接手 T12 新建）：把 ui NoticeBar 放进页面内容列，左右与上方留页面边距（P3-R15）。
 * 视觉源：Figma AJikPirZmrpaP59L6Gqhnn 提单页帧 25720:188895 的「通知条」实例 25720:188906（组件 10139:52293
 * 「左边=icon+文字信息, 右边=关闭, 颜色=白色」）→ NoticeBar type="white"。参数就是 NoticeBar 的数据参数，外加 `visible`（关闭后由页面变量收起）。 */
export const pageNoticeProps = noticeBarContract.props.extend({
  visible: z.boolean().default(true).meta({
    label: '是否显示',
    description: '默认显示；页面把它绑到页面变量（如 { "$var": "noticeVisible" }），closePress 时 set 为 false，通知条就收起（不渲染任何内容）',
  }),
})

export const pageNoticeDef = blockDef({
  name: 'PageNotice',
  label: '页面通知条',
  version: '1.0.0',
  status: 'draft',
  summary: '页面内容列里的一条通知（ui NoticeBar），左右与上方留页面边距；可关闭、可带按钮。提单页按 Figma 通知条 10139:52293「颜色=白色」，订单详情按 10079:54927（white-neutral + close-first）',
  source: 'packages/blocks/src/page-notice',
  props: pageNoticeProps,
  slots: ['content'],
  events: [
    { name: 'closePress', label: '点关闭图标' },
    { name: 'actionPress', label: '点右侧按钮（actionText 有值时才有）' },
  ] as const,
  variants: [
    {
      name: 'default',
      label: '提单页帧（白色、可关闭，25720:188906）',
      // 文案取 Figma 文字层 I25720:188906;4566:38521 的层名：帧里这一层的内容是防疫时期文案「疫情期间订单激增…」（Q9 取 B：结构保留、示例与 mock 换中性文案），
      // 层名本身就是这条通知原本的中性文案
      props: { type: 'white', iconName: 'Notice', text: '开启消息通知，及时获取订单配送信息' },
    },
    {
      name: 'white-neutral-close-first',
      label: '订单详情帧（白色、左关闭右按钮，25708:176002）',
      // 接手 T13：Figma 通知条 10079:54927「左边=关闭+文字信息, 右边=按钮, 颜色=白色」，文案与按钮取帧实例原文（I25708:176002;4566:38493、;4566:38494）
      props: { type: 'white-neutral', layout: 'close-first', text: '开启消息通知，及时获取订单配送信息', actionText: '去开启' },
    },
    {
      name: 'with-action',
      label: '带按钮（ui NoticeBar green-card 类型）',
      props: { type: 'green-card', text: '剩28天到期，续费平均省1728元/年', actionText: '去续费' },
    },
    // 空态不适用：`visible=false` 时楼层直接不渲染任何内容（见 index.tsx），没有可截图的画面，未补
    {
      // 多状态：important 类型（不可关闭），补齐现有示例没覆盖的两种 type
      name: 'important',
      label: '重要通知（important 类型，不可关闭）',
      props: { type: 'important', iconName: 'Notice', text: '开启消息通知，及时获取订单配送信息', closable: false },
    },
    {
      // 多状态：general 类型（默认深色底），文案取 ui NoticeBar 契约里 general 变体的原文
      name: 'general',
      label: '一般通知（general 类型）',
      props: { type: 'general', text: '12:06前您可在「我的订单」中追加商品' },
    },
    {
      // 异常：文案超出宽度时停顿滚动（文案取 ui NoticeBar 契约里 marquee 变体的原文）
      name: 'marquee',
      label: '长文案滚动（异常）',
      props: { type: 'white', iconName: 'Notice', text: '12:06前您可在「我的订单」中追加商品，满 99 元免运费，更多优惠活动请前往活动页查看' },
    },
  ],
})

export default pageNoticeDef
