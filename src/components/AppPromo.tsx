import { Link } from 'react-router-dom'
import { asset } from '../utils/asset'

export default function AppPromo() {
  return (
    <section className="section">
      <div className="container">
        <div className="app-promo">
          <div className="app-promo__content">
            <h2 className="app-promo__title">
              Kiến tạo sự nghiệp của riêng bạn trên TopCV
            </h2>
            <p className="app-promo__desc">
              “Tất cả trong một” — Trải nghiệm tạo CV, tìm việc, ứng tuyển và hơn thế nữa ngay trên
              website. Bắt đầu ngay hôm nay!
            </p>
            <div className="app-promo__actions">
              <Link to="/mau-cv" className="btn btn--primary app-promo__cta">
                Tạo CV ngay
              </Link>
              <a href="#viec-lam" className="btn btn--outline app-promo__cta app-promo__cta--light">
                Tìm việc làm
              </a>
            </div>
          </div>
          <div className="app-promo__phones">
            <img src={asset('banners/app-phones.jpg')} alt="Trải nghiệm TopCV trên web" />
          </div>
        </div>
      </div>
    </section>
  )
}
