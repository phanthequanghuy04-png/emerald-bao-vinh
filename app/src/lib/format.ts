/** Định dạng tiền Việt, vd 50000000 -> "50.000.000 ₫". */
export function formatVnd(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '—'
  return `${Math.round(n).toLocaleString('vi-VN')} ₫`
}

/** vd 4000000000 -> "4,00 tỷ", 50000000 -> "50 triệu". */
export function formatVndShort(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '—'
  if (n >= 1_000_000_000) {
    const ty = n / 1_000_000_000
    return `${ty.toLocaleString('vi-VN', { maximumFractionDigits: 2 })} tỷ`
  }
  if (n >= 1_000_000) {
    return `${(n / 1_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 0 })} triệu`
  }
  return formatVnd(n)
}

/** Ngày ISO (yyyy-mm-dd) -> dd/mm/yyyy. */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('vi-VN')
}

/** Xuất mảng object ra CSV tiếng Việt (dùng cho trang Admin). */
export function toCsv(rows: Record<string, unknown>[], headers: string[]): string {
  const esc = (v: unknown): string => {
    const s = v === null || v === undefined ? '' : String(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const lines = [headers.map(esc).join(',')]
  for (const r of rows) lines.push(headers.map((h) => esc(r[h])).join(','))
  return `\uFEFF${lines.join('\r\n')}`
}

export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
