import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { homeIconGridBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认首页金刚位',
    render: () =>
      homeIconGridBlock.render(
        {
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
        demoBlockContext('home-icon-grid-demo'),
      ),
  },
  {
    // 边界：只有三个入口（真实数据 `home.iconGrid.items` 的前三项）
    name: 'few-items',
    label: '三个入口',
    render: () =>
      homeIconGridBlock.render(
        {
          items: [
            { id: '1', label: '菜豆制品', icon: placeholderImage('菜豆制品', 100, 100) },
            { id: '2', label: '肉禽蛋', icon: placeholderImage('肉禽蛋', 100, 100) },
            { id: '3', label: '水产海鲜', icon: placeholderImage('水产海鲜', 100, 100) },
          ],
          columns: 5,
          activePage: 0,
          totalPages: 1,
        },
        demoBlockContext('home-icon-grid-few-items'),
      ),
  },
  {
    // 多状态：真实数据 `home.iconGrid` 的十个入口、分两页、当前在第二页
    name: 'multi-page',
    label: '两页、当前第二页',
    render: () =>
      homeIconGridBlock.render(
        {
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
        demoBlockContext('home-icon-grid-multi-page'),
      ),
  },
  {
    // 多状态：四列排布（真实数据的前五项）
    name: 'four-columns',
    label: '四列排布',
    render: () =>
      homeIconGridBlock.render(
        {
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
        demoBlockContext('home-icon-grid-four-columns'),
      ),
  },
  {
    // 三行双屏：第 1 屏前两行大图标、第三行小图标，滑至第 2 屏全小图标
    name: 'three-rows-two-pages',
    label: '三行双屏（可横滑）',
    render: () => {
      const page1 = [
        { id: '1', label: '菜豆制品', icon: placeholderImage('菜豆制品', 100, 100) },
        { id: '2', label: '肉禽蛋', icon: placeholderImage('肉禽蛋', 100, 100) },
        { id: '3', label: '水产海鲜', icon: placeholderImage('水产海鲜', 100, 100), badge: { type: 'text' as const, text: '角标' } },
        { id: '4', label: '水果鲜花', icon: placeholderImage('水果鲜花', 100, 100) },
        { id: '5', label: '乳品烘焙', icon: placeholderImage('乳品烘焙', 100, 100) },
        { id: '6', label: '快手菜', icon: placeholderImage('快手菜', 100, 100) },
        { id: '7', label: '速食冻品', icon: placeholderImage('速食冻品', 100, 100) },
        { id: '8', label: '粮油调味', icon: placeholderImage('粮油调味', 100, 100) },
        { id: '9', label: '酒水饮料', icon: placeholderImage('酒水饮料', 100, 100) },
        { id: '10', label: '火锅到家', icon: placeholderImage('火锅到家', 100, 100) },
        { id: '11', label: '一日五餐', icon: placeholderImage('一日五餐', 100, 100), small: true },
        { id: '12', label: '滋补好物', icon: placeholderImage('滋补好物', 100, 100), badge: { type: 'text' as const, text: '四个字呢' }, small: true },
        { id: '13', label: '宝妈严选', icon: placeholderImage('宝妈严选', 100, 100), badge: { type: 'text' as const, text: '角标' }, small: true },
        { id: '14', label: '一周一花', icon: placeholderImage('一周一花', 100, 100), small: true },
        { id: '15', label: '日日鲜', icon: placeholderImage('日日鲜', 100, 100), small: true },
      ]
      const page2 = [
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
      ]
      return homeIconGridBlock.render(
        {
          items: page1,
          pages: [page1, page2],
          columns: 5,
          activePage: 0,
          totalPages: 2,
        },
        demoBlockContext('home-icon-grid-three-rows-two-pages'),
      )
    },
  },
]
