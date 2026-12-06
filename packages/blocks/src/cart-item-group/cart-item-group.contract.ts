import {cartActivitySourceExamples} from './source-examples.js'
import {cartActivityExamples} from './activity-examples.js'
import {cartActivitySchema} from './activity-schema.js'
import {productCardContract,cartGiftCardProps,cartProductCardProps} from '@ddmc-ds/biz/contracts'
import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

export const cartItemSchema = z.object({
 replacementVisible:cartProductCardProps.shape.replacementVisible,
 replacement:cartProductCardProps.shape.replacement,
 similarRecommendations:cartProductCardProps.shape.similarRecommendations,
 unavailableAction:cartProductCardProps.shape.unavailableAction,
 available:cartProductCardProps.shape.available,eligible:cartProductCardProps.shape.eligible,quantityMode:cartProductCardProps.shape.quantityMode,unavailableText:cartProductCardProps.shape.unavailableText,
  imageFit:cartProductCardProps.shape.imageFit,
  variant:cartProductCardProps.shape.variant,
  imageBadge:cartProductCardProps.shape.imageBadge,
  imageBadgeLabel:cartProductCardProps.shape.imageBadgeLabel,
  titleBadge:cartProductCardProps.shape.titleBadge,
  sourceText:cartProductCardProps.shape.sourceText,
  promiseText:cartProductCardProps.shape.promiseText,
  processingText:cartProductCardProps.shape.processingText,
  accessoryText:cartProductCardProps.shape.accessoryText,
  mutedPrice:cartProductCardProps.shape.mutedPrice,
  showPrice:cartProductCardProps.shape.showPrice,
  bundleSummary:cartProductCardProps.shape.bundleSummary,
  clearance:cartProductCardProps.shape.clearance,
  subscription:cartProductCardProps.shape.subscription,
  rowGifts:z.array(cartGiftCardProps).optional().meta({label:'商品附属赠品列表'}),
  rowGift:cartGiftCardProps.optional().meta({label:'商品附属赠品'}),
  delivery:cartProductCardProps.shape.delivery,
  deliveryPromise:cartProductCardProps.shape.deliveryPromise,
  marketingTags:cartProductCardProps.shape.marketingTags,
  estimatedPrice:cartProductCardProps.shape.estimatedPrice,
  estimateLabel:cartProductCardProps.shape.estimateLabel,
  priceChangeText:cartProductCardProps.shape.priceChangeText,
  id: z.string().meta({ label: '商品 ID' }),
  title: z.string().meta({ label: '商品标题' }),
  deliveryText: z.string().optional().meta({ label: '配送文案', description: '业务提供的配送承诺，不传时不显示' }),
  spec: z.string().optional().meta({ label: '规格说明，如 500g/盒' }),
  image: z.string().meta({ label: '商品主图 URL' }),
  unit:z.string().optional().meta({label:'价格单位'}),
  price: z.string().meta({ label: '售价，如 29.90' }),
  originPrice: z.string().optional().meta({ label: '划线原价，如 38.00' }),
  quantity: z.number().int().min(1).meta({ label: '购买数量' }),
  checked: z.boolean().meta({ label: '是否选中' }),
  benefitTag: z.string().optional().meta({ label: '利益标签，如 降价¥3' }),
})

export const expiredItemSchema = z.object({
 recommendationsVisible:z.boolean().optional().meta({label:'显示相似推荐'}),
  imageBadge:z.string().optional().meta({label:'失效商品冰鲜角标素材'}),
  id: z.string().meta({ label: '商品 ID' }),
  title: z.string().meta({ label: '商品标题' }),
  image: z.string().meta({ label: '商品主图 URL' }),
  price: z.string().meta({ label: '售价' }),
  unit:z.string().optional().meta({label:'价格单位'}),
  originPrice:z.string().optional().meta({label:'划线原价'}),
  giftPosition:z.enum(['before','after']).optional().meta({label:'赠品相对参与商品的位置'}),
 recommendations:z.array(z.object({image:z.string().meta({label:'相似商品图'}),price:z.string().meta({label:'相似商品价格'})})).optional().meta({label:'相似商品列表'}),
  reason: z.string().meta({ label: '失效原因，如“已售罄”或“已下架”' }),
})

export const cartItemGroupProps = z.object({
 sessionAdded:z.boolean().optional().meta({label:'展示当前会话加购商品'}),
 giftPosition:z.enum(['before','after']).optional().meta({label:'赠品相对参与商品的位置'}),
 recommendations:z.array(productCardContract.props).optional().meta({label:'购物车猜你喜欢商品'}),

 emptyState:z.object({image:z.string().meta({label:'空态插画'}),message:z.string().meta({label:'空态说明'}),actionLabel:z.string().optional().meta({label:'空态操作文案'})}).optional().meta({label:'购物车空态内容'}),

  inset:z.enum(['default','flush']).optional().meta({label:'卡片内层留白'}),
  separators:z.boolean().optional().meta({label:'显示商品分割线'}),
  expiredDisplay:z.enum(['compact','recommendations']).optional().meta({label:'失效区展示方式'}),
  expiredCount:z.number().int().min(0).optional().meta({label:'失效商品总数'}),
  expiredExpanded:z.boolean().optional().meta({label:'是否展开全部失效品'}),
  hasMoreExpired:z.boolean().optional().meta({label:'显示查看全部入口'}),
  activity:cartActivitySchema.nullish().meta({label:'促销活动头'}),
  showItems:z.boolean().optional().meta({label:'显示在售商品区',description:'仅展示赠品或失效区时关闭'}),
  showTitle:z.boolean().optional().meta({label:'显示商品分组标题'}),
  gifts:z.array(cartGiftCardProps.extend({id:z.string().meta({label:'赠品ID'})})).optional().meta({label:'赠品列表'}),
  title: z.string().default('自营生鲜').meta({ label: '分组标题' }),
  items: z.array(cartItemSchema).meta({ label: '购物车在售商品列表' }),
  expiredItems: z.array(expiredItemSchema).optional().meta({ label: '失效商品列表' }),
  // 接手 T7（评审 C4）：数量与勾选可由页面变量受控——传了就以它为准，不传时退回 items[].quantity / items[].checked
  quantities: z
    .record(z.string(), z.number().int().min(1))
    .optional()
    .meta({ label: '各商品数量', description: '商品 id → 数量；不传时用 items[].quantity。通常绑定页面变量，itemQuantityChange 的 quantities 写回它' }),
  checkedIds: z
    .array(z.string())
    .optional()
    .meta({ label: '已勾选的商品 id', description: '不传时用 items[].checked。通常绑定页面变量，itemCheck 的 checkedIds 写回它' }),
  expiredVisible: z
    .boolean()
    .default(true)
    .meta({ label: '是否显示失效商品区', description: '默认 true；clearExpired 之后页面把它设为 false，失效区消失' }),
})

export const cartItemGroupDef = blockDef({
  name: 'CartItemGroup',
  label: '购物车商品分组',
  version: '1.0.0',
  status: 'draft',
  summary: '购物车活动商品组，包含满减、满折、返券、满赠、M元N件、组合随心配及参与商品',
  source: 'packages/blocks/src/cart-item-group',
  props: cartItemGroupProps,
  slots: ['content'],
  events: [
    {name:'emptyActionPress',label:'空态去逛逛'},

    {name:'activityPress',label:'促销活动入口',payload:z.object({kind:cartActivitySchema.shape.kind})},
    {name:'giftCheck',label:'赠品选择变化',payload:z.object({id:z.string().meta({label:'赠品ID'}),checked:z.boolean().meta({label:'是否选中'})})},
    {
      name: 'itemCheck',
      label: '勾选状态变更',
      payload: z.object({
        id: z.string().meta({ label: '商品 ID' }),
        checked: z.boolean().meta({ label: '是否勾选' }),
        checkedIds: z.array(z.string()).meta({ label: '点击之后全部已勾选的商品 id（按列表顺序）' }),
      }),
    },
    {
      name: 'itemQuantityChange',
      label: '商品数量变更',
      payload: z.object({
        id: z.string().meta({ label: '商品 ID' }),
        quantity: z.number().meta({ label: '调整后的数量' }),
        quantities: z.record(z.string(), z.number()).meta({ label: '点击之后全部商品的数量（商品 id → 数量）' }),
        totalQuantity: z.number().meta({ label: '点击之后全部在售商品的总件数' }),
      }),
    },
    {
      name: 'itemPress',
      label: '点击商品',
      payload: z.object({
        id: z.string().meta({ label: '商品 ID' }),
      }),
    },
    {name:'expiredExpand',label:'展开或收起失效品',payload:z.object({expanded:z.boolean().meta({label:'展开状态'})})},
    {name:'expiredRecommendationsClose',label:'关闭失效品相似推荐',payload:z.object({id:z.string().meta({label:'失效商品标识'})})},
    {name:'expiredSimilarPress',label:'查找相似商品',payload:z.object({id:z.string().meta({label:'失效商品标识'})})},
    {name:'replacementPress',label:'一键替换失效商品',payload:z.object({id:z.string().meta({label:'失效商品标识'})})},
    {name:'replacementClose',label:'关闭替换候选',payload:z.object({id:z.string().meta({label:'失效商品标识'})})},
    {
      name: 'clearExpired',
      label: '清空失效商品',
      payload: z.object({
        count: z.number().meta({ label: '清空的失效商品数' }),
      }),
    },
  ] as const,
  variants: [
    ...cartActivitySourceExamples,
    {
      name: 'default',
      label: '常规在售列表',
      props: {
        title: '自营生鲜',
        items: [
          {
            id: 'c1',
            title: '崇明生态草莓 500g 精装盒',
            spec: '500g/盒',
            image: placeholderImage('生态草莓', 300, 300),
            price: '29.90',
            originPrice: '38.00',
            quantity: 2,
            checked: true,
            benefitTag: '直降¥8.1',
          },
          {
            id: 'c2',
            title: '日日鲜冷藏鲜牛奶 950ml',
            spec: '950ml/瓶',
            image: placeholderImage('鲜牛奶', 300, 300),
            price: '12.80',
            quantity: 1,
            checked: true,
          },
        ],
      },
    },
    {
      name: 'with-expired',
      label: '包含失效商品',
      props: {
        title: '自营生鲜',
        items: [
          {
            id: 'c1',
            title: '崇明生态草莓 500g 精装盒',
            spec: '500g/盒',
            image: placeholderImage('生态草莓', 300, 300),
            price: '29.90',
            quantity: 1,
            checked: false,
          },
        ],
        expiredItems: [
          {
            id: 'e1',
            title: '鲜活小龙虾 1kg 尝鲜装',
            image: placeholderImage('小龙虾', 300, 300),
            price: '49.90',
            reason: '已售罄',
          },
        ],
      },
    },
    ...cartActivityExamples.map(example=>({name:example.name,label:example.label,props:{title:'',showTitle:false,activity:{kind:example.kind,qualification:example.qualification,description:example.description,actionText:example.actionText,...('badge' in example?{label:example.badge}:{}),...('repeatable' in example?{repeatable:example.repeatable}:{})},items:[{id:'promo-soda',title:'元气森林气泡水乳酸菌味 1瓶',image:placeholderImage('气泡水',75,75),price:'8.9',originPrice:'12.8',quantity:example.quantity,checked:!('checked' in example)||example.checked}],...(example.kind==='gift'?{gifts:Array.from({length:example.name==='gift-multiple'?2:1},(_,index)=>({id:`promo-gift-${index}`,title:'【捶走班味】艾草精美小锤1个',image:placeholderImage('艾草小锤',60,60),imageFit:'cover',originPrice:'12.8',quantity:1,available:!('giftAvailable' in example)||example.giftAvailable,eligible:example.qualification==='qualified'}))}:{})}})),
    {
      // 空态：购物车没有商品（真实页面 `cart` 的空购物车配置，`cart.itemGroupEmpty`）
      name: 'empty',
      label: '购物车为空（空态）',
      props: {
        title: '购物车',
        items: [],
        expiredItems: [],
        emptyState: { image: placeholderImage('空购物车', 200, 200), message: '购物车还是空的，快去加购吧', actionLabel: '去逛逛' },
      },
    },
  ],
})

export default cartItemGroupDef
