import type { ProductRow } from '@/lib/products/types'

export type ProductImportRow = {
  name: string
  price?: number | null
  currency?: string | null
  stock_count?: number | null
  category?: string | null
  sku?: string | null
  is_active?: boolean
}

const columns = ['name', 'price', 'currency', 'stock_count', 'category', 'sku', 'is_active'] as const
const escapeXml = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;')
const decodeXml = (value: string) => value.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&')

function csvCell(value: unknown) {
  const text = value == null ? '' : String(value)
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

export function productsToCsv(products: ProductRow[]) {
  const lines = [columns.join(','), ...products.map((product) => columns.map((key) => csvCell(product[key])).join(','))]
  return `\uFEFF${lines.join('\r\n')}`
}

function parseCsv(text: string): ProductImportRow[] {
  const rows: string[][] = []
  let row: string[] = [], cell = '', quoted = false
  const input = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < input.length; i++) {
    const char = input[i]
    if (quoted && char === '"' && input[i + 1] === '"') { cell += '"'; i++; continue }
    if (char === '"') { quoted = !quoted; continue }
    if (!quoted && char === ',') { row.push(cell); cell = ''; continue }
    if (!quoted && (char === '\n' || char === '\r')) {
      if (char === '\r' && input[i + 1] === '\n') i++
      row.push(cell); if (row.some((item) => item.trim())) rows.push(row); row = []; cell = ''; continue
    }
    cell += char
  }
  row.push(cell); if (row.some((item) => item.trim())) rows.push(row)
  return tableToProducts(rows)
}

function tableToProducts(rows: string[][]): ProductImportRow[] {
  if (rows.length < 2) throw new Error('The file must contain a header row and at least one product.')
  const normalize = (value: string) => value.trim().toLowerCase().replace(/[\s-]+/g, '_')
  const aliases: Record<string, string> = { product: 'name', product_name: 'name', title: 'name', sku_code: 'sku', stock: 'stock_count', quantity: 'stock_count', active: 'is_active' }
  const headers = rows[0].map((header) => aliases[normalize(header)] ?? normalize(header))
  if (!headers.includes('name')) throw new Error('A required “name” column is missing.')
  return rows.slice(1).filter((values) => values.some((value) => value.trim())).map((values, index) => {
    const record: Record<string, string> = {}
    headers.forEach((header, column) => { record[header] = values[column] ?? '' })
    const parseNumber = (key: string) => {
      const value = record[key]?.trim()
      if (!value) return null
      const number = Number(value)
      if (!Number.isFinite(number)) throw new Error(`Row ${index + 2}: “${key}” must be a number.`)
      return number
    }
    const name = record.name?.trim() ?? ''
    if (!name) throw new Error(`Row ${index + 2}: product name is required.`)
    const activeText = record.is_active?.trim().toLowerCase()
    return {
      name,
      ...(headers.includes('price') ? { price: parseNumber('price') } : {}),
      ...(headers.includes('currency') ? { currency: record.currency?.trim() || null } : {}),
      ...(headers.includes('stock_count') ? { stock_count: parseNumber('stock_count') } : {}),
      ...(headers.includes('category') ? { category: record.category?.trim() || null } : {}),
      ...(headers.includes('sku') ? { sku: record.sku?.trim() || null } : {}),
      ...(headers.includes('is_active') && activeText ? { is_active: !['false', '0', 'no', 'inactive'].includes(activeText) } : {}),
    }
  })
}

function crc32(bytes: Uint8Array) {
  let crc = -1
  for (const byte of bytes) { crc ^= byte; for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (-(crc & 1) & 0xedb88320) }
  return (crc ^ -1) >>> 0
}
function u16(value: number) { return [value & 255, (value >>> 8) & 255] }
function u32(value: number) { return [...u16(value), ...u16(value >>> 16)] }
function joinBytes(parts: Uint8Array[]) { const result = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0)); let at = 0; for (const part of parts) { result.set(part, at); at += part.length } return result }

function makeZip(files: Array<[string, string]>) {
  const encoder = new TextEncoder(), local: Uint8Array[] = [], central: Uint8Array[] = []
  let offset = 0
  for (const [filename, content] of files) {
    const name = encoder.encode(filename), data = encoder.encode(content), crc = crc32(data)
    const header = new Uint8Array([...u32(0x04034b50), ...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0), ...name])
    local.push(header, data)
    central.push(new Uint8Array([...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(offset), ...name]))
    offset += header.length + data.length
  }
  const centralBytes = joinBytes(central)
  const end = new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(centralBytes.length), ...u32(offset), ...u16(0)])
  return joinBytes([...local, centralBytes, end])
}

export function productsToXlsx(products: ProductRow[]) {
  const cell = (value: unknown, ref: string) => {
    if (value == null) return `<c r="${ref}" t="inlineStr"><is><t></t></is></c>`
    if (typeof value === 'number' || typeof value === 'boolean') return `<c r="${ref}" t="n"><v>${Number(value)}</v></c>`
    return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(String(value))}</t></is></c>`
  }
  const letters = (n: number) => String.fromCharCode(65 + n)
  const rows = [columns.map((name, i) => cell(name, `${letters(i)}1`)).join(''), ...products.map((product, rowIndex) => columns.map((key, i) => cell(product[key], `${letters(i)}${rowIndex + 2}`)).join(''))]
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows.map((cells, i) => `<row r="${i + 1}">${cells}</row>`).join('')}</sheetData></worksheet>`
  return makeZip([
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Products" sheetId="1" r:id="rId1"/></sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'],
    ['xl/worksheets/sheet1.xml', sheet],
  ])
}

async function unzipEntries(buffer: ArrayBuffer) {
  const view = new DataView(buffer), bytes = new Uint8Array(buffer), decoder = new TextDecoder()
  let end = bytes.length - 22
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--
  if (end < 0) throw new Error('This Excel file is invalid or unsupported.')
  const count = view.getUint16(end + 10, true), directory = view.getUint32(end + 16, true), files = new Map<string, string>()
  for (let index = 0, cursor = directory; index < count; index++) {
    if (view.getUint32(cursor, true) !== 0x02014b50) throw new Error('This Excel file is invalid or unsupported.')
    const method = view.getUint16(cursor + 10, true), compressedSize = view.getUint32(cursor + 20, true), nameLength = view.getUint16(cursor + 28, true), extraLength = view.getUint16(cursor + 30, true), commentLength = view.getUint16(cursor + 32, true), localOffset = view.getUint32(cursor + 42, true)
    const name = decoder.decode(bytes.slice(cursor + 46, cursor + 46 + nameLength))
    const localNameLength = view.getUint16(localOffset + 26, true), localExtraLength = view.getUint16(localOffset + 28, true), dataAt = localOffset + 30 + localNameLength + localExtraLength
    let data = bytes.slice(dataAt, dataAt + compressedSize)
    if (method === 8) {
      if (typeof DecompressionStream === 'undefined') throw new Error('This browser cannot read compressed Excel workbooks. Please export as CSV instead.')
      const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw' as CompressionFormat))
      data = new Uint8Array(await new Response(stream).arrayBuffer())
    } else if (method !== 0) throw new Error('This Excel compression format is unsupported.')
    files.set(name, decoder.decode(data))
    cursor += 46 + nameLength + extraLength + commentLength
  }
  return files
}

async function parseXlsx(file: File): Promise<ProductImportRow[]> {
  const files = await unzipEntries(await file.arrayBuffer())
  const workbook = files.get('xl/workbook.xml'), rels = files.get('xl/_rels/workbook.xml.rels')
  if (!workbook || !rels) throw new Error('The Excel workbook is missing its sheet information.')
  const sheetTag = workbook.match(/<sheet\b[^>]*r:id="([^"]+)"[^>]*>/)?.[1]
  const relation = sheetTag && [...rels.matchAll(/<Relationship\b([^>]*)\/?\s*>/g)].find((match) => new RegExp(`Id="${sheetTag}"`).test(match[1]))?.[1]
  const target = relation?.match(/Target="([^"]+)"/)?.[1]
  const sheetPath = target ? (target.startsWith('/') ? target.slice(1) : `xl/${target.replace(/^\.\//, '')}`) : ''
  const sheet = files.get(sheetPath)
  if (!sheet) throw new Error('Could not read the first sheet in this Excel workbook.')
  const shared = files.get('xl/sharedStrings.xml')
  const sharedStrings = shared ? [...shared.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)].map((match) => [...match[1].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((item) => decodeXml(item[1])).join('')) : []
  const rows = [...sheet.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)].map((match) => {
    const values: string[] = []
    for (const item of match[1].matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/g)) {
      const ref = item[1].match(/r="([A-Z]+)\d+"/)?.[1] ?? 'A'
      const column = [...ref].reduce((number, letter) => number * 26 + letter.charCodeAt(0) - 64, 0) - 1
      const type = item[1].match(/t="([^"]+)"/)?.[1], value = item[2].match(/<v>([\s\S]*?)<\/v>/)?.[1]
      const inline = [...item[2].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((part) => decodeXml(part[1])).join('')
      values[column] = type === 's' && value != null ? sharedStrings[Number(value)] ?? '' : type === 'inlineStr' ? inline : decodeXml(value ?? '')
    }
    return values.map((value) => value ?? '')
  })
  return tableToProducts(rows)
}

export async function parseProductFile(file: File) {
  if (file.size > 5 * 1024 * 1024) throw new Error('Files must be 5 MB or smaller.')
  const name = file.name.toLowerCase()
  if (name.endsWith('.csv')) return parseCsv(await file.text())
  if (name.endsWith('.xlsx')) return parseXlsx(file)
  throw new Error('Choose a CSV or XLSX file.')
}
