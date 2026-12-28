import { vars } from '@ddmc-ds/tokens'
import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import type { IconGridItem } from './IconGrid.js'
import { IconGrid } from './IconGrid.js'

const mockItems: IconGridItem[] = [
  { id: '1', label: '新鲜蔬菜', icon: placeholderImage('新鲜蔬菜', 120, 120), badge: { type: 'text', text: '热卖' } },
  { id: '2', label: '时令水果', icon: placeholderImage('时令水果', 120, 120) },
  { id: '3', label: '肉禽蛋品', icon: placeholderImage('肉禽蛋品', 120, 120) },
  { id: '4', label: '海鲜水产', icon: placeholderImage('海鲜水产', 120, 120) },
  { id: '5', label: '乳品烘焙', icon: placeholderImage('乳品烘焙', 120, 120) },
  { id: '6', label: '快手熟食', icon: placeholderImage('快手熟食', 120, 120) },
  { id: '7', label: '粮油调味', icon: placeholderImage('粮油调味', 120, 120) },
  { id: '8', label: '酒水饮料', icon: placeholderImage('酒水饮料', 120, 120) },
  { id: '9', label: '休闲零食', icon: placeholderImage('休闲零食', 120, 120) },
  { id: '10', label: '日用百货', icon: placeholderImage('日用百货', 120, 120) },
]

const threeRowPage1: IconGridItem[] = [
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
]

const threeRowPage2: IconGridItem[] = [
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
]

export const demos: Demo[] = [
  {
    name: 'default',
    label: '五列十宫格（默认态）',
    render: () => (
      <div className="bg-page py-8 px-9" style={{ width: vars.layout.screen.width }}>
        <IconGrid items={mockItems} columns={5} onSelect={() => {}} />
      </div>
    ),
  },
  {
    name: 'with-indicator',
    label: '带分页指示器',
    render: () => (
      <div className="bg-page py-8 px-9" style={{ width: vars.layout.screen.width }}>
        <IconGrid items={mockItems} columns={5} activePage={0} totalPages={2} onSelect={() => {}} />
      </div>
    ),
  },
  {
    name: 'three-rows-two-pages',
    label: '三行双屏（第 3 行与第 2 屏小图标，可横滑）',
    render: () => (
      <div className="bg-page py-8 px-9" style={{ width: vars.layout.screen.width }}>
        <IconGrid items={threeRowPage1} pages={[threeRowPage1, threeRowPage2]} columns={5} activePage={0} totalPages={2} onSelect={() => {}} />
      </div>
    ),
  },
]
