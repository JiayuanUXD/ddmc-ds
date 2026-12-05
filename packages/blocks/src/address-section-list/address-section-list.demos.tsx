import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { addressSectionListBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（已保存/当前/附近三段）',
    render: () =>
      addressSectionListBlock.render(
        addressSectionListBlock.props.parse({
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
            {
              id: 'addr-2',
              title: '张江科学之门公寓',
              detail: '88号楼808',
              contact: '王先生 18888888888',
              tags: [{ text: '家', tone: 'brand-subtle' }],
              disabled: false,
            },
            {
              id: 'addr-3',
              title: '上海迪士尼度假区',
              detail: '88号楼808',
              contact: '王先生 18888888888',
              tags: [
                { text: '最近使用', tone: 'neutral' },
                { text: '暂未开通', tone: 'outline' },
              ],
              disabled: true,
            },
          ],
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
        }),
        demoBlockContext('address-section-list-demo-default'),
      ),
  },
  {
    // 空态：没有已保存的地址（`savedAddresses` 允许为空数组），当前地址与附近地址取真实数据
    name: 'no-saved',
    label: '无已保存地址（空态）',
    render: () =>
      addressSectionListBlock.render(
        addressSectionListBlock.props.parse({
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
        }),
        demoBlockContext('address-section-list-demo-no-saved'),
      ),
  },
  {
    // 边界：只有一个已保存地址（真实数据 `address-select.savedAddresses` 的第一项）
    name: 'single-saved',
    label: '单个已保存地址',
    render: () =>
      addressSectionListBlock.render(
        addressSectionListBlock.props.parse({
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
        }),
        demoBlockContext('address-section-list-demo-single-saved'),
      ),
  },
  {
    // 多状态：没有附近地址（`nearbyAddresses` 允许为空数组）
    name: 'no-nearby',
    label: '无附近地址',
    render: () =>
      addressSectionListBlock.render(
        addressSectionListBlock.props.parse({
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
        }),
        demoBlockContext('address-section-list-demo-no-nearby'),
      ),
  },
]
