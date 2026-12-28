import { z } from 'zod'
import { badgeDataSchema } from '@ddmc-ds/ui/contracts'
import { templateDef } from '../../define.js'

export const tabChangeEventPayload = z.object({
  key: z.string().meta({ label: '选中的 Tab 标识' }),
  // 整体评审 I-1：一级页切 Tab 要能如实跳页（navigate { "$event": "page" }），Tab 标识与页面 id 不完全一致（mine↔profile，AI 位没有页面），
  // 映射写在骨架里，与 Tab 的文字、图标同处
  page: z.string().meta({
    label: '目标页面',
    description: '这个 Tab 对应的页面：content/pages/ 下的页面 id（home、category、cart、profile、supermarket）；没有页面的 AI 位写中文页名「吃什么」',
  }),
})

export const primaryProps = z.object({
  interactiveCart:z.boolean().optional().meta({label:'启用购物车共享交互数据'}),
  pageBackgroundImage:z.string().optional().meta({label:'页面顶部背景图',description:'位于状态栏与内容下方，按原图宽高比铺满页面宽度；区别于带黑色遮罩的首页头图'}),
  pageBackgroundFade:z.boolean().optional().meta({label:'顶部背景底部渐隐',description:'在顶部背景图下半区叠一层平滑过渡到页面底色（bg.page）的渐隐层，避免浅/深色模式下出现色块断层'}),
  header: z.enum(['standard', 'immersive', 'none']).optional().default('standard').meta({
    label: '头部样式',
    description: 'standard=顶部正常占位状态栏；immersive=状态栏绝对定位悬浮；none=无模板状态栏（由内容区头部楼层自行承接）',
  }),
  statusBarTheme: z.enum(['light', 'dark']).optional().default('dark').meta({
    label: '状态栏主题',
    description: 'light=白字反白（深色背景）；dark=黑字（浅色背景）',
  }),
  middleTab: z.enum(['eat', 'store']).optional().meta({
    label: '中间 Tab',
    description: '不传或 eat=吃什么；store=叮咚便利吉祥物（超市页用）',
  }),
  activeTab: z.enum(['home', 'category', 'eat', 'rank', 'cart', 'mine', 'store']).optional().default('home').meta({
    label: '当前活跃 Tab',
    description: '对应底部 TabBar 选中的 tab key',
  }),
  badge: badgeDataSchema.optional().meta({
    label: '购物车角标',
    description:
      '底部 TabBar 购物车 Tab 上的角标，Badge 数据形状（CONVENTIONS §7，照 SecondaryTemplate 的 badge）；不传不显示。' +
      '页面变量是数字时写 { "count": { "$var": "cartCount" } }。原名 cartBadge（number | string），接手 T4 改',
  }),
  showTabBar: z.boolean().optional().default(true).meta({
    label: '显示底部导航栏',
    description: '是否显示常驻底部 TabBar',
  }),
  heroImage: z.string().optional().meta({
    label: '首页头图',
    description:
      '图片地址（页面里写 { "$asset": "home/hero-bg.jpg" }）。设置后在可滚动内容区最上层之下渲染头图：宽铺满、'
      + '高 primary-template.hero-height、object-fit: cover、object-position: center top，叠加 primary-template.hero-mask 黑色渐变遮罩，'
      + '随内容滚动、位于所有楼层之下。不传不渲染。接手 T8 新增',
  }),
  scrollContent: z.boolean().optional().default(true).meta({
    label: '内容区整体滚动',
    description:
      'true（默认）=整个内容区作为一个滚动容器；false=内容区只做等高容器，滚动由楼层自己管——'
      + '分类页需要它（固定头部 + 左侧二级导航与右侧商品列表各自独立滚动）。'
      + '阶段 4–5 修复波 Track 5（评审 I4）新增。',
  }),
})

export const primaryDef = templateDef({
  name: 'PrimaryTemplate',
  label: '一级页',
  version: '1.0.0',
  status: 'draft',
  summary: 'App 一级常驻页面骨架：状态栏 + 可滚动内容区 + 底部常驻 TabBar 导航 + HomeIndicator',
  source: 'packages/blocks/src/templates/primary',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '12321:43156' },
  props: primaryProps,
  slots: ['content', 'footer'],
  events: [
    { name: 'tabChange', label: '切换 Tab', payload: tabChangeEventPayload },
  ] as const,
  variants: [
    { name: 'home', label: '首页态', props: { activeTab: 'home', header: 'none' } },
    { name: 'category', label: '分类态', props: { activeTab: 'category', header: 'standard' } },
    { name: 'cart', label: '购物车态', props: { activeTab: 'cart', header: 'standard', badge: { count: 3 } } },
    { name: 'mine', label: '我的态', props: { activeTab: 'mine', header: 'standard' } },
    { name: 'eat', label: '吃什么态', props: { activeTab: 'eat', header: 'standard' } },
    { name: 'rank', label: '榜单态', props: { activeTab: 'rank', header: 'standard' } },
    { name: 'store', label: '超市态', props: { activeTab: 'store', middleTab: 'store', header: 'none' } },
    { name: 'no-tab-bar', label: '隐藏底部导航（空态）', props: { activeTab: 'home', header: 'none', showTabBar: false } },
  ],
})

export default primaryDef
