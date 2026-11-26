# Tammi Jobs — Ghi chú nghiệp vụ & trạng thái nối Client/API

> Nguồn: Drive DOCS README + T02 Master Feature List + T03 Foundation/Data Dictionary + T04–T08 FSD.  
> Baseline: **DRAFT / NOT ACTIVATED** — đây là scaffold kỹ thuật, không phải Dev-Ready.

## 1. Phân hệ nghiệp vụ (theo tài liệu)

| Module | Nghiệp vụ chính (MVP Core) | Feature ID tham chiếu |
| --- | --- | --- |
| **Candidate** | OTP/login; tìm/lọc việc; chi tiết tin; CV Builder 10 mẫu + upload; lưu việc; ứng tuyển + snapshot; theo dõi hồ sơ; thông báo; privacy/consent | CAND-01…10, CAND-X* |
| **Employer** | Đăng ký DN; KYC; HR/RBAC; đăng tin/sửa tin (revision); pipeline CV; mở liên hệ (consent+quota); phỏng vấn; billing gói | EMP-01…12 |
| **Admin CMS** | Duyệt KYC; duyệt tin/revision; risk; kích hoạt thanh toán thủ công; audit; support | ADM-* |
| **Billing** | Free/Paid; order chuyển khoản; evidence; Admin activate; entitlement/quota | BILL-* / T07 |
| **Integration** | OpenID/H5; Chat deeplink; Meeting link; 3 kênh notify; OA/Community share link | INT-* (MVP Assist / EXTERNAL) |
| **System** | Session, audit, analytics Jobs | SYS-* |

## 2. Quy tắc nghiệp vụ đã mã hóa ở API

| Rule | Mô tả | API hiện tại |
| --- | --- | --- |
| W2-01 | SĐT Candidate ≠ Employer (tách account type) | OTP verify |
| W2-04 | KYC verified trước tin public đầu | `POST /api/jobs` |
| W2-09 | CV search mặc định private | `POST /api/cvs/me` |
| W2-11 | 1 application / (candidate, job) | `POST /api/applications` |
| Q17 / BR-06 | CV snapshot bất biến sau nộp | snapshot JSON copy |
| B-05 | Tin published vẫn hiện khi revision pending | `POST /api/jobs/:id/revisions` |
| W2-21 | Order/evidence **không** auto-activate | billing + CMS activate |
| T08 | Tammi Chat/OpenID/Meeting chưa Verified | stub / chưa UI |

## 3. Mapping Client ↔ API (cập nhật ngày 26/11/2026)

| Nghiệp vụ | Client UI | API | Trạng thái |
| --- | --- | --- | --- |
| Đăng nhập / Đăng ký OTP | `AuthModal` + Header session | `/api/auth/otp/*`, `/api/auth/me` | **Đã nối** |
| Đăng xuất | Header / Employer header | clear token local | **Đã nối** |
| Tìm việc (keyword/city) | Hero search → FeaturedJobs | `GET /api/jobs?keyword&city` | **Đã nối** |
| Việc làm nổi bật | FeaturedJobs | `GET /api/jobs` (+ fallback mock nếu API down) | **Đã nối** |
| Lưu việc | FeaturedJobs heart | `POST/DELETE /api/cvs/saved-jobs/:jobId` | **Đã nối** (cần login Candidate) |
| Profile ứng viên (tạo/cập nhật) | `/ho-so` + click SĐT trên header | `GET/PUT /api/candidates/me` | **Đã nối** (tên, NS, giới tính, ngành, địa điểm, lương…) |
| Hồ sơ đã nộp / CV của tôi | `CandidateWorkbench` | `/api/applications/me`, `/api/cvs/me` | **Đã nối** (hiện khi login Candidate) |
| Chi tiết tin full page | — | `GET /api/jobs/:id` | API có, **chưa màn riêng** |
| Nộp hồ sơ (apply) | — | `POST /api/applications` | API có, **chưa UI apply** |
| CV Builder 10 mẫu | `/mau-cv` chọn mẫu + `/tao-cv/:id` form/preview | `/api/cvs/templates`, `POST/PATCH /api/cvs/me` | **Đã nối** (Draft/Ready) |
| Employer KYC / đăng tin | `/tuyendung/dang-tin` + nút trên header NTD | `POST /api/jobs`, `GET /api/jobs/employer/mine` | **Đã nối** form tạo tin |
| CMS moderation | `/cms` (UI riêng) | `/api/admin/*`, `/api/auth/cms/login` | **Đã nối** dashboard/KYC/jobs/orders |
| CMS tin nổi bật (trang chủ) | `/cms` tab **Tin nổi bật** | `GET/POST/PATCH /api/admin/jobs` | **Đã nối** thêm/sửa/ẩn-hiện Published |
| CMS thương hiệu Pro (theo ngành) | `/cms` tab **Thương hiệu nổi bật** | `GET /api/brands`, `*/brands/admin` | **Đã nối** CRUD + lọc ngành |
| Billing order | — | `/api/billing/*` | API có, **chưa UI** |
| Tammi SSO/Chat/Meeting | — | EXTERNAL | **Chưa làm** |

## 4. Luồng chuẩn đã chạy được end-to-end (hiện tại)

```
Guest → xem GET /api/jobs trên homepage
Candidate OTP login → tạo/cập nhật profile + xem CV + applications
Candidate → lưu việc (saved-jobs)
Employer OTP login → session + tenant id (X-Employer-Id)
CMS (API only) → duyệt KYC/tin/order
```

## 5. Việc nên làm tiếp (ưu tiên)

1. **P0 UI Apply** — chọn CV + nộp + hiện confirmation code (CAND-05)
2. **P0 Job detail page** — `/jobs/:id` (CAND-03)
3. ~~**P0 CV list/create Ready**~~ — `/mau-cv` + `/tao-cv/:id` đã nối API (CAND-04)
4. **P1 Employer portal forms** — KYC submit + tạo tin (EMP-02/04)
5. **P1 CMS minimal** — queue KYC/jobs (ADM)
6. **P2** Integration Tammi khi có contract

## 6. Link chạy local

| Surface | URL |
| --- | --- |
| Client Jobs | http://localhost:5174/tammi_cv/ *(cần dấu `/` cuối)* |
| **Hồ sơ ứng viên** | http://localhost:5174/tammi_cv/ho-so |
| **CV của tôi** | http://localhost:5174/tammi_cv/cv-cua-toi |
| **Mẫu CV / Tạo CV** | http://localhost:5174/tammi_cv/mau-cv |
| Employer | http://localhost:5174/tammi_cv/tuyendung |
| **Quản trị tin NTD (client)** | http://localhost:5174/tammi_cv/tuyendung/tin-dang |
| **Đăng tin NTD** | http://localhost:5174/tammi_cv/tuyendung/dang-tin |
| **CMS (riêng)** | http://localhost:5174/tammi_cv/cms |
| API | http://localhost:4000 |
| Demo Candidate | `0901112233` / OTP `123456` |
| Demo Employer | `0902223344` / OTP `123456` |
| Demo CMS | `+84900000000` / `Admin@123` |
