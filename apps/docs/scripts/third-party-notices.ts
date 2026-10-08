// 第三方许可声明的生成逻辑已挪到 tools/third-party-notices（整体评审 Minor-9 / 整修 B 评审疑虑 4：apps/export 原来直接引用本文件，
// 应用依赖另一个应用的 scripts/ 方向不对）。这里保留原路径的再导出，文档站的 vite.config.ts 与测试照旧从这里引用；
// 不传 generator 时声明文件头仍写 apps/docs/scripts/third-party-notices.ts，文档站产出的声明与挪动前逐字节相同（哈希对比见 T16 证据 review-fixes/）。
export * from '@ddmc-ds/third-party-notices'
