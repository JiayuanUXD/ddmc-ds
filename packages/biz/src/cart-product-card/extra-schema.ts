import {cartDeliveryPromiseSchema} from './delivery-schema.js'
import {z} from 'zod'
export const cartProductExtras={
 replacementVisible:z.boolean().optional().meta({label:'显示相似替换候选'}),
 similarRecommendations:z.array(z.object({image:z.string().meta({label:'相似商品图'}),price:z.string().meta({label:'相似商品价格'}),title:z.string().optional().meta({label:'相似商品名称'})})).max(3).optional().meta({label:'失效品相似推荐'}),
 replacement:z.object({image:z.string().meta({label:'替换商品图'}),title:z.string().meta({label:'替换商品标题'}),price:z.string().meta({label:'替换商品价格'}),unit:z.string().optional().meta({label:'替换商品单位'})}).nullish().meta({label:'失效品一键替换候选'}),
 showPrice:z.boolean().optional().meta({label:'显示价格及数量区'}),
 deliveryPromise:cartDeliveryPromiseSchema.optional().meta({label:'配送时效标签位2'}),
 unavailableAction:z.enum(['similar','quantity']).optional().meta({label:'失效品右侧操作',description:'普通失效品找相似；新稿组合品保留数量操作'}),
 available:z.boolean().optional().meta({label:'商品是否有效'}),eligible:z.boolean().optional().meta({label:'是否达到换购门槛'}),quantityMode:z.enum(['stepper','fixed']).optional().meta({label:'数量操作方式'}),unavailableText:z.string().optional().meta({label:'失效图片提示'}),
 imageFit:z.enum(['contain','cover']).optional().meta({label:'商品图适配方式'}),
 variant:z.enum(['standard','attached']).optional().meta({label:'商品行布局'}),
 imageBadgeLabel:z.string().optional().meta({label:'商品图角标文案'}),
 imageBadge:z.string().optional().meta({label:'商品图角标素材'}),
 titleBadge:z.enum(['meiQiLin','buyerSelect','new']).optional().meta({label:'标题前标识'}),
 sourceText:z.string().optional().meta({label:'配送来源说明'}),
 promiseText:z.string().optional().meta({label:'配送承诺说明'}),
 processingText:z.string().optional().meta({label:'处理方式文案'}),
 accessoryText:z.string().optional().meta({label:'赠品配件文案'}),
 mutedPrice:z.boolean().optional().meta({label:'弱化当前售价'}),
 bundleSummary:z.object({placement:z.enum(['below','content']).optional().meta({label:'组合摘要位置'}),images:z.array(z.string()).meta({label:'组合子品缩略图'}),label:z.string().meta({label:'组合摘要'}),status:z.enum(['default','partial-invalid','processing-invalid']).optional().meta({label:'组合附属信息状态'})}).optional().meta({label:'组合装摘要'}),
 clearance:z.object({rule:z.string().meta({label:'清仓价格规则'}),stock:z.string().meta({label:'清仓库存文案'}),recovered:z.string().meta({label:'库存抢完提示'}),background:z.string().optional().meta({label:'清仓提示背景素材'})}).optional().meta({label:'清仓信息区'}),
 subscription:z.object({price:z.string().meta({label:'随心订价格'}),description:z.string().meta({label:'随心订说明'})}).optional().meta({label:'随心订权益区'}),
}
