import { z } from 'zod'
import { templateDef } from '../../define.js'

export const dialogTemplateProps = z.object({
  appearance: z.enum(['default', 'coupon']).optional().meta({ label: '弹窗布局' }),
  showCloseBelow: z.boolean().default(true).meta({ label: '底部关闭按钮' }),
  maskClosable: z.boolean().default(true).meta({ label: '点击遮罩关闭' }),
})

export const dialogDef = templateDef({
  name: 'DialogTemplate',
  label: '居中弹窗',
  version: '1.0.0',
  status: 'draft',
  summary: '60%黑色遮罩居中弹窗',
  source: 'packages/blocks/src/templates/dialog',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25699:19402' },
  props: dialogTemplateProps,
  slots: ['content'],
  variants: [
    { name: 'default', label: '带关闭钮', props: { showCloseBelow: true, maskClosable: true } },
    { name: 'no-close', label: '无关闭钮', props: { showCloseBelow: false, maskClosable: true } },
    {
      // 多状态：点击遮罩不关闭（`maskClosable` 取 false）
      name: 'mask-not-closable',
      label: '点击遮罩不关闭',
      props: { showCloseBelow: true, maskClosable: false },
    },
  ],
})
