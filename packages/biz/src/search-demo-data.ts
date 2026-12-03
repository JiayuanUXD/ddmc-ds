import mango from './search-promotion-card/assets/mango.jpg'
import lychee from './search-promotion-card/assets/lychee.jpg'
import bayberry from './search-promotion-card/assets/bayberry.jpg'
import rankYogurt from './search-promotion-card/assets/rankYogurt.jpg'
import rankSoy from './search-promotion-card/assets/rankSoy.jpg'
import rankBottle from './search-promotion-card/assets/rankBottle.png'
import rankPack from './search-promotion-card/assets/rankPack.jpg'
import listYogurt from './search-ranking-card/assets/list-yogurt.jpg'
import listCup from './search-ranking-card/assets/list-cup.jpg'
import listSoy from './search-ranking-card/assets/list-soy.jpg'
import listBottle from './search-ranking-card/assets/list-bottle.png'
import categoryImage from './search-promotion-card/assets/categoryImage.jpg'
import filterImage from './search-promotion-card/assets/filterImage.jpg'
export { categoryImage, filterImage }
export const searchProductExamples = [
  { key: 'mango', image: mango, title: '贵妃芒 约800g', price: '38.76', orderCount: '500+人一起买' },
  {
    key: 'lychee',
    image: lychee,
    title: '【早期尝鲜】妃子笑荔枝 约450g',
    price: '36.76',
    priceTone: 'member' as const,
    originPrice: '40.76',
    orderCount: '500+人一起买',
  },
  {
    key: 'bayberry',
    image: bayberry,
    title: '高山小黑炭（荸荠）杨梅 250g',
    price: '38.76',
    orderCount: '500+人一起买',
  },
]
export const searchCarouselExamples = [
  ...searchProductExamples,
  ...searchProductExamples.map((p) => ({ ...p, key: p.key + '-next' })),
  ...searchProductExamples.map((p) => ({ ...p, key: p.key + '-third' })),
]
export const rankingProductExamples = [
  { key: 'rank-yogurt', image: rankYogurt, title: '酸奶人气榜第一名', price: '18.9' },
  { key: 'rank-soy', image: rankSoy, title: '元气早餐豆乳', price: '12.9' },
  { key: 'rank-bottle', image: rankBottle, title: '宝妈严选酸奶', price: '16.9' },
  { key: 'rank-pack', image: rankPack, title: '整箱酸奶', price: '29.9' },
]
export const rankingListExamples = [
  {...rankingProductExamples[0]!,image:listYogurt},
  {key:'rank-cup',image:listCup,title:'如实酸奶',price:'9.9'},
  {...rankingProductExamples[1]!,image:listSoy},
  {...rankingProductExamples[2]!,image:listBottle},
]
