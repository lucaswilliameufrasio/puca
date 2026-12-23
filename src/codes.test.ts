import { describe, expect, test } from 'bun:test'
import { FrameFilter, formatLabel, webLink } from './codes'

const qr = { format: 'QRCode', text: 'oi', linear: false }
const itf = { format: 'ITF', text: '1234', linear: true }

describe('FrameFilter', () => {
  test('accepts a 2D code on the first read', () => {
    expect(new FrameFilter().accept([qr])).toEqual([qr])
  })

  test('accepts a linear code only when the next read repeats it', () => {
    const filter = new FrameFilter()
    expect(filter.accept([itf])).toEqual([])
    expect(filter.accept([{ ...itf, text: '1235' }])).toEqual([])
    expect(filter.accept([itf])).toEqual([])
    expect(filter.accept([itf])).toEqual([itf])
  })

  test('an old read does not confirm a new one after a reset', () => {
    const filter = new FrameFilter()
    filter.accept([itf])
    filter.reset()
    expect(filter.accept([itf])).toEqual([])
  })
})

describe('webLink', () => {
  test('offers only http and https', () => {
    expect(webLink(' https://exemplo.com/a?b=1 ')).toBe('https://exemplo.com/a?b=1')
    expect(webLink('HTTP://EXEMPLO.COM')).toBe('HTTP://EXEMPLO.COM')
    for (const text of ['javascript:alert(1)', 'tel:190', 'WIFI:S:casa;;', 'https://', 'veja https://a.com', 'intent://x']) {
      expect(webLink(text)).toBeNull()
    }
  })
})

test('formatLabel falls back to the reported name', () => {
  expect(formatLabel('EAN13')).toBe('EAN-13')
  expect(formatLabel('Novo')).toBe('Novo')
})
