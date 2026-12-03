import { useEffect, useState } from 'react'
import { MAPS_DIRECTIONS_URL, MAPS_EMBED_URL, MAPS_PIN_URL, SITE } from '../data/content'

/**
 * Bản đồ Google Maps nhúng theo tọa độ lô đất.
 * Chỉ hiện iframe khi tải thật; nếu môi trường xem chặn Google (iframe
 * không load trong 6s) thì hiện khung tĩnh có ghim SVG, địa chỉ và 2 nút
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

  return (
    <div className="gmap-block glass reveal" id="google-map">
      <div className="gmap-head">
        <div>
          <div className="kicker">Google Maps · Ghim đúng lô đất</div>
          <h3>Bản đồ Google Maps — đúng vị trí lô đất Emerald Bao Vinh</h3>
          <p>
            Ghim đỏ nằm ngay trên lô đất tại Nguyễn Văn Linh, Hương An — Hóa Châu, TP
            Huế. Kéo, phóng to bản đồ để xem đường nội khu và khu dân cư quanh lô đất.
          </p>
        </div>
        <span className="gmap-coord" aria-label="Tọa độ lô đất">
          📍 {SITE.lat}, {SITE.lng}
        </span>
      </div>
      <div className="gmap-frame">
        {!loaded && !blocked ? (
          <div className="gmap-loading" role="status" aria-live="polite">
            <div className="loc-pin" aria-hidden="true">
              <svg className="ic" viewBox="0 0 24 24">
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0Z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
            </div>
            <div className="spin" aria-hidden="true" />
            <h4>Đang tải bản đồ Google Maps…</h4>
            <p>
              Ghim đúng lô đất tại {SITE.street} · {SITE.ward} — tọa độ{' '}
              <b>
                {SITE.lat}, {SITE.lng}
              </b>
            </p>
          </div>
        ) : null}
        {blocked ? (
          <div className="gmap-fallback" id="gmapFallback">
            <div className="loc-pin" aria-hidden="true">
              <svg className="ic" viewBox="0 0 24 24">
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0Z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
            </div>
            <h4 style={{ fontSize: 19 }}>Emerald Bao Vinh — Hóa Châu, TP Huế</h4>
            <p style={{ margin: 0 }}>
              {SITE.street} · {SITE.ward}
              <br />
              Tọa độ: <b>{SITE.lat}, {SITE.lng}</b>
            </p>
            <div className="fb-actions">
              <a
                className="btn btn-maps"
                href={MAPS_PIN_URL}
                target="_blank"
                rel="noreferrer"
              >
                🗺️ Mở ghim lô đất trên Google Maps ↗
              </a>
              <a
                className="btn btn-outline"
                href={MAPS_DIRECTIONS_URL}
                target="_blank"
                rel="noreferrer"
              >
                🧭 Chỉ đường tới lô đất ↗
              </a>
            </div>
          </div>
        ) : (
          <iframe
            id="gmapIframe"
            title="Bản đồ Google Maps ghim đúng lô đất Emerald Bao Vinh tại tọa độ 16.4935683, 107.5731535 — Nguyễn Văn Linh, Hương An, Hóa Châu, TP Huế"
            src={MAPS_EMBED_URL}
            allowFullScreen
            referrerPolicy="no-referrer-when-downgrade"
            onLoad={() => setLoaded(true)}
            className={loaded ? 'gmap-on' : undefined}
          />
        )}
      </div>
      {blocked ? null : (
        <div className="gmap-actions" id="gmapActions">
          <a className="btn btn-maps" href={MAPS_PIN_URL} target="_blank" rel="noreferrer">
            🗺️ Mở ghim lô đất trên Google Maps ↗
          </a>
          <a
            className="btn btn-outline"
            href={MAPS_DIRECTIONS_URL}
            target="_blank"
            rel="noreferrer"
          >
            🧭 Chỉ đường tới lô đất ↗
          </a>
        </div>
      )}
    </div>
  )
}
