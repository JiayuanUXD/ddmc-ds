import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { ProductCard } from './ProductCard.js'

const mockProduct = {
  image: placeholderImage('特选有机草莓', '#10B981', 400, 400),
  title: '特选有机草莓 500g',
  price: '29.90',
  unit: '/盒',
  benefitPoint: '鲜甜多汁｜自然成熟',
  orderCount: '2.1万人已下单',
}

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
            { type: '绿色底', text: '明日送达' },
            { type: '省', text: '省3元' },
          ]}
        />
      </div>
    ),
  },
  {
    name: 'single-col',
    label: '单列搜索卡片',
    render: () => (
      <div style={{ width: 357 }}>
        <ProductCard
          layout="single-col"
          image={mockProduct.image}
          title="精选泰国金枕榴莲 1个装"
          price="129.00"
          unit="/个"
          star
          orderCount="5000+人已下单"
          rankBanner="热卖榴莲榜第1名"
          mktTags={[
            { type: '粉红底', text: '限时特惠' },
            { type: '折', text: '6.8折' },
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
]
