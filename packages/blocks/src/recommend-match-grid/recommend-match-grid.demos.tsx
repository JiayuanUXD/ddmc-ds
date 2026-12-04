import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { recommendMatchGridBlock } from './index.js'
import { recommendMatchGridDef } from './recommend-match-grid.contract.js'

const [match, addSuccess] = recommendMatchGridDef.variants!

export const demos: Demo[] = [
  {
    name: 'match',
    label: '推荐搭配（25708:152376）',
    render: () => recommendMatchGridBlock.render(recommendMatchGridBlock.props.parse(match!.props), demoBlockContext('recommend-match-grid-0')),
  },
  {
    name: 'addSuccess',
    label: '商详加购成功（25708:150943）',
    render: () => recommendMatchGridBlock.render(recommendMatchGridBlock.props.parse(addSuccess!.props), demoBlockContext('recommend-match-grid-1')),
  },
  {
    // 空态：没有推荐商品（`items` 允许为空数组）
    name: 'empty',
    label: '空列表（空态）',
    render: () =>
      recommendMatchGridBlock.render(recommendMatchGridBlock.props.parse({ variant: 'match', items: [] }), demoBlockContext('recommend-match-grid-empty')),
  },
  {
    // 边界：只有两个商品（取分类页真实配置 `category.bestMatch` 的前两项）
    name: 'few-items',
    label: '少量商品（两项）',
    render: () =>
      recommendMatchGridBlock.render(
        recommendMatchGridBlock.props.parse({
          variant: 'match',
          items: [
            { id: 'bm1', title: '元气森林气泡水白桃味 480ml', image: placeholderImage('气泡水', 200, 200), subText: '500+人一起买', price: '5.50', unit: '/瓶' },
            { id: 'bm2', title: '崇明小葱 200g 现摘', image: placeholderImage('小葱', 200, 200), subText: '500+人一起买', price: '3.90', unit: '/把' },
          ],
        }),
        demoBlockContext('recommend-match-grid-few-items'),
      ),
  },
  {
    // 另一组真实数据：商详加购成功 `product.addSuccess` 的六项（文案用契约默认值）
    name: 'add-success-real',
    label: '加购成功（商详页真实数据）',
    render: () =>
      recommendMatchGridBlock.render(
        recommendMatchGridBlock.props.parse({
          variant: 'addSuccess',
          items: [
            { id: 'as1', title: '元气森林气泡水白桃味 480ml', image: placeholderImage('气泡水', 200, 200), tags: ['明日送达', '特惠'], price: '5.50', unit: '/瓶' },
            { id: 'as2', title: '崇明小葱 200g 现摘', image: placeholderImage('小葱', 200, 200), tags: ['明日送达', '特惠'], price: '3.90', unit: '/把' },
            { id: 'as3', title: '海鲜捞汁（升级版本）500ml', image: placeholderImage('海鲜捞汁', 200, 200), tags: ['明日送达', '特惠'], price: '19.90', unit: '/瓶' },
            { id: 'as4', title: '叮咚自产 鲜嫩茼蒿 300g', image: placeholderImage('茼蒿', 200, 200), tags: ['明日送达'], price: '5.90', unit: '/把' },
            { id: 'as5', title: '乳山 鲜活带壳生蚝 6只', image: placeholderImage('生蚝', 200, 200), tags: ['特惠'], price: '29.90', unit: '/盒' },
            { id: 'as6', title: '智利进口 特大车厘子 500g', image: placeholderImage('车厘子', 200, 200), tags: ['明日送达'], price: '38.80', unit: '/盒' },
          ],
        }),
        demoBlockContext('recommend-match-grid-add-success-real'),
      ),
  },
]
