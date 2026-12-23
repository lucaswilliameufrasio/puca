import { useEffect, useRef } from 'react'
import { AnimationCurve, View, type ViewRef } from 'nitro-ui-renderer'
import { color } from './theme'

/** Shrinks to nothing in `duration` ms, once, from when it appears. */
export function CooldownBar({ duration }: { duration: number }) {
  const bar = useRef<ViewRef>(null)

  useEffect(() => {
    const view = bar.current
    if (view === null) {
      return
    }
    const shrink = view.animate(duration / 1000, AnimationCurve.Linear, () => view.setScale(0, 1, 1))
    shrink.startAnimation()
    return () => shrink.stopAnimation(true)
  }, [duration])

  return <View ref={bar} layout={{ width: '100%', height: 4 }} style={{ background: color.white, cornerRadius: 2 }} />
}
