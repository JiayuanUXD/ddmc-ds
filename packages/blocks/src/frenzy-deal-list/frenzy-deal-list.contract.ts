import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { frenzyProductCardContract } from '@ddmc-ds/biz/contracts'
import { blockDef } from '../define.js'

const dealTabSchema = z.object({
  key: z.string().meta({ label: '分类键' }),
  label: z.string().meta({ label: '分类名' }),
})

const frenzyDealSchema = frenzyProductCardContract.props.omit({ layout: true, listStyle: true, originalPrice: true, subtitle: true, benefit: true }).extend({
  id: z.string().meta({ label: '商品 ID' }),
  tab: z.string().meta({ label: '所属分类键' }),
  image: z.string().meta({ label: '商品图 URL' }),
  title: z.string().meta({ label: '商品标题' }),
  sellingPoint: z.string().meta({ label: '卖点文案' }),
  tags: z.array(z.string()).default([]).meta({ label: '口碑/促销标签' }),
  discountLabel: z.string().default('低至6.3折').meta({ label: '折扣角标' }),
  price: z.string().meta({ label: '疯抢价' }),
  unit: z.string().default('/盒').meta({ label: '单位' }),
  originPrice: z.string().meta({ label: '原价' }),
})

export const frenzyDealListProps = z.object({
  activeTab: z.string().default('rec').meta({ label: '当前激活分类' }),
  tabs: z.array(dealTabSchema).meta({ label: '分类页签' }),
  deals: z.array(frenzyDealSchema).meta({ label: '单列疯抢商卡列表' }),
})

export const frenzyDealListDef = blockDef({
  name: 'FrenzyDealList',
  label: '今日疯抢单列商品流',
  version: '1.0.0',
  status: 'draft',
  summary: '今日疯抢会场分类页签栏与带闪电抢购条的单列大促商品列表',
  source: 'packages/blocks/src/frenzy-deal-list',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:78288' },
  props: frenzyDealListProps,
  slots: ['content'],
  events: [
    { name: 'tabChange', label: '切换分类页签', payload: z.object({ key: z.string() }) },
    { name: 'cardPress', label: '点击商品卡片', payload: z.object({ id: z.string() }) },
    { name: 'grabPress', label: '点击立即抢购', payload: z.object({ id: z.string() }) },
  ],
  variants: [
    {
      name: 'default',
      label: '默认',
      props: {
        activeTab: 'rec',
        tabs: [
          { key: 'rec', label: '推荐' },
          { key: 'fruit', label: '水果鲜花' },
          { key: 'veg', label: '蔬菜豆制品' },
          { key: 'meat', label: '肉禽蛋' },
          { key: 'seafood', label: '水产海鲜' },
        ],
        deals: [
          {
            id: 'fd-1',
            tab: 'fruit',
            image: placeholderImage('西梅', 220, 220),
            title: '智利西梅 约250g',
            sellingPoint: '放软更甜 | 汁水充足 | 饱满圆润',
            tags: ['销量飙升30%', '29万人已买', '98%+好评率'],
            discountLabel: '低至6.3折',
            price: '11.8',
            unit: '/盒',
            originPrice: '13.8',
          },
          {
            id: 'fd-2',
            tab: 'veg',
            image: placeholderImage('沙拉', 220, 220),
            title: '有机脆嫩轻食沙拉菜 200g',
            sellingPoint: '当日鲜采 | 开袋即食 | 爽口清甜',
            tags: ['满3件8折', '销量飙升30%'],
            discountLabel: '低至6.3折',
            price: '11.8',
            unit: '/盒',
            originPrice: '13.8',
          },
        ],
      },
    },
    {
      // 空态：没有页签也没有商品（两项都允许为空数组）
      name: 'empty',
      label: '空页签与商品（空态）',
      props: { activeTab: 'rec', tabs: [], deals: [] },
    },
    {
      // 边界：只有一个商品（真实数据 `frenzy-landing.deals` 的第一项）
      name: 'single-deal',
      label: '单个商品',
      props: {
        activeTab: 'rec',
        tabs: [{ key: 'rec', label: '推荐' }],
        deals: [
          {
            id: 'fd-1',
            tab: 'fruit',
            image: placeholderImage('耙耙柑', 300, 300),
            title: '四川耙耙柑 约500g',
            sellingPoint: '放软更甜 | 汁水充足 | 饱满圆润',
            tags: ['销量飙升30%', '29万人已买', '98%+好评率'],
            discountLabel: '低至6.3折',
            price: '11.8',
            unit: '/盒',
            originPrice: '13.8',
          },
        ],
      },
    },
    {
      // 多状态：切到「水果鲜花」页签（真实页面 `frenzy-landing` 的 `activeTab` 变量取值之一）
      name: 'fruit-tab',
      label: '水果鲜花页签',
      props: {
        activeTab: 'fruit',
        tabs: [
          { key: 'rec', label: '推荐' },
          { key: 'fruit', label: '水果鲜花' },
        ],
        deals: [
          {
            id: 'fd-1',
            tab: 'fruit',
            image: placeholderImage('耙耙柑', 300, 300),
            title: '四川耙耙柑 约500g',
            sellingPoint: '放软更甜 | 汁水充足 | 饱满圆润',
            tags: ['销量飙升30%', '29万人已买', '98%+好评率'],
            discountLabel: '低至6.3折',
            price: '11.8',
            unit: '/盒',
            originPrice: '13.8',
          },
        ],
      },
    },
  ],
})
