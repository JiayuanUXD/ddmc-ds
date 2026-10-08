// P9 / 评审 C4 第 6 条：页面里不许有「只弹 toast」的事件绑定——做不到的交互不要用 toast 冒充成功。
// NOT_YET_FIXED 是随修复缩短的名单：名单里的页面必须「仍然」有违规（防止修好了忘记删名单），
// 名单外的页面必须一条都没有。T13 删完最后一项后，删掉这个常量与第一个分支。
//
// 「只弹 toast」＝某个事件绑定的动作全部是 toast（没有 set/increment/toggle/openOverlay/closeOverlay/setState/navigate
// 这类真实动作）。扫描范围：页面骨架的 on、各插槽楼层的 on、每个浮层的骨架与浮层插槽楼层的 on。
// 接手 T4 建立时各页面的违规条数（按下面的 toastOnlyBindings 数真实页面配置）：home 0；cart 8、category 5、product-detail 3、
// profile 3、checkout 7、order-detail 6，分别由名单里写的任务修。接手 T7 修完 cart、category、product-detail，已从名单删除。
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import type { Action, BlockEntry, PageConfig } from '../src/schema.js'

const PAGES_DIR = fileURLToPath(new URL('../../../content/pages', import.meta.url))

const NOT_YET_FIXED: Record<string, string> = { 'order-detail': 'T13' } // 接手 T9 修完 profile、接手 T12 修完 checkout，已从名单删除

function toastOnlyBindings(config: PageConfig): string[] {
  const out: string[] = []
  const scan = (where: string, on?: Record<string, Action[]>) => {
    for (const [event, actions] of Object.entries(on ?? {})) if (actions.every((a) => a.action === 'toast')) out.push(`${where}.${event}`)
  }
  scan('template', config.template.on)
  const scanSlots = (prefix: string, slots: Record<string, BlockEntry[]>) => {
    for (const entries of Object.values(slots)) for (const e of entries) scan(`${prefix}${e.id}`, e.on)
  }
  scanSlots('', config.slots)
  for (const [name, overlay] of Object.entries(config.overlays ?? {})) {
    scan(`overlay:${name}.template`, overlay.template.on)
    scanSlots(`overlay:${name}/`, overlay.slots)
  }
  return out
}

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

  it('NOT_YET_FIXED 里的页面都真实存在', () => {
    expect(Object.keys(NOT_YET_FIXED).filter((id) => !PAGE_IDS.includes(id))).toEqual([])
  })

  for (const id of PAGE_IDS) {
    const owner = NOT_YET_FIXED[id]
    if (owner) {
      it(`${id}：还在待修名单里（接手 ${owner} 负责修），所以必须仍然有只弹 toast 的绑定——修完就把它从 NOT_YET_FIXED 删掉`, () => {
        expect(toastOnlyBindings(loadPage(id)).length).toBeGreaterThan(0)
      })
    } else {
      it(`${id}：没有任何只弹 toast 的事件绑定`, () => {
        expect(toastOnlyBindings(loadPage(id))).toEqual([])
      })
    }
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
