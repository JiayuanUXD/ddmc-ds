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
]
