import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

// packages/ui/src/icon/Icon.tsx 曾经直接读 `import.meta.env.DEV`：Vitest/Vite 会给每个转换过的
// 模块注入 import.meta.env，但真正脱离 Vite 的纯 node 环境（比如用 `tsx` 直接跑，而不是通过
// Vitest）里 import.meta.env 是 undefined，`.DEV` 会抛 "Cannot read properties of undefined"——
// 这个错误只在"没有 Vite 转换管线"时才会出现，Vitest 的 "unit" project（即使 environment: 'node'）
// 底层仍然是 Vite/vite-node，import.meta.env 永远有值，测不出这个问题，必须像
// packages/biz/test/node-safe-contracts.test.ts 一样另起一个真正的 `tsx` 子进程。
//
// Icon.tsx 的另一个模块级依赖（raw-svgs.ts 的 `import.meta.glob`）是 Vite 专属语法，在纯 tsx 下
// 本身就会抛 "import.meta.glob is not a function"——这是一个独立于 import.meta.env 的、
// 更底层的 Vite 依赖，不是本次任务范围（brief 只要求修 Icon.tsx:57 的 import.meta.env.DEV），
// 给它包一层可选调用也会让 Vite 自己的 import-glob 插件在开发/构建时认不出这行代码，风险远大于
// 收益。这里改用"复制 Icon.tsx 真实源码 + 把这一行 import 换成空对象"的方式单独测
// import.meta.env 这一个问题：空的 RAW_SVGS 意味着任何图标名都会落进"未知图标"分支，
// 正好是本测试要覆盖的路径，其余代码（含被测的 import.meta.env?.DEV 判断）都是当前提交的真实源码。
const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const SRC = join(packageRoot, 'src')

describe('Icon 在没有 Vite 转换管线的纯 node 环境（如直接用 tsx 跑）下的安全性', () => {
  it(
    '未知图标不抛错，仍渲染同尺寸占位元素并带 data-ddmc-icon-missing 标记',
    () => {
      const iconSource = readFileSync(join(SRC, 'icon/Icon.tsx'), 'utf8')
      const importLine = "import { RAW_SVGS } from './raw-svgs.js'"
      // 防止未来重构了这一行 import（比如改了变量名/路径）让下面的字符串替换静默失效、
      // 变成"什么都没替换、测的其实还是真正的 RAW_SVGS"。
      expect(iconSource).toContain(importLine)
      const patchedIconSource = iconSource.replace(importLine, 'const RAW_SVGS: Record<string, string> = {}')
      expect(patchedIconSource).not.toBe(iconSource)

      // 临时目录特意放在 packages/ui/test/ 下面（而不是系统 tmpdir），且目录名不能以 "." 开头：
      // 1. 系统 tmpdir（如 /tmp/xxx）向上找不到任何 tsconfig.json，tsx/esbuild 对 JSX 的转换会退回
      //    经典运行时（要求 React 在作用域内），导致复制过去的 Icon.tsx 报 "React is not defined"；
      //    放在 packages/ui/test/ 下面，向上能找到 packages/ui/tsconfig.json
      //    （jsx: "react-jsx"，继承自 tsconfig.react.json），转换结果与真实构建一致。
      // 2. 即使放对了目录，前缀一旦带头一个 "."（如 ".tmp-xxx"），tsconfig.json 的
      //    `include: [..., "test", ...]` 按通行的 glob 语义不会匹配"隐藏"目录（点号开头的路径段
      //    默认不被 `test/**` 这类模式命中），tsx 会认为这个文件不在项目范围内，同样退回经典 JSX
      //    运行时——实测踩过这个坑（一开始用 `.ddmc-icon-node-safety-` 前缀，报同样的
      //    "React is not defined"，去掉前导点号后才正常）。
      // 用 finally 块保证清理；目录名前缀足够独特，即使异常中断没清理掉，也一眼能看出是本测试留下
      // 的临时产物，可以安全手动删除。
      const tmpRoot = mkdtempSync(join(packageRoot, 'test', 'tmp-icon-node-safety-'))
      try {
        // 镜像 Icon.tsx 真实的相对导入结构（'../contract/index.js'、'./icon.meta.js'、
        // './names.js'），完全不用改写任何 import 路径；除了上面替换的那一行，其余都是原样复制的
        // 当前提交源码。Track F：Icon.tsx 改成只从 icon.meta.ts 拿 componentMarkers 需要的
        // name/version，不再 import 整份 icon.contract.ts（那份含 zod props/variants 等，只有
        // 文档站/清单工具需要），因此这里不再需要复制 icon.contract.ts。
        mkdirSync(join(tmpRoot, 'icon'))
        mkdirSync(join(tmpRoot, 'contract'))
        writeFileSync(join(tmpRoot, 'icon/Icon.tsx'), patchedIconSource, 'utf8')
        for (const f of ['icon/icon.meta.ts', 'icon/names.ts']) {
          cpSync(join(SRC, f), join(tmpRoot, f))
        }
        // 阶段 4–5 修复波 Track 6：contract/ 整个目录复制，而不是维护一份文件名清单——原来逐个列文件
        // 时，`contract/index.ts` 新增一条 `export * from './icon-name.js'`（图标名契约 schema）就会让
        // 子进程在"找不到 ./icon-name.js"上直接崩，报的还是一个与本次被测问题无关的错。
        cpSync(join(SRC, 'contract'), join(tmpRoot, 'contract'), { recursive: true })

        const script = `
import { renderToStaticMarkup } from 'react-dom/server'
import { Icon } from ${JSON.stringify(join(tmpRoot, 'icon/Icon.tsx'))}
const html = renderToStaticMarkup(Icon({ name: '__not_exists__', size: 24 }))
console.log(JSON.stringify({ html }))
`
        const output = execFileSync('pnpm', ['exec', 'tsx', '-e', script], { cwd: packageRoot, encoding: 'utf8' })
        const { html } = JSON.parse(output.trim()) as { html: string }

        expect(html).not.toContain('<svg')
        expect(html).toContain('data-ddmc-icon-missing="__not_exists__/24"')
      } finally {
        rmSync(tmpRoot, { recursive: true, force: true })
      }
    },
    20000,
  )
})
