import { useEffect, useRef, useState } from 'react'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { vars } from '@ddmc-ds/tokens'
/** 无媒体源时音量图标为静态展示；有源才允许操作真实video.muted。 */
export function DomeMedia({
  videoSrc,
  onPress,
  campaignLabel = '冰淇淋囤货活动',
  maskProgress = 0,
}: {
  videoSrc?: string
  onPress?: () => void
  campaignLabel?: string
  maskProgress?: number
}) {
  const video = useRef<HTMLVideoElement>(null)
  const [muted, setMuted] = useState(true)
  const [failed, setFailed] = useState(false)
  const active = Boolean(videoSrc) && !failed
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => {
      if (!video.current) return
      if (preference.matches) video.current.pause()
      else void video.current.play().catch(() => {})
    }
    sync()
    preference.addEventListener('change', sync)
    return () => preference.removeEventListener('change', sync)
  }, [videoSrc, active])

  const toggleMuted = () => {
    const next = !muted
    if (video.current) video.current.muted = next
    setMuted(next)
  }
  return (
    <div data-part="dome-media" className="relative w-full" style={{ height: vars.searchHeader.domeContentHeight }}>
      {active && (
        <video
          ref={video}
          src={videoSrc}
          muted={muted}
          autoPlay={false}
          loop
          playsInline
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      {active && maskProgress > 0 && <div data-part="dome-video-mask" className="pointer-events-none absolute inset-0 bg-card" style={{ opacity: maskProgress }} />}
      <OptionalPressable
        onPress={onPress}
        aria-label={`查看${campaignLabel}`}
        style={{ right: vars.size['44'] }}
        className="absolute top-0 bottom-0 left-0 block text-center"
      />
      <OptionalPressable
        onPress={active ? toggleMuted : undefined}
        style={{ bottom: vars.space['3'] }}
        aria-label={muted ? '开启穹顶声音' : '关闭穹顶声音'}
        aria-pressed={active ? !muted : undefined}
        className="hit-area-min absolute right-9 inline-flex h-24 w-24 items-center justify-center text-center text-inverse"
      >
        <Icon name={active && muted ? 'Volume off 3' : 'Volume up'} size={24} />
      </OptionalPressable>
    </div>
  )
}
