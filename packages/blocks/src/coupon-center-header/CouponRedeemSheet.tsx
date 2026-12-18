import { useEffect, useRef, useState } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Button, Input, Keyboard, Sheet, showToast } from '@ddmc-ds/ui'

interface CouponRedeemSheetProps {
  visible: boolean
  status?: 'error' | 'success'
  message?: string
  responseVersion?: number
  onClose: () => void
  onSubmit?: (payload: { code: string }) => void
}

/** 页头专用组合；请求交给页面，后端响应文案可覆盖错误兜底。 */
export function CouponRedeemSheet({ visible, status, message, responseVersion = 0, onClose, onSubmit }: CouponRedeemSheetProps) {
  const [mounted, setMounted] = useState(false)
  const [code, setCode] = useState('')
  useEffect(() => setMounted(true), [])
  const lastResponse = useRef(responseVersion)
  useEffect(() => { if (visible) setCode('') }, [visible])
  useEffect(() => {
    if (!visible) { lastResponse.current = responseVersion; return }
    if (lastResponse.current === responseVersion) return
    lastResponse.current = responseVersion
    if (status === 'success') {
      onClose()
      showToast('兑换成功')
    } else if (status === 'error') showToast(message?.trim() || '兑换码错误')
  }, [visible, status, message, responseVersion, onClose])
  // SSR只输出页头；Portal在客户端挂载后启用，关闭态仍保留退出动效。
  if (!mounted) return null
  const submit = () => {
    const value = code.trim()
    if (!value) { showToast('请输入兑换码'); return }
    onSubmit?.({ code: value })
    // 未接响应的独立库示例，明确展示用户指定的错误兜底。
    if (!status) showToast('兑换码错误')
  }
  return <Sheet visible={visible} title="优惠券兑换" subtitle="单次只能使用一个兑换码" initialFocus="input" onClose={onClose} footer={<div className="bg-card">
    <div className="px-15 py-6" style={{ borderTop: vars.size['0-5'] + ' solid ' + vars.color.bg.page }}>
      <Button fullWidth size="xlarge" onPress={submit}>立即兑换</Button>
    </div>
    <Keyboard />
  </div>}>
    <form className="px-18 pb-9" onSubmit={event => { event.preventDefault(); submit() }}>
      <div className="flex items-center rounded-9 bg-page p-12" style={{ minHeight: vars.couponCenterHeader.redeemInputHeight, caretColor: vars.color.brand.default }}>
        <Input embedded value={code} onChange={({ value }) => setCode(value)} placeholder="请输入兑换码" aria-label="兑换码" />
      </div>
    </form>
  </Sheet>
}
