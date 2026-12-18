import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { demoBlockContext } from '../define.js'
import { qualityChannelFeedBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认',
    render: () =>
      qualityChannelFeedBlock.render(
        qualityChannelFeedBlock.props.parse({
          activeCategoryId: 'rec',
          categories: [
            { id: 'rec', label: '推荐' },
            { id: 'organic', label: '有机/0系列' },
            { id: 'breakfast', label: '儿童早餐' },
            { id: 'meat', label: '安心肉蛋' },
            { id: 'seafood', label: '水产海鲜' },
            { id: 'produce', label: '严选果蔬' },
          ],
          products: [
            {
              id: 'ql-1',
              categoryId: 'rec',
              image: placeholderImage('鲜牛奶', 400, 260),
              channelTag: '有机汇',
              highlightTitle: '4.0 优质蛋白',
              bulletPoints: ['原生高钙', '性价比高', 'A2蛋白易吸收'],
              rankBadge: 'TOP 牛奶人气榜第1名',
              title: '叮咚V5有机A2β-酪蛋白4.0鲜牛奶 950mL/盒',
              price: '12.8',
              unit: '/份',
              originPrice: '14.76',
            },
            {
              id: 'ql-2',
              categoryId: 'seafood',
              image: placeholderImage('生蚝', 400, 260),
              channelTag: '有机汇',
              highlightTitle: '比手掌大',
              bulletPoints: ['蒸10分钟', '加量不加价', '鲜活有机'],
              rankBadge: '好评率超96%',
              title: '鲜活有机乳山净化生蚝1只 280g',
              price: '12.8',
              unit: '/份',
            },
          ],
        }),
        demoBlockContext('quality-channel-feed-default'),
      ),
  },
  {
    // 空态：没有分类也没有商品（两项都允许为空数组）
    name: 'empty',
    label: '空分类与商品（空态）',
    render: () =>
      qualityChannelFeedBlock.render(
        qualityChannelFeedBlock.props.parse({ activeCategoryId: 'rec', categories: [], products: [] }),
        demoBlockContext('quality-channel-feed-empty'),
      ),
  },
  {
    // 边界：只有一个商品（真实数据 `quality-love.products` 的第一项）
    name: 'single-product',
    label: '单个商品',
    render: () =>
      qualityChannelFeedBlock.render(
        qualityChannelFeedBlock.props.parse({
          activeCategoryId: 'organic',
          categories: [{ id: 'organic', label: '有机/0系列' }],
          products: [
            {
              id: 'ql-milk',
              categoryId: 'organic',
              image: placeholderImage('鲜牛奶', 300, 300),
              channelTag: '有机汇',
              highlightTitle: '4.0 优质蛋白',
              bulletPoints: ['原生高钙', '性价比高', 'A2蛋白易吸收'],
              rankBadge: 'TOP 牛奶人气榜第1名',
              title: '叮咚V5有机A2β-酪蛋白4.0鲜牛奶 950mL/盒',
              price: '12.8',
              unit: '/份',
              originPrice: '14.76',
            },
          ],
        }),
        demoBlockContext('quality-channel-feed-single-product'),
      ),
  },
  {
    // 多状态：切到「水产海鲜」分类（真实页面 `quality-love` 的 `activeCategoryId` 变量取值之一）
    name: 'seafood-category',
    label: '水产海鲜分类',
    render: () =>
      qualityChannelFeedBlock.render(
        qualityChannelFeedBlock.props.parse({
          activeCategoryId: 'seafood',
          categories: [
            { id: 'rec', label: '推荐' },
            { id: 'seafood', label: '水产海鲜' },
          ],
          products: [
            {
              id: 'ql-oyster',
              categoryId: 'seafood',
              image: placeholderImage('生蚝', 300, 300),
              channelTag: '有机汇',
              highlightTitle: '比手掌大',
              bulletPoints: ['蒸10分钟', '加量不加价', '鲜活有机'],
              rankBadge: '好评率 99%',
              title: '鲜活有机乳山净化生蚝 280g',
              price: '12.8',
              unit: '/份',
              originPrice: '16.90',
            },
          ],
        }),
        demoBlockContext('quality-channel-feed-seafood-category'),
      ),
  },
]
