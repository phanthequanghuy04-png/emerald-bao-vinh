import { useEffect, useState } from 'react'
import { MAPS_DIRECTIONS_URL, MAPS_EMBED_URL, MAPS_PIN_URL, SITE } from '../data/content'

/**
 * Bản đồ Google Maps nhúng theo tọa độ lô đất.
 * Chỉ hiện iframe khi tải thật; nếu môi trường xem chặn Google (iframe
 * không load trong 6s) thì hiện khung tĩnh có ghim, địa chỉ và 2 nút
 * Mở ghim / Chỉ đường — không để khung xám với icon vỡ.
 */
export default function GoogleMap() {
  const [loaded, setLoaded] = useState(false)
  const [blocked, setBlocked] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!loaded) setBlocked(true)
    }, 6000)
    return () => window.clearTimeout(timer)
  }, [loaded])

  if (blocked) {
    return (
      <div className="map-fallback glass">
        <p className="map-pin">📍</p>
        <p>
          <strong>Emerald Bao Vinh — Hóa Châu, TP Huế</strong>
        </p>
        <p>
          {SITE.street} · {SITE.ward}
        </p>
        <p>
          Tọa độ: {SITE.lat}, {SITE.lng}
        </p>
        <div className="map-fallback-btns">
          <a
            className="btn-primary"
            href={MAPS_PIN_URL}
            target="_blank"
            rel="noreferrer"
          >
            🗺️ Mở ghim lô đất trên Google Maps ↗
          </a>
          <a
            className="btn-ghost"
            href={MAPS_DIRECTIONS_URL}
            target="_blank"
            rel="noreferrer"
          >
            🧭 Chỉ đường tới lô đất ↗
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="map-wrap glass">
      <iframe
        title="Bản đồ Google Maps — đúng vị trí lô đất Emerald Bao Vinh"
        src={MAPS_EMBED_URL}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        onLoad={() => setLoaded(true)}
      />
      <p className="map-note">
        Ghim đỏ nằm ngay trên lô đất tại Nguyễn Văn Linh, Hương An — Hóa Châu, TP Huế.
        Kéo, phóng to bản đồ để xem đường nội khu và khu dân cư quanh lô đất.
      </p>
      <p className="map-coords">
        📍 {SITE.lat}, {SITE.lng} · {SITE.address}
      </p>
      <div className="map-fallback-btns">
        <a className="btn-primary" href={MAPS_PIN_URL} target="_blank" rel="noreferrer">
          🗺️ Mở ghim lô đất trên Google Maps ↗
        </a>
        <a className="btn-ghost" href={MAPS_DIRECTIONS_URL} target="_blank" rel="noreferrer">
          🧭 Chỉ đường tới lô đất ↗
        </a>
      </div>
    </div>
  )
}
