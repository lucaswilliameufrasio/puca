import { useEffect, useRef, useState } from 'react'
import { Linking } from 'nitro-links'
import type { ScannedCode } from 'app-scanner'
import {
  AnimationCurve,
  ScrollView,
  ScrollViewContent,
  Text,
  View,
  type ViewRef,
  useSafeAreaInsets,
} from 'nitro-ui-renderer'
import { Pressable, TextButton } from './Button'
import { codeKey, formatLabel, webLink } from './codes'
import { scanner, t } from './scanner'
import { color } from './theme'

const HIDDEN = 560

export function ResultSheet({ codes, onClose }: { codes: ScannedCode[]; onClose: () => void }) {
  const safeArea = useSafeAreaInsets()
  const sheet = useRef<ViewRef>(null)
  const [chosen, setChosen] = useState<ScannedCode | null>(codes.length === 1 ? codes[0]! : null)

  useEffect(() => {
    const view = sheet.current
    if (view === null) {
      return
    }
    const rise = view.animate(0.24, AnimationCurve.EaseOut, () => view.setTranslation(0, 0, 0))
    rise.startAnimation()
  }, [])

  useEffect(() => {
    scanner.announce(chosen === null ? t.several(codes.length) : `${formatLabel(chosen.format)}. ${chosen.text}`)
  }, [chosen, codes])

  return (
    <View
      ref={sheet}
      layout={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        paddingTop: 24,
        paddingHorizontal: 20,
        paddingBottom: safeArea.bottom + 16,
        gap: 20,
      }}
      style={{ background: color.white, cornerRadius: 28, maskedCorners: ['topLeft', 'topRight'], translateY: HIDDEN }}
    >
      {chosen === null ? <CodeList codes={codes} onChoose={setChosen} /> : <CodeDetail code={chosen} />}
      <TextButton label={t.again} kind={chosen === null ? 'solid' : 'soft'} onPress={onClose} />
    </View>
  )
}

function CodeList({ codes, onChoose }: { codes: ScannedCode[]; onChoose: (code: ScannedCode) => void }) {
  return (
    <View layout={{ gap: 12 }}>
      <Text fontSize={15} color={color.onLightSoft}>
        {t.several(codes.length)}
      </Text>
      <ScrollView layout={{ flex: 0, height: Math.min(codes.length, 4) * 77 }}>
        <ScrollViewContent>
          {codes.map((code) => (
            <Pressable
              key={codeKey(code)}
              label={`${formatLabel(code.format)}. ${code.text}`}
              onPress={() => onChoose(code)}
              layout={{ height: 76, marginBottom: 1, justifyContent: 'center', gap: 2 }}
            >
              <Text fontSize={13} color={color.onLightSoft} numberOfLines={1}>
                {formatLabel(code.format)}
              </Text>
              <Text fontSize={17} fontWeight="semibold" color={color.black} numberOfLines={1}>
                {code.text}
              </Text>
            </Pressable>
          ))}
        </ScrollViewContent>
      </ScrollView>
    </View>
  )
}

/** Longer texts scroll inside the sheet, so the buttons never leave the screen. */
const LONG_TEXT = 220

function CodeDetail({ code }: { code: ScannedCode }) {
  const [note, setNote] = useState<string | null>(null)
  const link = webLink(code.text)
  const text = (
    <Text fontSize={code.text.length > 90 ? 17 : 22} fontWeight="semibold" color={color.black}>
      {code.text}
    </Text>
  )

  function copy() {
    scanner.copy(code.text)
    setNote(t.copied)
    scanner.announce(t.copied)
  }

  function open(address: string) {
    Linking.openURL(address).catch(() => setNote(t.openFailed))
  }

  return (
    <View layout={{ gap: 20 }}>
      <View layout={{ gap: 6 }}>
        <Text fontSize={15} color={color.onLightSoft} numberOfLines={1}>
          {note === null ? formatLabel(code.format) : `${formatLabel(code.format)} · ${note}`}
        </Text>
        {code.text.length > LONG_TEXT || code.text.split('\n').length > 7 ? (
          <ScrollView layout={{ flex: 0, height: 220 }}>
            <ScrollViewContent>{text}</ScrollViewContent>
          </ScrollView>
        ) : (
          text
        )}
      </View>
      <View layout={{ gap: 10 }}>
        {link === null ? null : <TextButton label={t.open} kind="solid" onPress={() => open(link)} />}
        <View layout={{ flexDirection: 'row', gap: 10 }}>
          <View layout={{ flex: 1 }}>
            <TextButton label={t.copy} kind={link === null ? 'solid' : 'soft'} onPress={copy} />
          </View>
          <View layout={{ flex: 1 }}>
            <TextButton label={t.share} kind="soft" onPress={() => scanner.share(code.text)} />
          </View>
        </View>
      </View>
    </View>
  )
}
