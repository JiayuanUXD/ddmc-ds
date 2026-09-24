import { z } from 'zod'

// 让 zod 的校验报错使用中文（面向人的输出一律中文）
z.config(z.locales.zhCN())

export { z }
