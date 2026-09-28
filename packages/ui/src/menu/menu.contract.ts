import { z } from 'zod'
import { defineContract } from '../contract/index.js'
import { ICON_NAMES } from '../icon/names.js'
import { menuMeta } from './menu.meta.js'

const menuItemSchema = z.object({
  key: z.string().meta({ label: '标识', description: '传给 onSelect 回调，用于识别选中了哪一项' }),
  label: z.string().meta({ label: '文案' }),
  icon: z
    .enum(ICON_NAMES as unknown as [string, ...string[]])
    .optional()
    .meta({ label: '图标' }),
})

/** CONVENTIONS.md §1：onSelect 的载荷，对象参数，不是位置参数 */
export const menuOnSelectPayload = z.object({ key: z.string().meta({ label: '选中的菜单项标识' }) })

export const menuContract = defineContract({
  ...menuMeta,
  label: '菜单',
  layer: 'ui',
  status: 'stable',
  summary: '标题栏右上角更多按钮触发的弹出操作菜单，深色半透明背景，顶部三角箭头指向触发器',
  source: 'packages/ui/src/menu',
  props: z.object({
    visible: z.boolean().meta({ label: '是否显示' }),
    items: z.array(menuItemSchema).meta({ label: '菜单项' }),
    arrowRight: z.number().optional().meta({
      label: '箭头右偏移',
      description: '箭头距菜单右边的像素偏移，用于对齐页面上实际的触发按钮位置；默认 18px（组件值 menu.arrow-right）',
    }),
    ariaLabel: z.string().optional().meta({
      label: '无障碍名称',
      description: '菜单容器（role="menu"）的无障碍名称，默认"更多操作"，可覆盖',
    }),
  }),
  callbacks: [
    {
      name: 'onSelect',
      label: '选中回调',
      description: '点击/键盘激活某个菜单项时触发，以 onSelect({ key }) 的形式调用；是否连带关闭菜单由调用方决定',
      payload: menuOnSelectPayload,
    },
    { name: 'onClose', label: '关闭回调', description: '按 Escape 或点击菜单外部时触发；调用方负责把 visible 置为 false' },
  ],
  variants: [
    {
      name: 'default',
      label: '默认（分享/添加到小组件/规则）',
      props: {
        visible: true,
        items: [
          { key: 'share', label: '分享', icon: 'Share2' },
          { key: 'widget', label: '添加到小组件', icon: 'widget' },
          { key: 'rule', label: '规则', icon: 'Info circle' },
        ],
      },
    },
  ],
})
