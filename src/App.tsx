import { useEffect, useRef, useState } from 'react'
import { Linking } from 'nitro-links'
import { Application } from 'nitro-ui-core'
import { ScannerView, type CameraPermission, type ScannedCode, type ScannerErrorCode } from 'app-scanner'
import { Image, Text, View, useSafeAreaInsets } from 'nitro-ui-renderer'
import galleryIcon from './assets/icons/gallery.svg'
import torchIcon from './assets/icons/torch.svg'
import { Pressable, TextButton } from './Button'
import { FrameFilter } from './codes'
import { ResultSheet } from './ResultSheet'
import { scanner, t } from './scanner'
import { color } from './theme'

const NOTE_MS = 3500

export function App() {
  const safeArea = useSafeAreaInsets()
  const filter = useRef(new FrameFilter())
  const [permission, setPermission] = useState<CameraPermission>(() => scanner.getPermission())
  const [problem, setProblem] = useState<ScannerErrorCode | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [hasTorch, setHasTorch] = useState(false)
  const [torch, setTorch] = useState(false)
  const [codes, setCodes] = useState<ScannedCode[] | null>(null)
  const [readingImage, setReadingImage] = useState(false)
  const [note, setNote] = useState<string | null>(null)

  useEffect(() => {
    if (scanner.getPermission() === 'undetermined') {
      void askForCamera()
    }
    // The permission may have changed in Settings.
    const subscription = Application.addOnStateChangedListener((state) => {
      if (state === 'active') {
        setPermission(scanner.getPermission())
      } else if (state === 'background') {
        // The system turns the light off with the camera.
        setTorch(false)
      }
    })
    return () => subscription.remove()
  }, [])

  useEffect(() => {
    if (note === null) {
      return
    }
    scanner.announce(note)
    const timer = setTimeout(() => setNote(null), NOTE_MS)
    return () => clearTimeout(timer)
  }, [note])

  useEffect(() => {
    scanner.onBack = codes === null ? undefined : close
  }, [codes])

  async function askForCamera() {
    setPermission(await scanner.requestPermission())
  }

  function show(found: ScannedCode[]) {
    setNote(null)
    setCodes(found)
    scanner.confirm()
  }

  function close() {
    if (codes !== null) {
      filter.current.dismiss(codes, Date.now())
    }
    setCodes(null)
  }

  function onFrame(found: ScannedCode[]) {
    // A frame can already be on its way when the sheet opens.
    if (codes !== null || readingImage) {
      return
    }
    const accepted = filter.current.accept(found, Date.now())
    if (accepted.length > 0) {
      show(accepted)
    }
  }

  async function readImage() {
    if (readingImage) {
      return
    }
    setReadingImage(true)
    try {
      const result = await scanner.scanImage()
      if (result.codes.length > 0) {
        show(result.codes)
      } else if (!result.cancelled) {
        setNote(t.nothingFound)
      }
    } catch {
      setNote(t.imageFailed)
    } finally {
      setReadingImage(false)
    }
  }

  function retry() {
    setProblem(null)
    setAttempt((previous) => previous + 1)
  }

  const live = permission === 'granted' && problem === null
  let message = t.hint
  if (note !== null) {
    message = note
  } else if (readingImage) {
    message = t.reading
  }

  return (
    <View layout={{ flex: 1 }} style={{ background: color.black }}>
      {live ? (
        <ScannerView
          key={String(attempt)}
          layout={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
          scanning={codes === null && !readingImage}
          torch={torch}
          onReady={setHasTorch}
          onCodes={onFrame}
          onError={(error) => {
            setHasTorch(false)
            setTorch(false)
            if (error.code === 'permission') {
              setPermission(scanner.getPermission())
              return
            }
            setProblem(error.code)
          }}
        />
      ) : null}

      <View
        style={{ opacity: codes === null ? 1 : 0 }}
        isUserInteractionEnabled={codes === null}
        layout={{
          flex: 1,
          paddingTop: safeArea.top + 24,
          paddingBottom: safeArea.bottom + 24,
          paddingHorizontal: 24,
          alignItems: 'center',
        }}
      >
        <View layout={{ flex: 1, width: '100%', alignItems: 'center', justifyContent: 'center', gap: 24 }}>
          {live ? (
            <View
              layout={{ width: 280, height: 280, borderWidth: 2 }}
              style={{ borderColor: color.white, cornerRadius: 28 }}
            />
          ) : (
            <Trouble permission={permission} problem={problem} onAllow={askForCamera} onRetry={retry} />
          )}
          {live || note !== null || readingImage ? (
            <View
              // A set width: a pill sized by its text cuts the last word on Android.
              layout={{ width: '100%', maxWidth: 320, paddingHorizontal: 12, paddingVertical: 10 }}
              style={{ background: color.veil, cornerRadius: 20 }}
            >
              <Text fontSize={15} color={color.white} textAlign="center">
                {message}
              </Text>
            </View>
          ) : null}
        </View>

        <View layout={{ flexDirection: 'row', gap: 48, justifyContent: 'center', height: 104 }}>
          <RoundButton icon={galleryIcon} label={t.gallery} onPress={readImage} />
          {live && hasTorch ? (
            <RoundButton
              icon={torchIcon}
              label={t.torch}
              selected={torch}
              onPress={() => setTorch((previous) => !previous)}
            />
          ) : null}
        </View>
      </View>

      {codes === null ? null : <ResultSheet codes={codes} onClose={close} />}
    </View>
  )
}

interface RoundButtonProps {
  icon: typeof galleryIcon
  label: string
  selected?: boolean
  onPress: () => void
}

function RoundButton({ icon, label, selected = false, onPress }: RoundButtonProps) {
  return (
    <Pressable label={label} selected={selected} onPress={onPress} layout={{ width: 96, alignItems: 'center', gap: 8 }}>
      <View
        layout={{ width: 72, height: 72, alignItems: 'center', justifyContent: 'center', borderWidth: 1 }}
        style={{ background: selected ? color.white : color.veil, borderColor: color.white, cornerRadius: 36 }}
      >
        <Image image={icon} layout={{ width: 28, height: 28 }} style={{ tintColor: selected ? color.black : color.white }} />
      </View>
      <Text fontSize={14} color={color.white} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  )
}

interface TroubleProps {
  permission: CameraPermission
  problem: ScannerErrorCode | null
  onAllow: () => void
  onRetry: () => void
}

/** What stands in for the camera while there is none to show. */
function Trouble({ permission, problem, onAllow, onRetry }: TroubleProps) {
  // The system is asking right now; its dialog says it all.
  if (permission === 'undetermined') {
    return null
  }
  let title = t.failedTitle
  let body = t.failedBody
  let action: { label: string; run: () => void } | null = { label: t.retry, run: onRetry }
  if (permission === 'denied') {
    title = t.deniedTitle
    body = t.deniedBody
    action = { label: t.allow, run: onAllow }
  } else if (permission === 'blocked') {
    title = t.deniedTitle
    body = t.deniedBody
    action = { label: t.settings, run: () => void Linking.openSettings() }
  } else if (problem === 'unavailable') {
    title = t.unavailableTitle
    body = t.unavailableBody
    action = null
  }
  return (
    <View layout={{ width: '100%', maxWidth: 320, gap: 12 }}>
      <Text fontSize={26} fontWeight="bold" color={color.white} textAlign="center">
        {title}
      </Text>
      <Text fontSize={17} color={color.onDarkSoft} textAlign="center">
        {body}
      </Text>
      {action === null ? null : (
        <View layout={{ marginTop: 12 }}>
          <TextButton label={action.label} kind="inverse" onPress={action.run} />
        </View>
      )}
    </View>
  )
}
