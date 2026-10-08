// P9 / 评审 C4 第 6 条：页面里不许有「只弹 toast」的事件绑定——做不到的交互不要用 toast 冒充成功。
// 接手 T4 建立时带一份随修复缩短的名单 NOT_YET_FIXED（名单里的页面必须「仍然」有违规），接手 T13 修完最后一个页面 order-detail 后
// 名单已空，按计划删掉常量与名单分支：现在所有页面都必须一条都没有。
//
// 接手整修 B：判定函数抽到 packages/page/src/bindings.ts（validatePage 据此报 E_TOAST_ONLY，check:pages 与生成器共用），本文件改为调用它，判定不变。
// 「只弹 toast」＝某个事件绑定的动作全部是 toast（没有 set/increment/toggle/openOverlay/closeOverlay/setState/navigate
// 这类真实动作）。扫描范围：页面骨架的 on、各插槽楼层的 on、每个浮层的骨架与浮层插槽楼层的 on。
// 接手 T4 建立时各页面的违规条数（按下面的 toastOnlyBindings 数真实页面配置）：home 0；cart 8、category 5、product-detail 3、
// profile 3、checkout 7、order-detail 6。接手 T7 修完 cart、category、product-detail，T9 修完 profile，T12 修完 checkout，T13 修完 order-detail。
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import type { PageConfig } from '../src/schema.js'
import { toastOnlyBindings as toastOnlyBindingList } from '../src/core.js'

/** 判定在 src/bindings.ts（接手整修 B 抽出，validatePage 的 E_TOAST_ONLY 用同一个函数）；这里只取「位置.事件名」比对 */
const toastOnlyBindings = (config: PageConfig): string[] => toastOnlyBindingList(config).map((b) => b.where)

const PAGES_DIR = fileURLToPath(new URL('../../../content/pages', import.meta.url))

function loadPage(id: string): PageConfig {
  return JSON.parse(readFileSync(join(PAGES_DIR, id, 'page.json'), 'utf8')) as PageConfig
}

const PAGE_IDS = readdirSync(PAGES_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort()

describe('页面事件绑定：不许只弹 toast 冒充成功（P9、评审 C4 第 6 条）', () => {
  it('扫到了 content/pages 下的全部页面（防止路径写错让守卫空转）', () => {
    expect(PAGE_IDS).toEqual(expect.arrayContaining(['home', 'product-detail', 'category', 'cart', 'profile', 'checkout', 'order-detail']))
  })

  for (const id of PAGE_IDS) {
    it(`${id}：没有任何只弹 toast 的事件绑定`, () => {
      expect(toastOnlyBindings(loadPage(id))).toEqual([])
    })
  }
})

describe('规则本身（夹具）：只把「动作全是 toast」的绑定算作违规，骨架、楼层、浮层都扫', () => {
  const base: PageConfig = { id: 'fixture', title: '夹具', dsVersion: '0.1.0', template: { type: 'primary' }, slots: {} }

  it('楼层上只有 toast → 违规；toast 伴随真实动作（set）→ 不算', () => {
    const config: PageConfig = {
      ...base,
      vars: { n: 0 },
      slots: {
        content: [
          { id: 'a', type: 'X', on: { press: [{ action: 'toast', text: '已完成' }] } },
          { id: 'b', type: 'X', on: { press: [{ action: 'set', var: 'n', value: 1 }, { action: 'toast', text: '已设置' }] } },
          { id: 'c', type: 'X', on: { press: [{ action: 'navigate', to: 'home' }] } },
        ],
      },
    }
    expect(toastOnlyBindings(config)).toEqual(['a.press'])
  })

  it('页面骨架的 on、浮层骨架与浮层插槽里的楼层也扫', () => {
    const config: PageConfig = {
      ...base,
      template: { type: 'secondary', on: { share: [{ action: 'toast', text: '分享' }] } },
      overlays: {
        sheet: {
          template: { type: 'sheet', on: { close: [{ action: 'toast', text: '关闭' }] } },
          slots: { content: [{ id: 'inner', type: 'X', on: { claim: [{ action: 'toast', text: '领取成功' }], open: [{ action: 'closeOverlay' }] } }] },
        },
      },
    }
    expect(toastOnlyBindings(config)).toEqual(['template.share', 'overlay:sheet.template.close', 'overlay:sheet/inner.claim'])
  })
})
