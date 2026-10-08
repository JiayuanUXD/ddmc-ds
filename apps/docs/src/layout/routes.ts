// 文档站的路由地址（跟进计划 F5 开头，F4 评审 Minor 5）：App.tsx 的路由表与指南里的站内链接（pages/guides/guide-components.tsx）共用这一份。
// 指南里不带协议的链接，只有能匹配到这里某条路由的才交给路由；/preview.html、/third-party-notices.txt 这类不是路由的站内地址走原生链接，
// 否则点了会进单页应用的「没有找到这个页面」。外壳常驻文件（test/shell-imports.test.ts 的检查范围）：只依赖 react-router。
import { matchPath } from 'react-router'

export const ROUTE_PATHS = {
  home: '/',
  tokens: '/tokens',
  tokenCategory: '/tokens/:category',
  components: '/components',
  component: '/components/:name',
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
