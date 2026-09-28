import { z } from 'zod'
import { defineContract } from '../contract/index.js'
import { ICON_NAMES } from '../icon/names.js'

const BADGE_TYPES = ['count', 'dot', 'text'] as const
const ICON_ASSET_KEYS = ['home', 'category', 'eat', 'rank', 'cart', 'mine'] as const

// 与 Badge 组件的数据形状一致（task-11-rulings.md 裁决 2：「follows the Badge component's data
// shape」）——不重新实现角标视觉，渲染时直接把这里的字段转发给 <Badge>（见 TabBar.tsx）。不包含
// Badge 自己的 bordered/aria-label/className：那些是纯视觉/无障碍覆盖项，TabBar 统一决定（size
// 固定 small，className 固定用来做绝对定位），不需要逐个 tab 单独指定。
const tabBarBadgeSchema = z.object({
  type: z.enum(BADGE_TYPES).optional().meta({
    label: '类型',
    description: '与 Badge 组件的「类型」变体一致：count=数字（默认，对应 ddds 底部导航原本的 badge?: number）、dot=红点、text=文字',
  }),
  count: z.number().optional().meta({ label: '数量', description: 'type="count" 时显示的数值' }),
  max: z.number().optional().meta({ label: '最大值', description: 'type="count" 时，数值超过这个上限显示「<max>+」；默认 99（与 Badge 一致）' }),
  showZero: z.boolean().optional().meta({ label: '数量为 0 时仍显示', description: 'type="count" 且 count 为 0 时，默认不显示；传 true 时仍显示"0"' }),
  text: z.string().optional().meta({ label: '文字内容', description: 'type="text" 时显示的文字' }),
})

const tabBarItemSchema = z.object({
  key: z.string().meta({ label: '标识', description: '传给 onChange 回调，用于识别选中了哪个 tab；也是 value/defaultValue 比对的依据' }),
  label: z.string().meta({
    label: '文案',
    description: '标准 tab 显示在图标下方；`variant:"ai"` 时不显示，改用作该 tab 的 aria-label（fix round 1，P3-R19），因此仍然必填',
  }),
  icon: z
    .enum(ICON_NAMES as unknown as [string, ...string[]])
    .optional()
    .meta({
      label: '图标',
      description:
        '未选中态图标（通用配色路径：标准 tab 除了「精确复刻」的可选项 iconAsset 之外，走这条路径。`variant:"ai"` 的广告位 tab 不适用，可以不传）。ddds 底部导航用多层渐变图形区分选中/未选中态（如首页图标选中时叠加渐变色底），本设计系统的 Icon 是单色线性图标库，没有等价的"选中态专属图案"，选中态改由颜色（icon-brand）区分，见 rules.md「决策：选中态视觉」',
    }),
  selectedIcon: z
    .enum(ICON_NAMES as unknown as [string, ...string[]])
    .optional()
    .meta({ label: '选中态图标', description: '不传则选中态复用 icon，仅通过颜色变化区分选中/未选中；只有在确实需要换一个不同图案时才传（iconAsset 存在时不生效）' }),
  iconAsset: z
    .enum(ICON_ASSET_KEYS)
    .optional()
    .meta({
      label: '精确复刻资产',
      description:
        'fix round 1（P3-R19）：传入后忽略 icon/selectedIcon，改用搬运自 ddds 的原始分层图形按选中/未选中状态精确渲染（30×30，与 ddds 完全一致），仅覆盖 ddds 底部导航实际存在的 6 个标准 tab；不传时走 icon/selectedIcon 的通用配色路径，见 rules.md「决策：iconAsset——精确复刻 ddds 图形」',
    }),
  badge: tabBarBadgeSchema.optional().meta({
    label: '角标',
    description: '传入后叠加在图标右上角，由 <Badge size="small"> 渲染；不传则不显示角标（variant:"ai" 不使用角标）',
  }),
  variant: z
    .enum(['ai'])
    .optional()
    .meta({
      label: '变体',
      description:
        'fix round 1（P3-R19）：不传即标准 tab（图标+文案）。传 "ai" 对应 ddds 的"AI 广告位"（displayType:"全图片"）——38×38 渐变圆+"Ai✦"文字，没有 label/badge，无障碍名称改用 label 做 aria-label；参与和标准 tab 完全相同的 onChange/aria-selected/roving tabindex，见 rules.md「决策：AI 广告位」',
    }),
})

export const tabBarContract = defineContract({
  name: 'TabBar',
  label: '底部导航',
  layer: 'ui',
  version: '1.0.0',
  status: 'stable',
  summary: '应用主框架底部 Tab Bar，全部一级页面共用',
  source: 'packages/ui/src/tab-bar',
  figma: { file: 'An7YbG0EWIpL2ha3r1Wd0B', node: '3908:19561' },
  props: z.object({
    items: z.array(tabBarItemSchema).meta({ label: 'Tab 列表' }),
    value: z.string().optional().meta({ label: '当前选中', description: '受控；传入后组件不再维护内部选中状态，需配合 onChange 使用' }),
    defaultValue: z.string().optional().meta({ label: '默认选中', description: '非受控，仅用于首次渲染；不传表示初始未选中任何 tab' }),
    showHomeIndicator: z.boolean().optional().meta({
      label: '显示 Home Indicator',
      description:
        '默认 true（与 ddds 一致）。真机上 Home Indicator 由系统渲染，本组件内置的是 mockup 展示用的 <HomeIndicator>；页面外层已经用别的方式提供了这条横条时（比如整页只统一放一次），传 false 避免重复叠加',
    }),
  }),
  callbacks: [
    {
      name: 'onChange',
      label: '切换回调',
      description:
        '点击/键盘 Enter/Space 激活某个 tab 时触发，携带该 tab 的 key。手动激活（manual activation）：方向键/Home/End 只移动焦点，不会触发这个回调——Tab 是应用级导航，焦点移动不应该连带触发页面跳转',
    },
  ],
  variants: [
    {
      name: 'default',
      label: '默认（5 个标准 tab）',
      props: {
        items: [
          { key: 'home', label: '首页', icon: 'Home' },
          { key: 'category', label: '分类', icon: 'Category' },
          { key: 'eat', label: '吃什么', icon: 'Burger' },
          { key: 'cart', label: '购物车', icon: 'Cart' },
          { key: 'mine', label: '我的', icon: 'User' },
        ],
        defaultValue: 'home',
      },
    },
    {
      name: 'with-badge',
      label: '购物车角标（ddds 底部导航/rules.md：「badge：购物车 tab 传购物车商品数量」）',
      props: {
        items: [
          { key: 'home', label: '首页', icon: 'Home' },
          { key: 'category', label: '分类', icon: 'Category' },
          { key: 'eat', label: '吃什么', icon: 'Burger' },
          { key: 'cart', label: '购物车', icon: 'Cart', badge: { count: 3 } },
          { key: 'mine', label: '我的', icon: 'User' },
        ],
        defaultValue: 'home',
      },
    },
    {
      name: 'no-home-indicator',
      label: '不显示 Home Indicator',
      props: {
        items: [
          { key: 'home', label: '首页', icon: 'Home' },
          { key: 'category', label: '分类', icon: 'Category' },
          { key: 'cart', label: '购物车', icon: 'Cart' },
          { key: 'mine', label: '我的', icon: 'User' },
        ],
        defaultValue: 'home',
        showHomeIndicator: false,
      },
    },
    {
      name: 'ddds-six-tab',
      label: 'ddds 6-tab 全标签（iconAsset 精确复刻，fix round 1）',
      props: {
        items: [
          { key: 'home', label: '首页', icon: 'Home', iconAsset: 'home' },
          { key: 'category', label: '分类', icon: 'Category', iconAsset: 'category' },
          { key: 'eat', label: '吃什么', icon: 'Burger', iconAsset: 'eat' },
          { key: 'rank', label: '榜单', iconAsset: 'rank' },
          { key: 'cart', label: '购物车', icon: 'Cart', iconAsset: 'cart' },
          { key: 'mine', label: '我的', icon: 'User', iconAsset: 'mine' },
        ],
        defaultValue: 'eat',
      },
    },
    {
      name: 'ddds-with-ai-slot',
      label: 'ddds 5-tab 含 AI 广告位（fix round 1）',
      props: {
        items: [
          { key: 'home', label: '首页', icon: 'Home', iconAsset: 'home' },
          { key: 'category', label: '分类', icon: 'Category', iconAsset: 'category' },
          { key: 'ai', label: 'AI', variant: 'ai' },
          { key: 'cart', label: '购物车', icon: 'Cart', iconAsset: 'cart', badge: { count: 3 } },
          { key: 'mine', label: '我的', icon: 'User', iconAsset: 'mine' },
        ],
        defaultValue: 'cart',
      },
    },
  ],
})
