import { z } from 'zod'
import { blockDef } from '../define.js'

const promptChipSchema = z.object({
  id: z.string().meta({ label: '快捷问法 ID' }),
  label: z.string().meta({ label: '快捷问法文案' }),
  badge: z.string().optional().meta({ label: '角标（如 新）' }),
})

export const aiButlerInputBarProps = z.object({
  placeholder: z.string().default('可以问我问题哦~').meta({ label: '输入框占位文案' }),
  prompts: z.array(promptChipSchema).meta({ label: '底部快捷指令条' }),
})

export const aiButlerInputBarDef = blockDef({
  name: 'AiButlerInputBar',
  label: 'AI 饮食管家底部输入栏',
  version: '1.0.0',
  status: 'draft',
  summary: 'AI 饮食管家底部吸底快捷问法胶囊与语音/拍照对话输入栏',
  source: 'packages/blocks/src/ai-butler-input-bar',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25704:74493' },
  props: aiButlerInputBarProps,
  slots: ['footer'],
  events: [
    { name: 'promptPress', label: '点击快捷问法', payload: z.object({ id: z.string(), label: z.string() }) },
    { name: 'cameraPress', label: '点击拍照提问' },
    { name: 'voicePress', label: '点击语音输入' },
    { name: 'morePress', label: '点击更多工具' },
  ],
  variants: [
    {
      name: 'default',
      label: '默认',
      props: {
        placeholder: '可以问我问题哦~',
        prompts: [
          { id: 'eat', label: '今天吃什么' },
          { id: 'lucky', label: '今日开运菜', badge: '新' },
          { id: 'pk', label: '商品pk' },
          { id: 'diet', label: '减脂食谱' },
        ],
      },
    },
    {
      // 空态：没有推荐提问（`prompts` 允许为空数组）
      name: 'empty',
      label: '无推荐提问（空态）',
      props: { placeholder: '可以问我问题哦~', prompts: [] },
    },
    {
      // 边界：只有一个推荐提问（真实数据 `ai-diet-butler.prompts` 的第一项）
      name: 'single-prompt',
      label: '单个推荐提问',
      props: { placeholder: '可以问我问题哦~', prompts: [{ id: 'eat', label: '今天吃什么' }] },
    },
    {
      // 多状态：不传 placeholder（可选），用契约默认的「可以问我问题哦~」
      name: 'no-placeholder',
      label: '无占位文案（用默认）',
      props: { prompts: [{ id: 'eat', label: '今天吃什么' }, { id: 'lucky', label: '今日开运菜', badge: '新' }] },
    },
  ],
})
