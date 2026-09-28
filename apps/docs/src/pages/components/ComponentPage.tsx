// 路由 `/components/:name`：契约驱动的组件/楼层/骨架详情页——一句话场景、变体、示例（iframe 预览）、
// 参数表、使用规则（rules.md，用 marked 渲染）、用到的设计变量。ui/biz/block 三层共用同一个页面：
// 契约字段（除 slots 外）形状一致，不需要分成三套模板。
//
// Track F（final-review.md I2/PARK-1）：本页正文需要的重量级数据（完整契约的 variants/states/
// jsonSchema/callbacks/events、示例数组、rules.md 原文）改从 data/component-loaders.ts 按
// `nav.source` 懒加载，不再从 data/demos.ts（eager import 全部 39+10 个组件的真实实现+antd-mobile）/
// data/rules.ts（eager 打包全部 41 份 rules.md）取——这两份此前是本组件页 chunk 体积的主要来源。
// 头部（中文名/英文名/状态/一句话场景）用的是 data/contracts.ts 的生成式导航索引，始终立即可用，
// 不需要等懒加载；下面的「变体/状态/示例/参数/回调/事件/使用规则」几节要等对应组件自己的契约/示例/
// 文档下载完成才会出现，之前展示统一的「加载中…」占位（与 App.tsx 的路由级 Suspense 同一种视觉
// 语言）。切换到另一个组件时（`nav.name`/`nav.source` 变化，同一个 ComponentPage 实例不会因为
// react-router 参数变化而重新挂载）重新触发这次懒加载，并先清空上一个组件的残留，避免"新组件的
// 契约已经到了、demos 还是上一个组件的"这种数据撕裂。
import { vars } from '@ddmc-ds/tokens'
import { Pressable } from '@ddmc-ds/ui'
import type { Contract, Demo } from '@ddmc-ds/ui/contracts'
import { marked } from 'marked'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router'
import type { ZodRawShape } from 'zod'
import { loadContractDetail, loadDemos, loadRulesMd } from '../../data/component-loaders.js'
import type { NavIndexEntry } from '../../data/contracts.js'
import { findContract, isTemplateContract } from '../../data/contracts.js'
import { manifestAvailable, usedTokensFor } from '../../data/manifest.js'
import { PREVIEW_HEIGHT_MESSAGE } from '../../preview/message.js'
import { IconGallery } from './IconGallery.js'
import type { PropsTableSchema } from './PropsTable.js'
import { EventLikeTable, PropsTable } from './PropsTable.js'

const STATUS_LABELS: Record<string, string> = { draft: '草稿', stable: '稳定', deprecated: '已废弃' }

function renderMarkdown(text: string): string {
  return marked.parse(text, { async: false })
}

interface ComponentDetail {
  contract: Contract<ZodRawShape> | undefined
  demos: Demo[]
  rulesMd: string | undefined
}

/** 按 nav.source 懒加载完整契约/示例/rules.md 三份重量级数据，一起 setState（不是三个独立
 * effect），避免切换组件时出现"新数据到了一部分、旧数据还留着另一部分"的撕裂状态。 */
function useComponentDetail(nav: NavIndexEntry | undefined): ComponentDetail | undefined {
  const [detail, setDetail] = useState<ComponentDetail | undefined>(undefined)

  useEffect(() => {
    setDetail(undefined)
    if (!nav) return
    let cancelled = false
    void (async () => {
      const [contract, demos, rulesMd] = await Promise.all([loadContractDetail(nav.source, nav.name), loadDemos(nav.source), loadRulesMd(nav.source)])
      if (!cancelled) setDetail({ contract, demos, rulesMd })
    })()
    return () => {
      cancelled = true
    }
  }, [nav?.name, nav?.source])

  return detail
}

export function ComponentPage() {
  const { name } = useParams<{ name: string }>()
  const nav = name ? findContract(name) : undefined
  const detail = useComponentDetail(nav)
  const demos = detail?.demos ?? []
  const [demoIndex, setDemoIndex] = useState(0)
  const activeDemo = demos[demoIndex] ?? demos[0]
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const [contentHeight, setContentHeight] = useState<number | undefined>(undefined)

  const rulesMd = detail?.rulesMd
  const rulesHtml = useMemo(() => (rulesMd ? renderMarkdown(rulesMd) : undefined), [rulesMd])

  // fix round 1 item 3：iframe 里的 PreviewComponent 通过 postMessage 上报自己实际渲染内容的高度
  // （不是 DeviceProvider 固定的 812），这里收下来设成 iframe 的高度，做出"按内容自适应"的效果。
  // 切换契约/示例时先清空，避免残留上一个示例的高度（新 iframe 还没上报之前，退回最小高度）。
  useEffect(() => {
    setContentHeight(undefined)
    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return
      const data = event.data as { type?: string; height?: number } | null
      if (data?.type === PREVIEW_HEIGHT_MESSAGE && typeof data.height === 'number') setContentHeight(data.height)
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [nav?.name, activeDemo?.name])

  if (!nav) {
    return <p className="type-standard-14 text-secondary">未找到组件「{name}」。</p>
  }

  const usedTokens = usedTokensFor(nav.name)
  const isTemplate = isTemplateContract(nav.name)
  const previewHeight = isTemplate
    ? vars.layout.screen.height
    : contentHeight !== undefined
      ? `${contentHeight}px`
      : vars.docs.componentPreviewMinHeight

  return (
    <div className="flex flex-col gap-32">
      <header>
        <div className="flex flex-wrap items-center gap-12">
          <h1 className="type-header-24 text-primary">{nav.label}</h1>
          <span className="type-standard-11 text-tertiary">{nav.name}</span>
          <span className="w-fit rounded-4 bg-brand-subtle px-6 py-2 type-standard-11 text-brand">{STATUS_LABELS[nav.status] ?? nav.status}</span>
        </div>
        <p className="mt-8 type-standard-14 text-secondary">{nav.summary}</p>
      </header>

      {!detail ? (
        <p className="type-standard-14 text-secondary">加载中…</p>
      ) : (
        <>
          {detail.contract?.variants && detail.contract.variants.length > 0 && (
            <section>
              <h2 className="mb-12 type-header-18 text-primary">变体</h2>
              <ul className="flex flex-wrap gap-8">
                {detail.contract.variants.map((v) => (
                  <li key={v.name} className="rounded-4 border border-default px-9 py-4 type-standard-12 text-secondary">
                    {v.label}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {detail.contract?.states && detail.contract.states.length > 0 && (
            <section>
              <h2 className="mb-12 type-header-18 text-primary">状态</h2>
              {/* 状态显示中文名，英文名作为次要信息（阶段 3 任务 2 需求 3）——与下方「用到的设计变量」
                  一节「{t.label}（{t.path}）」是同一种"中文名在前、英文标识符括注在后"的展示约定。 */}
              <ul className="flex flex-wrap gap-8">
                {detail.contract.states.map((s) => (
                  <li key={s.name} className="rounded-4 border border-default px-9 py-4 type-standard-12 text-secondary">
                    {s.label}（{s.name}）
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section>
            <h2 className="mb-12 type-header-18 text-primary">示例</h2>
            {demos.length === 0 ? (
              <p className="type-standard-14 text-secondary">该组件暂无示例。</p>
            ) : (
              <div className="flex flex-col gap-12">
                <div className="flex flex-wrap gap-8">
                  {demos.map((d, i) => (
                    <Pressable
                      key={d.name}
                      onPress={() => setDemoIndex(i)}
                      aria-pressed={i === demoIndex}
                      className={
                        i === demoIndex
                          ? 'w-fit rounded-4 bg-brand px-9 py-4 type-standard-12 text-inverse'
                          : 'w-fit rounded-4 border border-default px-9 py-4 type-standard-12 text-secondary'
                      }
                    >
                      {d.label}
                    </Pressable>
                  ))}
                </div>
                {activeDemo && (
                  <iframe
                    ref={iframeRef}
                    title="组件预览"
                    src={`/preview.html?${new URLSearchParams({ kind: 'component', name: nav.name, demo: activeDemo.name })}`}
                    style={{
                      width: vars.layout.screen.width,
                      height: previewHeight,
                      minHeight: isTemplate ? undefined : vars.docs.componentPreviewMinHeight,
                    }}
                    className="rounded-12 border border-default"
                  />
                )}
              </div>
            )}
          </section>

          {/* fix round 1 item 1（阶段 3 任务 4 裁决 5 / P3-R7）：全部图标图库，只在 Icon 组件页出现——
              放在这里（文档站外壳正文区域，比 375 宽的组件预览 iframe 宽得多）而不是上面的「示例」
              iframe：图库需要搜索框 + 199 个图标 × 4 个尺寸的网格，iframe 固定 375 设备宽度放不下，
              也不该套用「组件预览居中卡片」那套给单个示例用的样式。只有 nav.name === 'Icon' 时
              才会挂载 IconGallery，其内部的动态 import('@ddmc-ds/ui/icon-registry(-all)') 才会真正
              执行——其它组件页的这段 JSX 完全不渲染，不会触发这两个 chunk 的网络请求。 */}
          {nav.name === 'Icon' && (
            <section>
              <h2 className="mb-12 type-header-18 text-primary">全部图标</h2>
              <IconGallery />
            </section>
          )}

          <section>
            <h2 className="mb-12 type-header-18 text-primary">参数</h2>
            <PropsTable schema={(detail.contract?.jsonSchema ?? {}) as PropsTableSchema} />
          </section>

          {detail.contract?.callbacks && detail.contract.callbacks.length > 0 && (
            <section>
              <h2 className="mb-12 type-header-18 text-primary">回调</h2>
              <EventLikeTable items={detail.contract.callbacks} />
            </section>
          )}

          {detail.contract?.events && detail.contract.events.length > 0 && (
            <section>
              <h2 className="mb-12 type-header-18 text-primary">事件</h2>
              <EventLikeTable items={detail.contract.events} />
            </section>
          )}

          <section>
            <h2 className="mb-12 type-header-18 text-primary">使用规则</h2>
            {rulesHtml ? (
              <div className="markdown-body" dangerouslySetInnerHTML={{ __html: rulesHtml }} />
            ) : (
              <p className="type-standard-14 text-secondary">该组件暂无使用规则文档。</p>
            )}
          </section>

          <section>
            <h2 className="mb-12 type-header-18 text-primary">用到的设计变量</h2>
            {!manifestAvailable ? (
              <p className="type-standard-14 text-secondary">
                尚未生成设计变量使用清单，请先运行 <code>pnpm manifest</code>。
              </p>
            ) : usedTokens && usedTokens.length > 0 ? (
              <ul className="flex flex-wrap gap-8">
                {usedTokens.map((t) => (
                  <li key={t.path} className="rounded-4 border border-default px-9 py-4 type-standard-12 text-secondary">
                    {t.label}（{t.path}）
                  </li>
                ))}
              </ul>
            ) : (
              <p className="type-standard-14 text-secondary">未检测到用到的设计变量。</p>
            )}
          </section>
        </>
      )}
    </div>
  )
}
