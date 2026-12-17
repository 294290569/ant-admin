import { escapeCsvCell } from './format'

export interface CsvColumn<T> {
  title: string
  value: (row: T) => unknown
}

/** 将数据导出为带 BOM 的 CSV 文件，Excel 打开中文不乱码 */
export function exportCsv<T>(filename: string, columns: CsvColumn<T>[], rows: T[]): void {
  const header = columns.map((column) => escapeCsvCell(column.title)).join(',')
  const body = rows
    .map((row) => columns.map((column) => escapeCsvCell(column.value(row))).join(','))
    .join('\r\n')
  const content = `\uFEFF${header}\r\n${body}`
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text)
  }
  return new Promise((resolve, reject) => {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    try {
      document.execCommand('copy')
      resolve()
    } catch (error) {
      reject(error)
    } finally {
      document.body.removeChild(textarea)
    }
  })
}
