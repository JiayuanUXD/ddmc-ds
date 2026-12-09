import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

export const subCategoryItemSchema = z.object({
  id: z.string().meta({ label: '二级分类 ID' }),
  name: z.string().meta({ label: '二级分类名称' }),
})

export const categoryProductItemSchema = z.object({
  id: z.string().meta({ label: '商品 ID' }),
  title: z.string().meta({ label: '商品标题' }),
  price: z.string().meta({ label: '售价' }),
  originPrice: z.string().optional().meta({ label: '划线原价' }),
  unit: z.string().default('/份').meta({ label: '单位' }),
  image: z.string().meta({ label: '商品主图' }),
  benefitPoint: z.string().optional().meta({ label: '利益点卖点' }),
  orderCount: z.string().optional().meta({ label: '销量热度' }),
  star: z.boolean().optional().meta({ label: '五星好评' }),
  outOfStock: z.boolean().optional().meta({ label: '是否缺货' }),
  /** 阶段 4–5 修复波 Track 5（评审 C4 第 6 条）：商品归属的二级分类 id 列表，用于"点了二级分类，
   * 右侧列表真的跟着过滤"（旧实现只换高亮、列表一动不动）。不传表示在所有二级分类下都展示，
   * 因此既有数据不需要一次性补全。 */
  subCategoryIds: z.array(z.string()).optional().meta({
    label: '所属二级分类',
    description: '该商品归属的二级分类 id 列表；不传=任何二级分类下都展示',
  }),
  /** 「销量」排序用的数值销量；不传时「销量」排序保持原顺序 */
  salesCount: z.number().optional().meta({ label: '销量（排序用）' }),
})

export const categoryViewProps = z.object({
  /** 接手 T7（评审 C4：一级分类点了不变）：本份数据属于哪个一级分类；与 activeCategoryId 都给且不相等时，
   * 右侧显示空态「该分类下暂无商品」（页面只有一个一级分类的数据时，切到别的一级分类如实显示空态）。 */
  categoryId: z.string().optional().meta({ label: '本数据所属的一级分类 ID', description: '与 activeCategoryId 都给且不相等时显示空态' }),
  activeCategoryId: z.string().optional().meta({ label: '页面当前选中的一级分类 ID', description: '通常绑定页面变量，与 CategoryHeader 的 selectedId 同一个值' }),
  subCategories: z.array(subCategoryItemSchema).meta({ label: '二级分类列表' }),
  /** 受控选中值；不传时组件自己维护选中项（CONVENTIONS §3：非受控组件不传 onChange 也能用——
   * 点二级分类真的会切换选中、真的会过滤右侧列表，不再是"只弹 toast、选中项不动"）。 */
  activeSubCategoryId: z.string().optional().meta({ label: '当前选中的二级分类 ID（受控时传入）' }),
  subTags: z.array(z.string()).default([]).meta({ label: '三级分类标签列表' }),
  activeSubTag: z.string().optional().meta({ label: '当前选中的三级标签（受控时传入）' }),
  sort: z.enum(['default', 'sales', 'price']).optional().meta({ label: '当前排序方式（受控时传入）' }),
  products: z.array(categoryProductItemSchema).meta({ label: '商品列表' }),
})

export const subCategoryChangePayload = z.object({
  id: z.string().meta({ label: '二级分类 ID' }),
  name: z.string().meta({ label: '二级分类名称' }),
})

export const subTagChangePayload = z.object({
  tag: z.string().meta({ label: '选中的三级标签' }),
})

export const sortChangePayload = z.object({
  sort: z.string().meta({ label: '选中的排序类型' }),
})

export const productPressPayload = z.object({
  id: z.string().meta({ label: '商品 ID' }),
  title: z.string().meta({ label: '商品标题' }),
})

export const cartAddPayload = z.object({
  id: z.string().meta({ label: '商品 ID' }),
  title: z.string().meta({ label: '商品标题' }),
  price: z.string().meta({ label: '售价' }),
})

export type CategoryViewProps = z.infer<typeof categoryViewProps>

export const categoryViewDef = blockDef({
  name: 'CategoryView',
  label: '分类主视图',
  version: '1.0.0',
  status: 'draft',
  summary: '分类页核心双列级联视图：左侧二级类目导航，右侧三级胶囊筛选与商品单列流',
  source: 'packages/blocks/src/category-view',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '19364:84030' },
  props: categoryViewProps,
  slots: ['content'],
  events: [
    { name: 'subCategoryChange', label: '切换二级分类', payload: subCategoryChangePayload },
    { name: 'subTagChange', label: '切换三级标签', payload: subTagChangePayload },
    { name: 'sortChange', label: '切换排序', payload: sortChangePayload },
    { name: 'productPress', label: '点击商品', payload: productPressPayload },
    { name: 'cartAdd', label: '加购商品', payload: cartAddPayload },
  ] as const,
  variants: [
    {
      name: 'default',
      label: '标准分类视图',
      props: {
        // 不传 activeSubCategoryId/activeSubTag/sort：让示例走非受控分支，示例里点二级分类/三级标签/
        // 排序都真的会变（P1-R11：不允许出现"看起来能点、其实什么都不会发生"的控件，示例也一样）。
        subCategories: [
          { id: 'rec', name: '推荐' },
          { id: 'fresh', name: '新品' },
          { id: 'live', name: '活鲜' },
          { id: 'crab', name: '虾蟹' },
          { id: 'shell', name: '贝类' },
          { id: 'fish', name: '鱼类' },
        ],
        subTags: ['全部', '崇明好菜', '绿叶蔬菜', '根茎菌菇'],
        activeSubTag: '全部',
        sort: 'default',
        products: [
          {
            id: 'p1',
            title: '上海崇明本地茼蒿 200g',
            price: '6.90',
            unit: '/份',
            image: placeholderImage('茼蒿', 300, 300),
            benefitPoint: '新鲜采摘｜无农残认证',
            orderCount: '2.1万人已下单',
          },
          {
            id: 'p2',
            title: '大连鲜活生蚝 6颗/盒',
            price: '29.90',
            unit: '/盒',
            image: placeholderImage('生蚝', 300, 300),
            benefitPoint: '鲜活直达｜高蛋白低脂',
            originPrice: '35.00',
            star: true,
          },
        ],
      },
    },
    {
      // 空态：没有二级分类也没有商品（两项都允许为空数组）
      name: 'empty',
      label: '空分类视图（空态）',
      props: { subCategories: [], subTags: [], products: [] },
    },
    {
      // 多状态：没有三级标签（`subTags` 允许为空数组），二级分类与商品取真实数据 `category.view`
      name: 'no-sub-tags',
      label: '无三级标签',
      props: {
        subCategories: [
          { id: 'rec', name: '推荐' },
          { id: 'fresh', name: '新品' },
          { id: 'live', name: '活鲜' },
          { id: 'crab', name: '虾蟹' },
          { id: 'shell', name: '贝类' },
          { id: 'fish', name: '鱼类' },
        ],
        subTags: [],
        products: [
          {
            id: 'c1',
            title: '上海崇明本地茼蒿 200g',
            price: '6.90',
            unit: '/份',
            image: placeholderImage('茼蒿', 300, 300),
            benefitPoint: '新鲜采摘｜无农残认证｜产地直发',
            orderCount: '2.1万人已下单',
          },
          {
            id: 'c2',
            title: '大连鲜活生蚝 6颗/盒',
            price: '29.90',
            originPrice: '35.00',
            unit: '/盒',
            image: placeholderImage('生蚝', 300, 300),
            benefitPoint: '野生捕捞｜鲜活直达｜高蛋白低脂',
            orderCount: '2.1万人已下单',
          },
        ],
      },
    },
    {
      // 多状态：真实数据 `category.view.subCategories` 的全部十个二级分类（default 只列了六个）
      name: 'many-sub-categories',
      label: '十个二级分类',
      props: {
        subCategories: [
          { id: 'rec', name: '推荐' },
          { id: 'fresh', name: '新品' },
          { id: 'live', name: '活鲜' },
          { id: 'crab', name: '虾蟹' },
          { id: 'shell', name: '贝类' },
          { id: 'fish', name: '鱼类' },
          { id: 'dry', name: '海产干货' },
          { id: 'cured', name: '腌制熏制' },
          { id: 'premium', name: '高端海鲜' },
          { id: 'sashimi', name: '刺身' },
        ],
        subTags: ['全部', '崇明好菜', '绿叶蔬菜', '根茎菌菇'],
        activeSubTag: '全部',
        products: [
          {
            id: 'c1',
            title: '上海崇明本地茼蒿 200g',
            price: '6.90',
            unit: '/份',
            image: placeholderImage('茼蒿', 300, 300),
            benefitPoint: '新鲜采摘｜无农残认证｜产地直发',
            orderCount: '2.1万人已下单',
          },
          {
            id: 'c3',
            title: '良芯匠人鲜嫩白馒头 4个装',
            price: '8.80',
            unit: '/袋',
            image: placeholderImage('白馒头', 300, 300),
            benefitPoint: '无添加｜松软可口｜现做现发',
            orderCount: '2.1万人已下单',
            star: true,
          },
        ],
      },
    },
  ],
})
