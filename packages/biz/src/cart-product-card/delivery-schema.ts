import { z } from 'zod'
export const cartDeliverySchema=z.object({type:z.enum(['cross-warehouse-instant','next-day','presale','cross-warehouse-half-day','today-only']).meta({label:'配送类型'}),selectedText:z.string().optional().meta({label:'勾选后的配送文案',description:'准确时段由业务传入，不在组件推算'}),crossWarehouseQuantity:z.number().int().min(1).optional().meta({label:'跨仓配送份数',description:'由分配结果提供，不等于商品总数量'})})
export const cartDeliveryPromiseSchema=z.object({type:z.enum(['today-only','next-day']).meta({label:'配送承诺类型'}),selectedText:z.string().optional().meta({label:'已勾选后的完整配送时段',description:'由业务提供，不在组件推算时间'})})
