import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__grid">
          <div className="footer__brand">
            <Link to="/" className="logo" style={{ marginBottom: 16 }}>
              <svg className="logo__mark" viewBox="0 0 48 48" fill="none" width={32} height={32}>
                <rect width="48" height="48" rx="10" fill="#00B14F" />
                <path
                  d="M12 14h10.5c4.2 0 7 2.5 7 6.2 0 2.6-1.4 4.6-3.7 5.5L32 34h-5.2l-5.4-7.4H17.2V34H12V14zm5.2 4.2v5.2h4.6c2.1 0 3.3-1 3.3-2.6s-1.2-2.6-3.3-2.6H17.2z"
                  fill="#fff"
                />
              </svg>
              <div className="logo__text">
                top<span>cv</span>
              </div>
            </Link>
            <div className="footer__contact">
              <div>
                <strong>Hotline:</strong>{' '}
                <a href="tel:0904431385" style={{ color: 'inherit' }}>
                  0904 431 385
                </a>
              </div>
              <div>
                <strong>Telegram:</strong>{' '}
                <a
                  href="https://t.me/cuakeng"
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: 'inherit' }}
                >
                  @cuakeng
                </a>
              </div>
            </div>
          </div>

          <div>
            <div className="footer__col-title">Dành cho ứng viên</div>
            <div className="footer__links">
              <Link to="/viec-lam">Việc làm</Link>
              <Link to="/viec-da-ung-tuyen">Việc đã ứng tuyển</Link>
              <Link to="/mau-cv">Tạo CV</Link>
              <Link to="/cv-cua-toi">CV của tôi</Link>
              <Link to="/cv-review">Soi CV</Link>
              <Link to="/cong-cu">Công cụ</Link>
              <Link to="/cong-cu/tinh-luong">Tính lương Gross - Net</Link>
              <Link to="/#cam-nang">Trắc nghiệm nghề nghiệp</Link>
            </div>
          </div>

          <div>
            <div className="footer__col-title">Dành cho nhà tuyển dụng</div>
            <div className="footer__links">
              <Link to="/tuyendung">Trang nhà tuyển dụng</Link>
              <Link to="/tuyendung/dang-tin">Đăng tin tuyển dụng</Link>
              <Link to="/tuyendung/tin-dang">Tin đã đăng</Link>
              <Link to="/tuyendung/ung-vien">Hồ sơ ứng viên</Link>
              <Link to="/tuyendung#giai-phap">Sản phẩm dịch vụ</Link>
              <Link to="/tuyendung#bao-gia">Bảng giá</Link>
              <Link to="/tuyendung#lien-he">Liên hệ tư vấn</Link>
            </div>
          </div>
        </div>

        <div className="footer__bottom footer__bottom--simple">
          <div>© {new Date().getFullYear()} TopCV · Tammi Jobs demo</div>
        </div>
      </div>
    </footer>
  )
}
