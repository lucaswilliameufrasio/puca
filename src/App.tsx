import { useEffect, useRef, useState } from 'react'
import { Linking } from 'nitro-links'
import { Application } from 'nitro-ui-core'
import {
  ScannerView,
  type CameraAbilities,
  type CameraPermission,
  type FocusHold,
  type ScannedCode,
  type ScannerErrorCode,
  type ScannerViewRef,
} from 'app-scanner'
import { Image, Text, View, useSafeAreaInsets, type ViewRef } from 'nitro-ui-renderer'
import galleryIcon from './assets/icons/gallery.svg'
import scanIcon from './assets/icons/scan.svg'
import torchIcon from './assets/icons/torch.svg'
import { Pressable, TextButton } from './Button'
import { FrameFilter } from './codes'
import { brightnessLabel, stepBrightness, stepZoom, zoomLabel } from './controls'
import { CooldownBar } from './CooldownBar'
import { ResultSheet } from './ResultSheet'
import { scanner, t } from './scanner'
import { Stepper } from './Stepper'
import { color } from './theme'

const NOTE_MS = 3500
/** From closing a result to reading by itself again: time to move to another code. */
const COOLDOWN_MS = 2000
/** How long "read now" looks before saying it found nothing. */
const SEARCH_MS = 3000

export function App() {
  const safeArea = useSafeAreaInsets()
  const filter = useRef(new FrameFilter())
  const [permission, setPermission] = useState<CameraPermission>(() => scanner.getPermission())
  const [problem, setProblem] = useState<ScannerErrorCode | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [abilities, setAbilities] = useState<CameraAbilities | null>(null)
  const camera = useRef<ScannerViewRef>(null)
  const [frame, setFrame] = useState<ViewRef | null>(null)
  const [zoom, setZoom] = useState(1)
  /** Chosen with the buttons. A drag changes only what is shown, and ends with the held area. */
  const [brightness, setBrightness] = useState(0)
  const [shownBrightness, setShownBrightness] = useState(0)
  const [phase, setPhase] = useState<'watching' | 'cooldown' | 'searching'>('watching')
  const [hold, setHold] = useState<FocusHold>('none')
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
    if (hold !== 'none') {
      scanner.announce(hold === 'locked' ? t.locked : t.held)
    }
  }, [hold])

  useEffect(() => {
    if (phase === 'watching') {
      return
    }
    const timer = setTimeout(
      () => {
        setPhase('watching')
        if (phase === 'searching') {
          setNote(t.notRead)
        }
      },
      phase === 'cooldown' ? COOLDOWN_MS : SEARCH_MS,
    )
    return () => clearTimeout(timer)
  }, [phase])

  useEffect(() => {
    scanner.onBack = codes === null ? undefined : close
  }, [codes])

  async function askForCamera() {
    setPermission(await scanner.requestPermission())
  }

  function show(found: ScannedCode[]) {
    setNote(null)
    setPhase('watching')
    setCodes(found)
    scanner.confirm()
  }

  function close() {
    filter.current.reset()
    setCodes(null)
    setPhase('cooldown')
  }

  function readNow() {
    setNote(null)
    setPhase('searching')
    scanner.announce(t.searching)
    camera.current?.focus()
  }

  function onFrame(found: ScannedCode[]) {
    // A frame can already be on its way when the sheet opens.
    if (!scanning) {
      return
    }
    const accepted = filter.current.accept(found)
    if (accepted.length > 0) {
      show(accepted)
    }
  }

  async function readImage() {
    if (readingImage) {
      return
    }
    setPhase('watching')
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

  function changeBrightness(direction: 1 | -1) {
    const next = stepBrightness(shownBrightness, direction)
    setBrightness(next)
    setShownBrightness(next)
    // After a drag, `next` can equal the prop as it was, and React would skip it.
    if (camera.current !== null) {
      camera.current.brightness = next
    }
  }

  function retry() {
    setProblem(null)
    setAttempt((previous) => previous + 1)
  }

  const scanning = codes === null && !readingImage && phase !== 'cooldown'
  const live = permission === 'granted' && problem === null
  let message = t.hint
  if (note !== null) {
    message = note
  } else if (readingImage) {
    message = t.reading
  } else if (phase === 'cooldown') {
    message = t.cooldown
  } else if (phase === 'searching') {
    message = t.searching
  } else if (hold === 'locked') {
    message = t.locked
  } else if (hold === 'held') {
    message = t.held
  }

  return (
    <View layout={{ flex: 1 }} style={{ background: color.black }}>
      {live ? (
        <ScannerView
          key={String(attempt)}
          ref={camera}
          layout={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
          scanning={scanning}
          torch={torch}
          zoom={zoom}
          brightness={brightness}
          aim={frame}
          onReady={setAbilities}
          onZoom={setZoom}
          onBrightness={setShownBrightness}
          onHold={setHold}
          onCodes={onFrame}
          onError={(error) => {
            setAbilities(null)
            setHold('none')
            setShownBrightness(brightness)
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
        // Touches go through to the camera, for a pinch, a tap or a drag.
        isUserInteractionEnabled={codes === null && !live}
        layout={{
          flex: 1,
          paddingTop: safeArea.top + 12,
          paddingHorizontal: 12,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
        }}
      >
        {live ? (
          // The dark line keeps the white one visible over a white page.
          <View
            layout={{ width: '100%', maxWidth: 480, flex: 1, borderWidth: 2 }}
            style={{ borderColor: color.veil, cornerRadius: 30 }}
          >
            <View
              ref={setFrame}
              // Tall, so a boleto fits with the phone turned.
              layout={{ flex: 1, borderWidth: 2 }}
              style={{ borderColor: color.white, cornerRadius: 28 }}
            />
          </View>
        ) : (
          <Trouble permission={permission} problem={problem} onAllow={askForCamera} onRetry={retry} />
        )}
        {/* A set height, so the frame stays still while the message changes. */}
        <View layout={{ width: '100%', maxWidth: 320, height: 64 }}>
          {live || note !== null || readingImage ? (
            <View
              // A set width: a pill sized by its text cuts the last word on Android.
              layout={{ width: '100%', paddingHorizontal: 20, paddingVertical: 10, gap: 8 }}
              style={{ background: color.veil, cornerRadius: 20 }}
            >
              <Text fontSize={15} color={color.white} textAlign="center">
                {message}
              </Text>
              {live && message === t.cooldown ? <CooldownBar duration={COOLDOWN_MS} /> : null}
            </View>
          ) : null}
        </View>
      </View>

      <View
        style={{ opacity: codes === null ? 1 : 0, background: color.veil }}
        isUserInteractionEnabled={codes === null}
        layout={{ paddingTop: 16, paddingBottom: safeArea.bottom + 24, alignItems: 'center', gap: 20 }}
      >
        {live && abilities !== null ? (
          <View layout={{ flexDirection: 'row', gap: 12 }}>
            {abilities.maxZoom > 1 ? (
              <Stepper
                label={t.zoom}
                value={zoomLabel(zoom, t.decimal)}
                less={{ label: t.zoomOut, enabled: zoom > 1, run: () => setZoom(stepZoom(zoom, -1, abilities.maxZoom)) }}
                more={{
                  label: t.zoomIn,
                  enabled: zoom < abilities.maxZoom,
                  run: () => setZoom(stepZoom(zoom, 1, abilities.maxZoom)),
                }}
              />
            ) : null}
            {abilities.canSetBrightness ? (
              <Stepper
                label={t.brightness}
                value={brightnessLabel(shownBrightness)}
                less={{ label: t.darker, enabled: shownBrightness > -1, run: () => changeBrightness(-1) }}
                more={{ label: t.brighter, enabled: shownBrightness < 1, run: () => changeBrightness(1) }}
              />
            ) : null}
          </View>
        ) : null}

        <View layout={{ flexDirection: 'row', gap: 12, justifyContent: 'center', height: 104 }}>
          <RoundButton icon={galleryIcon} label={t.gallery} onPress={readImage} />
          {live ? <RoundButton icon={scanIcon} label={t.readNow} onPress={readNow} /> : null}
          {live && abilities?.hasTorch === true ? (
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
