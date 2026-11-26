import {readFileSync} from 'node:fs'
import {describe,expect,it} from 'vitest'
const read=(name:string)=>JSON.parse(readFileSync(new URL('../src/component/'+name,import.meta.url),'utf8')).button['ranking-inset-shadow']
describe('搜索榜单按钮内高光',()=>{
 it('精确保留已核对稿的1px内高光并记录出处',()=>{const leaf=read('button.json');expect(leaf.$type).toBe('shadow');expect(leaf.$value).toEqual({color:'#FDF4E4',offsetX:'0px',offsetY:'0px',blur:'1px',spread:'0px'});expect(leaf.$description).toContain('12693:6064');expect(leaf.$extensions['com.ddmc'].provisional).toBe(true)})
 it('已确认业务按钮按规则在夜间保持原高光',()=>{const leaf=read('button.dark.json');expect(leaf.$value).toEqual(read('button.json').$value);expect(leaf.$extensions['com.ddmc'].darkBasis).toBe('rule');expect(leaf.$description).toContain('规则')})
})
