import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import {
  AnimationCurve,
  GestureRecognizerState,
  LongPressGestureRecognizer,
  TapGestureRecognizer,
  Text,
  View,
  type ViewProps,
  type ViewRef,
} from 'nitro-ui-renderer'
import { scanner } from './scanner'
import { color } from './theme'

interface PressableProps extends Omit<ViewProps, 'gestureRecognizers' | 'children'> {
  label: string
  selected?: boolean
  onPress: () => void
  children?: ReactNode
}

/** Dims while pressed and acts on a tap. */
export function Pressable({ label, selected = false, onPress, children, ...props }: PressableProps) {
  const native = useRef<ViewRef>(null)
  const action = useRef(onPress)
  action.current = onPress

  useEffect(() => {
    if (native.current !== null) {
      scanner.describeButton(native.current, label, selected)
    }
  }, [label, selected])

  const gestures = useMemo(() => {
    const tap = new TapGestureRecognizer()
    tap.onTap = () => action.current()
    const press = new LongPressGestureRecognizer()
    press.minimumPressDuration = 0
    press.shouldRecognizeSimultaneouslyWith = () => true
    press.onLongPress = (event, view) => {
      if (event.state === GestureRecognizerState.Began) {
        view.opacity = 0.55
        return
      }
      if (event.state === GestureRecognizerState.Changed) {
        return
      }
      const release = view.animate(0.16, AnimationCurve.EaseOut, () => {
        view.opacity = 1
      })
      release.startAnimation()
    }
    return [press, tap]
  }, [])

  return (
    <View ref={native} {...props} gestureRecognizers={gestures}>
      {children}
    </View>
  )
}

interface TextButtonProps {
  label: string
  kind: 'solid' | 'soft' | 'inverse'
  onPress: () => void
}

const KINDS = {
  solid: { background: color.black, text: color.white },
  soft: { background: color.fill, text: color.black },
  inverse: { background: color.white, text: color.black },
}

export function TextButton({ label, kind, onPress }: TextButtonProps) {
  return (
    <Pressable
      label={label}
      onPress={onPress}
      layout={{ minHeight: 54, paddingHorizontal: 20, paddingVertical: 14, flexGrow: 1, alignItems: 'center', justifyContent: 'center' }}
      style={{ background: KINDS[kind].background, cornerRadius: 27 }}
    >
      <Text fontSize={17} fontWeight="semibold" color={KINDS[kind].text} textAlign="center">
        {label}
      </Text>
    </Pressable>
  )
}
