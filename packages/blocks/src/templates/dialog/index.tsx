import type { MouseEvent, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { vars } from '@ddmc-ds/tokens'
import { Icon, NightDim, OptionalPressable, useDeviceContainer, useDeviceScrollLock, useEscape } from '@ddmc-ds/ui'
import { defineTemplate, type TemplateMarkers } from '../../define.js'
import './dialog.css'
import { dialogDef } from './dialog.contract.js'

const stop = (e: MouseEvent) => e.stopPropagation()

function DialogOverlay({
  markers,
  appearance,
  showCloseBelow,
  maskClosable,
  content,
  onClose,
}: {
  appearance: 'default' | 'coupon'
  markers: TemplateMarkers
  showCloseBelow: boolean
  maskClosable: boolean
  content: ReactNode
  onClose: () => void
}) {
  const container = useDeviceContainer()
  useEscape(true, onClose)
  useDeviceScrollLock(true)

  return (
    <>
      {createPortal(
        <div
          {...markers}
          role="dialog"
          aria-modal="true"
          className="absolute inset-0 z-dialog flex flex-col items-center justify-center bg-overlay-mask px-24 gap-18"
          style={appearance === 'coupon' ? { background: vars.homeCouponModal.mask } : undefined}
          onClick={maskClosable ? onClose : undefined}
        >
          <div className="w-full flex flex-col items-center" style={appearance === 'coupon' ? { maxWidth: vars.homeCouponModal.width, position: 'absolute', top: '50%', transform: 'translateY(-50%)' } : undefined} onClick={stop}>
            {content}
          </div>
          {showCloseBelow && (
            <div onClick={stop} style={appearance === 'coupon' ? { position: 'absolute', top: 'calc(50% + ' + vars.homeCouponModal.closeOffset + ')' } : undefined}>
              <OptionalPressable
                aria-label="关闭"
                onPress={onClose}
                className="w-44 h-44 rounded-full flex shrink-0 items-center justify-center text-center cursor-pointer"
                style={appearance === 'coupon' ? undefined : { boxShadow: `inset 0 0 0 ${vars.size['1']} ${vars.color.text.inverse}` }}
              >
                {appearance === 'coupon' ? <Icon name="Coupon Close" size={24} className="coupon-dialog-close icon-inverse" /> : <Icon name="Sheet Close" size={24} className="icon-inverse" />}
              </OptionalPressable>
            </div>
          )}
        </div>,
        container,
      )}
      <NightDim />
    </>
  )
}

export const dialogTemplate = defineTemplate({
  ...dialogDef,
  render: (props, slots, ctx) => (
    <DialogOverlay
      markers={ctx.markers}
      appearance={props.appearance ?? 'default'}
      showCloseBelow={props.showCloseBelow}
      maskClosable={props.maskClosable}
      content={slots.content}
      onClose={() => ctx.closeOverlay?.()}
    />
  ),
})
