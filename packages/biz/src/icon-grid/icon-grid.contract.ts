import { z } from 'zod'
import { badgeDataSchema, defineContract, placeholderImage } from '@ddmc-ds/ui/contracts'
import { iconGridMeta } from './icon-grid.meta.js'

const iconGridItemSchema = z.object({
  id: z.string().meta({ label: '唯一标识', description: '导航项唯一 key' }),
  label: z.string().meta({ label: '导航标签', description: '导航项文字标签' }),
  icon: z.string().meta({ label: '图标地址', description: '图标图片 URL' }),
  badge: badgeDataSchema.optional().meta({
    label: '角标',
    description: '右上角红色角标的数据（CONVENTIONS §7：与 Badge 共用 badgeDataSchema，类型为 text 时取 text、count 时取数值）',
  }),
  iconSize: z.enum(['48', '38']).optional().meta({ label: '图标尺寸', description: '48（标准行）或 38（小图标行）' }),
})

export const iconGridContract = defineContract({
  ...iconGridMeta,
  label: '金刚位',
  layer: 'biz',
  status: 'draft',
  summary: '首页入口导航宫格：squircle 图标 + 文字标签，支持多行排列与底部分页指示器',
  source: 'packages/biz/src/icon-grid',
  props: z.object({
    items: z.array(iconGridItemSchema).meta({ label: '导航项列表', description: '单页金刚位导航项数组' }),
    pages: z.array(z.array(iconGridItemSchema)).optional().meta({ label: '分页导航项列表', description: '多页金刚位数组，每页一组入口，支持横向滑动翻页（第 1 屏第 3 行与第 2 屏全部默认小图标 38px）' }),
    columns: z.number().default(5).meta({ label: '每行列数', description: '每行展示的列数，默认 5' }),
    activePage: z.number().optional().meta({ label: '当前页码', description: '底部分页指示器当前页（0-indexed）' }),
    totalPages: z.number().optional().meta({ label: '总页数', description: '底部分页指示器总页数（≥2 时展示）' }),
  }),
  callbacks: [
    {
      name: 'onSelect',
      label: '导航项选中回调',
      description: '点击某个导航项时触发，载荷是被点的导航项 key',
      payload: z.object({ key: z.string() }),
    },
  ],
  variants: [
    {
      name: 'default',
      label: '五列双行默认态',
      props: {
        columns: 5,
        items: [
          { id: '1', label: '新鲜蔬菜', icon: placeholderImage('新鲜蔬菜', 120, 120), badge: { type: 'text', text: '热卖' } },
          { id: '2', label: '时令水果', icon: placeholderImage('时令水果', 120, 120) },
          { id: '3', label: '肉禽蛋品', icon: placeholderImage('肉禽蛋品', 120, 120) },
          { id: '4', label: '海鲜水产', icon: placeholderImage('海鲜水产', 120, 120) },
          { id: '5', label: '乳品烘焙', icon: placeholderImage('乳品烘焙', 120, 120) },
        ],
      },
    },
    {
      name: 'with-indicator',
      label: '带分页指示器',
      props: {
        columns: 5,
        activePage: 0,
        totalPages: 2,
        items: [
          { id: '1', label: '新鲜蔬菜', icon: placeholderImage('新鲜蔬菜', 120, 120) },
          { id: '2', label: '时令水果', icon: placeholderImage('时令水果', 120, 120) },
          { id: '3', label: '肉禽蛋品', icon: placeholderImage('肉禽蛋品', 120, 120) },
          { id: '4', label: '海鲜水产', icon: placeholderImage('海鲜水产', 120, 120) },
          { id: '5', label: '乳品烘焙', icon: placeholderImage('乳品烘焙', 120, 120) },
        ],
      },
    },
    {
      name: 'three-rows-two-pages',
      label: '三行双屏（第 3 行与第 2 屏小图标，可横滑）',
      props: {
        columns: 5,
        activePage: 0,
        totalPages: 2,
        items: [
          { id: '1', label: '菜豆制品', icon: placeholderImage('菜豆制品', 120, 120) },
          { id: '2', label: '肉禽蛋', icon: placeholderImage('肉禽蛋', 120, 120) },
          { id: '3', label: '水产海鲜', icon: placeholderImage('水产海鲜', 120, 120), badge: { type: 'text', text: '角标' } },
          { id: '4', label: '水果鲜花', icon: placeholderImage('水果鲜花', 120, 120) },
          { id: '5', label: '乳品烘焙', icon: placeholderImage('乳品烘焙', 120, 120) },
          { id: '6', label: '快手菜', icon: placeholderImage('快手菜', 120, 120) },
          { id: '7', label: '速食冻品', icon: placeholderImage('速食冻品', 120, 120) },
          { id: '8', label: '粮油调味', icon: placeholderImage('粮油调味', 120, 120) },
          { id: '9', label: '酒水饮料', icon: placeholderImage('酒水饮料', 120, 120) },
          { id: '10', label: '火锅到家', icon: placeholderImage('火锅到家', 120, 120) },
          { id: '11', label: '一日五餐', icon: placeholderImage('一日五餐', 120, 120), iconSize: '38' },
          { id: '12', label: '滋补好物', icon: placeholderImage('滋补好物', 120, 120), badge: { type: 'text', text: '四个字呢' }, iconSize: '38' },
          { id: '13', label: '宝妈严选', icon: placeholderImage('宝妈严选', 120, 120), badge: { type: 'text', text: '角标' }, iconSize: '38' },
          { id: '14', label: '一周一花', icon: placeholderImage('一周一花', 120, 120), iconSize: '38' },
          { id: '15', label: '日日鲜', icon: placeholderImage('日日鲜', 120, 120), iconSize: '38' },
        ],
        pages: [
          [
            { id: '1', label: '菜豆制品', icon: placeholderImage('菜豆制品', 120, 120) },
            { id: '2', label: '肉禽蛋', icon: placeholderImage('肉禽蛋', 120, 120) },
            { id: '3', label: '水产海鲜', icon: placeholderImage('水产海鲜', 120, 120), badge: { type: 'text', text: '角标' } },
            { id: '4', label: '水果鲜花', icon: placeholderImage('水果鲜花', 120, 120) },
            { id: '5', label: '乳品烘焙', icon: placeholderImage('乳品烘焙', 120, 120) },
            { id: '6', label: '快手菜', icon: placeholderImage('快手菜', 120, 120) },
            { id: '7', label: '速食冻品', icon: placeholderImage('速食冻品', 120, 120) },
            { id: '8', label: '粮油调味', icon: placeholderImage('粮油调味', 120, 120) },
            { id: '9', label: '酒水饮料', icon: placeholderImage('酒水饮料', 120, 120) },
            { id: '10', label: '火锅到家', icon: placeholderImage('火锅到家', 120, 120) },
            { id: '11', label: '一日五餐', icon: placeholderImage('一日五餐', 120, 120), iconSize: '38' },
            { id: '12', label: '滋补好物', icon: placeholderImage('滋补好物', 120, 120), badge: { type: 'text', text: '四个字呢' }, iconSize: '38' },
            { id: '13', label: '宝妈严选', icon: placeholderImage('宝妈严选', 120, 120), badge: { type: 'text', text: '角标' }, iconSize: '38' },
            { id: '14', label: '一周一花', icon: placeholderImage('一周一花', 120, 120), iconSize: '38' },
            { id: '15', label: '日日鲜', icon: placeholderImage('日日鲜', 120, 120), iconSize: '38' },
          ],
          [
            { id: 'p2-1', label: '清凉一夏', icon: placeholderImage('清凉一夏', 120, 120), iconSize: '38' },
            { id: 'p2-2', label: '熟食卤味', icon: placeholderImage('熟食卤味', 120, 120), iconSize: '38' },
            { id: 'p2-3', label: '冰品酒饮', icon: placeholderImage('冰品酒饮', 120, 120), iconSize: '38' },
            { id: 'p2-4', label: '一周一花', icon: placeholderImage('一周一花', 120, 120), iconSize: '38' },
            { id: 'p2-5', label: '营养早餐', icon: placeholderImage('营养早餐', 120, 120), iconSize: '38' },
            { id: 'p2-6', label: '澳洲直达', icon: placeholderImage('澳洲直达', 120, 120), iconSize: '38' },
            { id: 'p2-7', label: '有机生活', icon: placeholderImage('有机生活', 120, 120), iconSize: '38' },
            { id: 'p2-8', label: '品质之爱', icon: placeholderImage('品质之爱', 120, 120), iconSize: '38' },
            { id: 'p2-9', label: '日用百货', icon: placeholderImage('日用百货', 120, 120), iconSize: '38' },
            { id: 'p2-10', label: '方便食品', icon: placeholderImage('方便食品', 120, 120), iconSize: '38' },
            { id: 'p2-11', label: '一日五餐', icon: placeholderImage('一日五餐', 120, 120), iconSize: '38' },
            { id: 'p2-12', label: '滋补好物', icon: placeholderImage('滋补好物', 120, 120), iconSize: '38' },
            { id: 'p2-13', label: '叮咚出品', icon: placeholderImage('叮咚出品', 120, 120), iconSize: '38' },
            { id: 'p2-14', label: '舌尖老广', icon: placeholderImage('舌尖老广', 120, 120), iconSize: '38' },
            { id: 'p2-15', label: '全部分类', icon: placeholderImage('全部分类', 120, 120), iconSize: '38' },
          ],
        ],
      },
    },
  ],
  states: [
    { name: 'default', label: '默认态' },
  ],
})
