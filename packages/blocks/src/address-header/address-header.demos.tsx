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
  {
    // 多状态：不传 city（可选），不显示城市
    name: 'no-city',
    label: '无城市',
    render: () =>
      addressHeaderBlock.render(
        addressHeaderBlock.props.parse({
          title: '选择收货地址',
          addText: '新增地址',
          searchPlaceholder: '输入您的收货地址',
        }),
        demoBlockContext('address-header-demo-no-city'),
      ),
  },
  {
    // 多状态：不传 addText（可选），不显示新增地址入口
    name: 'no-add-text',
    label: '无新增地址入口',
    render: () =>
      addressHeaderBlock.render(
        addressHeaderBlock.props.parse({
          title: '选择收货地址',
          city: '上海市',
          searchPlaceholder: '输入您的收货地址',
        }),
        demoBlockContext('address-header-demo-no-add-text'),
      ),
  },
  {
    // 多状态：不传 searchPlaceholder（可选），用契约默认的「输入您的收货地址」
    name: 'no-search-placeholder',
    label: '无搜索占位文案（用默认）',
    render: () =>
      addressHeaderBlock.render(
        addressHeaderBlock.props.parse({
          title: '选择收货地址',
          addText: '新增地址',
          city: '上海市',
        }),
        demoBlockContext('address-header-demo-no-search-placeholder'),
      ),
  },
]
