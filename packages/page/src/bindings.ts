// 页面事件绑定规则 P9（评审 C4 第 6 条、复验收重要-9）的静态判定：某个事件绑定的动作全部是 toast——没有 set/increment/toggle/
// openOverlay/closeOverlay/setState/navigate 这类真实动作——就是「只弹 toast 冒充成功」。
//
// 接手整修 B（T15 修复报告疑虑 2）：判定原来只写在 packages/page/test/no-toast-only.test.ts 里，只扫仓库 content/pages；check:pages 与
// AI 生成器的校验都不查，T15 生成的页面因此带着「已加入购物车」「签到成功，积分 +5」这类只弹 toast 的绑定通过了校验。现在抽到这里，
// validatePage 据此报 E_TOAST_ONLY（check:pages、生成器的回传、导出都走 validatePage），no-toast-only.test.ts 也改为调用它，判定不变。
//
// 纯函数、不碰 node:*：经 core.ts 导出，浏览器与 node 都安全。
import type { Action, BlockEntry, PageConfig } from './schema.js'

export interface ToastOnlyBinding {
  /** 人读的位置：`template.<事件>`、`<楼层 id>.<事件>`、`overlay:<浮层>.template.<事件>`、`overlay:<浮层>/<楼层 id>.<事件>` */
  where: string
  /** 这条绑定在页面配置里的位置（JSON Pointer 的各段，交给 validate.ts 的 pointer() 转义） */
  path: (string | number)[]
  /** 事件名 */
  event: string
}

/** 扫描页面骨架的 on、各插槽楼层的 on、每个浮层的骨架与浮层插槽楼层的 on，返回动作全部是 toast 的绑定（顺序同扫描顺序） */
export function toastOnlyBindings(config: PageConfig): ToastOnlyBinding[] {
  const out: ToastOnlyBinding[] = []
  const scan = (where: string, basePath: (string | number)[], on?: Record<string, Action[]>) => {
    for (const [event, actions] of Object.entries(on ?? {})) {
      if (actions.every((a) => a.action === 'toast')) out.push({ where: `${where}.${event}`, path: [...basePath, 'on', event], event })
    }
  }
  const scanSlots = (prefix: string, basePath: (string | number)[], slots: Record<string, BlockEntry[]>) => {
    for (const [slot, entries] of Object.entries(slots ?? {})) {
      entries.forEach((e, index) => scan(`${prefix}${e.id}`, [...basePath, 'slots', slot, index], e.on))
    }
  }
  scan('template', ['template'], config.template.on)
  scanSlots('', [], config.slots)
  for (const [name, overlay] of Object.entries(config.overlays ?? {})) {
    scan(`overlay:${name}.template`, ['overlays', name, 'template'], overlay.template.on)
    scanSlots(`overlay:${name}/`, ['overlays', name], overlay.slots)
  }
  return out
}
