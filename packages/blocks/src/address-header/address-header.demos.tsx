import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { addressHeaderBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（上海市）',
    render: () =>
      addressHeaderBlock.render(
        addressHeaderBlock.props.parse({
          title: '选择收货地址',
          addText: '新增地址',
          city: '上海市',
          searchPlaceholder: '输入您的收货地址',
        }),
        demoBlockContext('address-header-demo-default'),
      ),
  },
]
