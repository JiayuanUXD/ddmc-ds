// 全局把 zod 的报错信息设为中文（阶段方案的既定做法：错误信息面向内容作者，必须是中文）。
// 本包所有模块都从这里导入 `z`，不直接从 `'zod'` 导入——只有这样才能保证 `z.config` 在第一次
// 用到任何 zod schema 之前就已经生效（模块只在首次 import 时执行一次，reference 到同一个单例）。
import { z } from 'zod'

z.config(z.locales.zhCN())

export { z }
