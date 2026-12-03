import ExploreNav from './ExploreNav'

/** Đầu trang con: tiêu đề + thanh chuyển nhanh 8 thẻ. */
export default function PageTop({
  kicker,
  title,
  sub,
  current,
}: {
  kicker: string
  title: string
  sub?: string
  current: string
}) {
  return (
    <>
      <div className="page-head">
        <p className="section-kicker">{kicker}</p>
        <h1>{title}</h1>
        {sub ? <p className="page-sub">{sub}</p> : null}
      </div>
      <ExploreNav current={current} />
    </>
  )
}
