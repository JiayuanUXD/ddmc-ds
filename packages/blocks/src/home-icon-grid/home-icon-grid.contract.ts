import { z } from 'zod'
import { badgeDataSchema, placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

export const homeIconGridItemSchema = z.object({
  id: z.string().meta({ label: '唯一标识' }),
  label: z.string().meta({ label: '分类标题' }),
  icon: z.string().meta({ label: '图标 URL' }),
  badge: badgeDataSchema.optional().meta({ label: '角标' }),
  small: z.boolean().optional().meta({ label: '是否为小尺寸图标 (38px)' }),
})

export const homeIconGridProps = z.object({
  items: z.array(homeIconGridItemSchema).min(1).meta({ label: '金刚位入口列表' }),
  pages: z.array(z.array(homeIconGridItemSchema).min(1)).optional().meta({ label: '分页金刚位列表' }),
  columns: z.number().int().default(5).meta({ label: '每行列数' }),
  activePage: z.number().int().default(0).meta({ label: '当前页' }),
  totalPages: z.number().int().default(1).meta({ label: '总页数' }),
})

export const homeIconGridDef = blockDef({
  name: 'HomeIconGrid',
  label: '首页金刚位楼层',
  version: '1.0.0',
  status: 'draft',
  summary: '首页核心品类金刚位宫格楼层，支持 5 列多行、分页指示器、大/小图标及角标',
  source: 'packages/blocks/src/home-icon-grid',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '19356:26329' },
  props: homeIconGridProps,
  slots: ['content'],
  events: [
    { name: 'itemPress', label: '点击金刚位入口', payload: z.object({ key: z.string() }) },
  ],
  variants: [
    {
      name: 'default',
      label: '默认首页金刚位',
      props: {
        items: [
          { id: '1', label: '菜豆制品', icon: placeholderImage('菜豆制品', 100, 100) },
          { id: '2', label: '肉禽蛋', icon: placeholderImage('肉禽蛋', 100, 100) },
          { id: '3', label: '水产海鲜', icon: placeholderImage('水产海鲜', 100, 100) },
          { id: '4', label: '水果鲜花', icon: placeholderImage('水果鲜花', 100, 100), badge: { type: 'text', text: '新' } },
          { id: '5', label: '速食冻品', icon: placeholderImage('速食冻品', 100, 100) },
        ],
        columns: 5,
        activePage: 0,
        totalPages: 1,
      },
    },
    {
      // 边界：只有三个入口（真实数据 `home.iconGrid.items` 的前三项）
      name: 'few-items',
      label: '三个入口',
      props: {
        items: [
          { id: '1', label: '菜豆制品', icon: placeholderImage('菜豆制品', 100, 100) },
          { id: '2', label: '肉禽蛋', icon: placeholderImage('肉禽蛋', 100, 100) },
          { id: '3', label: '水产海鲜', icon: placeholderImage('水产海鲜', 100, 100) },
        ],
        columns: 5,
        activePage: 0,
        totalPages: 1,
      },
    },
    {
      // 多状态：真实数据 `home.iconGrid` 的十个入口、分两页、当前在第二页
      name: 'multi-page',
      label: '两页、当前第二页',
      props: {
        items: [
          { id: '1', label: '菜豆制品', icon: placeholderImage('菜豆制品', 100, 100) },
          { id: '2', label: '肉禽蛋', icon: placeholderImage('肉禽蛋', 100, 100) },
          { id: '3', label: '水产海鲜', icon: placeholderImage('水产海鲜', 100, 100) },
          { id: '4', label: '水果鲜花', icon: placeholderImage('水果鲜花', 100, 100), badge: { type: 'text', text: '新' } },
          { id: '5', label: '速食冻品', icon: placeholderImage('速食冻品', 100, 100) },
          { id: '6', label: '粮油调味', icon: placeholderImage('粮油调味', 100, 100) },
          { id: '7', label: '熟食卤味', icon: placeholderImage('熟食卤味', 100, 100) },
          { id: '8', label: '个护清洁', icon: placeholderImage('个护清洁', 100, 100) },
          { id: '9', label: '快手菜', icon: placeholderImage('快手菜', 100, 100) },
          { id: '10', label: '饮品烘焙', icon: placeholderImage('饮品烘焙', 100, 100) },
        ],
        columns: 5,
        activePage: 1,
        totalPages: 2,
      },
    },
    {
      // 多状态：四列排布（真实数据的前五项）
      name: 'four-columns',
      label: '四列排布',
      props: {
        items: [
          { id: '1', label: '菜豆制品', icon: placeholderImage('菜豆制品', 100, 100) },
          { id: '2', label: '肉禽蛋', icon: placeholderImage('肉禽蛋', 100, 100) },
          { id: '3', label: '水产海鲜', icon: placeholderImage('水产海鲜', 100, 100) },
          { id: '4', label: '水果鲜花', icon: placeholderImage('水果鲜花', 100, 100), badge: { type: 'text', text: '新' } },
          { id: '5', label: '速食冻品', icon: placeholderImage('速食冻品', 100, 100) },
        ],
        columns: 4,
        activePage: 0,
        totalPages: 1,
      },
    },
    {
      // 三行双屏：第 1 屏前两行大图标、第三行小图标，滑至第 2 屏全小图标
      name: 'three-rows-two-pages',
      label: '三行双屏（可横滑）',
      props: {
        items: [
          { id: '1', label: '菜豆制品', icon: placeholderImage('菜豆制品', 100, 100) },
          { id: '2', label: '肉禽蛋', icon: placeholderImage('肉禽蛋', 100, 100) },
          { id: '3', label: '水产海鲜', icon: placeholderImage('水产海鲜', 100, 100), badge: { type: 'text', text: '角标' } },
          { id: '4', label: '水果鲜花', icon: placeholderImage('水果鲜花', 100, 100) },
          { id: '5', label: '乳品烘焙', icon: placeholderImage('乳品烘焙', 100, 100) },
          { id: '6', label: '快手菜', icon: placeholderImage('快手菜', 100, 100) },
          { id: '7', label: '速食冻品', icon: placeholderImage('速食冻品', 100, 100) },
          { id: '8', label: '粮油调味', icon: placeholderImage('粮油调味', 100, 100) },
          { id: '9', label: '酒水饮料', icon: placeholderImage('酒水饮料', 100, 100) },
          { id: '10', label: '火锅到家', icon: placeholderImage('火锅到家', 100, 100) },
          { id: '11', label: '一日五餐', icon: placeholderImage('一日五餐', 100, 100), small: true },
          { id: '12', label: '滋补好物', icon: placeholderImage('滋补好物', 100, 100), badge: { type: 'text', text: '四个字呢' }, small: true },
          { id: '13', label: '宝妈严选', icon: placeholderImage('宝妈严选', 100, 100), badge: { type: 'text', text: '角标' }, small: true },
          { id: '14', label: '一周一花', icon: placeholderImage('一周一花', 100, 100), small: true },
          { id: '15', label: '日日鲜', icon: placeholderImage('日日鲜', 100, 100), small: true },
        ],
        pages: [
          [
            { id: '1', label: '菜豆制品', icon: placeholderImage('菜豆制品', 100, 100) },
            { id: '2', label: '肉禽蛋', icon: placeholderImage('肉禽蛋', 100, 100) },
            { id: '3', label: '水产海鲜', icon: placeholderImage('水产海鲜', 100, 100), badge: { type: 'text', text: '角标' } },
            { id: '4', label: '水果鲜花', icon: placeholderImage('水果鲜花', 100, 100) },
            { id: '5', label: '乳品烘焙', icon: placeholderImage('乳品烘焙', 100, 100) },
            { id: '6', label: '快手菜', icon: placeholderImage('快手菜', 100, 100) },
            { id: '7', label: '速食冻品', icon: placeholderImage('速食冻品', 100, 100) },
            { id: '8', label: '粮油调味', icon: placeholderImage('粮油调味', 100, 100) },
            { id: '9', label: '酒水饮料', icon: placeholderImage('酒水饮料', 100, 100) },
            { id: '10', label: '火锅到家', icon: placeholderImage('火锅到家', 100, 100) },
            { id: '11', label: '一日五餐', icon: placeholderImage('一日五餐', 100, 100), small: true },
            { id: '12', label: '滋补好物', icon: placeholderImage('滋补好物', 100, 100), badge: { type: 'text', text: '四个字呢' }, small: true },
            { id: '13', label: '宝妈严选', icon: placeholderImage('宝妈严选', 100, 100), badge: { type: 'text', text: '角标' }, small: true },
            { id: '14', label: '一周一花', icon: placeholderImage('一周一花', 100, 100), small: true },
            { id: '15', label: '日日鲜', icon: placeholderImage('日日鲜', 100, 100), small: true },
          ],
          [
            { id: 'p2-1', label: '清凉一夏', icon: placeholderImage('清凉一夏', 100, 100), small: true },
            { id: 'p2-2', label: '熟食卤味', icon: placeholderImage('熟食卤味', 100, 100), small: true },
            { id: 'p2-3', label: '冰品酒饮', icon: placeholderImage('冰品酒饮', 100, 100), small: true },
            { id: 'p2-4', label: '一周一花', icon: placeholderImage('一周一花', 100, 100), small: true },
            { id: 'p2-5', label: '营养早餐', icon: placeholderImage('营养早餐', 100, 100), small: true },
            { id: 'p2-6', label: '澳洲直达', icon: placeholderImage('澳洲直达', 100, 100), small: true },
            { id: 'p2-7', label: '有机生活', icon: placeholderImage('有机生活', 100, 100), small: true },
            { id: 'p2-8', label: '品质之爱', icon: placeholderImage('品质之爱', 100, 100), small: true },
            { id: 'p2-9', label: '日用百货', icon: placeholderImage('日用百货', 100, 100), small: true },
            { id: 'p2-10', label: '方便食品', icon: placeholderImage('方便食品', 100, 100), small: true },
            { id: 'p2-11', label: '一日五餐', icon: placeholderImage('一日五餐', 100, 100), small: true },
            { id: 'p2-12', label: '滋补好物', icon: placeholderImage('滋补好物', 100, 100), small: true },
            { id: 'p2-13', label: '叮咚出品', icon: placeholderImage('叮咚出品', 100, 100), small: true },
            { id: 'p2-14', label: '舌尖老广', icon: placeholderImage('舌尖老广', 100, 100), small: true },
            { id: 'p2-15', label: '全部分类', icon: placeholderImage('全部分类', 100, 100), small: true },
          ],
        ],
        columns: 5,
        activePage: 0,
        totalPages: 2,
      },
    },
  ],
})
