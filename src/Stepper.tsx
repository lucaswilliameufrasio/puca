import { Text, View } from 'nitro-ui-renderer'
import { Pressable } from './Button'
import { color } from './theme'

interface StepperProps {
  label: string
  value: string
  less: { label: string; enabled: boolean; run: () => void }
  more: { label: string; enabled: boolean; run: () => void }
}

/** A value over the live picture, with a button on each side to change it. */
export function Stepper({ label, value, less, more }: StepperProps) {
  return (
    <View
      layout={{ flexDirection: 'row', width: 150, height: 52, alignItems: 'center' }}
      style={{ background: color.veil, cornerRadius: 26 }}
    >
      <StepButton sign="−" {...less} />
      <View layout={{ flex: 1, alignItems: 'center' }}>
        <Text fontSize={12} color={color.onDarkSoft} numberOfLines={1}>
          {label}
        </Text>
        <Text fontSize={15} fontWeight="semibold" color={color.white} numberOfLines={1}>
          {value}
        </Text>
      </View>
      <StepButton sign="+" {...more} />
    </View>
  )
}

function StepButton({ sign, label, enabled, run }: StepperProps['less'] & { sign: string }) {
  return (
    <Pressable
      label={label}
      onPress={() => {
        if (enabled) {
          run()
        }
      }}
      layout={{ width: 48, height: 52, alignItems: 'center', justifyContent: 'center' }}
    >
      <Text fontSize={24} color={enabled ? color.white : color.onDarkFaint}>
        {sign}
      </Text>
    </Pressable>
  )
}
