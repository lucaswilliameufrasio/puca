import { describe, expect, test } from 'bun:test'
import { FrameFilter, formatLabel, webLink } from './codes'

const qr = { format: 'QRCode', text: 'oi', linear: false }
const itf = { format: 'ITF', text: '1234', linear: true }

describe('FrameFilter', () => {
  test('accepts a 2D code on the first read', () => {
    expect(new FrameFilter().accept([qr], 0)).toEqual([qr])
  })

  test('accepts a linear code only when the next read repeats it', () => {
    const filter = new FrameFilter()
    expect(filter.accept([itf], 0)).toEqual([])
    expect(filter.accept([{ ...itf, text: '1235' }], 30)).toEqual([])
    expect(filter.accept([itf], 60)).toEqual([])
    expect(filter.accept([itf], 90)).toEqual([itf])
  })

  test('keeps a closed code quiet until it leaves the view', () => {
    const filter = new FrameFilter()
    filter.accept([qr], 0)
    filter.dismiss([qr], 1000)
    expect(filter.accept([qr], 2000)).toEqual([])
    expect(filter.accept([qr], 3000)).toEqual([])
    expect(filter.accept([qr], 4600)).toEqual([qr])
  })

  test('reads another code right after closing one', () => {
    const filter = new FrameFilter()
    filter.dismiss([qr], 0)
    expect(filter.accept([{ ...qr, text: 'outro' }], 10)).toHaveLength(1)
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
