import { useMemo, useState, type CSSProperties } from 'react'
import Lightbox from '../components/Lightbox'
import PageTop from '../components/PageTop'
import GoogleMap from '../components/GoogleMap'
import { DESTINATIONS, MAPS_PIN_URL } from '../data/content'
import { img } from '../lib/assets'

type Group = 'all' | 'under5' | '6to10' | '11to15' | 'other'

const GROUP_LABEL: Record<Group, string> = {
  all: 'Tất cả',
  under5: 'Dưới 5 phút',
  '6to10': '6–10 phút',
  '11to15': '11–15 phút',
  other: 'Khác',
}

const GROUP_HEADING: Record<Exclude<Group, 'all'>, string> = {
  under5: 'Dưới 5 phút',
  '6to10': '6 – 10 phút',
  '11to15': '11 – 15 phút',
  other: 'Khác — điểm đến cuối tuần',
}

const MAP_ALT =
  'Bản đồ vị trí và liên kết vùng Emerald Bao Vinh tại Hóa Châu, Huế — các điểm đến theo thời gian di chuyển'

export default function LocationPage() {
  const [group, setGroup] = useState<Group>('all')
  const [q, setQ] = useState('')
  const [suggestOpen, setSuggestOpen] = useState(false)
  const [lightbox, setLightbox] = useState(false)
  const [mapImgBroken, setMapImgBroken] = useState(false)

  const filtered = useMemo(() => {
    const norm = (s: string) =>
      s
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
    const n = norm(q.trim())
    return DESTINATIONS.filter((d) => {
      if (group !== 'all' && d.group !== group) return false
      if (!n) return true
      return norm(d.name).includes(n)
    })
  }, [group, q])

  const suggestions = useMemo(() => {
    const n = q.trim().toLowerCase()
    if (!n) return []
    const seen = new Set<string>()
    const out: typeof DESTINATIONS = []
    for (const d of DESTINATIONS) {
      if (d.name.toLowerCase().includes(n) && !seen.has(d.name)) {
        seen.add(d.name)
        out.push(d)
      }
    }
    return out.slice(0, 6)
  }, [q])

  const groups: Exclude<Group, 'all'>[] = ['under5', '6to10', '11to15', 'other']
  // Hộp trống hiện với MỌI trường hợp lọc ra 0 điểm đến (không chỉ khi gõ
  // từ khóa): tránh lưới trắng trơn khi bộ lọc/dữ liệu không khớp gì.
  const showEmpty = filtered.length === 0

  return (
    <main id="main" className="page">
      <PageTop
        kicker="Vị trí · Hóa Châu"
        title="Hóa Châu — 15 phút tới trung tâm Huế"
        sub="Mặt tiền trục 36m Nguyễn Văn Linh – Đặng Tất, phía Bắc TP Huế."
        current="/vi-tri"
      />
      <section className="section">
        <div className="loc-banner glass reveal">
          <div className="loc-pin" aria-hidden="true">
            <svg className="ic" viewBox="0 0 24 24">
              <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0Z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
          </div>
          <div style={{ flex: 1, minWidth: 220 }}>
            <h3>Emerald Bao Vinh — Hóa Châu, TP Huế</h3>
            <p>Nguyễn Văn Linh – Đặng Tất · Khu Bao Vinh.</p>
          </div>
        </div>

        <GoogleMap />

        <div className="sat-block glass reveal">
          <div>
            <div className="kicker">Vị trí lô đất</div>
            <h3>Nguyễn Văn Linh, Hương An — đã phân lô, có đường nội khu</h3>
            <p>Gần Đặng Tất · Sông Cửa Hậu · Tăng Bạt Hổ.</p>
            <details className="more">
              <summary>Xem thêm</summary>
              <p>
                Khu đất đã hình thành đường nội khu và phân lô rõ ràng — khách có thể
                đến xem và đối chiếu trực tiếp tại thực địa.
              </p>
            </details>
            <div className="sat-tags" aria-label="Các mốc quanh lô đất">
              <span>🛣️ Nguyễn Văn Linh</span>
              <span>🏘️ Hương An</span>
              <span>🛣️ Đặng Tất</span>
              <span>🌊 Sông Cửa Hậu</span>
              <span>🛣️ Tăng Bạt Hổ</span>
              <span>🧩 Đã phân lô · Có đường nội khu</span>
            </div>
          </div>
          <div className="lot-facts">
            <div>
              <span>Đường chính</span>
              <b>Nguyễn Văn Linh, Hương An</b>
            </div>
            <div>
              <span>Mốc gần nhất</span>
              <b>Đặng Tất · Tăng Bạt Hổ</b>
            </div>
            <div>
              <span>Mặt nước</span>
              <b>Sông Cửa Hậu</b>
            </div>
            <div>
              <span>Hiện trạng khu đất</span>
              <b>Đã có đường nội khu, đã phân lô</b>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="map-wrap reveal-scale">
          {mapImgBroken ? (
            <div className="img-fallback" role="status">
              <b>Bản đồ liên kết vùng</b>
              <span>
                Ảnh bản đồ chưa tải được — xem vị trí ghim trên Google Maps.
              </span>
              <a
                className="btn btn-maps"
                href={MAPS_PIN_URL}
                target="_blank"
                rel="noreferrer"
              >
                🗺️ Mở ghim lô đất trên Google Maps ↗
              </a>
            </div>
          ) : (
            <img
              loading="lazy"
              decoding="async"
              className="map-img"
              src={img('map-overview.webp')}
              alt={MAP_ALT}
              data-zoom
              tabIndex={0}
              role="button"
              aria-label="Phóng to bản đồ vị trí"
              onClick={() => setLightbox(true)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') setLightbox(true)
              }}
              onError={() => setMapImgBroken(true)}
            />
          )}
        </div>
        <figcaption style={{ textAlign: 'left' }}>
          Bản đồ liên kết vùng — thời gian di chuyển tham khảo.
        </figcaption>

        <div className="loc-search reveal">
          <svg className="ic sic" aria-hidden="true" viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="7" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="search"
            id="locSearch"
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setSuggestOpen(true)
            }}
            onFocus={() => setSuggestOpen(true)}
            onBlur={() => window.setTimeout(() => setSuggestOpen(false), 150)}
            placeholder="Tìm điểm đến: chợ, trường học, bệnh viện, di tích…"
            aria-label="Tìm điểm đến quanh dự án"
            autoComplete="off"
            aria-expanded={suggestOpen && suggestions.length > 0}
            aria-controls="locSuggest"
          />
          <div
            className={`loc-suggest${suggestOpen && suggestions.length > 0 ? ' open' : ''}`}
            id="locSuggest"
            role="listbox"
            aria-label="Gợi ý điểm đến"
          >
            {suggestOpen &&
              suggestions.map((d) => (
                <button
                  key={d.name}
                  type="button"
                  role="option"
                  onMouseDown={(e) => {
                    e.preventDefault()
                    setQ(d.name)
                    setGroup('all')
                    setSuggestOpen(false)
                  }}
                >
                  <span>{d.name}</span>
                  <span className="time">{d.minutes} phút</span>
                </button>
              ))}
          </div>
        </div>
        <p
          id="locCount"
          style={{
            color: 'var(--muted)',
            fontSize: '13.5px',
            fontWeight: 700,
            margin: '0 0 4px',
          }}
          aria-live="polite"
        >
          {q.trim()
            ? `Tìm thấy ${filtered.length} điểm đến khớp “${q.trim()}”`
            : ''}
        </p>

        <div className="tabs reveal" role="tablist" aria-label="Lọc theo thời gian di chuyển">
          {(Object.keys(GROUP_LABEL) as Group[]).map((g) => (
            <button
              key={g}
              type="button"
              className={`tab${group === g ? ' active' : ''}`}
              aria-pressed={group === g}
              onClick={() => setGroup(g)}
            >
              {GROUP_LABEL[g]}
            </button>
          ))}
        </div>

        <div className="loc-grid" id="locGrid">
          {groups.map((g, gi) => {
            const items = filtered.filter((d) => d.group === g)
            if (!items.length) return null
            return (
              <div
                key={g}
                className="loc-card reveal"
                style={gi % 2 === 1 ? ({ '--d': '.08s' } as CSSProperties) : undefined}
                data-group={g}
              >
                <h3>{GROUP_HEADING[g]}</h3>
                <ul>
                  {items.map((d) => (
                    <li key={d.name}>
                      <span>{d.name}</span>
                      <span className="time">{d.minutes} phút</span>
                    </li>
                  ))}
                </ul>
                {g === 'other' ? (
                  <p
                    style={{
                      color: 'var(--muted)',
                      fontSize: 14,
                      margin: '14px 0 0',
                    }}
                  >
                    Vị trí dự án: Hóa Châu, mặt tiền trục đường 36m Nguyễn Văn Linh –
                    Đặng Tất, khu vực Bao Vinh, TP. Huế.
                  </p>
                ) : null}
              </div>
            )
          })}
        </div>
        <div className={`glass loc-empty${showEmpty ? ' show' : ''}`} id="locEmpty">
          <span>
            <b>Không tìm thấy điểm đến nào khớp.</b>
            <br />
            <span style={{ color: 'var(--muted)', fontSize: 14 }}>
              Thử từ khóa ngắn hơn, ví dụ “chợ”, “trường”, “bệnh viện” — hoặc xóa bộ
              lọc để xem lại toàn bộ.
            </span>
          </span>
          <button
            className="btn btn-outline"
            type="button"
            id="locReset"
            style={{ marginLeft: 'auto' }}
            onClick={() => {
              setQ('')
              setGroup('all')
            }}
          >
            ✕ Xóa tìm kiếm &amp; bộ lọc
          </button>
        </div>
      </section>
      {lightbox ? (
        <Lightbox
          images={[{ src: 'map-overview.webp', title: 'Bản đồ liên kết vùng', alt: MAP_ALT }]}
          start={0}
          onClose={() => setLightbox(false)}
        />
      ) : null}
    </main>
  )
}
