import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

const sidebarCatSchema = z.object({
  id: z.string().meta({ label: '左侧分类 ID' }),
  label: z.string().meta({ label: '左侧分类名称' }),
})

const editorialProductSchema = z.object({
  id: z.string().meta({ label: '商品 ID' }),
  categoryId: z.string().meta({ label: '所属分类 ID' }),
  image: z.string().meta({ label: '大图 URL' }),
  channelTag: z.string().meta({ label: '右上角频道标（如 有机汇）' }),
  highlightTitle: z.string().meta({ label: '卖点大字标题（如 4.0 优质蛋白）' }),
  bulletPoints: z.array(z.string()).meta({ label: '卖点三条说明' }),
  rankBadge: z.string().optional().meta({ label: '左下角口碑角标' }),
  title: z.string().meta({ label: '商品标题' }),
  price: z.string().meta({ label: '售价' }),
  unit: z.string().default('/份').meta({ label: '单位' }),
  originPrice: z.string().optional().meta({ label: '原价' }),
})

export const qualityChannelFeedProps = z.object({
  activeCategoryId: z.string().default('rec').meta({ label: '当前激活左侧分类 ID' }),
  categories: z.array(sidebarCatSchema).meta({ label: '左侧分类导航列表' }),
  products: z.array(editorialProductSchema).meta({ label: '右侧精选大图商卡列表' }),
})

export const qualityChannelFeedDef = blockDef({
  name: 'QualityChannelFeed',
  label: '品质之爱左右分栏商品流',
  version: '1.0.0',
  status: 'draft',
  summary: '品质之爱频道主体区域，左侧深绿分类栏联动右侧大图品质卖点商卡与一键加购',
  source: 'packages/blocks/src/quality-channel-feed',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25699:23339' },
  props: qualityChannelFeedProps,
  slots: ['content'],
  events: [
    { name: 'categorySelect', label: '切换左侧分类', payload: z.object({ id: z.string() }) },
    { name: 'cardPress', label: '点击商品卡片', payload: z.object({ id: z.string() }) },
    { name: 'add', label: '点击立即加购', payload: z.object({ id: z.string() }) },
  ],
  variants: [
    {
      name: 'default',
      label: '默认',
      props: {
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
      },
    },
    {
      // 空态：没有分类也没有商品（两项都允许为空数组）
      name: 'empty',
      label: '空分类与商品（空态）',
      props: { activeCategoryId: 'rec', categories: [], products: [] },
    },
    {
      // 边界：只有一个商品（真实数据 `quality-love.products` 的第一项）
      name: 'single-product',
      label: '单个商品',
      props: {
        activeCategoryId: 'organic',
        categories: [{ id: 'organic', label: '有机/0系列' }],
        products: [
          {
            id: 'ql-milk',
            categoryId: 'organic',
            image: placeholderImage('鲜牛奶', 300, 300),
            channelTag: '有机汇',
            highlightTitle: '4.0 优质蛋白',
            bulletPoints: ['原生高钙', '性价比高', 'A2蛋白易吸收'],
            rankBadge: 'TOP 牛奶人气榜第1名',
            title: '叮咚V5有机A2β-酪蛋白4.0鲜牛奶 950mL/盒',
            price: '12.8',
            unit: '/份',
            originPrice: '14.76',
          },
        ],
      },
    },
    {
      // 多状态：切到「水产海鲜」分类（真实页面 `quality-love` 的 `activeCategoryId` 变量取值之一）
      name: 'seafood-category',
      label: '水产海鲜分类',
      props: {
        activeCategoryId: 'seafood',
        categories: [
          { id: 'rec', label: '推荐' },
          { id: 'seafood', label: '水产海鲜' },
        ],
        products: [
          {
            id: 'ql-oyster',
            categoryId: 'seafood',
            image: placeholderImage('生蚝', 300, 300),
            channelTag: '有机汇',
            highlightTitle: '比手掌大',
            bulletPoints: ['蒸10分钟', '加量不加价', '鲜活有机'],
            rankBadge: '好评率 99%',
            title: '鲜活有机乳山净化生蚝 280g',
            price: '12.8',
            unit: '/份',
            originPrice: '16.90',
          },
        ],
      },
    },
  ],
})
