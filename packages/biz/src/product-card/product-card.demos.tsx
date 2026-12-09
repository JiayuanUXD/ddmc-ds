import { vars } from '@ddmc-ds/tokens'
import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { ProductCard } from './ProductCard.js'

const mockProduct = {
  image: placeholderImage('特选有机草莓', 400, 400),
  title: '特选有机草莓 500g',
  price: '29.90',
  unit: '/盒',
  benefitPoint: '鲜甜多汁｜自然成熟',
  orderCount: '2.1万人已下单',
}

// 单列整行宽 = 参考机型屏宽 − 左右页边距（layout.screen.width − 2 × space.9，设计负责人 2026-09-30 决定 D-7 起为
// 390 − 2×9 = 372）；原来写死 357 是旧机型 375 − 2×9，接手 T2 修复轮 1（评审 M-7）改为由设计变量推导。
// 泳道、新人专区按设计稿定宽 112，不走整行宽：泳道用 swimlane-image-size，新人专区用 new-user-image-size + 左右 space.6。
export const demos: Demo[] = [
  {
    name: 'default',
    label: '双列推荐（默认态）',
    render: () => (
      <div style={{ width: 182 }}>
        <ProductCard
          layout="double-col"
          image={mockProduct.image}
          title={mockProduct.title}
          price={mockProduct.price}
          unit={mockProduct.unit}
          benefitPoint={mockProduct.benefitPoint}
          orderCount={mockProduct.orderCount}
          onPress={() => {}}
          onCartPress={() => {}}
        />
      </div>
    ),
  },
  {
    name: 'double-col',
    label: '双列推荐变体',
    render: () => (
      <div style={{ width: 182 }}>
        <ProductCard
          layout="double-col"
          image={mockProduct.image}
          title={mockProduct.title}
          price={mockProduct.price}
          unit={mockProduct.unit}
          star
          benefitPoint={mockProduct.benefitPoint}
          orderCount={mockProduct.orderCount}
          mktTags={[
            { type: 'green', text: '明日送达' },
            { type: 'save', text: '省3元' },
          ]}
        />
      </div>
    ),
  },
  {
    name: 'single-col',
    label: '单列搜索卡片',
    render: () => (
      <div style={{ width: `calc(${vars.layout.screen.width} - 2 * ${vars.space['9']})` }}>
        <ProductCard
          layout="single-col"
          image={mockProduct.image}
          title="精选泰国金枕榴莲 1个装"
          price="129.00"
          unit="/个"
          star
          orderCount="5000+人已下单"
          rankBanner="热卖榴莲榜第1名"
          rankTag="水产海鲜榜 第1名"
          recommendReason="果肉细腻｜香甜无核"
          titleTags={['new', 'frenzy']}
          mktTags={[
            { type: 'pink', text: '限时特惠' },
            { type: 'discount', text: '6.8折' },
          ]}
        />
      </div>
    ),
  },
  {
    name: 'out-of-stock',
    label: '缺货售罄态',
    render: () => (
      <div style={{ width: 182 }}>
        <ProductCard
          layout="double-col"
          image={mockProduct.image}
          title={mockProduct.title}
          price={mockProduct.price}
          unit={mockProduct.unit}
          outOfStock
          outOfStockText="补货中"
        />
      </div>
    ),
  },
  {
    name: 'three-col',
    label: '三列推荐',
    render: () => (
      <div style={{ width: 115 }}>
        <ProductCard
          layout="three-col"
          image={placeholderImage('赣南脐橙', 300, 300)}
          title="赣南脐橙 2.5kg"
          price="39.90"
          unit="/箱"
          mktTags={[{ type: 'orange', text: '限时特价' }]}
        />
      </div>
    ),
  },
  {
    name: 'swimlane',
    label: '泳道卡片',
    render: () => (
      <div style={{ width: vars.productCard.swimlaneImageSize }}>
        <ProductCard
          layout="swimlane"
          image={placeholderImage('日日鲜牛奶', 300, 300)}
          title="日日鲜冷藏鲜牛奶 950ml"
          price="12.80"
          unit="/瓶"
          originPrice="16.90"
          mktTags={[{ type: 'blue', text: '首单特惠' }]}
        />
      </div>
    ),
  },
  {
    name: 'new-user',
    label: '新人专区',
    render: () => (
      <div style={{ width: `calc(${vars.productCard.newUserImageSize} + 2 * ${vars.space['6']})` }}>
        <ProductCard
          layout="new-user"
          image={placeholderImage('崇明生态草莓', 300, 300)}
          title="崇明生态草莓 500g 精装盒"
          price="29.90"
          unit="/盒"
          benefitPoint="鲜甜多汁｜自然成熟"
          mktTags={[{ type: 'green', text: '明日送达' }]}
        />
      </div>
    ),
  },
]
