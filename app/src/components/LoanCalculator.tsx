import { useMemo, useState } from 'react'
import { formatVnd, formatVndShort } from '../lib/format'
import { SITE } from '../data/content'

/**
 * Máy tính vay MB 70% — ô nhập giá căn ĐỂ TRỐNG, khách tự nhập, KHÔNG đặt
 * sẵn giá mẫu (Huy chốt 12:40 2026-12-03). Chưa nhập giá thì kết quả hiện
 * "—", không hiện số tiền giả định.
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
  const [priceInput, setPriceInput] = useState('')
  const [rate, setRate] = useState(8.5)
  const [years, setYears] = useState(20)
  const [ratio, setRatio] = useState(70)

  const price = useMemo(() => {
    const n = Number(priceInput.replace(/[.,\s]/g, ''))
    return Number.isFinite(n) && n > 0 ? n : null
  }, [priceInput])

  const calc = useMemo(() => {
    if (price === null) return null
    const discount = (price * SITE.bookingDiscountPercent) / 100
    const afterDiscount = price - discount
    const loan = (afterDiscount * ratio) / 100
    const own = afterDiscount - loan
    // Trả gốc + lãi mỗi tháng (dư nợ giảm dần): tháng đầu = gốc/tháng + lãi tháng đầu.
    const monthlyRate = rate / 100 / 12
    const months = years * 12
    const principalPerMonth = loan / months
    const firstMonthInterest = loan * monthlyRate
    return {
      discount,
      afterDiscount,
      loan,
      own,
      monthlyFirst: principalPerMonth + firstMonthInterest,
    }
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
            aria-label="Giá căn (VNĐ) — bạn tự nhập, chưa có giá mẫu"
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
                {calc ? formatVnd(calc.monthlyFirst) : '—'}
              </b>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
