import { useMemo, useState } from 'react'
import { formatVnd, formatVndShort } from '../lib/format'
import { SITE } from '../data/content'

/**
 * Máy tính vay MB 70% — ô nhập giá căn ĐỂ TRỐNG, khách tự nhập, KHÔNG đặt
 * sẵn giá mẫu (Huy chốt 12:40 2026-12-03). Chưa nhập giá thì chỉ hiện
 * hướng dẫn, không hiện số tiền giả định.
 */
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
    <div className="glass loan-calc" id="may-tinh-vay">
      <h3>Tính khoản vay & tiền trả mỗi tháng</h3>
      <p className="muted">Kéo để ước tính — lãi suất thực tế theo MB.</p>
      <div className="loan-grid">
        <label className="field">
          <span>
            Giá căn (VNĐ) <strong>— bạn tự nhập, chưa có giá mẫu</strong>
          </span>
          <input
            type="text"
            inputMode="numeric"
            value={priceInput}
            onChange={(e) => setPriceInput(e.target.value)}
            placeholder="VD: 3.900.000.000"
            aria-label="Giá căn (VNĐ)"
          />
        </label>
        <label className="field">
          <span>Tỷ lệ vay: {ratio}%</span>
          <input
            type="range"
            min={0}
            max={70}
            value={ratio}
            onChange={(e) => setRatio(Number(e.target.value))}
          />
        </label>
        <label className="field">
          <span>Kỳ hạn vay: {years} năm</span>
          <input
            type="range"
            min={5}
            max={30}
            value={years}
            onChange={(e) => setYears(Number(e.target.value))}
          />
        </label>
        <label className="field">
          <span>Lãi suất tham khảo: {rate}%/năm</span>
          <input
            type="range"
            min={5}
            max={15}
            step={0.5}
            value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
          />
        </label>
      </div>
      {calc ? (
        <dl className="loan-result">
          <div>
            <dt>Số tiền vay</dt>
            <dd>{formatVndShort(calc.loan)}</dd>
          </div>
          <div>
            <dt>Vốn tự có cần chuẩn bị</dt>
            <dd>{formatVndShort(calc.own)}</dd>
          </div>
          <div>
            <dt>Sau chiết khấu 2% tiết kiệm</dt>
            <dd>{formatVnd(calc.discount)}</dd>
          </div>
          <div>
            <dt>Trả gốc + lãi tháng đầu (ước tính, dư nợ giảm dần)</dt>
            <dd>{formatVnd(calc.monthlyFirst)}</dd>
          </div>
        </dl>
      ) : (
        <p className="muted">
          Nhập giá căn để xem số tiền vay, vốn tự có và tiền trả mỗi tháng. Giá từng
          căn theo đợt mở bán — gọi {SITE.hotline} ({SITE.contactName}) để nhận bảng
          giá mới nhất.
        </p>
      )}
      <p className="muted small">
        Chỉ tham khảo dòng tiền — chưa gồm lệ phí trước bạ, công chứng, sang tên. Giá
        chính thức theo bảng giá từng căn tại thời điểm giao dịch.
      </p>
    </div>
  )
}
