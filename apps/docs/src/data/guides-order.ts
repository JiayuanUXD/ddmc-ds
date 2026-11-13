// 指南在栏目里的顺序（方案 §7.2）。docs/guides 下每个 .md/.mdx 都必须出现在这里，不能多也不能少
// （scripts/guides-source.ts 校验）。新增指南时在这里登记。
export const GUIDE_ORDER = ['getting-started', 'tokens', 'page-config', 'dark-mode', 'figma-writeback', 'collaboration'] as const
