import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { productWaterfallBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认双列瀑布流',
    render: () =>
      productWaterfallBlock.render(
        {
          products: [
            {
              id: '1',
              title: '叮咚自产 鲜嫩茼蒿 300g',
              price: '5.90',
              unit: '/把',
              benefitPoint: '叮咚基地｜当日采摘',
              image: placeholderImage('茼蒿', 300, 300),
              mktTags: [{ type: 'green', text: '今日达' }],
            },
            {
              id: '2',
              title: '乳山 鲜活带壳生蚝 6只',
              price: '29.90',
              unit: '/盒',
              benefitPoint: '乳山产地｜全批次检测',
              image: placeholderImage('生蚝', 300, 300),
              mktTags: [{ type: 'low-price', text: '近14天低价' }],
            },
          ],
        },
        demoBlockContext('product-waterfall-demo'),
      ),
  },
  {
    // 空态不适用：`products` 至少 1 项（见 rules.md「没有推荐商品时整个楼层不放」），这里补奇偶分列的边界
    name: 'single',
    label: '单个商品（右列为空）',
    render: () =>
      productWaterfallBlock.render(
        {
          products: [
            {
              id: '3',
              title: '良芯匠人 软糯白馒头 6只',
              price: '12.80',
              unit: '/袋',
              benefitPoint: '反复揉搓｜传统工艺',
              image: placeholderImage('白馒头', 300, 300),
              mktTags: [{ type: 'save', text: '省2.0元' }],
            },
          ],
        },
        demoBlockContext('product-waterfall-single'),
      ),
  },
  {
    name: 'out-of-stock',
    label: '缺货（异常）',
    render: () =>
      productWaterfallBlock.render(
        {
          products: [
            {
              id: '4',
              title: '好食光 手工麻酱凉皮 280g',
              price: '9.90',
              unit: '/份',
              benefitPoint: '现做即食｜麻酱足料',
              image: placeholderImage('麻酱凉皮', 300, 300),
              mktTags: [{ type: 'pink', text: '限时抢' }],
              outOfStock: true,
            },
            {
              id: '5',
              title: '和润 手撕鲜制奶酪条 5支',
              price: '19.90',
              unit: '/盒',
              benefitPoint: '天然牛乳｜无添加',
              image: placeholderImage('奶酪条', 300, 300),
              mktTags: [{ type: 'green', text: '明日送达' }],
              outOfStock: true,
            },
          ],
        },
        demoBlockContext('product-waterfall-out-of-stock'),
      ),
  },
  {
    // 多状态：划线原价、五星徽标、两个营销标签同时出现（支付成功页推荐位 `pay-success.products` 的真实数据）
    name: 'promo-rich',
    label: '多状态（划线价 + 五星 + 双标签）',
    render: () =>
      productWaterfallBlock.render(
        {
          products: [
            {
              id: 'ps-p1',
              title: '元气森林气泡水 无糖乳酸菌味 480ml',
              price: '5.50',
              unit: '/瓶',
              benefitPoint: '0糖0脂｜爽口解腻',
              image: placeholderImage('气泡水', 300, 300),
              originPrice: '6.50',
              star: true,
              mktTags: [
                { type: 'green', text: '明日送达' },
                { type: 'pink', text: '特惠' },
              ],
            },
            {
              id: 'ps-p2',
              title: '简爱0蔗糖发酵乳 高钙原味 135g*4杯',
              price: '26.90',
              unit: '/组',
              benefitPoint: '生牛乳发酵｜纯净配方',
              image: placeholderImage('简爱酸奶', 300, 300),
              originPrice: '31.90',
              star: true,
              mktTags: [
                { type: 'green', text: '今日达' },
                { type: 'low-price', text: '近14天低价' },
              ],
            },
            {
              id: 'ps-p3',
              title: '简爱父爱配方酸奶 儿童吸吸装 100g*4袋',
              price: '19.90',
              unit: '/组',
              benefitPoint: '0添加蔗糖｜控糖配方',
              image: placeholderImage('儿童酸奶', 300, 300),
              originPrice: '23.90',
              mktTags: [{ type: 'pink', text: '特惠' }],
            },
            {
              id: 'ps-p4',
              title: '光明如实酸奶 纯净发酵乳 135g*3杯',
              price: '21.90',
              unit: '/组',
              benefitPoint: '绵密拉丝｜100%生牛乳',
              image: placeholderImage('如实酸奶', 300, 300),
              originPrice: '25.90',
              star: true,
              mktTags: [{ type: 'green', text: '低温直达' }],
            },
          ],
        },
        demoBlockContext('product-waterfall-promo-rich'),
      ),
  },
]
