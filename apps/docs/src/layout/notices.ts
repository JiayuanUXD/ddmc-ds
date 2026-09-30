// 第三方许可声明在站点里的地址（F2 修复轮 1，评审）。构建时由 scripts/third-party-notices.ts 生成、放进产物根目录，文件名与它的 NOTICES_FILE_NAME 一致
// （test/browser/footer.test.tsx 核对两处不脱节）。页脚的链接指向它（layout/Shell.tsx）。开发服务器不生成这份文件（它是从构建的模块图里算出来的）：开发时点这个链接是 404。
export const NOTICES_HREF = '/third-party-notices.txt'
