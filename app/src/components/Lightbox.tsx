import { useEffect, useState } from 'react'
import { img } from '../lib/assets'

/** Xem ảnh phóng to: thu/phóng, ảnh trước/sau, đóng bằng Esc. */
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
  const [zoom, setZoom] = useState(1)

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
  return (
    <div className="lightbox" role="dialog" aria-label="Ảnh phóng to" onClick={onClose}>
      <div className="lightbox-in" onClick={(e) => e.stopPropagation()}>
        <img
          src={img(item.src)}
          alt={item.alt ?? item.title}
          style={{ transform: `scale(${zoom})` }}
        />
        <p className="lightbox-caption">
          {item.title} · {idx + 1}/{images.length}
        </p>
        <div className="lightbox-btns">
          <button type="button" onClick={() => setIdx((i) => (i - 1 + images.length) % images.length)} aria-label="Ảnh trước">
            ‹
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}
            aria-label="Thu nhỏ"
          >
            − Thu nhỏ
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(3, z + 0.25))}
            aria-label="Phóng to"
          >
            + Phóng to
          </button>
          <button type="button" onClick={() => setIdx((i) => (i + 1) % images.length)} aria-label="Ảnh sau">
            ›
          </button>
          <button type="button" onClick={onClose} aria-label="Đóng">
            ✕ Đóng
          </button>
        </div>
      </div>
    </div>
  )
}
