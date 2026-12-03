import { useMemo, useState } from 'react'
import PageTop from '../components/PageTop'
import GoogleMap from '../components/GoogleMap'
import { DESTINATIONS } from '../data/content'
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

export default function LocationPage() {
  const [group, setGroup] = useState<Group>('all')
  const [q, setQ] = useState('')

  const filtered = useMemo(() => {
    const needle = q
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
    return DESTINATIONS.filter((d) => {
      if (group !== 'all' && d.group !== group) return false
      if (!needle) return true
      const name = d.name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
      return name.includes(needle)
    })
  }, [group, q])

  const groups: Exclude<Group, 'all'>[] = ['under5', '6to10', '11to15', 'other']

  return (
    <main id="main" className="page">
      <PageTop
        kicker="Vị trí · Hóa Châu"
        title="Hóa Châu — 15 phút tới trung tâm Huế"
        sub="Mặt tiền trục 36m Nguyễn Văn Linh – Đặng Tất, phía Bắc TP Huế."
        current="/vi-tri"
      />
      <section className="section">
        <p>
          <strong>Emerald Bao Vinh — Hóa Châu, TP Huế</strong>
          <br />
          Nguyễn Văn Linh – Đặng Tất · Khu Bao Vinh.
        </p>
        <GoogleMap />
      </section>

      <section className="section">
        <figure className="glass media-card">
          <img
            src={img('map-overview.webp')}
            alt="Bản đồ vị trí và liên kết vùng Emerald Bao Vinh tại Hóa Châu, Huế — các điểm đến theo thời gian di chuyển"
            loading="lazy"
            decoding="async"
          />
          <figcaption>Vị trí lô đất — Nguyễn Văn Linh, Hương An: đã phân lô, có đường nội khu</figcaption>
        </figure>
        <p>
          Gần Đặng Tất · Sông Cửa Hậu · Tăng Bạt Hổ. Khu đất đã hình thành đường nội
          khu và phân lô rõ ràng — khách có thể đến xem và đối chiếu trực tiếp tại
          thực địa.
        </p>
        <div className="chip-row">
          <span className="chip on">🛣️ Nguyễn Văn Linh</span>
          <span className="chip on">🏘️ Hương An</span>
          <span className="chip on">🛣️ Đặng Tất</span>
          <span className="chip on">🌊 Sông Cửa Hậu</span>
          <span className="chip on">🛣️ Tăng Bạt Hổ</span>
          <span className="chip on">🧩 Đã phân lô · Có đường nội khu</span>
        </div>
      </section>

      <section className="section">
        <h2>Bản đồ liên kết vùng — thời gian di chuyển tham khảo</h2>
        <div className="filter-bar">
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm điểm đến, vd “chợ”, “trường”, “bệnh viện”..."
            aria-label="Tìm điểm đến"
          />
          <div className="chip-row" role="group" aria-label="Lọc theo thời gian">
            {(Object.keys(GROUP_LABEL) as Group[]).map((g) => (
              <button
                key={g}
                type="button"
                className={`chip${group === g ? ' on' : ''}`}
                aria-pressed={group === g}
                onClick={() => setGroup(g)}
              >
                {GROUP_LABEL[g]}
              </button>
            ))}
          </div>
        </div>
        {filtered.length === 0 ? (
          <div className="glass">
            <p>Không tìm thấy điểm đến nào khớp.</p>
            <p className="muted">
              Thử từ khóa ngắn hơn, ví dụ “chợ”, “trường”, “bệnh viện” — hoặc xóa bộ
              lọc để xem lại toàn bộ.
            </p>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                setQ('')
                setGroup('all')
              }}
            >
              ✕ Xóa tìm kiếm & bộ lọc
            </button>
          </div>
        ) : (
          groups.map((g) => {
            const items = filtered.filter((d) => d.group === g)
            if (!items.length) return null
            return (
              <div key={g} className="dest-group">
                <h3>{GROUP_HEADING[g]}</h3>
                <ul className="dest-list">
                  {items.map((d) => (
                    <li key={d.name}>
                      <span>{d.name}</span>
                      <strong>{d.minutes} phút</strong>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })
        )}
        <p className="muted small">
          Vị trí dự án: Hóa Châu, mặt tiền trục đường 36m Nguyễn Văn Linh – Đặng Tất,
          khu vực Bao Vinh, TP. Huế.
        </p>
      </section>
    </main>
  )
}
