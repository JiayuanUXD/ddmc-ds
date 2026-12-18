import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { categoryL3ExpandedBlock } from './index.js'
import { categoryL3ExpandedDef } from './category-l3-expanded.contract.js'

const defaultProps = categoryL3ExpandedDef.variants![0]!.props

export const demos: Demo[] = [
  {
    name: 'default',
    label: '三级分类全量展开',
    render: () => categoryL3ExpandedBlock.render(categoryL3ExpandedBlock.props.parse(defaultProps), demoBlockContext('category-l3-expanded-1')),
  },
  {
    // 空态：没有三级标签（`tags` 允许为空数组）
    name: 'empty',
    label: '空三级标签（空态）',
    render: () =>
      categoryL3ExpandedBlock.render(
        categoryL3ExpandedBlock.props.parse({ selectedTag: '全部', tags: [] }),
        demoBlockContext('category-l3-expanded-empty'),
      ),
  },
  {
    // 边界：只有一个标签（真实数据 `category.l3Expanded.tags` 的第一项）
    name: 'single-tag',
    label: '单个标签',
    render: () =>
      categoryL3ExpandedBlock.render(
        categoryL3ExpandedBlock.props.parse({ selectedTag: '全部', tags: ['全部'] }),
        demoBlockContext('category-l3-expanded-single-tag'),
      ),
  },
  {
    // 多状态：选中「梨」（真实数据 `category.l3Expanded.tags` 的第二项）
    name: 'pear-selected',
    label: '选中「梨」',
    render: () =>
      categoryL3ExpandedBlock.render(
        categoryL3ExpandedBlock.props.parse({ selectedTag: '梨', tags: ['全部', '梨', '苹果', '火龙果'] }),
        demoBlockContext('category-l3-expanded-pear-selected'),
      ),
  },
]
