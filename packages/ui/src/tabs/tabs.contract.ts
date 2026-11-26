import { z } from 'zod'
import { defineContract } from '../contract/index.js'
import { tabsMeta } from './tabs.meta.js'

const ORIENTATIONS = ['horizontal', 'vertical'] as const

const tabsItemSchema = z.object({
  disabled: z
    .boolean()
    .optional()
    .meta({ label: '禁止切换', description: '保留显示，禁用鼠标和键盘激活；方向键跳过' }),
  key: z
    .string()
    .meta({
      label: '标识',
      description: '传给 onChange 回调，用于识别选中了哪个 tab；也是 value/defaultValue 比对的依据',
    }),
  label: z.string().meta({ label: '文案' }),
})

/** CONVENTIONS.md §1：onChange 的载荷，对象参数，不是位置参数 */
export const tabsOnChangePayload = z.object({ key: z.string().meta({ label: '选中的 tab 标识' }) })

export const tabsContract = defineContract({
  ...tabsMeta,
  label: '选项卡',
  layer: 'ui',
  status: 'stable',
  summary:
    '页面内容区域的 Tab 切换（商详的详情/参数/评价，分类页的分类切换）；自动激活：方向键/Home/End 移动焦点的同时切换选中并触发 onChange',
  source: 'packages/ui/src/tabs',
  figma: { file: 'An7YbG0EWIpL2ha3r1Wd0B', node: '8284:16424' },
  props: z.object({
    appearance: z
      .enum(['default', 'search'])
      .optional()
      .meta({
        label: '外观',
        description: 'default保持现有布局；search按搜索稿的内容宽、16/18文字与短指示器',
      }),
    textSize: z
      .enum(['default', 'large'])
      .optional()
      .meta({ label: '文字尺寸', description: '默认14px保持已有布局；large复用18px组合文字' }),
    items: z.array(tabsItemSchema).meta({ label: 'Tab 列表' }),
    orientation: z.enum(ORIENTATIONS).optional().meta({
      label: '方向',
      description:
        'horizontal=横向（默认，2–4 个等分列，如商详内容切换），vertical=竖向（如分类页左侧分类栏，固定宽度、每项固定行高）',
    }),
    value: z.string().optional().meta({
      label: '当前选中（受控）',
      description: '受控用法：传入后组件不再维护内部选中状态，以它为准；需配合 onChange 使用',
    }),
    defaultValue: z.string().optional().meta({
      label: '默认选中（非受控）',
      description: '非受控用法：仅用于首次渲染的初始选中项；不传表示初始未选中任何 tab',
    }),
    'aria-label': z.string().meta({
      label: '无障碍名称',
      description:
        '整组 tablist 的无障碍名称（如"商品详情标签"），供屏幕阅读器朗读这是一个什么标签组；必须传',
    }),
  }),
  callbacks: [
    {
      name: 'onChange',
      label: '切换回调',
      description:
        '自动激活（automatic activation）：点击某个 tab，或聚焦后按方向键/Home/End 移动到某个 tab 时立即触发，以 onChange({ key }) 的形式调用；可选——不传时仍可通过 defaultValue 切换（非受控），只是调用方收不到通知。与 TabBar 的手动激活不同，这里方向键移动焦点的同时就完成了选中',
      payload: tabsOnChangePayload,
    },
  ],
  variants: [
    {
      name: 'two-column',
      label: '横向二列',
      props: {
        items: [
          { key: 'detail', label: '详情' },
          { key: 'reviews', label: '评价' },
        ],
        defaultValue: 'detail',
        'aria-label': '商品详情标签',
      },
    },
    {
      name: 'three-column',
      label: '横向三列',
      props: {
        items: [
          { key: 'detail', label: '详情' },
          { key: 'params', label: '参数' },
          { key: 'reviews', label: '评价' },
        ],
        defaultValue: 'detail',
        'aria-label': '商品详情标签',
      },
    },
    {
      name: 'four-column',
      label: '横向四列',
      props: {
        items: [
          { key: 'detail', label: '详情' },
          { key: 'params', label: '参数' },
          { key: 'reviews', label: '评价' },
          { key: 'qa', label: '问答' },
        ],
        defaultValue: 'detail',
        'aria-label': '商品详情标签',
      },
    },
    {
      name: 'vertical',
      label: '竖向分类',
      props: {
        orientation: 'vertical',
        items: [
          { key: 'fruit', label: '新鲜水果' },
          { key: 'veg', label: '时令蔬菜' },
          { key: 'meat', label: '肉禽蛋品' },
        ],
        defaultValue: 'fruit',
        'aria-label': '商品分类',
      },
    },
  ],
})
