import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'
import { qualityProductCardProps, legacyQualityProductCardProps, legacyModuleQualityProductCardProps } from '@ddmc-ds/biz/contracts'

const sidebarCatSchema = z.object({
  id: z.string().meta({ label: '左侧分类 ID' }),
  label: z.string().meta({ label: '左侧分类名称' }),
})

const editorialProductFields = {
  categoryId: z.string().meta({ label: '所属分类 ID' }),
  channelTag: z.string().optional().meta({ label: '历史频道标' }),
}
const editorialProductSchema = z.union([
  qualityProductCardProps.extend(editorialProductFields),
  legacyModuleQualityProductCardProps.extend(editorialProductFields),
  legacyQualityProductCardProps.extend(editorialProductFields),
]).meta({ label: '商品卡片数据' })

const collectionSchema = z.object({
  id: z.string().meta({ label: '一级主题 ID' }),
  categories: z.array(sidebarCatSchema).meta({ label: '该主题的二级分类' }),
  products: z.array(editorialProductSchema).meta({ label: '该主题的商品' }),
  banner: z.string().optional().meta({ label: '活动横幅图 URL' }),
  bannerLabel: z.string().optional().meta({ label: '活动横幅说明' }),
})

export const qualityChannelFeedProps = z.object({
  activeTopicId: z.string().optional().meta({ label: '当前一级主题' }),
  collectionOverride: z.string().optional().meta({ label: '指定集合（用于 Banner 状态预览）' }),
  collections: z.array(collectionSchema).optional().meta({ label: '各一级主题的商品集合' }),
  banner: z.string().optional().meta({ label: '活动横幅图 URL' }),
  bannerLabel: z.string().optional().meta({ label: '活动横幅说明' }),
  showDepth: z.boolean().default(false).meta({ label: '显示商品浏览深度浮球' }),
  activeCategoryId: z.string().default('rec').meta({ label: '当前激活左侧分类 ID' }),
  categories: z.array(sidebarCatSchema).meta({ label: '左侧分类导航列表' }),
  products: z.array(editorialProductSchema).meta({ label: '右侧精选大图商卡列表' }),
})

export const sampleCategory = { id: 'rec', label: '叮咚\n必买' }
export const sampleUnselectedCategory = { id: 'produce', label: '夏日\n蔬果' }
const sampleProduct = {
  id: 'ql-milk',
  categoryId: 'rec',
  image: placeholderImage('鲜牛奶', 328, 185),
  title: '叮咚V5有机鲜牛奶',
  recommendation: { title: '4.0优质蛋白·原生高钙', description: '巴氏杀菌工艺', mainColor: 'green' },
  price: { value: '12.8' },
}

export const qualityChannelFeedDef = blockDef({
  name: 'QualityChannelFeed',
  label: '品质之爱左右分栏商品流',
  version: '1.0.0',
  status: 'draft',
  summary: '品质之爱频道主体区域，支持有／无二级分类、首卡前 Banner、主图口碑气泡、图下推荐理由、菜谱入口与加购',
  source: 'packages/blocks/src/quality-channel-feed',
  figma: { file: 'lcSmcl6cIywyLdfegvwEhl', node: '1346:4953' },
  props: qualityChannelFeedProps,
  slots: ['content'],
  events: [
    { name: 'categorySelect', label: '切换左侧分类', payload: z.object({ id: z.string() }) },
    { name: 'cardPress', label: '点击商品卡片', payload: z.object({ id: z.string() }) },
    { name: 'add', label: '点击立即加购', payload: z.object({ id: z.string() }) },
    { name: 'bannerPress', label: '点击活动横幅' },
    { name: 'recipePress', label: '点击菜谱', payload: z.object({ id: z.string() }) },
  ],
  variants: [
    { name: 'default', label: '二级分类 · 选中', props: { activeCategoryId: 'rec', categories: [sampleCategory], products: [] } },
    { name: 'unselected', label: '二级分类 · 未选中', props: { activeCategoryId: '', categories: [sampleUnselectedCategory], products: [] } },
    { name: 'banner', label: '活动 Banner', props: { activeCategoryId: 'rec', categories: [sampleCategory], products: [], banner: placeholderImage('寻味中国', 331, 64), bannerLabel: '寻味中国里有哪些商品？' } },
    { name: 'depth', label: '浏览深度浮球', props: { categories: [], products: [sampleProduct], showDepth: true } },
  ],
})
