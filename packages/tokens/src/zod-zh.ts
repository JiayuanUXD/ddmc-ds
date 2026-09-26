import { z } from 'zod'

// 让 zod 的校验报错使用中文（面向人的输出一律中文）；同款做法见 tools/governance、tools/figma、
// tools/token-lint 各自的 zod-zh.ts——每个包独立引入 zod 时都要设一次 locale，这里是 packages/tokens
// 自己的一份，供 src/manifest.ts 使用。
z.config(z.locales.zhCN())

export { z }
