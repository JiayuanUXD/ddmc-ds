// 文档站的路由地址（跟进计划 F5 开头，F4 评审 Minor 5）：指南里的站内链接（pages/guides/guide-components.tsx）用它判断一个地址是不是路由。
// 指南里不带协议的链接，只有能匹配到这里某条路由的才交给路由；/preview.html、/third-party-notices.txt 这类不是路由的站内地址走原生链接，
// 否则点了会进单页应用的「没有找到这个页面」。
// App.tsx 的路由表照旧写字面路径、不引这个文件：引了会让首屏入口多四百来字节（实测 +435，F5 要求首屏入口与 F4 末相比不增加），而这里只有
// 按需加载的指南页用到。两边一致由 test/app-routes.test.ts 守着（解析 App.tsx 里的 path="…"，与这里逐条比）。
import { matchPath } from 'react-router'

export const ROUTE_PATHS = {
  home: '/',
  start: '/start',
  startArticle: '/start/:slug',
  tokens: '/tokens',
  tokenCategory: '/tokens/:category',
  components: '/components',
  component: '/components/:name',
  productImageTagRedirect: '/components/ProductImageTag',
  quantityControlRedirect: '/components/QuantityControl',
  pages: '/pages',
  page: '/pages/:id',
  guides: '/guides',
  guide: '/guides/:slug',
  coverage: '/coverage',
} as const

/** 这个路径是不是文档站的某条路由（不算兜底的「没有找到这个页面」） */
export function isAppRoute(pathname: string): boolean {
  return Object.values(ROUTE_PATHS).some((pattern) => matchPath(pattern, pathname) !== null)
}
