// 节点安全的定义数据（不含 render）。参考设计稿「定位栏」（Figma AJikPirZmrpaP59L6Gqhnn 19356:26329）。
import { z } from 'zod'
import { blockDef } from '../define.js'

export const homeChannelTabSchema = z.object({
  key: z.string().meta({ label: '频道标识' }),
  label: z.string().meta({ label: '频道名称' }),
  page: z.string().optional().meta({ label: '跳转页面' }),
})

export const homeHeaderProps = z.object({
  address: z.string().meta({ label: '地址' }),
  site: z.string().meta({ label: '站点' }),
  hotword: z.string().optional().default('有机鸡蛋').meta({ label: '热词' }),
  showAi: z.boolean().optional().default(true).meta({ label: 'AI入口' }),
  tone: z.enum(['inverse', 'dark']).optional().default('inverse').meta({ label: '前景配色' }),
  scrolled: z.boolean().optional().default(false).meta({ label: '吸顶态' }),
  deliveryText: z.string().optional().meta({ label: '时效' }),
  promptText: z.string().optional().meta({ label: '提示' }),
  promptAction: z.string().optional().meta({ label: '按钮' }),
  channelTabs: z.array(homeChannelTabSchema).optional().meta({ label: '频道页签' }),
  activeChannel: z.string().optional().meta({ label: '当前频道' }),
})

export const homeHeaderDef = blockDef({
  name: 'HomeHeader',
  label: '首页顶部定位与搜索',
  version: '1.0.0',
  status: 'draft',
  summary: '首页顶部定位与搜索（含上滑吸顶态）',
  source: 'packages/blocks/src/home-header',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '19356:26329' },
  props: homeHeaderProps,
  slots: ['content'],
  events: [
    { name: 'addressPress', label: '点击地址' },
    { name: 'messagePress', label: '点击消息' },
    { name: 'search', label: '搜索热词', payload: z.object({ keyword: z.string() }) },
    { name: 'scan', label: '点击扫码' },
    { name: 'aiPress', label: '点击AI入口' },
    { name: 'promptPress', label: '提示按钮' },
    { name: 'channelChange', label: '切换频道', payload: z.object({ key: z.string(), page: z.string() }) },
  ],
  variants: [
    {
      name: 'default',
      label: '默认',
      props: {
        address: '张建创业工坊',
        site: '唐镇站',
        hotword: '有机鸡蛋',
        showAi: true,
        scrolled: false,
      },
    },
    {
      name: 'scrolled',
      label: '上滑吸顶',
      props: {
        address: '张江',
        site: '唐镇',
        hotword: '母亲节鲜花',
        showAi: false,
        scrolled: true,
        deliveryText: '可约09:30配送',
        promptText: '满减已就绪',
        promptAction: '去看看',
      },
    },
    {
      // 多状态：未吸顶、不显示 AI 入口（真实首页地址与站点）
      name: 'no-ai',
      label: '未吸顶、无 AI 入口',
      props: { address: '张建创业工坊', site: '唐镇站', hotword: '有机鸡蛋', showAi: false, scrolled: false },
    },
    {
      // 多状态：吸顶、全部用默认文案（不传 hotword / deliveryText / promptText）
      name: 'scrolled-defaults',
      label: '吸顶、全部默认文案',
      props: { address: '张建创业工坊', site: '唐镇站', showAi: false, scrolled: true },
    },
    {
      // 多状态：吸顶且保留 AI 入口
      name: 'scrolled-with-ai',
      label: '吸顶、带 AI 入口',
      props: {
        address: '张建创业工坊',
        site: '唐镇站',
        hotword: '有机鸡蛋',
        showAi: true,
        scrolled: true,
        deliveryText: '可约09:30配送',
      },
    },
    {
      // 首页改版（Figma AJikPirZmrpaP59L6Gqhnn 27209:31158）：浅色氛围底 + 搜索栏下方频道页签
      name: 'with-tabs',
      label: '浅色氛围、带频道页签',
      props: {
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
    },
    {
      // 首页改版吸顶态：搜索栏与频道页签一起吸顶
      name: 'scrolled-with-tabs',
      label: '吸顶、带频道页签',
      props: {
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
    },
  ],
})
