import type { Demo } from '@ddmc-ds/ui'
import { IngredientBadge } from './IngredientBadge.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认态',
    render: () => <IngredientBadge label="配料干净" />,
  },
  {
    name: 'clean',
    label: '配料干净变体',
    render: () => <IngredientBadge label="配料干净" onPress={() => {}} />,
  },
]
