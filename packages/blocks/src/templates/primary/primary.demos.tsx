import type { Demo } from '@ddmc-ds/ui'
import { primaryTemplate } from './index.js'
import { demoBlockContext } from '../../define.js'

export const demos: Demo[] = [
  {
    name: 'home',
    label: '首页高亮态',
    render: () => {
      const ctx = demoBlockContext('primary-demo-home')
      return primaryTemplate.render(
        { activeTab: 'home', header: 'none', statusBarTheme: 'dark', showTabBar: true, scrollContent: true },
        {
          content: (
            <div className="p-4 text-center type-standard-12 text-secondary">
              首页内容区示例（顶部无白底占位状态栏，由首页首屏楼层承接；真实首页另传 heroImage 渲染头图与遮罩，示例不带图）
            </div>
          ),
        },
        ctx,
      )
    },
  },
  {
    name: 'category',
    label: '分类高亮态',
    render: () => {
      const ctx = demoBlockContext('primary-demo-category')
      return primaryTemplate.render(
        { activeTab: 'category', header: 'standard', statusBarTheme: 'dark', showTabBar: true, scrollContent: true },
        {
          content: (
            <div className="p-4 text-center type-standard-12 text-secondary">
              分类页内容区示例（标准白底状态栏）
            </div>
          ),
        },
        ctx,
      )
    },
  },
  {
    name: 'cart',
    label: '购物车高亮态带角标',
    render: () => {
      const ctx = demoBlockContext('primary-demo-cart')
      return primaryTemplate.render(
        { activeTab: 'cart', header: 'standard', statusBarTheme: 'dark', showTabBar: true, scrollContent: true, badge: { count: 5 } },
        {
          content: (
            <div className="p-4 text-center type-standard-12 text-secondary">
              购物车内容区示例（购物车角标 5）
            </div>
          ),
        },
        ctx,
      )
    },
  },
  {
    name: 'mine',
    label: '我的高亮态',
    render: () => {
      const ctx = demoBlockContext('primary-demo-mine')
      return primaryTemplate.render(
        { activeTab: 'mine', header: 'standard', statusBarTheme: 'dark', showTabBar: true, scrollContent: true },
        {
          content: (
            <div className="p-4 text-center type-standard-12 text-secondary">
              个人中心内容区示例
            </div>
          ),
        },
        ctx,
      )
    },
  },
  {
    // 多状态：契约 activeTab 里另外两个页签（eat、rank），现有示例只覆盖 home / category / cart / mine
    name: 'eat',
    label: '吃什么高亮态',
    render: () => {
      const ctx = demoBlockContext('primary-demo-eat')
      return primaryTemplate.render(
        { activeTab: 'eat', header: 'standard', statusBarTheme: 'dark', showTabBar: true, scrollContent: true },
        {
          content: (
            <div className="p-4 text-center type-standard-12 text-secondary">
              吃什么内容区示例
            </div>
          ),
        },
        ctx,
      )
    },
  },
  {
    name: 'rank',
    label: '榜单高亮态',
    render: () => {
      const ctx = demoBlockContext('primary-demo-rank')
      return primaryTemplate.render(
        { activeTab: 'rank', header: 'standard', statusBarTheme: 'dark', showTabBar: true, scrollContent: true },
        {
          content: (
            <div className="p-4 text-center type-standard-12 text-secondary">
              榜单内容区示例
            </div>
          ),
        },
        ctx,
      )
    },
  },
  {
    name: 'store',
    label: '超市态',
    render: () => {
      const ctx = demoBlockContext('primary-demo-store')
      return primaryTemplate.render(
        { activeTab: 'store', middleTab: 'store', header: 'none', statusBarTheme: 'dark', showTabBar: true, scrollContent: true },
        { content: <div className="p-4 text-center type-standard-12 text-secondary">超市页内容区示例（中间位是叮咚便利）</div> },
        ctx,
      )
    },
  },
  {
    // 空态：不显示底部导航（showTabBar=false），内容区铺满
    name: 'no-tab-bar',
    label: '隐藏底部导航（空态）',
    render: () => {
      const ctx = demoBlockContext('primary-demo-no-tab-bar')
      return primaryTemplate.render(
        { activeTab: 'home', header: 'none', statusBarTheme: 'dark', showTabBar: false, scrollContent: true },
        {
          content: (
            <div className="p-4 text-center type-standard-12 text-secondary">
              不显示底部导航时的内容区示例（内容区铺满到底部）
            </div>
          ),
        },
        ctx,
      )
    },
  },
]
