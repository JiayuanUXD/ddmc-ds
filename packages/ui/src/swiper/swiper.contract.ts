import { z } from 'zod'
import { defineContract } from '../contract/index.js'
import { swiperMeta } from './swiper.meta.js'

/** CONVENTIONS.md §1：onIndexChange 的载荷，对象参数，不是位置参数 */
export const swiperOnIndexChangePayload = z.object({ index: z.number().meta({ label: '当前索引' }) })

export const swiperContract = defineContract({
  ...swiperMeta,
  label: '轮播',
  layer: 'ui',
  status: 'draft',
  summary: '横向轮播容器，用于首页头图 Banner、商详主图等多图/多卡片场景',
  source: 'packages/ui/src/swiper',
  base: 'antd-mobile/Swiper',
  props: z.object({
    children: z.custom<unknown>().optional().meta({
      label: '幻灯片内容',
      description: '每个直接子节点渲染为一张幻灯片（内部用 React.Children.toArray 展开），运行时至少需要 1 个；标记为可选仅为了让契约变体（variants，不能携带 JSX）通过校验，见 sheet.contract.ts 同样的处理方式',
    }),
    'aria-label': z.string().meta({
      label: '无障碍名称',
      description: '轮播区域（role="region"）的无障碍名称，如"首页头图轮播""商品主图"',
    }),
    defaultIndex: z.number().int().min(0).optional().meta({
      label: '初始索引',
      description: '不受控，仅影响首次渲染；默认 0',
    }),
    loop: z.boolean().optional().meta({
      label: '是否循环',
      description: '滑到最后一张后是否可以继续滑回第一张；默认 false（首页 Banner/商品主图区均为静态单图，未见循环轮播证据，此项为通用能力，默认关闭）',
    }),
    slideSize: z.number().positive().max(100).optional().meta({
      label: '单页占比',
      description: '百分比；默认100铺满可视区域，较小取值用于固定宽度商品横滑并露出下一件',
    }),
    showIndicator: z.boolean().optional().meta({
      label: '显示内置指示点',
      description: '默认true；业务使用自己的页码指示器时传false，单张时始终不显示',
    }),
    stepByGesture: z.boolean().optional().meta({
      label: '每次横滑逐页切换',
      description: '默认false沿用原轮播；true从本次手势开始时的已确认页码前进或后退一页，避免连续手势从尚未结束的动画位置推算导致重复页',
    }),
    autoplay: z.boolean().optional().meta({
      label: '是否自动播放',
      description: '默认 false；开启时鼠标悬停或键盘焦点进入轮播区域会暂停自动播放（antd-mobile 本身不提供这项暂停能力，由本组件补充）',
    }),
    autoplayInterval: z.number().int().positive().optional().meta({
      label: '自动播放间隔（毫秒）',
      description: '仅在 autoplay 为 true 时生效；不传则使用 antd-mobile 默认值 3000ms',
    }),
  }),
  callbacks: [
    {
      name: 'onIndexChange',
      label: '切换回调',
      description: '当前幻灯片索引变化时触发（拖动切换、自动播放、或调用 ref 的 swipeTo/swipeNext/swipePrev）；以 onIndexChange({ index }) 的形式调用（对象参数）',
      payload: swiperOnIndexChangePayload,
    },
  ],
  variants: [
    { name: 'default', label: '默认（3 张，指示点）', props: { 'aria-label': '首页头图轮播' } },
    { name: 'single', label: '单张（不显示指示点）', props: { 'aria-label': '商品主图' } },
  ],
})
