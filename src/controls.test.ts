import { expect, test } from 'bun:test'
import { brightnessLabel, stepBrightness, stepZoom, zoomLabel } from './controls'

test('zoom goes through the steps and stops at the camera limits', () => {
  expect(stepZoom(1, 1, 5)).toBe(1.5)
  expect(stepZoom(4, 1, 5)).toBe(5)
  expect(stepZoom(5, 1, 5)).toBe(5)
  expect(stepZoom(1, -1, 5)).toBe(1)
  // Left between steps by a pinch.
  expect(stepZoom(2.4, 1, 5)).toBe(3)
  expect(stepZoom(2.4, -1, 5)).toBe(2)
})

test('brightness stops at both ends', () => {
  expect(stepBrightness(0, -1)).toBe(-0.25)
  expect(stepBrightness(1, 1)).toBe(1)
  expect(stepBrightness(-1, -1)).toBe(-1)
})

test('labels', () => {
  expect(zoomLabel(1.52, ',')).toBe('1,5×')
  expect(brightnessLabel(0.5)).toBe('+2')
  expect(brightnessLabel(-0.25)).toBe('−1')
  expect(brightnessLabel(0)).toBe('Auto')
})
