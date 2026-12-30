import { z } from 'zod'
import { badgeDataSchema, defineContract, placeholderImage } from '@ddmc-ds/ui/contracts'
import type { QualityProductData, QualityRecipeData } from './quality-product-card.types.js'
import { qualityProductCardMeta } from './quality-product-card.meta.js'

const color = z.enum(['green', 'cyan', 'yellow'])
const lines = z.union([z.literal(1), z.literal(2)])

const recommendation = z.object({
  title: z.string().meta({ label: '推荐理由' }),
  description: z.string().meta({ label: '推荐说明' }),
  mainColor: color.meta({ label: '主色', description: '绿色、青色或黄色。文字、划线及背景渐变由主色自动派生。' }),
}).meta({ label: '推荐理由模块' })

const bubble = z.object({
  kind: z.enum(['comment', 'aiComment', 'approval', 'purchase', 'trending']).meta({ label: '气泡类型' }),
  text: z.string().meta({ label: '气泡文案', description: '按可用宽度自然换行，供给文案控制在两行内。' }),
}).meta({ label: '可选口碑气泡' })

const recipe = z.object({
  image: z.string().meta({ label: '菜谱缩略图' }),
  title: z.string().meta({ label: '菜谱标题' }),
  detail: z.string().meta({ label: '菜谱描述' }),
}).meta({ label: '可选菜谱下挂' })

const price = z.object({
  value: z.string().meta({ label: '售价' }),
  unit: z.string().default('/份').meta({ label: '单位' }),
  originalPrice: z.string().optional().meta({ label: '原价' }),
}).meta({ label: '价格模块' })

const product = {
  id: z.string().meta({ label: '商品 ID' }),
  image: z.string().meta({ label: '商品主图 URL' }),
  title: z.string().meta({ label: '商品名称' }),
}

export const qualityProductCardProps = z.object({
  ...product,
  recommendation: recommendation.optional().meta({ label: '推荐理由（选填）' }),
  price,
  outOfStock: z.boolean().optional().meta({ label: '是否缺货', description: '缺货时加购置灰，点击提示商品已被抢光了。' }),
  badge: badgeDataSchema.optional().meta({ label: '加购角标', description: '与通用商卡复用 Badge，0不显示，超过99显示99+。' }),
  bubble: bubble.optional().meta({ label: '口碑气泡（选填）' }),
  recipe: recipe.optional().meta({ label: '菜谱下挂（选填）' }),
})

// 兼容上一版模块化配置，以原强调色作为新的主色。
export const legacyModuleQualityProductCardProps = qualityProductCardProps.extend({
  recommendation: z.object({
    title: z.string().meta({ label: '推荐理由' }),
    description: z.string().meta({ label: '推荐说明' }),
    emphasisColor: color.meta({ label: '旧版强调色' }),
    backgroundColor: color.meta({ label: '旧版背景色' }),
    backgroundStyle: z.enum(['standard', 'subtle']).default('standard').meta({ label: '旧版背景深浅' }),
  }).meta({ label: '旧版推荐理由模块' }),
})

// 兼容尚未迁移的品质之爱页面配置。新的商卡契约及示例统一使用独立模块字段。
export const legacyQualityProductCardProps = z.object({
  ...product,
  outOfStock: z.boolean().optional().meta({ label: '是否缺货' }),
  badge: badgeDataSchema.optional().meta({ label: '加购角标' }),
  highlightTitle: z.string().meta({ label: '旧版推荐理由' }),
  bulletPoints: z.array(z.string().meta({ label: '推荐说明条目' })).meta({ label: '旧版推荐说明' }),
  reasonTone: color.default('green').meta({ label: '旧版推荐颜色' }),
  subtleReasonBackground: z.boolean().optional().meta({ label: '旧版浅色背景' }),
  badgeKind: z.enum(['plain', 'comment', 'aiComment', 'approval', 'purchase', 'ranking', 'trending']).default('plain').meta({ label: '旧版气泡类型' }),
  badgeLines: lines.default(1).meta({ label: '旧版气泡行数' }),
  rankBadge: z.string().optional().meta({ label: '旧版气泡文案' }),
  recipe: recipe.optional().meta({ label: '旧版菜谱下挂' }),
  price: z.string().meta({ label: '旧版售价' }),
  unit: z.string().default('/份').meta({ label: '旧版单位' }),
  originPrice: z.string().optional().meta({ label: '旧版原价' }),
})

export type { QualityProductData, LegacyModuleQualityProductData, LegacyQualityProductData, QualityRecommendationData, QualityRecipeData, QualityBubbleData } from './quality-product-card.types.js'

const sampleCard: QualityProductData = {
  id: 'ql-milk',
  image: placeholderImage('鲜牛奶', 328, 185),
  title: '叮咚V5有机A2β-酪蛋白4.0鲜牛奶 950mL/盒',
  recommendation: {
    title: '4.0优质蛋白·原生高钙',
    description: '含A2型乳蛋白，避免喝奶胀气困扰。巴氏杀菌工艺，保留鲜活营养。全程有机，喝着更安心。',
    mainColor: 'green',
  },
  price: { value: '12.8', originalPrice: '14.76', unit: '/份' },
}

const sampleRecipe: QualityRecipeData = {
  image: placeholderImage('椰子水煮菜', 28, 28),
  title: '椰子水煮菜🥥真的吃不腻啊😋',
  detail: '15分钟以内｜新手友好｜181人收藏',
}

export const qualityProductCardContract = defineContract({
  ...qualityProductCardMeta,
  label: '品质之爱商卡',
  layer: 'biz',
  status: 'draft',
  summary: '商品图、商品名称、价格及加购构成基础商卡，推荐理由、口碑气泡和菜谱下挂均可独立选填、同时配置。',
  source: 'packages/biz/src/quality-product-card',
  figma: { file: 'lcSmcl6cIywyLdfegvwEhl', node: '1346:4954' },
  props: qualityProductCardProps,
  callbacks: [
    { name: 'onPress', label: '查看商品' },
    { name: 'onCartPress', label: '立即加购' },
    { name: 'onRecipePress', label: '查看菜谱' },
  ],
  variants: [
    { name: 'default', label: '基础商卡', props: sampleCard },
    { name: 'recommendation', label: '推荐理由 · 三种主色', props: sampleCard },
    { name: 'bubble', label: '口碑气泡 · 类型与行数', props: { ...sampleCard, bubble: { kind: 'comment', text: '“性价比很高，鲜!”' } } },
    { name: 'with-recipe', label: '菜谱下挂', props: { ...sampleCard, recipe: sampleRecipe } },
  ],
})
