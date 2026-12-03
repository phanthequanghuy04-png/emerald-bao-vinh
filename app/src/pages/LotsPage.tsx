import { useEffect, useMemo, useState } from 'react'
import PageTop from '../components/PageTop'
import HoldBookingForm from '../components/HoldBookingForm'
import { useAuth } from '../context/AuthContext'
import type { Lot } from '../lib/api'
import { LOT_STATUS_LABEL, SITE } from '../data/content'

type AreaFilter = 'all' | '133-140' | '141-148'

/**
 * Quỹ căn — KHÔNG hiển thị giá từng lô (không bảng giá, không cột giá,
 * không giá mẫu). Mỗi lô chỉ hiện mã, diện tích, số tầng, hướng, trạng
 * thái + nút liên hệ Em Hà để hỏi giá.
 */
export default function LotsPage() {
  const { getLotsData } = useAuth()
  const [lots, setLots] = useState<Lot[]>([])
  const [loading, setLoading] = useState(true)
  const [group, setGroup] = useState<'all' | 'LK05' | 'LK13'>('all')
  const [area, setArea] = useState<AreaFilter>('all')
  const [compare, setCompare] = useState<string[]>([])
  const [holdLot, setHoldLot] = useState<string | null>(null)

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

  const filtered = useMemo(
    () =>
      lots.filter((l) => {
        if (group !== 'all' && l.group !== group) return false
        if (area === '133-140' && (l.area_min ?? 0) > 140) return false
        if (area === '141-148' && (l.area_max ?? 0) < 141) return false
        return true
      }),
    [lots, group, area],
  )

  const toggleCompare = (code: string) => {
    setCompare((prev) =>
      prev.includes(code)
        ? prev.filter((c) => c !== code)
        : prev.length >= 2
          ? [prev[1], code]
          : [...prev, code],
    )
  }

  const groups = useMemo(() => {
    const out: Record<string, Lot[]> = { LK05: [], LK13: [] }
    for (const l of lots) {
      if (l.group === 'LK05' || l.group === 'LK13') out[l.group].push(l)
    }
    return out
  }, [lots])

  return (
    <main id="main" className="page">
      <PageTop
        kicker="Quỹ căn · LK05 / LK13"
        title="Quỹ căn GĐ1"
        sub="Đất 133–148 m² · Nhà liền kề T1, 3 tầng, 256,07 m² sàn. Giá từng căn theo đợt mở bán — gọi hotline để nhận bảng giá mới nhất."
        current="/quy-can"
      />

      <section className="section">
        <div className="filter-bar">
          <div className="chip-row" role="group" aria-label="Lọc theo dãy">
            {(['all', 'LK05', 'LK13'] as const).map((g) => (
              <button
                key={g}
                type="button"
                className={`chip${group === g ? ' on' : ''}`}
                aria-pressed={group === g}
                onClick={() => setGroup(g)}
              >
                {g === 'all' ? 'Tất cả quỹ căn T1' : g}
              </button>
            ))}
          </div>
          <div className="chip-row" role="group" aria-label="Lọc theo diện tích">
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
                className={`chip${area === v ? ' on' : ''}`}
                aria-pressed={area === v}
                onClick={() => setArea(v)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p>Đang tải quỹ căn...</p>
        ) : (
          <>
            <div className="lot-groups">
              {(['LK05', 'LK13'] as const).map((g) => {
                const items = groups[g]
                if (!items.length || (group !== 'all' && group !== g)) return null
                const nums = items.map((l) => l.code.split('-')[1])
                return (
                  <article key={g} className="glass lot-group-card">
                    <p className="lot-badge">● Đang nhận booking GĐ1</p>
                    <h2>{g}</h2>
                    <dl className="lot-facts">
                      <div>
                        <dt>Mã căn thuộc dãy</dt>
                        <dd>
                          {g}: {g === 'LK05' ? '7–13; 16–22' : '2; 3; 4'}
                        </dd>
                      </div>
                      <div>
                        <dt>Loại căn</dt>
                        <dd>T1 — Nhà liền kề 3 tầng</dd>
                      </div>
                      <div>
                        <dt>Diện tích đất</dt>
                        <dd>133 – 148,0 m²</dd>
                      </div>
                      <div>
                        <dt>Kích thước</dt>
                        <dd>Ngang 7m × Dài 19m</dd>
                      </div>
                      <div>
                        <dt>Diện tích sàn</dt>
                        <dd>256,07 m²</dd>
                      </div>
                      <div>
                        <dt>Đường trước nhà</dt>
                        <dd>Quy hoạch 13,5 m</dd>
                      </div>
                      <div>
                        <dt>Hướng căn</dt>
                        <dd>Chưa công bố — liên hệ xác nhận</dd>
                      </div>
                    </dl>
                    <p className="muted small">
                      Mã lô: {nums.join(', ')} · Trạng thái: đang cập nhật — kiểm tra căn còn
                      trống qua hotline.
                    </p>
                    <div className="lot-actions">
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => setHoldLot(g)}
                      >
                        Giữ chỗ {g} — 50 triệu
                      </button>
                      <button
                        type="button"
                        className={`btn-ghost${compare.includes(g) ? ' on' : ''}`}
                        aria-pressed={compare.includes(g)}
                        onClick={() => toggleCompare(g)}
                      >
                        ＋ Chọn so sánh
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>

            {holdLot ? (
              <HoldBookingForm lotCode={holdLot} onDone={() => setHoldLot(null)} />
            ) : null}

            <h2>Danh sách lô T1 ({filtered.length} lô)</h2>
            <div className="lot-table-wrap">
              <table className="lot-table">
                <thead>
                  <tr>
                    <th>Mã lô</th>
                    <th>Diện tích đất</th>
                    <th>Sàn xây dựng</th>
                    <th>Số tầng</th>
                    <th>Hướng</th>
                    <th>Trạng thái</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((l) => (
                    <tr key={l.code}>
                      <td>
                        <strong>{l.code}</strong>
                      </td>
                      <td>
                        {l.area_min}–{l.area_max} m²
                      </td>
                      <td>{l.build_area} m²</td>
                      <td>{l.floors} tầng</td>
                      <td>{l.direction ?? 'Chưa công bố'}</td>
                      <td>
                        <span className={`status-pill st-${l.status}`}>
                          {LOT_STATUS_LABEL[l.status]}
                        </span>
                      </td>
                      <td>
                        <a className="btn-ghost small" href={SITE.hotlineTel}>
                          {`Liên hệ ${SITE.contactName} ${SITE.hotline} để hỏi giá`}
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="muted small">
              Cả hai dãy chung khoảng đất 133–148 m² — gọi hotline để nhận bảng tách lô.
            </p>
          </>
        )}
      </section>

      {compare.length === 2 ? (
        <section className="section">
          <h2>So sánh {compare[0]} ↔ {compare[1]}</h2>
          <p className="muted">
            Chung mẫu T1 — khác nhau ở vị trí dãy, hướng và giá từng căn: xác nhận qua
            hotline.
          </p>
          <table className="lot-table">
            <thead>
              <tr>
                <th>Tiêu chí</th>
                <th>{compare[0]}</th>
                <th>{compare[1]}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Mã căn</td>
                <td>{compare[0] === 'LK05' ? '7–13; 16–22' : '2; 3; 4'}</td>
                <td>{compare[1] === 'LK05' ? '7–13; 16–22' : '2; 3; 4'}</td>
              </tr>
              <tr>
                <td>Diện tích đất / sàn</td>
                <td colSpan={2}>
                  Chung mẫu T1: đất 133–148 m² · sàn 256,07 m² · xây dựng 88,89 m² · mật
                  độ 59,74%–66,83%
                </td>
              </tr>
              <tr>
                <td>Công năng</td>
                <td colSpan={2}>3 tầng · 4 phòng ngủ · 4 WC · gara ô tô trong nhà</td>
              </tr>
              <tr>
                <td>Trạng thái</td>
                <td colSpan={2}>
                  Đang nhận booking GĐ1 · Kiểm tra căn còn trống qua hotline{' '}
                  {SITE.hotline}
                </td>
              </tr>
            </tbody>
          </table>
          <button type="button" className="btn-ghost" onClick={() => setCompare([])}>
            Xóa hết so sánh
          </button>
        </section>
      ) : null}
    </main>
  )
}
