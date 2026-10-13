// 组件暗黑模式 D4 评审修复轮（.superpowers/sdd/dark-mode/review-D4.md I2）：示例（*.demos.tsx）里写死的十六进制颜色在暗黑模式下不会跟着变——
// D4 第一轮漏看了 4 个示例的浅色衬底（#F5F5F5、#E8F5E9 → #F5F5F5 渐变），暗色截图基准把「深色组件外面一圈浅色」钉住了。
// 示例不在写死数值检查（pnpm lint:tokens）的范围里，所以单独守：示例代码（去掉注释）里不许出现十六进制颜色，衬底与占位图的颜色都经设计变量（vars/values/工具类）。
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { listFiles, REPO_ROOT } from './current-files.js'

const HEX = /#[0-9A-Fa-f]{3,8}\b/g

/** 登记在案的例外：文件 → 允许的颜色与理由。新增例外要写清为什么不能用设计变量、夜间怎么处理 */
const EXCEPTIONS: Record<string, { colors: string[]; reason: string }> = {
  'packages/biz/src/search-bar/search-bar.demos.tsx': {
    colors: ['#E8F5E9'],
    reason: '衬底代表首页头部的浅绿背景（背景图），设计变量里没有这个颜色；浅色要与原示例逐像素相同，夜间用 withImageDim 按「背景图叠加60%的黑色」压暗',
  },
}

/** 去掉 // 与 /* *\/ 注释（字符串里不会出现这两种写法，示例文件够用） */
function stripComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
}

describe('示例里不写死颜色（暗黑模式下衬底与占位图要跟着变）', () => {
  it('packages/*/src/**/*.demos.tsx 去掉注释后没有十六进制颜色', () => {
    const demos = listFiles().filter((f) => /^packages\/[^/]+\/src\/.+\.demos\.tsx$/.test(f))
    expect(demos.length).toBeGreaterThan(50)
    const offenders: string[] = []
    for (const rel of demos) {
      stripComments(readFileSync(join(REPO_ROOT, rel), 'utf8')).split('\n').forEach((line, i) => {
        for (const m of line.matchAll(HEX)) {
          if (EXCEPTIONS[rel]?.colors.includes(m[0].toUpperCase())) continue
          offenders.push(`${rel}:${i + 1} ${m[0]}`)
        }
      })
    }
    expect(offenders).toEqual([])
  })
})

describe('示例颜色守卫的例外清单', () => {
  it('每条例外都写了理由，文件还在、确实用到了那个颜色（例外过期就删）', () => {
    for (const [rel, { colors, reason }] of Object.entries(EXCEPTIONS)) {
      expect(reason.length, rel).toBeGreaterThan(20)
      const text = stripComments(readFileSync(join(REPO_ROOT, rel), 'utf8')).toUpperCase()
      for (const c of colors) expect(text, `${rel} 已经不用 ${c}，删掉这条例外`).toContain(c)
    }
  })
})

