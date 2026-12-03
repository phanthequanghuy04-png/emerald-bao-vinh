import { useMemo, useState } from 'react'
import { formatVnd, formatVndShort } from '../lib/format'
import { SITE } from '../data/content'

/**
 * Máy tính vay MB 70% — công thức ĐÚNG demo v22:
 * - Số tiền vay = giá căn × tỷ lệ vay (KHÔNG trừ chiết khấu 2% trước —
 *   demo: giá 4 tỷ × 70% = 2,80 tỷ; phiếu tính giá mới tính vay trên giá
 *   sau CK, còn máy tính này thì không).
 * - Vốn tự có = giá căn − số tiền vay; tiết kiệm CK 2% = giá căn × 2%.
 * - Trả mỗi tháng = công thức niên kim (trả đều): m = L·r/(1−(1+r)^−n),
 *   với r = lãi suất/12, n = kỳ hạn × 12; hiển thị "… đ / tháng" như demo.
 * - Ô nhập giá căn ĐIỀN SẴN giá mẫu 3.900.000.000 ("chưa tới 4 tỷ",
 *   giá mẫu của demo, người dùng sửa được) để máy tính tính ngay và hiện
 *   đủ 4 kết quả khi mở trang (Huy đổi ý 2026-12-03, thay quyết định cũ
 *   12:40 "không đặt sẵn giá mẫu"). Chỉ khi người dùng xóa trắng ô giá
 *   thì khung kết quả mới hiện "—" kèm dòng chờ nhập.
 */

/** Số tiền ≥ 1 tỷ hiển thị đúng 2 chữ số thập phân, vd 2,80 tỷ. */
function formatTy(n: number): string {
  if (n >= 1_000_000_000) {
    return `${(n / 1_000_000_000).toLocaleString('vi-VN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} tỷ`
  }
  return formatVndShort(n)
}

export default function LoanCalculator() {
  // Giá mẫu điền sẵn 3.900.000.000 ("chưa tới 4 tỷ") — máy tính chạy ngay
  // khi mở trang; người dùng sửa/xóa được như ô nhập thường.
  const [priceInput, setPriceInput] = useState('3.900.000.000')
  const [rate, setRate] = useState(8.5)
  const [years, setYears] = useState(20)
  const [ratio, setRatio] = useState(70)

  const price = useMemo(() => {
    // Bỏ mọi ký tự không phải số: "3.900.000.000", "3 900 000 000",
    // "3900000000" đều thành 3900000000.
    const n = Number(priceInput.replace(/\D/g, ''))
    return Number.isFinite(n) && n > 0 ? n : null
  }, [priceInput])

  const calc = useMemo(() => {
    if (price === null) return null
    // Đúng demo: vay tính trên giá gốc (chưa trừ CK), CK 2% chỉ hiện ở ô tiết kiệm.
    const loan = (price * ratio) / 100
    const own = price - loan
    const discount = (price * SITE.bookingDiscountPercent) / 100
    // Trả đều hàng tháng (niên kim) như demo: m = L·r/(1−(1+r)^−n).
    const monthlyRate = rate / 100 / 12
    const months = years * 12
    const monthly =
      (loan * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -months))
    return { discount, loan, own, monthly }
  }, [price, rate, ratio, years])

  return (
    <div className="calc reveal-scale" id="may-tinh-vay">
      <h3 style={{ fontSize: 22, color: '#fff' }}>Tính khoản vay &amp; tiền trả mỗi tháng</h3>
      <p style={{ color: '#E6FFFA', fontSize: 14, margin: '6px 0 4px' }}>
        Kéo để ước tính — lãi suất thực tế theo MB.
      </p>
      <div className="calc-grid">
        <div>
          <label>
            Giá căn <output>{price === null ? '—' : formatTy(price)}</output>
          </label>
          <input
            type="text"
            inputMode="numeric"
            value={priceInput}
            onChange={(e) => setPriceInput(e.target.value)}
            placeholder="VD: 3.900.000.000"
            aria-label="Giá căn (VNĐ) — giá mẫu 3.900.000.000 đã điền sẵn, bạn sửa được"
          />
          <label>
            Tỷ lệ vay <output>{ratio}%</output>
          </label>
          <input
            type="range"
            min={30}
            max={70}
            step={5}
            value={ratio}
            onChange={(e) => setRatio(Number(e.target.value))}
            aria-label="Tỷ lệ vay"
          />
          <label>
            Kỳ hạn vay <output>{years} năm</output>
          </label>
          <input
            type="range"
            min={5}
            max={25}
            step={1}
            value={years}
            onChange={(e) => setYears(Number(e.target.value))}
            aria-label="Kỳ hạn vay"
          />
          <label>
            Lãi suất tham khảo <output>{rate.toLocaleString('vi-VN')}%/năm</output>
          </label>
          <input
            type="range"
            min={5}
            max={12}
            step={0.1}
            value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
            aria-label="Lãi suất tham khảo"
          />
        </div>
        <div className="calc-out">
          <div style={{ fontSize: 14, color: '#CFF5EC' }}>Số tiền vay</div>
          <b className="big" id="oLoan">
            {calc ? formatTy(calc.loan) : '—'}
          </b>
          {calc ? null : (
            <p style={{ fontSize: 13, color: '#CFF5EC', margin: '10px 0 0' }}>
              Ô giá đang trống — nhập giá căn ở ô bên trái để xem kết quả
              (giá mẫu 3.900.000.000, bạn sửa được).
            </p>
          )}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 14,
              marginTop: 16,
            }}
          >
            <div>
              <div style={{ fontSize: 13, color: '#CFF5EC' }}>Vốn tự có cần chuẩn bị</div>
              <b id="oOwn" style={{ fontSize: 19 }}>
                {calc ? formatTy(calc.own) : '—'}
              </b>
            </div>
            <div>
              <div style={{ fontSize: 13, color: '#CFF5EC' }}>
                Sau chiết khấu 2% tiết kiệm
              </div>
              <b id="oSave" style={{ fontSize: 19 }}>
                {calc ? formatTy(calc.discount) : '—'}
              </b>
            </div>
            <div style={{ gridColumn: '1/-1' }}>
              <div style={{ fontSize: 13, color: '#CFF5EC' }}>
                Trả gốc + lãi mỗi tháng (ước tính, dư nợ giảm dần)
              </div>
              <b id="oMonth" style={{ fontSize: 24, color: '#fff' }}>
                {calc ? `${formatVnd(calc.monthly)} / tháng` : '—'}
              </b>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
