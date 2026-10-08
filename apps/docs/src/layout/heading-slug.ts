// 标题 id（跟进计划 F4、D3 + L39；F4 补充说明裁定 3）：按标题文字生成 slug。指南在构建期（scripts/docs-plugins.ts 的 rehypeHeadingIds）
// 用它给二、三级标题写 id，运行时给没有 id 的标题补 id（layout/heading-ids.ts）也用它——同一个函数，两边算出来的一样。
// 规则：首尾空白去掉，英文转小写，中文等文字原样保留；标点与符号（\p{P}、\p{S}）去掉，只留 - 与 _；连续空白转成一个 -。
// 全是标点、空白的标题给一个固定的 section。同一页里重名的由 createSlugger 依次加 -2、-3。
// 纯函数、没有依赖：构建脚本（Node）与外壳都引它，它是外壳常驻文件（test/shell-imports.test.ts 的检查范围），不能引重量级模块。

/** 标题文字 → slug（不管重名） */
export function headingSlug(text: string): string {
  const slug = text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')
  return slug === '' ? 'section' : slug
}

/** 一页一个：按出现顺序给标题算 slug，重名的第一个不加序号，之后依次 -2、-3。`isTaken`：页面上别的元素已经占着的 id（运行时补 id 时
 * 要让开），构建期不传 */
export function createSlugger(isTaken: (id: string) => boolean = () => false): (text: string) => string {
  const used = new Set<string>()
  return (text) => {
    const base = headingSlug(text)
    let candidate = base
    for (let serial = 2; used.has(candidate) || isTaken(candidate); serial++) candidate = `${base}-${serial}`
    used.add(candidate)
    return candidate
  }
}
