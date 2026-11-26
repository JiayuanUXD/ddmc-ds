import type {Demo} from '../contract/index.js'
import {ProductImage} from './ProductImage.js'
import image from '../../../../content/assets/cart/product-yuanqi.png'
import badge from '../../../../content/assets/cart/image-badge-ice.svg'
export const demos:Demo[]=[{name:'default',label:'75·有效',render:()=> <ProductImage src={image} alt="气泡水" onPress={()=>{}}/>},{name:'small',label:'54·有效',render:()=> <ProductImage src={image} alt="气泡水" size="small"/>},{name:'medium',label:'60·有效',render:()=> <ProductImage src={image} alt="气泡水" size="medium"/>},{name:'unavailable',label:'失效',render:()=> <ProductImage src={image} alt="气泡水" available={false}/>},{name:'temperature',label:'温层角标',render:()=> <ProductImage src={image} alt="气泡水" badgeImage={badge}/>}]
