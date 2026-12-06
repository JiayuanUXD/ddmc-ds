import { z } from 'zod'
import { blockDef } from '../define.js'

const sheetAddressItemSchema = z.object({
  id: z.string().meta({ label: '地址 ID' }),
  tags: z.array(z.string()).default([]).meta({ label: '标签列表（默认/常用/公司/家/暂未开通）' }),
  address: z.string().meta({ label: '详细地址' }),
  contact: z.string().meta({ label: '收货人与手机号' }),
  remarks: z.array(z.string()).default([]).meta({ label: '备注标签列表' }),
  inRange: z.boolean().default(true).meta({ label: '是否在服务范围内' }),
})

export const addressSelectSheetProps = z.object({
  selectedId: z.string().default('addr1').meta({ label: '当前选中的地址 ID' }),
  items: z.array(sheetAddressItemSchema).meta({ label: '地址列表' }),
  addButtonText: z.string().default('添加新地址').meta({ label: '底部按钮文案' }),
})

export const addressSelectSheetDef = blockDef({
  name: 'AddressSelectSheet',
  label: '选择收货地址面板',
  version: '1.0.0',
  status: 'draft',
  summary: '购物车与提单页共用的收货地址选择半屏面板，区分服务范围内/范围外地址、展示备注标签并提供编辑与新增入口',
  source: 'packages/blocks/src/address-select-sheet',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25720:189849' },
  props: addressSelectSheetProps,
  slots: ['content'],
  events: [
    { name: 'select', label: '选择地址', payload: z.object({ id: z.string() }) },
    { name: 'edit', label: '编辑地址', payload: z.object({ id: z.string() }) },
    { name: 'addPress', label: '点击添加新地址' },
  ],
  variants: [
    {
      name: 'default',
      label: '选择收货地址（25720:189849）',
      props: {
        selectedId: 'addr1',
        items: [
          {
            id: 'addr1',
            tags: ['默认', '常用', '公司'],
            address: '叮咚买菜总部外卖架上',
            contact: '王先生 18888888888',
            remarks: ['不允许打电话', '不允许敲门或按门铃', '无需联系放家门口', '请放门口柜子上，别放地上'],
            inRange: true,
          },
          {
            id: 'addr2',
            tags: ['家'],
            address: '张江科学之门公寓88号楼808',
            contact: '王先生 18888888888',
            remarks: [],
            inRange: true,
          },
          {
            id: 'addr3',
            tags: ['默认', '常用', '公司', '暂未开通'],
            address: '上海迪士尼度假区88号楼808',
            contact: '王先生 18888888888',
            remarks: ['不允许打电话', '不允许敲门或按门铃'],
            inRange: false,
          },
        ],
      },
    },
    {
      // 空态：没有收货地址（`items` 允许为空数组）
      name: 'empty',
      label: '空地址列表（空态）',
      props: { items: [] },
    },
    {
      // 异常：只剩服务范围外的地址（真实数据 `checkout.addressSheet` 里 inRange=false 的那条）
      name: 'out-of-range',
      label: '仅范围外地址（异常）',
      props: {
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
      },
    },
    {
      // 边界：只有一个地址、没有备注标签（真实数据 `checkout.addressSheet` 的 addr2）
      name: 'single',
      label: '单个地址、无备注',
      props: {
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
      },
    },
  ],
})

export default addressSelectSheetDef
