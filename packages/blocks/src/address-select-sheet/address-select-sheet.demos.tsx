import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { addressSelectSheetBlock } from './index.js'
import { addressSelectSheetDef } from './address-select-sheet.contract.js'

const defaultProps = addressSelectSheetDef.variants![0]!.props

export const demos: Demo[] = [
  {
    name: 'default',
    label: '选择收货地址（25720:189849）',
    render: () => addressSelectSheetBlock.render(addressSelectSheetBlock.props.parse(defaultProps), demoBlockContext('address-select-sheet-1')),
  },
  {
    // 空态：没有收货地址（`items` 允许为空数组）
    name: 'empty',
    label: '空地址列表（空态）',
    render: () => addressSelectSheetBlock.render(addressSelectSheetBlock.props.parse({ items: [] }), demoBlockContext('address-select-sheet-empty')),
  },
  {
    // 异常：只剩服务范围外的地址（真实数据 `checkout.addressSheet` 里 inRange=false 的那条）
    name: 'out-of-range',
    label: '仅范围外地址（异常）',
    render: () =>
      addressSelectSheetBlock.render(
        addressSelectSheetBlock.props.parse({
          selectedId: 'addr3',
          items: [
            {
              id: 'addr3',
              tags: ['默认', '常用', '公司', '暂未开通'],
              address: '上海迪士尼度假区88号楼808',
              contact: '王先生 18888888888',
              remarks: ['不允许打电话'],
              inRange: false,
            },
          ],
        }),
        demoBlockContext('address-select-sheet-out-of-range'),
      ),
  },
  {
    // 边界：只有一个地址、没有备注标签（真实数据 `checkout.addressSheet` 的 addr2）
    name: 'single',
    label: '单个地址、无备注',
    render: () =>
      addressSelectSheetBlock.render(
        addressSelectSheetBlock.props.parse({
          selectedId: 'addr2',
          items: [
            {
              id: 'addr2',
              tags: ['家'],
              address: '张江科学之门公寓88号楼808',
              contact: '王先生 18888888888',
              remarks: [],
              inRange: true,
            },
          ],
        }),
        demoBlockContext('address-select-sheet-single'),
      ),
  },
]
