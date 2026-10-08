// 第三方许可声明在站点里的地址（F2 修复轮 1，评审）。构建时由 scripts/third-party-notices.ts 生成、放进产物根目录，文件名与它的 NOTICES_FILE_NAME 一致
// （test/third-party-notices.test.ts 核对两处不脱节）。页脚的链接指向它（layout/Shell.tsx）。开发服务器不生成这份文件（它是从构建的模块图里算出来的）：开发时点这个链接，
// 开发服务器按单页应用回退返回 HTTP 200（内容是 index.html），新标签页里是站内的「没有找到这个页面。」，不是 404。
export const NOTICES_HREF = '/third-party-notices.txt'
