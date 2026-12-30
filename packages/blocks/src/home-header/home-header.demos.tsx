import { values } from '@ddmc-ds/tokens'
import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { homeHeaderBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认首页头部',
    // 接手 T8：HomeHeader 自身透明、状态栏是白色图标（真实首页里透出 PrimaryTemplate heroImage 的头图与遮罩）。
    // 示例单独渲染时外包一层深色占位背景，否则白色状态栏与定位文字看不见；这层只在示例里，不属于楼层。
    render: () => (
      // 组件暗黑模式 D4：原来借主要文字色当深色衬底，夜间主要文字色翻成 #F9F9F9，衬底变浅、白字看不见；改用固定的深色（原始色 #1A1A1A，两种模式相同，
      // 代替真实首页里压暗后的头图）
      <div style={{ background: values.color.neutral['900'] }}>
        {homeHeaderBlock.render(
          {
            address: '张建创业工坊',
            site: '唐镇站',
            hotword: '有机鸡蛋',
            showAi: true,
            tone: 'inverse',
            scrolled: false,
          },
          demoBlockContext('home-header-demo'),
        )}
      </div>
    ),
  },
  {
    name: 'scrolled',
    label: '上滑吸顶态',
    render: () =>
      homeHeaderBlock.render(
        {
          address: '张建创业工坊',
          site: '唐镇站',
          hotword: '母亲节鲜花',
          showAi: false,
          tone: 'inverse',
          scrolled: true,
          deliveryText: '可约09:30配送',
          promptText: '今日满减已就绪，去精选好物看看',
          promptAction: '去看看',
        },
        demoBlockContext('home-header-scrolled-demo'),
      ),
  },
  {
    // 多状态：未吸顶、不显示 AI 入口（真实首页地址与站点）
    name: 'no-ai',
    label: '未吸顶、无 AI 入口',
    render: () => (
      <div style={{ background: values.color.neutral['900'] }}>
        {homeHeaderBlock.render(
          {
            address: '张建创业工坊',
            site: '唐镇站',
            hotword: '有机鸡蛋',
            showAi: false,
            tone: 'inverse',
            scrolled: false,
          },
          demoBlockContext('home-header-no-ai'),
        )}
      </div>
    ),
  },
  {
    // 多状态：吸顶、全部用默认文案（不传 hotword / deliveryText / promptText，经 props.parse 填充默认值）
    name: 'scrolled-defaults',
    label: '吸顶、全部默认文案',
    render: () =>
      homeHeaderBlock.render(
        homeHeaderBlock.props.parse({
          address: '张建创业工坊',
          site: '唐镇站',
          showAi: false,
          scrolled: true,
        }),
        demoBlockContext('home-header-scrolled-defaults'),
      ),
  },
  {
    // 多状态：吸顶且保留 AI 入口
    name: 'scrolled-with-ai',
    label: '吸顶、带 AI 入口',
    render: () =>
      homeHeaderBlock.render(
        {
          address: '张建创业工坊',
          site: '唐镇站',
          hotword: '有机鸡蛋',
          showAi: true,
          tone: 'inverse',
          scrolled: true,
          deliveryText: '可约09:30配送',
        },
        demoBlockContext('home-header-scrolled-with-ai'),
      ),
  },
  {
    // 首页改版（Figma AJikPirZmrpaP59L6Gqhnn 27209:31158）：浅色氛围底 + 频道页签
    name: 'with-tabs',
    label: '浅色氛围、带频道页签',
    render: () => (
      <div className="bg-page">
        {homeHeaderBlock.render(
          {
            address: '张建创业工坊',
            site: '唐镇站',
            hotword: '有机鸡蛋',
            showAi: true,
            tone: 'dark',
            scrolled: false,
            activeChannel: 'recommend',
            channelTabs: [
              { key: 'recommend', label: '推荐', page: 'home-v2' },
              { key: 'newArrivals', label: '新品', page: 'home-new-arrivals' },
              { key: 'supermarket', label: '超市', page: 'home-supermarket' },
              { key: 'qualityLove', label: '品质之爱', page: 'home-quality-love' },
              { key: 'ranking', label: '榜单', page: 'home-ranking' },
              { key: 'freshWeekly', label: '今天吃啥', page: 'home-fresh-weekly' },
            ],
          },
          demoBlockContext('home-header-with-tabs'),
        )}
      </div>
    ),
  },
  {
    // 首页改版吸顶态：搜索栏与频道页签一起吸顶
    name: 'scrolled-with-tabs',
    label: '吸顶、带频道页签',
    render: () =>
      homeHeaderBlock.render(
        {
          address: '张建创业工坊',
          site: '唐镇站',
          hotword: '有机鸡蛋',
          showAi: true,
          tone: 'dark',
          scrolled: true,
          deliveryText: '可约09:30配送',
          activeChannel: 'recommend',
          channelTabs: [
            { key: 'recommend', label: '推荐', page: 'home-v2' },
            { key: 'newArrivals', label: '新品', page: 'home-new-arrivals' },
            { key: 'supermarket', label: '超市', page: 'home-supermarket' },
            { key: 'qualityLove', label: '品质之爱', page: 'home-quality-love' },
            { key: 'ranking', label: '榜单', page: 'home-ranking' },
            { key: 'freshWeekly', label: '今天吃啥', page: 'home-fresh-weekly' },
          ],
        },
        demoBlockContext('home-header-scrolled-with-tabs'),
      ),
  },
]
