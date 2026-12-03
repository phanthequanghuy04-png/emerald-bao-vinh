/** Đường dẫn ảnh trong public/images — khớp base '/emerald-bao-vinh/'. */
export function img(file: string): string {
  return `${import.meta.env.BASE_URL}images/${file}`
}
