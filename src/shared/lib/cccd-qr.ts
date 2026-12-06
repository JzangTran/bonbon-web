/**
 * Reads the QR code printed on the front of a chip-based citizen identity card (CCCD gắn chip), entirely in the browser:
 * the photo never leaves the page for this. The code holds `số CCCD|số CMND cũ|họ tên|ngày sinh|giới tính|địa chỉ|ngày cấp`.
 * Older CMND cards and the first barcode CCCD have no QR code, so `null` is a normal answer and the form stays manual.
 */
export type CccdQr = { number: string; oldNumber?: string; fullName: string }

let ready: Promise<typeof import('zxing-wasm/reader')> | null = null

/** The decoder (about 1 MB of WebAssembly) loads on first use and is served from this site, not from a CDN. */
function reader() {
  ready ??= Promise.all([import('zxing-wasm/reader'), import('zxing-wasm/reader/zxing_reader.wasm?url')]).then(([zxing, wasm]) => {
    zxing.prepareZXingModule({
      overrides: { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasm.default : prefix + path) },
    })
    return zxing
  })
  return ready
}

export function parseCccdQr(text: string): CccdQr | null {
  const fields = text.split('|')
  const [number, oldNumber, fullName] = fields
  if (fields.length < 3 || !/^\d{12}$/.test(number ?? '') || !fullName?.trim()) return null
  return { number, oldNumber: /^\d{9}$/.test(oldNumber ?? '') ? oldNumber : undefined, fullName: fullName.trim() }
}

export async function readCccdQr(image: Blob): Promise<CccdQr | null> {
  try {
    const { readBarcodes } = await reader()
    const found = await readBarcodes(image, { formats: ['QRCode'], tryHarder: true, maxNumberOfSymbols: 2 })
    for (const code of found) {
      const parsed = parseCccdQr(code.text)
      if (parsed) return parsed
    }
  } catch {
    // an unreadable image or a decoder that failed to load: the seller types the details instead
  }
  return null
}
