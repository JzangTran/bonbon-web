import { describe, expect, it } from 'vitest'
import { parseCccdQr } from './cccd-qr'

describe('parseCccdQr', () => {
  it('reads the number, the old CMND number and the name', () => {
    expect(parseCccdQr('001099012345|123456789|Nguyễn Văn An|01011999|Nam|12 Lê Lợi, Hà Nội|15062021')).toEqual({
      number: '001099012345',
      oldNumber: '123456789',
      fullName: 'Nguyễn Văn An',
    })
  })

  it('leaves out an empty old number', () => {
    expect(parseCccdQr('001099012345||Nguyễn Văn An|01011999|Nam|Hà Nội|15062021')?.oldNumber).toBeUndefined()
  })

  it('refuses codes that are not a CCCD', () => {
    expect(parseCccdQr('https://example.com')).toBeNull()
    expect(parseCccdQr('12345|x|Tên')).toBeNull()
    expect(parseCccdQr('001099012345||  |')).toBeNull()
  })
})
