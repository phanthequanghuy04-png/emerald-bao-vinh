/** Đường dẫn ảnh trong public/images — khớp base '/emerald-bao-vinh/'. */
export function img(file: string): string {
  // Một số dữ liệu trong content.ts đã ghi sẵn 'images/...' — bỏ tiền tố
  // trùng để khỏi tạo đường dẫn kép 'images/images/...' (404).
  const f = file.startsWith('images/') ? file.slice('images/'.length) : file
  return `${import.meta.env.BASE_URL}images/${f}`
}

/** Đường dẫn file trong public/vr (tour VR360 tự host: pano, assets). */
export function vrFile(file: string): string {
  const f = file.startsWith('vr/') ? file.slice('vr/'.length) : file
  return `${import.meta.env.BASE_URL}vr/${f}`
}
