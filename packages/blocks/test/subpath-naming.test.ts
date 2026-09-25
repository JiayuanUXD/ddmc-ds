// 钉住"楼层/骨架子路径导出"命名约定（阶段方案 Task 10）：单文件导出的虚拟模块插件
// （apps/export/scripts/page-plugin.ts）按页面配置里的类型名，机械推出子路径与具名导出去导入
// 对应的楼层/骨架，不读取本包源码。这个约定是：
//   - 楼层：注册表键（PascalCase，如 "ProductGallery"）→ kebab-case 目录名（"product-gallery"）→
//     子路径 `@ddmc-ds/blocks/blocks/<kebab>`，模块具名导出 `<camel>Block`（"productGalleryBlock"）
//   - 骨架：注册表键（已是小写，如 "secondary"）→ 子路径 `@ddmc-ds/blocks/templates/<key>`，
//     模块具名导出 `<key>Template`（"secondaryTemplate"）
// 本测试对 `blocks`/`templates`（主入口的注册表）里的每一项都验证：按约定推出的子路径能导入到
// 模块，且约定的具名导出与注册表里的实例是同一个对象——这样万一新增楼层/骨架时目录名或导出名
// 没有遵循约定，会在这里先炸掉，而不是等到导出插件在运行时才报"找不到子路径"。
import { describe, expect, it } from 'vitest'
import { blocks, templates } from '../src/index.js'

/** PascalCase → kebab-case，与 page-plugin.ts 里的同名约定函数保持一致 */
function kebabFromPascal(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
}

function camelFromPascal(name: string): string {
  return name.length > 0 ? name[0]!.toLowerCase() + name.slice(1) : name
}

describe('楼层/骨架子路径导出约定（导出插件按此约定解析，见共享接口 C）', () => {
  for (const [type, block] of Object.entries(blocks)) {
    it(`楼层「${type}」：@ddmc-ds/blocks/blocks/${kebabFromPascal(type)} 导出 ${camelFromPascal(type)}Block，与注册表一致`, async () => {
      const kebab = kebabFromPascal(type)
      const exportName = `${camelFromPascal(type)}Block`
      const mod = (await import(`@ddmc-ds/blocks/blocks/${kebab}`)) as Record<string, unknown>
      expect(mod[exportName]).toBe(block)
    })
  }

  for (const [type, template] of Object.entries(templates)) {
    it(`骨架「${type}」：@ddmc-ds/blocks/templates/${type} 导出 ${type}Template，与注册表一致`, async () => {
      const exportName = `${type}Template`
      const mod = (await import(`@ddmc-ds/blocks/templates/${type}`)) as Record<string, unknown>
      expect(mod[exportName]).toBe(template)
    })
  }
})
