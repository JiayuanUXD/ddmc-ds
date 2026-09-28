import { z } from 'zod'
import { defineContract } from '../contract/index.js'
import { dialogMeta } from './dialog.meta.js'

const ACTION_TONES = ['primary', 'secondary', 'danger'] as const

const dialogActionSchema = z.object({
  key: z.string().meta({ label: '标识', description: '传给 onSelect 回调，用于识别点击了哪个操作' }),
  text: z.string().meta({ label: '文案' }),
  tone: z.enum(ACTION_TONES).optional().meta({
    label: '色调',
    description: 'primary=绿色主操作（默认）、secondary=黑色次要操作（取消/关闭）、danger=红色破坏性操作（删除/清空）',
  }),
})

/** CONVENTIONS.md §2：actions 是一组条目，点击其中一个属于"从一组条目里选中"，统一叫 onSelect
 * （与 Menu.onSelect 同一种命名+载荷形状），不再用语义与 NoticeBar 单一 CTA 冲突的 onAction。 */
export const dialogOnSelectPayload = z.object({ key: z.string().meta({ label: '选中的操作标识' }) })

export const dialogContract = defineContract({
  ...dialogMeta,
  label: '弹窗',
  layer: 'ui',
  status: 'stable',
  summary: '需要用户确认/输入的全屏遮罩对话框，反馈/确认/输入三种结构',
  source: 'packages/ui/src/dialog',
  props: z.object({
    visible: z.boolean().meta({ label: '是否显示' }),
    title: z.string().optional().meta({
      label: '标题',
      description: '居中展示；不传时是反馈类结构（纯文字告知），正文改用强调样式',
    }),
    description: z.string().optional().meta({ label: '正文' }),
    actions: z.array(dialogActionSchema).optional().meta({
      label: '操作按钮',
      description:
        '渲染规则：1 个→全宽居中；2 个且 !stackActions→左右平分（竖分割线）；2 个且 stackActions→垂直堆叠；3 个以上→垂直堆叠',
    }),
    stackActions: z.boolean().optional().meta({
      label: '强制垂直堆叠',
      description: '仅在 actions 恰好 2 个时生效，用于按钮文案过长、左右平分会挤压的场景',
    }),
    scrollable: z.boolean().optional().meta({
      label: '正文可滚动',
      description: '开启后正文区最高不超过组件值 dialog.description-max-height，超出内部滚动',
    }),
    children: z.custom<unknown>().optional().meta({
      label: '自定义内容',
      description: '输入类结构的插槽，如 Input/TextArea 组成的表单字段',
    }),
  }),
  callbacks: [
    {
      name: 'onClose',
      label: '关闭回调',
      description: '按 Escape，或没有自定义内容（children）时点击遮罩触发；调用方负责把 visible 置为 false',
    },
    {
      name: 'onSelect',
      label: '操作按钮回调',
      description: '点击/键盘激活某个 action 时触发，以 onSelect({ key }) 的形式调用；是否连带关闭弹窗由调用方在回调里决定（原名 onAction）',
      payload: dialogOnSelectPayload,
    },
  ],
  variants: [
    {
      name: 'feedback',
      label: '反馈类（无标题，单按钮）',
      props: { visible: true, description: '订单已提交，预计30分钟内送达', actions: [{ key: 'ok', text: '知道了' }] },
    },
    {
      name: 'confirm',
      label: '确认类（标题+正文+双按钮）',
      props: {
        visible: true,
        title: '确认删除',
        description: '删除后无法恢复',
        actions: [
          { key: 'cancel', text: '取消', tone: 'secondary' },
          { key: 'confirm', text: '确认删除', tone: 'danger' },
        ],
      },
    },
    {
      name: 'input',
      label: '输入类（标题+自定义内容+双按钮）',
      props: {
        visible: true,
        title: '修改备注',
        actions: [
          { key: 'cancel', text: '取消', tone: 'secondary' },
          { key: 'save', text: '保存' },
        ],
      },
    },
    {
      name: 'stacked',
      label: '双按钮垂直堆叠（文案过长）',
      props: {
        visible: true,
        title: '提示',
        description: '开启后每次进入都会跳过这个页面',
        stackActions: true,
        actions: [
          { key: 'always', text: '不再提示，直接跳过' },
          { key: 'once', text: '仅本次跳过，下次继续提示' },
        ],
      },
    },
    {
      name: 'multi-actions',
      label: '3 个以上操作按钮（垂直堆叠）',
      props: {
        visible: true,
        title: '选择操作',
        actions: [
          { key: 'share', text: '分享' },
          { key: 'report', text: '举报' },
          { key: 'cancel', text: '取消', tone: 'secondary' },
        ],
      },
    },
    {
      name: 'scrollable',
      label: '正文可滚动（长文本）',
      props: {
        visible: true,
        title: '服务条款',
        description: '本服务条款内容较长，超出弹窗最大高度后在正文区域内部滚动查看，不会撑高整个弹窗卡片。',
        scrollable: true,
        actions: [{ key: 'agree', text: '同意' }],
      },
    },
  ],
})
