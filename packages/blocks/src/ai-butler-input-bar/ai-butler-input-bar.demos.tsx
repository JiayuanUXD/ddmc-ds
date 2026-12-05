import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { aiButlerInputBarBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认',
    render: () =>
      aiButlerInputBarBlock.render(
        aiButlerInputBarBlock.props.parse({
          placeholder: '可以问我问题哦~',
          prompts: [
            { id: 'eat', label: '今天吃什么' },
            { id: 'lucky', label: '今日开运菜', badge: '新' },
            { id: 'pk', label: '商品pk' },
            { id: 'diet', label: '减脂食谱' },
          ],
        }),
        demoBlockContext('ai-butler-input-bar-default'),
      ),
  },
  {
    // 空态：没有推荐提问（`prompts` 允许为空数组）
    name: 'empty',
    label: '无推荐提问（空态）',
    render: () =>
      aiButlerInputBarBlock.render(
        aiButlerInputBarBlock.props.parse({ placeholder: '可以问我问题哦~', prompts: [] }),
        demoBlockContext('ai-butler-input-bar-empty'),
      ),
  },
  {
    // 边界：只有一个推荐提问（真实数据 `ai-diet-butler.prompts` 的第一项）
    name: 'single-prompt',
    label: '单个推荐提问',
    render: () =>
      aiButlerInputBarBlock.render(
        aiButlerInputBarBlock.props.parse({ placeholder: '可以问我问题哦~', prompts: [{ id: 'eat', label: '今天吃什么' }] }),
        demoBlockContext('ai-butler-input-bar-single-prompt'),
      ),
  },
  {
    // 多状态：不传 placeholder（可选），用契约默认的「可以问我问题哦~」
    name: 'no-placeholder',
    label: '无占位文案（用默认）',
    render: () =>
      aiButlerInputBarBlock.render(
        aiButlerInputBarBlock.props.parse({ prompts: [{ id: 'eat', label: '今天吃什么' }, { id: 'lucky', label: '今日开运菜', badge: '新' }] }),
        demoBlockContext('ai-butler-input-bar-no-placeholder'),
      ),
  },
]
