import { z } from 'zod'
import { badgeDataSchema } from '../badge/badge.contract.js'
import { defineContract } from '../contract/index.js'
import { ICON_NAMES } from '../icon/names.js'
// Track C（fix-wave.md、final-review.md minor）：单一来源到 assets/icon-asset-keys.ts，不再在这里
// 手写一份跟 assets/layers.ts 的 TabBarIconAssetKey 重复的字面量数组——那份文件专门不含任何 .svg
// 导入，可以安全地被这个契约文件（node-safe 的 @ddmc-ds/ui/contracts 入口会加载它）导入，见该文件
// 顶部注释。
import { ICON_ASSET_KEYS } from './assets/icon-asset-keys.js'
import { tabBarMeta } from './tab-bar.meta.js'

/** CONVENTIONS.md §1：onChange 的载荷，对象参数，不是位置参数 */
export const tabBarOnChangePayload = z.object({ key: z.string().meta({ label: '选中的 tab 标识' }) })

// 徽标（CONVENTIONS.md §7）：与 CartButton/NavBar/AddToCartBar 共用同一个 badgeDataSchema（原来
// 本文件自己声明的 tabBarBadgeSchema，字段完全相同，改为直接复用），不重新实现角标视觉，渲染时直接
// 把这里的字段转发给 <Badge>（见 TabBar.tsx）。不包含 Badge 自己的 bordered/aria-label/className：
// 那些是纯视觉/无障碍覆盖项，TabBar 统一决定（size 固定 small，className 固定用来做绝对定位），
// 不需要逐个 tab 单独指定。
const tabBarItemSchema = z.object({
  key: z.string().meta({ label: '标识', description: '传给 onChange 回调，用于识别选中了哪个 tab；也是 value/defaultValue 比对的依据' }),
  label: z.string().meta({
    label: '文案',
    description: '标准 tab 显示在图标下方；`variant:"ai"` 时不显示，改用作该 tab 的 aria-label，因此仍然必填',
  }),
  icon: z
    .enum(ICON_NAMES as unknown as [string, ...string[]])
    .optional()
    .meta({
      label: '图标',
      description:
        '未选中态图标（通用配色路径：标准 tab 除了「精确复刻」的可选项 iconAsset 之外，走这条路径。`variant:"ai"` 的广告位 tab 不适用，可以不传）。设计稿底部导航用多层渐变图形区分选中/未选中态（如首页图标选中时叠加渐变色底），本设计系统的 Icon 是单色线性图标库，没有等价的"选中态专属图案"，选中态改由颜色（icon-brand）区分，见 rules.md「决策：选中态视觉」',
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
        '传入后忽略 icon/selectedIcon，改用搬运来的原始分层图形按选中/未选中状态渲染（30×30），仅覆盖底部导航的 6 个标准 tab；五个一级页（首页/分类/吃什么/购物车/我的）统一用这条路径（设计负责人 2026-10-27），选中/未选中切换带交叉淡入淡出动画；不传时走 icon/selectedIcon 的通用配色路径，见 rules.md 的 iconAsset 补充说明',
    }),
  badge: badgeDataSchema.optional().meta({
    label: '角标',
    description: '传入后叠加在图标右上角，由 <Badge size="small"> 渲染；不传则不显示角标（variant:"ai" 不使用角标）',
  }),
  variant: z
    .enum(['ai'])
    .optional()
    .meta({
      label: '变体',
      description:
        '不传即标准 tab（图标+文案）。传 "ai" 对应底部导航中间的"AI 广告位"——38×38 渐变圆+"Ai✦"文字，没有 label/badge，无障碍名称改用 label 做 aria-label；参与和标准 tab 完全相同的 onChange/aria-selected/roving tabindex，见 rules.md「决策：AI 广告位」。这是可选能力：设计负责人 2026-10-27 决定五个一级页底部导航统一用精确复刻的五个标准 tab，页面不再使用 AI 广告位',
    }),
})

export const tabBarContract = defineContract({
  ...tabBarMeta,
  label: '底部导航',
  layer: 'ui',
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
        '默认 true。真机上 Home Indicator 由系统渲染，本组件内置的是 mockup 展示用的 <HomeIndicator>；页面外层已经用别的方式提供了这条横条时（比如整页只统一放一次），传 false 避免重复叠加',
    }),
    ariaLabel: z.string().optional().meta({
      label: '无障碍名称',
      description: '整组 tablist 的无障碍名称，默认"主导航"；多实例/自定义场景可覆盖',
    }),
  }),
  callbacks: [
    {
      name: 'onChange',
      label: '切换回调',
      description:
        '点击/键盘 Enter/Space 激活某个 tab 时触发，以 onChange({ key }) 的形式调用；可选——不传时仍可通过 defaultValue 切换（非受控），只是调用方收不到通知。手动激活（manual activation）：方向键/Home/End 只移动焦点，不会触发这个回调——Tab 是应用级导航，焦点移动不应该连带触发页面跳转',
      payload: tabBarOnChangePayload,
    },
  ],
  variants: [
    {
      name: 'default',
      label: '默认（5 个精确复刻 tab，App 一级页同款）',
      props: {
        items: [
          { key: 'home', label: '首页', icon: 'Home', iconAsset: 'home' },
          { key: 'category', label: '分类', icon: 'Category', iconAsset: 'category' },
          { key: 'eat', label: '吃什么', icon: 'Burger', iconAsset: 'eat' },
          { key: 'cart', label: '购物车', icon: 'Cart', iconAsset: 'cart' },
          { key: 'mine', label: '我的', icon: 'User', iconAsset: 'mine' },
        ],
        defaultValue: 'home',
      },
    },
    {
      name: 'with-badge',
      label: '购物车角标（购物车 tab 传购物车商品数量）',
      props: {
        items: [
          { key: 'home', label: '首页', icon: 'Home', iconAsset: 'home' },
          { key: 'category', label: '分类', icon: 'Category', iconAsset: 'category' },
          { key: 'eat', label: '吃什么', icon: 'Burger', iconAsset: 'eat' },
          { key: 'cart', label: '购物车', icon: 'Cart', iconAsset: 'cart', badge: { count: 3 } },
          { key: 'mine', label: '我的', icon: 'User', iconAsset: 'mine' },
        ],
        defaultValue: 'home',
      },
    },
    {
      name: 'no-home-indicator',
      label: '不显示 Home Indicator',
      props: {
        items: [
          { key: 'home', label: '首页', icon: 'Home', iconAsset: 'home' },
          { key: 'category', label: '分类', icon: 'Category', iconAsset: 'category' },
          { key: 'eat', label: '吃什么', icon: 'Burger', iconAsset: 'eat' },
          { key: 'cart', label: '购物车', icon: 'Cart', iconAsset: 'cart' },
          { key: 'mine', label: '我的', icon: 'User', iconAsset: 'mine' },
        ],
        defaultValue: 'home',
        showHomeIndicator: false,
      },
    },
    {
      name: 'selected-mine',
      label: '选中「我的」（对比其余四项的未选中态）',
      props: {
        items: [
          { key: 'home', label: '首页', icon: 'Home', iconAsset: 'home' },
          { key: 'category', label: '分类', icon: 'Category', iconAsset: 'category' },
          { key: 'eat', label: '吃什么', icon: 'Burger', iconAsset: 'eat' },
          { key: 'cart', label: '购物车', icon: 'Cart', iconAsset: 'cart' },
          { key: 'mine', label: '我的', icon: 'User', iconAsset: 'mine' },
        ],
        defaultValue: 'mine',
      },
    },
    {
      name: 'generic-icons',
      label: '通用配色路径（icon/selectedIcon 兜底，非精确复刻）',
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
      name: 'six-tab',
      label: '6-tab 全标签（含榜单，精确复刻）',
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
      name: 'with-ai-slot',
      label: '5-tab 含 AI 广告位（可选能力，App 一级页不再使用）',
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
