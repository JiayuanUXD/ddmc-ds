import type { Demo } from '@ddmc-ds/ui'
import { Price } from './Price.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（商详首屏售价）',
    render: () => <Price value="38.76" unit="/份" />,
  },
  {
    name: 'with-extra',
    label: '带折算单价',
    render: () => <Price value="38.76" unit="/份" extra="约¥33.5/500g" />,
  },
  {
    name: 'integer',
    label: '整数价格（无小数部分）',
    render: () => <Price value="5" unit="/件" />,
  },
]
