import gallery from './art/gallery.svg.gz?url&inline'
import summary from './art/summary.svg.gz?url&inline'
import promotion from './art/promotion.svg.gz?url&inline'
import service from './art/service.svg.gz?url&inline'
import trace from './art/trace.svg.gz?url&inline'
import nutrition from './art/nutrition.svg.gz?url&inline'
import review from './art/review.svg.gz?url&inline'
import questions from './art/questions.svg.gz?url&inline'
import similar from './art/similar.svg.gz?url&inline'
import together from './art/together.svg.gz?url&inline'
import shop from './art/shop.svg.gz?url&inline'
import recipe from './art/recipe.svg.gz?url&inline'
import details from './art/details.svg.gz?url&inline'
import recommend from './art/recommend.svg.gz?url&inline'
import end from './art/end.svg.gz?url&inline'

export const sections = [
  { key: 'gallery', label: '白萝卜主图、药食同源、营养提示', image: gallery, top: 0, height: 443 },
  { key: 'summary', label: '品质之爱、单品购买、搭配购买、山林雪花黑猪鲜去皮五花肉约350g', image: summary, top: 443, height: 437 },
  { key: 'promotion', label: '活动与榜单', image: promotion, top: 880, height: 99 },
  { key: 'service', label: '配送、资质、服务', image: service, top: 979, height: 135 },
  { key: 'trace', label: '源头真实可溯，安全放心可及', image: trace, top: 1114, height: 139 },
  { key: 'nutrition', label: '营养师建议、配料表与营养成分表', image: nutrition, top: 1253, height: 669.24 },
  { key: 'review', label: '评价（20万+），近1个月好评率99.9%', image: review, top: 1922.24, height: 352.5 },
  { key: 'questions', label: '大家都在问', image: questions, top: 2274.74, height: 181.0 },
  { key: 'similar', label: '相似商品', image: similar, top: 2455.74, height: 261.0 },
  { key: 'together', label: '经常一起买', image: together, top: 2716.74, height: 261.0 },
  { key: 'shop', label: '滋补好物', image: shop, top: 2977.74, height: 77.0 },
  { key: 'recipe', label: '灵魂菜谱', image: recipe, top: 3054.74, height: 401.0 },
  { key: 'details', label: '商品详情与查看全部', image: details, top: 3455.74, height: 569.26 },
  { key: 'recommend', label: '猜你喜欢', image: recommend, top: 4025, height: 462.74 },
  { key: 'end', label: '反馈与回顶', image: end, top: 4487.74, height: 109.0 },
] as const
