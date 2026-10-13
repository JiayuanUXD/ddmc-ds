import { vars } from '@ddmc-ds/tokens'
import type { Demo } from '@ddmc-ds/ui'
import { ProductInfoList } from './ProductInfoList.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认态（含单值、备注、多值与说明）',
    render: () => (
      <div style={{ width: vars.layout.screen.width, padding: '12px 0', background: vars.color.bg.page }}>
        <ProductInfoList
          title="详情"
          rows={[
            { name: '生产日期', values: [{ text: '2022年12月01日', remark: '时间以实物为准' }] },
            { name: '保质期', values: [{ text: '5天' }] },
            {
              name: '产地',
              values: [
                { text: '海口市', remark: '原料产地', description: '具体产地以实际购买商品批次为准' },
                { text: '上海市', remark: '加工产地', description: '具体产地以实际购买商品批次为准' },
              ],
            },
          ]}
        />
      </div>
    ),
  },
]
