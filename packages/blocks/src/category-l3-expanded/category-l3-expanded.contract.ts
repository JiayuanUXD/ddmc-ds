import { z } from 'zod'
import { blockDef } from '../define.js'

export const categoryL3ExpandedProps = z.object({
  selectedTag: z.string().default('全部').meta({ label: '当前选中三级标签' }),
  tags: z.array(z.string()).meta({ label: '三级分类标签列表' }),
})

export const categoryL3ExpandedDef = blockDef({
  name: 'CategoryL3Expanded',
  label: '展开三级分类面板',
  version: '1.0.0',
  status: 'draft',
  summary: '分类页右侧三级标签下拉展开面板，以 3 列等宽胶囊展示全部三级子分类并提供收起入口',
  source: 'packages/blocks/src/category-l3-expanded',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:87741' },
  props: categoryL3ExpandedProps,
  slots: ['content'],
  events: [
    { name: 'select', label: '选中三级标签', payload: z.object({ tag: z.string() }) },
    { name: 'collapse', label: '点击收起' },
  ],
  variants: [
    {
      name: 'default',
      label: '三级分类全量展开',
      props: {
        selectedTag: '全部',
        tags: ['全部', '梨', '苹果', '火龙果', '花菜/球菜', '营养菌菇', '供港蔬菜', '豆类/芽类', '一顿吃光', '香辛葱蒜', '豆腐豆浆', '豆干/腐竹', '有机蔬菜', '其他豆制品', '净菜沙拉'],
      },
    },
  ],
})

export default categoryL3ExpandedDef
