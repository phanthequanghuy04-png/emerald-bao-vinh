import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import PageTop from '../components/PageTop'
import { useAuth } from '../context/AuthContext'
import type { Lot } from '../lib/api'
import { SITE, VISIT_NEED_OPTIONS } from '../data/content'

type AreaFilter = 'all' | '133-140' | '141-148'

/**
 * Bảng giá & Quỹ căn (đúng demo v22, đính chính 2026-12-03): thông báo chung
 * "Giá chưa tới 4 tỷ/căn" + gọi Em Hà để hỏi giá từng căn — TUYỆT ĐỐI KHÔNG
 * hiển thị giá từng lô (demo cũng không có giá từng lô). Mỗi lô chỉ hiện
 * mã, diện tích, số tầng, hướng, trạng thái + nút liên hệ Em Hà để hỏi giá.
 * (Giữ tính năng lọc dãy LK05/LK13 + form giữ chỗ inline theo mục 1.5.)
 */
const CARD_SIZES: Record<'LK05' | 'LK13', AreaFilter[]> = {
  LK05: ['133-140', '141-148'],
  LK13: ['133-140', '141-148'],
}

const LOT_META: { label: string; value: (g: 'LK05' | 'LK13') => string }[] = [
  { label: 'Mã căn thuộc dãy', value: (g) => `${g}: ${g === 'LK05' ? '7–13; 16–22' : '2; 3; 4'}` },
  { label: 'Loại căn', value: () => 'T1 — Nhà liền kề 3 tầng' },
  { label: 'Diện tích đất', value: () => '133 – 148,0 m²' },
  { label: 'Kích thước', value: () => 'Ngang 7m × Dài 19m' },
  { label: 'Diện tích sàn', value: () => '256,07 m²' },
  { label: 'Đường trước nhà', value: () => 'Quy hoạch 13,5\u00A0m' },
  { label: 'Hướng căn', value: () => 'Chưa công bố — liên hệ xác nhận' },
  { label: 'Giá bán', value: () => 'Chưa tới 4 tỷ/căn — giá từng căn theo bảng giá đợt mở bán' },
]

export default function LotsPage() {
  const { getLotsData } = useAuth()
  const navigate = useNavigate()
  const [lots, setLots] = useState<Lot[]>([])
  const [loading, setLoading] = useState(true)
  const [group, setGroup] = useState<'all' | 'LK05' | 'LK13'>('all')
  const [area, setArea] = useState<AreaFilter>('all')
  const [compare, setCompare] = useState<string[]>([])

  // Nút "Giữ chỗ LK05/LK13" mở form "Đặt lịch xem đất & booking" ở trang
  // Kiến thức & Liên hệ với lô + nhu cầu giữ chỗ đã chọn sẵn (khối giữ chỗ
  // riêng trên trang này đã bỏ theo ý Huy 2026-12-03 — chức năng giữ chỗ đã
  // có trong form đặt lịch, mục "Giữ chỗ / booking 50 triệu").
  const openHoldForm = (g: 'LK05' | 'LK13') => {
    navigate('/kien-thuc-lien-he', {
      state: { lot: g, need: VISIT_NEED_OPTIONS[0] },
    })
  }

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const data = await getLotsData()
      if (!cancelled) {
        setLots(data)
        setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [getLotsData])

  const toggleCompare = (code: string) => {
    setCompare((prev) =>
      prev.includes(code)
        ? prev.filter((c) => c !== code)
        : prev.length >= 2
          ? [prev[1], code]
          : [...prev, code],
    )
  }

  const visibleGroups = useMemo(() => {
    const all: ('LK05' | 'LK13')[] = ['LK05', 'LK13']
    // Thẻ LK05/LK13 là nội dung tĩnh (mô tả dãy, không phải dòng dữ liệu từng
    // lô) nên CHỈ lọc theo lựa chọn của khách, KHÔNG chặn theo dữ liệu API:
    // bản cũ chặn bằng `lots.some(l => l.group === g)` — API chậm/trả rỗng/
    // sai mã dãy là cả hai thẻ biến mất, trang chỉ còn tab + vùng trống lớn.
    return all.filter((g) => {
      if (group !== 'all' && group !== g) return false
      if (area !== 'all' && !CARD_SIZES[g].includes(area)) return false
      return true
    })
  }, [group, area])

  // API/lots local chỉ dùng để biết quỹ căn có dữ liệu hay không (hiện ghi
  // chú), không dùng để ẩn thẻ nhóm.

  const cmpMsg =
    compare.length > 0
      ? `Đang so sánh: ${compare.join(' ↔ ')} — xem bảng so sánh phía trên. Điểm khác nhau về vị trí dãy, hướng và giá từng căn chưa công bố, liên hệ phòng kinh doanh để đối chiếu.`
      : ''

  return (
    <main id="main" className="page">
      <PageTop
        kicker="Bảng giá GĐ1"
        title="Giá chưa tới 4 tỷ/căn — đất 133–148 m²"
        sub={
          <>
            Giá từng căn theo đợt mở bán — liên hệ <b>phòng kinh doanh</b> để nhận bảng giá mới nhất.
          </>
        }
        current="/quy-can"
      />

      <section className="section">
        <div className="tabs reveal" role="group" aria-label="Lọc theo dãy">
          {(['all', 'LK05', 'LK13'] as const).map((g) => (
            <button
              key={g}
              type="button"
              className={`tab${group === g ? ' active' : ''}`}
              aria-pressed={group === g}
              onClick={() => setGroup(g)}
            >
              {g === 'all' ? 'Tất cả quỹ căn T1 (2)' : g}
            </button>
          ))}
        </div>
        <div className="tabs reveal" role="group" aria-label="Lọc quỹ căn theo diện tích">
          {(
            [
              ['all', 'Tất cả diện tích'],
              ['133-140', 'Đất 133–140 m²'],
              ['141-148', 'Đất 141–148 m²'],
            ] as [AreaFilter, string][]
          ).map(([v, label]) => (
            <button
              key={v}
              type="button"
              className={`tab lot-tab${area === v ? ' active' : ''}`}
              aria-pressed={area === v}
              onClick={() => setArea(v)}
            >
              {label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="lot-grid" aria-busy="true" aria-live="polite">
            {(['LK05', 'LK13'] as const).map((g) => (
              <div key={g} className="lot-card glass" aria-hidden="true">
                <div className="lot-head">
                  <span className="lot-code">{g}</span>
                  <span className="status">● Đang tải…</span>
                </div>
                <p className="card-line" style={{ marginTop: 14 }}>
                  Đang tải quỹ căn — nếu mạng chậm, danh sách sẽ hiện ngay khi
                  tải xong.
                </p>
              </div>
            ))}
          </div>
        ) : lots.length === 0 ? (
          <>
            <div className="glass note-box" role="status">
              <h3 style={{ fontSize: 19 }}>Chưa tải được danh sách lô</h3>
              <p style={{ color: 'var(--muted)', fontSize: '14.5px', margin: '6px 0 0' }}>
                Quỹ căn T1 (LK05, LK13) vẫn đang mở booking GĐ1 — gọi{' '}
                <b>phòng kinh doanh</b> để kiểm tra căn còn trống và nhận
                bảng giá mới nhất.
              </p>
            </div>
            <div className="glass note-box reveal" id="compareBox">
              <h3 style={{ fontSize: 19 }}>So sánh LK05 ↔ LK13</h3>
              <p style={{ color: 'var(--muted)', fontSize: '14.5px', margin: '6px 0 0' }}>
                Chung mẫu T1 — khác nhau ở vị trí dãy, hướng và giá từng căn: xác nhận
                qua hotline.
              </p>
              <div className="compare-wrap">
                <table className="cmp" aria-label="Bảng so sánh LK05 và LK13">
                  <tbody>
                    <tr>
                      <th>Tiêu chí</th>
                      <th>LK05</th>
                      <th>LK13</th>
                    </tr>
                    <tr>
                      <td>
                        <b>Mã căn</b>
                      </td>
                      <td>7–13; 16–22</td>
                      <td>2; 3; 4</td>
                    </tr>
                    <tr>
                      <td>
                        <b>Diện tích đất / sàn</b>
                      </td>
                      <td colSpan={2} style={{ textAlign: 'center' }}>
                        Chung mẫu T1: đất 133–148 m² · sàn 256,07 m² · xây dựng 88,89 m² ·
                        mật độ 59,74%–66,83%
                      </td>
                    </tr>
                    <tr>
                      <td>
                        <b>Công năng</b>
                      </td>
                      <td colSpan={2} style={{ textAlign: 'center' }}>
                        3 tầng · 4 phòng ngủ · 4 WC · gara ô tô trong nhà
                      </td>
                    </tr>
                    <tr>
                      <td>
                        <b>Giá &amp; trạng thái</b>
                      </td>
                      <td colSpan={2} style={{ textAlign: 'center' }}>
                        Chưa tới 4 tỷ/căn · Đang nhận booking GĐ1 · Kiểm tra căn còn trống
                        qua hotline {SITE.hotline}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="lot-grid" id="lotGrid">
              {(['LK05', 'LK13'] as const).map((g, i) => {
                if (!visibleGroups.includes(g)) return null
                return (
                  <div
                    key={g}
                    className="lot-card glass reveal"
                    style={i === 1 ? ({ '--d': '.1s' } as CSSProperties) : undefined}
                    data-size="s l"
                  >
                    <div className="lot-head">
                      <span className="lot-code">{g}</span>
                      <span className="status">● Đang nhận booking GĐ1</span>
                    </div>
                    <div className="lot-meta">
                      {LOT_META.map((m) => (
                        <div key={m.label}>
                          <span>{m.label}</span>
                          <b>{m.value(g)}</b>
                        </div>
                      ))}
                    </div>
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                      <button type="button" className="btn" onClick={() => openHoldForm(g)}>
                        Giữ chỗ {g} — 50 triệu
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline cmp-btn"
                        aria-pressed={compare.includes(g)}
                        onClick={() => toggleCompare(g)}
                      >
                        {compare.includes(g)
                          ? `✓ Đã chọn so sánh: ${g}`
                          : '＋ Chọn so sánh'}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>

            <p
              id="lotEmpty"
              style={{
                display: visibleGroups.length === 0 ? 'block' : 'none',
                color: 'var(--muted)',
                marginTop: 14,
              }}
            >
              Cả hai dãy chung khoảng đất 133–148 m² — gọi hotline để nhận bảng tách lô.
            </p>

            <div className="glass note-box reveal" id="compareBox">
              <h3 style={{ fontSize: 19 }}>So sánh LK05 ↔ LK13</h3>
              <p style={{ color: 'var(--muted)', fontSize: '14.5px', margin: '6px 0 0' }}>
                Chung mẫu T1 — khác nhau ở vị trí dãy, hướng và giá từng căn: xác nhận
                qua hotline.
              </p>
              <div className="compare-wrap">
                <table className="cmp" aria-label="Bảng so sánh LK05 và LK13">
                  <tbody>
                    <tr>
                      <th>Tiêu chí</th>
                      <th>LK05</th>
                      <th>LK13</th>
                    </tr>
                    <tr>
                      <td>
                        <b>Mã căn</b>
                      </td>
                      <td>7–13; 16–22</td>
                      <td>2; 3; 4</td>
                    </tr>
                    <tr>
                      <td>
                        <b>Diện tích đất / sàn</b>
                      </td>
                      <td colSpan={2} style={{ textAlign: 'center' }}>
                        Chung mẫu T1: đất 133–148 m² · sàn 256,07 m² · xây dựng 88,89 m² ·
                        mật độ 59,74%–66,83%
                      </td>
                    </tr>
                    <tr>
                      <td>
                        <b>Công năng</b>
                      </td>
                      <td colSpan={2} style={{ textAlign: 'center' }}>
                        3 tầng · 4 phòng ngủ · 4 WC · gara ô tô trong nhà
                      </td>
                    </tr>
                    <tr>
                      <td>
                        <b>Giá &amp; trạng thái</b>
                      </td>
                      <td colSpan={2} style={{ textAlign: 'center' }}>
                        Chưa tới 4 tỷ/căn · Đang nhận booking GĐ1 · Kiểm tra căn còn trống
                        qua hotline {SITE.hotline}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p id="cmpMsg" style={{ fontWeight: 700, margin: '12px 0 0' }}>
                {cmpMsg}
              </p>
            </div>
          </>
        )}
      </section>

      {compare.length > 0 ? (
        <div id="cmpTray" className="show" role="region" aria-label="Khay so sánh căn đã chọn">
          <span className="tray-label">So sánh:</span>
          <span id="trayChips" style={{ display: 'contents' }}>
            {compare.map((c) => (
              <span key={c} className="tray-chip">
                {c}
                <button type="button" aria-label={`Bỏ ${c} khỏi so sánh`} onClick={() => toggleCompare(c)}>
                  ✕
                </button>
              </span>
            ))}
          </span>
          <button
            className="btn"
            type="button"
            id="trayView"
            style={{ marginLeft: 'auto' }}
            onClick={() =>
              document.getElementById('compareBox')?.scrollIntoView({ behavior: 'smooth' })
            }
          >
            Xem bảng so sánh
          </button>
          <button className="btn btn-outline" type="button" id="trayClear" onClick={() => setCompare([])}>
            Xóa hết
          </button>
        </div>
      ) : null}
    </main>
  )
}
