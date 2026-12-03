import { useEffect, useState } from 'react'
import { img } from '../lib/assets'

/**
 * Xem ảnh phóng to theo demo: thanh trên cùng (tiêu đề = alt cắt 60 ký tự +
 * pill đếm + nút thu/phóng/đóng), nút ‹ › tròn 2 bên mép ảnh (chỉ khi nhiều
 * ảnh), zoom bằng đổi width % (50–250%), đóng bằng Esc.
 */
export default function Lightbox({
  images,
  start,
  onClose,
}: {
  images: { src: string; title: string; alt?: string }[]
  start: number
  onClose: () => void
}) {
  const [idx, setIdx] = useState(start)
  const [zoom, setZoom] = useState(100)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') setIdx((i) => (i + 1) % images.length)
      if (e.key === 'ArrowLeft')
        setIdx((i) => (i - 1 + images.length) % images.length)
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [images.length, onClose])

  const item = images[idx]
  const title = (item.alt ?? item.title).slice(0, 60)

  return (
    <div
      className="lightbox open"
      role="dialog"
      aria-modal="true"
      aria-label="Xem ảnh phóng to"
      onClick={onClose}
    >
      <div className="lb-bar">
        <b id="lbTitle" style={{ marginRight: 'auto' }}>
          {title}
        </b>
        <span className="lb-count" id="lbCount">
          {idx + 1} / {images.length}
        </span>
        <button
          id="lbOut"
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            setZoom((z) => Math.max(50, z - 25))
          }}
        >
          − Thu nhỏ
        </button>
        <button
          id="lbIn"
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            setZoom((z) => Math.min(250, z + 25))
          }}
        >
          + Phóng to
        </button>
        <button id="lbClose" type="button" onClick={onClose}>
          ✕ Đóng
        </button>
      </div>
      {images.length > 1 ? (
        <>
          <button
            className="lb-nav"
            id="lbPrev"
            type="button"
            aria-label="Ảnh trước"
            onClick={(e) => {
              e.stopPropagation()
              setIdx((i) => (i - 1 + images.length) % images.length)
            }}
          >
            ‹
          </button>
          <button
            className="lb-nav"
            id="lbNext"
            type="button"
            aria-label="Ảnh sau"
            onClick={(e) => {
              e.stopPropagation()
              setIdx((i) => (i + 1) % images.length)
            }}
          >
            ›
          </button>
        </>
      ) : null}
      <div className="lb-scroll" onClick={(e) => e.stopPropagation()}>
        <img id="lbImg" src={img(item.src)} alt={item.alt ?? item.title} style={{ width: `${zoom}%` }} />
      </div>
    </div>
  )
}
