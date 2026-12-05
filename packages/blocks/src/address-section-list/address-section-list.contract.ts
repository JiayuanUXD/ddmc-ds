import { z } from 'zod'
import { blockDef } from '../define.js'

const addressTagSchema = z.object({
  text: z.string().meta({ label: '标签文案', description: '如「默认」「常用」「公司」「家」「最近使用」「暂未开通」' }),
  tone: z.enum(['brand-solid', 'warning-subtle', 'brand-subtle', 'neutral', 'outline']).meta({ label: '标签色调' }),
})

const savedAddressSchema = z.object({
  id: z.string().meta({ label: '地址 id' }),
  title: z.string().meta({ label: '主地址名称' }),
  detail: z.string().meta({ label: '门牌号/补充位置' }),
  contact: z.string().meta({ label: '收货人与手机号' }),
  tags: z.array(addressTagSchema).default([]).meta({ label: '地址标签列表' }),
  disabled: z.boolean().default(false).meta({ label: '是否暂未开通不可选' }),
})

const poiAddressSchema = z.object({
  id: z.string().meta({ label: '地点 id' }),
  title: z.string().meta({ label: '地点名称' }),
  subtitle: z.string().meta({ label: '详细街道描述' }),
  disabledTag: z.string().optional().meta({ label: '暂未开通标签文案' }),
  disabled: z.boolean().default(false).meta({ label: '是否不可选' }),
})

export const addressSectionListProps = z.object({
  selectedId: z.string().default('addr-1').meta({ label: '当前选中的收货地址 id' }),
  mySectionTitle: z.string().default('我的收货地址').meta({ label: '我的收货地址分组标题' }),
  manageText: z.string().default('管理').meta({ label: '管理入口文案' }),
  savedAddresses: z.array(savedAddressSchema).default([]).meta({ label: '已保存收货地址列表' }),
  currentSectionTitle: z.string().default('当前地址').meta({ label: '当前定位分组标题' }),
  currentAddress: poiAddressSchema.optional().meta({ label: '当前定位地址' }),
  relocateText: z.string().default('重新定位').meta({ label: '重新定位按钮文案' }),
  nearbySectionTitle: z.string().default('附近地址').meta({ label: '附近地址分组标题' }),
  nearbyAddresses: z.array(poiAddressSchema).default([]).meta({ label: '附近推荐地址列表' }),
})

const DEMO_SAVED = [
  {
    id: 'addr-1',
    title: '叮咚买菜总部总部总部总部总部总部总部总部',
    detail: '外卖架上',
    contact: '王先生 18888888888',
    tags: [
      { text: '默认', tone: 'brand-solid' as const },
      { text: '常用', tone: 'warning-subtle' as const },
      { text: '公司', tone: 'brand-subtle' as const },
    ],
    disabled: false,
  },
  {
    id: 'addr-2',
    title: '张江科学之门公寓',
    detail: '88号楼808',
    contact: '王先生 18888888888',
    tags: [{ text: '家', tone: 'brand-subtle' as const }],
    disabled: false,
  },
  {
    id: 'addr-3',
    title: '上海迪士尼度假区',
    detail: '88号楼808',
    contact: '王先生 18888888888',
    tags: [
      { text: '最近使用', tone: 'neutral' as const },
      { text: '暂未开通', tone: 'outline' as const },
    ],
    disabled: true,
  },
]

export const addressSectionListDef = blockDef({
  name: 'AddressSectionList',
  label: '收货地址分组列表',
  version: '1.0.0',
  status: 'draft',
  summary: '包含「我的收货地址」「当前地址」「附近地址」三段式卡片列表，支持单选切换、暂未开通置灰与重新定位',
  source: 'packages/blocks/src/address-section-list',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25699:55933' },
  props: addressSectionListProps,
  slots: ['content'],
  events: [
    {
      name: 'select',
      label: '选择收货地址',
      payload: z.object({ id: z.string().meta({ label: '选中的地址 id' }) }),
    },
    { name: 'managePress', label: '点击管理地址' },
    { name: 'relocatePress', label: '点击重新定位' },
  ] as const,
  variants: [
    {
      name: 'default',
      label: '默认（已保存/当前/附近三段）',
      props: {
        selectedId: 'addr-1',
        savedAddresses: DEMO_SAVED,
        currentAddress: {
          id: 'cur-1',
          title: '张江科学之门',
          subtitle: '上海市浦东新区中环路上海市建平实验中学(张江校区)东北侧约190米',
          disabled: false,
        },
        nearbyAddresses: [
          { id: 'near-1', title: '叮咚买菜总部', subtitle: '上海市浦东新区育仁路188弄张江科学之门T4栋', disabled: false },
          {
            id: 'near-2',
            title: '星巴克(张江科学之门店)',
            subtitle: '上海市浦东新区中环路上海市建平实验中学(张江校区)东北侧约210米',
            disabledTag: '暂未开通',
            disabled: true,
          },
        ],
      },
    },
    {
      // 空态：没有已保存的地址（`savedAddresses` 允许为空数组），当前地址与附近地址取真实数据
      name: 'no-saved',
      label: '无已保存地址（空态）',
      props: {
        selectedId: 'cur-1',
        savedAddresses: [],
        currentAddress: {
          id: 'cur-1',
          title: '张江科学之门',
          subtitle: '上海市浦东新区中环路上海市建平实验中学(张江校区)东北侧约190米',
          disabled: false,
        },
        nearbyAddresses: [
          { id: 'near-1', title: '叮咚买菜总部', subtitle: '上海市浦东新区育仁路188弄张江科学之门T4栋', disabled: false },
        ],
      },
    },
    {
      // 边界：只有一个已保存地址（真实数据 `address-select.savedAddresses` 的第一项）
      name: 'single-saved',
      label: '单个已保存地址',
      props: {
        selectedId: 'addr-1',
        savedAddresses: [
          {
            id: 'addr-1',
            title: '叮咚买菜总部总部总部总部总部总部总部总部',
            detail: '外卖架上',
            contact: '王先生 18888888888',
            tags: [
              { text: '默认', tone: 'brand-solid' },
              { text: '常用', tone: 'warning-subtle' },
              { text: '公司', tone: 'brand-subtle' },
            ],
            disabled: false,
          },
        ],
        currentAddress: {
          id: 'cur-1',
          title: '张江科学之门',
          subtitle: '上海市浦东新区中环路上海市建平实验中学(张江校区)东北侧约190米',
          disabled: false,
        },
        nearbyAddresses: [],
      },
    },
    {
      // 多状态：没有附近地址（`nearbyAddresses` 允许为空数组）
      name: 'no-nearby',
      label: '无附近地址',
      props: {
        selectedId: 'addr-1',
        savedAddresses: [
          {
            id: 'addr-1',
            title: '叮咚买菜总部总部总部总部总部总部总部总部',
            detail: '外卖架上',
            contact: '王先生 18888888888',
            tags: [{ text: '默认', tone: 'brand-solid' }],
            disabled: false,
          },
        ],
        currentAddress: {
          id: 'cur-1',
          title: '张江科学之门',
          subtitle: '上海市浦东新区中环路上海市建平实验中学(张江校区)东北侧约190米',
          disabled: false,
        },
        nearbyAddresses: [],
      },
    },
  ],
})

export default addressSectionListDef
