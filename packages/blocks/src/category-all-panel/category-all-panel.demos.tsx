import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { categoryAllPanelBlock } from './index.js'
import { categoryAllPanelDef } from './category-all-panel.contract.js'

const defaultProps = categoryAllPanelDef.variants![0]!.props

export const demos: Demo[] = [
  {
    name: 'default',
    label: '全部分类聚合面板',
    render: () => categoryAllPanelBlock.render(categoryAllPanelBlock.props.parse(defaultProps), demoBlockContext('category-all-panel-1')),
  },
  {
    // 空态：没有分类分组（`groups` 允许为空数组）
    name: 'empty',
    label: '空全部分类（空态）',
    render: () =>
      categoryAllPanelBlock.render(
        categoryAllPanelBlock.props.parse({ selectedId: 'seafood', groups: [] }),
        demoBlockContext('category-all-panel-empty'),
      ),
  },
  {
    // 边界：只有一个分组（真实数据 `category.allPanel.groups` 的第一组）
    name: 'single-group',
    label: '单个分组',
    render: () =>
      categoryAllPanelBlock.render(
        categoryAllPanelBlock.props.parse({
          selectedId: 'seafood',
          groups: [
            {
              title: '热门分类',
              items: [
                { id: 'fruit', name: '水果鲜花', icon: placeholderImage('水果', 48, 48) },
                { id: 'seafood', name: '水产海鲜', icon: placeholderImage('水产', 48, 48) },
              ],
            },
          ],
        }),
        demoBlockContext('category-all-panel-single-group'),
      ),
  },
  {
    // 多状态：选中「水果鲜花」（真实页面 `category` 的 `categoryId` 变量取值之一）
    name: 'fruit-selected',
    label: '选中水果鲜花',
    render: () =>
      categoryAllPanelBlock.render(
        categoryAllPanelBlock.props.parse({
          selectedId: 'fruit',
          groups: [
            {
              title: '热门分类',
              items: [
                { id: 'fruit', name: '水果鲜花', icon: placeholderImage('水果', 48, 48) },
                { id: 'veg', name: '蔬菜豆制品', icon: placeholderImage('蔬菜', 48, 48) },
              ],
            },
          ],
        }),
        demoBlockContext('category-all-panel-fruit-selected'),
      ),
  },
]
