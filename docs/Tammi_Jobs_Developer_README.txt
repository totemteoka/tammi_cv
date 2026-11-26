================================================================================
TAMMI JOBS — DEVELOPER DOCUMENTATION README
================================================================================
Tên file         : README.txt / Tammi_Jobs_README.txt
Phiên bản README : 1.0 — 26/11/2026
Phạm vi kiểm kê : Google Drive / TAMMI JOBS / DOCS và các thư mục con truy cập được
Root Drive      : https://drive.google.com/drive/folders/16nE_VJRfmMksAJuGyEoqiOE43oYHaDxq
DOCS            : https://drive.google.com/drive/folders/1Ac5r124H3IoeXjeIePJhwkYY_R7zCBPO
Đối tượng       : Developer, Tech Lead, QA, UI Designer, BA, Product Owner
Mục đích        : Giải thích nội dung, vị trí, thứ tự đọc, cách tra cứu và trạng thái
                  của các tài liệu. README KHÔNG phải một baseline mới.

QUAN TRỌNG
- Không có tài liệu FSD hoặc thiết kế nào trong tập đã kiểm tra được mặc nhiên
  coi là phê duyệt triển khai/kiến trúc/API production.
- Product Baseline: DRAFT / NOT ACTIVATED.
- Gate 01 (T01): REVISION REQUIRED.
- Gate 03 (T09): BLOCKED FOR FULL MVP DEVELOPMENT READINESS.
- Figma Final UI: chưa có bằng chứng đã thực hiện/phê duyệt trong T15.
- Không sửa, di chuyển, đổi tên hay cập nhật file nào trên Drive khi tạo README này.
- Các chỉ số dưới đây được đọc từ T02, T09, T11, T15; KHÔNG phải kết quả UAT.

================================================================================
01. NÊN ĐỌC THEO THỨ TỰ NÀO?
================================================================================

BƯỚC 1 — HIỂU PHẠM VI VÀ NHỮNG VẤN ĐỀ CÒN MỞ
  1) T01 Baseline Review Report và Issue Register: những điểm còn thiếu/chưa duyệt.
  2) T02 Master Feature List: đầu mối tra Feature ID, module, release, decision.
  3) T09 FSD Master Review Report + Traceability XLSX: mức sẵn sàng phát triển,
     thiếu coverage, các issue/dependency đang chặn triển khai.

BƯỚC 2 — HIỂU QUY TẮC XUYÊN HỆ THỐNG
  4) T03 FSD Foundation: actor, role, RBAC, entity, states, Business Rules.
  5) T03 RBAC Matrix và Data Dictionary: gợi ý mô hình dữ liệu/phân quyền ở
     mức logic; Open/Proposed phải được phê duyệt trước khi cố định schema.

BƯỚC 3 — ĐỌC FSD ĐÚNG PHÂN HỆ
  6) T04 Candidate FSD           — Ứng viên, CV, tìm việc, ứng tuyển.
  7) T05 Employer FSD            — Doanh nghiệp, HR, đăng tin, CV, pipeline.
  8) T06 Admin CMS FSD           — KYC, duyệt tin, tài khoản, quyền, vận hành.
  9) T07 Billing FSD             — Gói dịch vụ, quota, chuyển khoản, activation.
 10) T08 Integration FSD         — OpenID, H5, Chat, Meeting, Notification,
                                  OA/Community theo khả năng thực tế.

BƯỚC 4 — ĐỌC NGUỒN UI (CHO FRONTEND / QA)
 11) T10 UI/UX Guideline + Token Sheet (đều PROPOSED).
 12) T11 Screen Inventory + Screen Detail Spec + Navigation Maps.
 13) T12/T13/T14 chỉ là MOCKUP THAM CHIẾU, chưa duyệt thành Final UI.
 14) T15 Designer Handoff Guide + Screen Tracker + Figma checklist.

Trình tự làm việc theo ticket:
  Feature ID (T02) -> Business Rule/Decision (T02/T03) -> Use Case/FSD
  (T04-T08) -> Screen ID (T11) -> Diagram -> Acceptance Criteria/UAT
  (module workbook) -> T09 Issue/Dependency -> Phê duyệt/kiểm thử.

================================================================================
02. TÓM TẮT SẢN PHẨM ĐỂ DEV KHÔNG HIỂU SAI
================================================================================

- Tammi Jobs là nền tảng tuyển dụng: Candidate, Employer Portal, Admin CMS,
  Billing. Có website responsive độc lập và trải nghiệm H5 trong Tammi.
- Wiinvent là chủ dịch vụ theo lựa chọn sản phẩm; pháp nhân, quyền dữ liệu và
  quy trình pháp lý/chia sẻ dữ liệu phải có xác nhận ngoài bộ FSD.
- Recruitment Core phải hoạt động độc lập. Tammi Chat, Meeting, OA, Community
  là tiện ích kết nối BỔ TRỢ, không phải điều kiện ứng tuyển/đăng tin.
- Candidate: MVP có đúng 10 mẫu CV Builder; CV có thể upload và lưu nhiều bản;
  CV tìm kiếm bên ngoài mặc định private; ứng tuyển phải gắn CV; lưu CV snapshot;
  không nộp trùng cùng posting; không có chức năng rút hồ sơ như action thường.
- Employer: tài khoản/SĐT Candidate và Employer tách biệt; multi-HR/multi-location;
  KYC trước lần đăng tin công khai đầu; tin đầu phải kiểm duyệt; tin tiếp theo
  được công khai nếu đạt risk check; sửa tin đã công khai phải duyệt lại trong
  khi bản cũ tiếp tục hiển thị; thời hạn tin gốc là 30 ngày từ lần đăng đầu.
- Employer chỉ được xem/mở liên hệ CV nếu đáp ứng consent + entitlement/quota.
- Billing MVP: Free/Paid + chuyển khoản + Admin đối soát/kích hoạt thủ công.
  Tạo Order hoặc tải chứng từ KHÔNG tự kích hoạt gói. Mọi mức giá/quota chưa
  chốt phải là TBD. Thanh toán online tự động thuộc Phase 2.
- OA/Community MVP: chia sẻ/copy link tin công khai; tích hợp đăng bài tự động
  và các kết nối sâu chỉ thuộc Phase 2. AI Matching nâng cao là Phase 2; MVP
  dùng gợi ý việc làm dựa trên luật (rule-based).
- Chưa có API/SDK Tammi xác minh trong tập nguồn được kiểm tra: KHÔNG giả định
  có sẵn endpoint, token, deep link, notification channel, Meeting API hay SLA.

================================================================================
03. NHỮNG NGUỒN THẨM QUYỀN CHƯA THẤY TRONG CÂY DRIVE ĐÃ KIỂM KÊ
================================================================================

CHƯA TÌM THẤY các bản gốc riêng biệt sau trong DOCS và thư mục con đã liệt kê:
  - Tammi Jobs Product Baseline v1.3 Draft
  - Business Decision Log v1.3
  - BRD v1.2 Approved / Workshop01 Amendments
  - Biên bản gốc riêng biệt cho 44 Q, 14 B-01..B-14, 28 W2/BL

Một số FSD có trích dẫn/tóm tắt nguồn trên, nhưng KHÔNG thay thế được việc
kiểm tra tài liệu nguyên bản. Dev/BA nên yêu cầu bổ sung vào thư mục nguồn
thẩm quyền trước khi quyết định các điểm còn mâu thuẫn hoặc triển khai P0.
Không suy ra việc thiếu trong cây thư mục đồng nghĩa tài liệu chưa tồn tại.

================================================================================
04. DANH MỤC TÀI LIỆU CHÍNH (THEO TASK)
================================================================================

Quy ước đường dẫn: tất cả đường dẫn dưới đây là TƯƠNG ĐỐI với thư mục DOCS.
*.docx = tài liệu đọc; *.xlsx = dữ liệu truy vết/ma trận/UAT;
*.mmd = Mermaid source; *.png = ảnh tham khảo; *.html = giao diện mẫu.

[T01 — BASELINE REVIEW / GOVERNANCE]
  Tammi_Jobs_T01_Baseline_Review_Report_v1.0_2026-11-25.docx
      Phân tích chất lượng baseline, authority, override và Gate 01.
      Kết luận: REVISION REQUIRED; không kích hoạt baseline.
  Tammi_Jobs_T01_Issue_Approval_Register_v1.0_2026-11-25.xlsx
      Danh sách 28 vấn đề, evidence/sign-off, trạng thái Open/External,
      ma trận quyết định và khuyến nghị người chịu trách nhiệm.

[T02 — MASTER FEATURE LIST]
  Tammi_Jobs_T02_Master_Feature_List_v1.2_DRAFT_2026-11-25.xlsx
      BACKLOG/TRUY VẾT TỔNG. 165 dòng feature (84 cũ + 81 BA decomposition),
      54/54 BRD parent, 86 quyết định, module, MVP/Phase 2, dependencies,
      test acceptance sơ bộ. Dùng mã Feature ID làm khóa tra cứu.
      BA decomposition KHÔNG đồng nghĩa yêu cầu mới đã được duyệt.

[T03 — FSD FOUNDATION]
  Tammi_Jobs_T03_FSD_Foundation_v1.0_DRAFT_2026-11-25.docx
      Actor/persona/role, domain entities, rule catalog, state machines,
      nguyên tắc mã FSD và cách viết Use Case/Acceptance Criteria.
  Tammi_Jobs_T03_RBAC_Matrix_v1.0_DRAFT_2026-11-25.xlsx
      Ma trận phân quyền nhiều actor/role và các quyền thao tác logic.
      Chi tiết permission chưa khóa là PROPOSED/OPEN.
  Tammi_Jobs_T03_Data_Dictionary_v1.0_DRAFT_2026-11-25.xlsx
      Danh mục entity, field, kiểu nghiệp vụ, required/validation, ownership
      dữ liệu; không coi đây là physical DB schema đã được duyệt.
  Tammi_Jobs_T03_Editable_Mermaid_Diagrams_v1.0/
      10 *.mmd: domain relationships; employer KYC; job posting/revision;
      application/interview/order-payment states; application, job-edit,
      bank-transfer sequences; README giải thích sử dụng.

[T04 — CANDIDATE]
  Tammi_Jobs_T04_Candidate_FSD_v1.0_DRAFT_2026-11-25.docx
      27 Use Case: account, profile, CV Builder 10 mẫu, upload, privacy,
      tìm/lọc/gợi ý việc, lưu tin, ứng tuyển/snapshot, tracking, notification,
      Tammi Chat/Meeting; validation, errors, rights và Acceptance Criteria.
  Tammi_Jobs_T04_Candidate_Test_Scenario_Matrix_v1.0_DRAFT_2026-11-25.xlsx
      203 test scenarios và traceability từ Feature/UC/AC đến UAT; Not Run.
  Tammi_Jobs_T04_Candidate_Flow_Previews_v1.0.png
      Ảnh preview luồng Candidate; KHÔNG là UI final.
  Tammi_Jobs_T04_Candidate_Editable_Mermaid_Diagrams_v1.0/
      90 *.mmd + INDEX.csv + README.md + previews/; các file ACT_*,
      CAN-ACT-*, CAN-SQ-*, CAN-UF-*, UF_*. Khi diagram tổng hợp mâu thuẫn
      với Use Case, ghi issue và dùng T09 review để quyết định correction.

[T05 — EMPLOYER PORTAL]
  Tammi_Jobs_T05_Employer_FSD_v1.0_DRAFT_2026-11-25.docx
      28 Use Case: employer account, KYC, Owner/Admin/HR/Accountant, multi-site,
      đăng tin đầu/tiếp theo/sửa tin, gia hạn, kho CV, contact unlock,
      pipeline, phân công HR, phỏng vấn, báo cáo, support và billing.
  Tammi_Jobs_T05_Employer_UAT_Matrix_v1.0_DRAFT_2026-11-25.xlsx
      195 kịch bản UAT, dữ liệu kiểm thử và feature mapping; Not Run.
  Tammi_Jobs_T05_Mermaid_Editable_v1.0/
      32 *.mmd + README: ACT_EMP_*, UF_EMP_*, SEQ_EMP_*; có concurrency,
      consent, quota, moderation, interview và permission guards.

[T06 — ADMIN CMS]
  Tammi_Jobs_T06_Admin_CMS_FSD_v1.0_DRAFT_2026-11-25.docx
      31 Use Case: quản trị nội bộ, KYC, duyệt tin/bản sửa, risk/vi phạm,
      privacy request, thanh toán thủ công, helpdesk, audit, report, config.
  Tammi_Jobs_T06_CMS_RBAC_Matrix_v1.0_DRAFT_2026-11-25.xlsx
      CMS permission / separation of duties và quản trị dữ liệu nhạy cảm.
      Super Admin KHÔNG mặc định có quyền xem raw CV/KYC/Chat.
  Tammi_Jobs_T06_Admin_CMS_UAT_Checklist_v1.0_DRAFT_2026-11-25.xlsx
      248 kịch bản UAT; Not Run.
  Tammi_Jobs_T06_Editable_Mermaid_Diagrams_v1.0/Mermaid/
      47 sơ đồ *.mmd + README: User Flow, Activity, Sequence CMS. Các
      tác vụ tự động tách khỏi hành động Admin và có nhánh deny/retry/audit.

[T07 — PACKAGE, ENTITLEMENT & BILLING]
  VỊ TRÍ HIỆN TẠI: không nằm trực tiếp DOCS; nằm trong T09 bản nguồn giữ nguyên:
  Tammi_Jobs_T09_FSD_Master_Review_Pack_v1.0_2026-11-26/
    02_SOURCE_UNCHANGED/
      Tammi_Jobs_T07_Billing_FSD_v1.0_DRAFT_2026-11-26.docx
      Tammi_Jobs_T07_Package_Entitlement_UAT_v1.0_DRAFT_2026-11-26.xlsx
      FSD: 26 Use Case về Free/Paid, order/payment/subscription/entitlement,
      chuyển khoản, đối soát, activation, quota/expiry, sai lệch/audit.
      XLSX: Package Matrix với giá và hạn mức TBD, 234 UAT Not Run,
      state/rule/dependency và Finance/Legal validation.
  Bộ Mermaid T07 KHÔNG thấy là thư mục độc lập trong cây DOCS đã kiểm kê.
      Kiểm tra T09 diagram review pack/nội dung nguồn khi cần file sequence.

[T08 — TAMMI ECOSYSTEM INTEGRATION]
  Tammi_Jobs_T08_Integration_FSD_v1.0_DRAFT_2026-11-26.docx
      26 Use Case: OpenID, WebView, Chat, lịch/Meeting link, ba kênh
      thông báo, OA/Community share-link, fallback khi Tammi không khả dụng.
  Tammi_Jobs_T08_API_SDK_Dependency_UAT_Register_v1.0_DRAFT_2026-11-26.xlsx
      Capability Matrix, 39 câu hỏi API/SDK, 18 dependencies, 182 UAT;
      tất cả capability bên ngoài chưa có bằng chứng Verified.
  Tammi_Jobs_T08_Integration_Overview_PROPOSED.png
      Sơ đồ context/luồng kết nối mang tính PROPOSED.
  Tammi_Jobs_T08_Editable_Mermaid_Diagrams_v1.0/
      36 file *.mmd + README; các file 01_context..36_seq.., phục vụ
      tham chiếu logic, không phải hợp đồng endpoint chính thức.
  LƯU Ý CẤU TRÚC: thư mục này còn chứa bốn file T15, xem mục T15.

[T09 — MASTER REVIEW / DEVELOPMENT GATE]
  Tammi_Jobs_T09_FSD_Master_Review_Pack_v1.0_2026-11-26/
    01_T09_REVIEW/
      Tammi_Jobs_T09_FSD_Master_Index_Review_Report_v1.0.docx
          Phân tích audit chéo T02–T08, trạng thái từng module, Gate 03.
      Tammi_Jobs_T09_Traceability_Review_Report_v1.0.xlsx
          165 feature, 138 Use Case, 1.062 UAT, 48 issues, dependencies,
          UAT/diagram index và kết quả Gate; nguồn ưu tiên cho kiểm toán.
      Tammi_Jobs_T09_Synchronized_Mermaid_Review_Pack_v1.0.zip
          Chứa sơ đồ gốc + review overlay; đọc README/manifests.
      Tammi_Jobs_T09_Synchronized_Mermaid_Review_Pack_v1.0/
          SOURCE_UNMODIFIED/, T09_REVIEW_OVERLAYS/, DIAGRAM_MANIFEST.csv,
          README.txt. 243 sơ đồ gốc, 8 overlay review (không thay thế nguồn).
    02_SOURCE_UNCHANGED/
      15 bản sao tài liệu T02–T08 được giữ lại để audit; trùng tên với
      một số file ở thư mục DOCS cấp đầu. KHÔNG giả định các bản sao đã
      được kiểm tra hash trùng tuyệt đối khi làm README.
  Gate 03: BLOCKED cho toàn bộ MVP, không có bằng chứng hoàn thành UAT.
  Theo T09: 140/165 feature có direct UC mapping; 25 không có liên kết
  trực tiếp (15 System, 10 Integration), trong đó 21 thuộc MVP.

[T10 — UI/UX GUIDELINE]
  Tammi_Jobs_T10_UIUX_Guideline_v1.0_DRAFT_2026-11-26.docx
      Nguyên tắc UX, 2 visual direction, Web/H5 + Employer + CMS, accessibility,
      component states, handoff. Option A — Career Clarity chỉ là PROPOSED.
  Tammi_Jobs_T10_Design_Tokens_v1.0_PROPOSED_2026-11-26.xlsx
      Token màu, type, spacing, grid, responsive, components, Figma rules,
      microcopy/QA; chưa được Design Lead/PO chốt.
  Tammi_Jobs_T10_Component_Reference_Proposed.png
      Ví dụ component; ảnh không phải Figma component editable.

[T11 — SCREEN INVENTORY & SCREEN DETAILS]
  Tammi_Jobs_T11_Screen_Inventory_v1.0_DRAFT_2026-11-26.xlsx
      121 UI items: 87 full pages, 25 dialog/sheet, 3 transition,
      1 reusable state, 5 concept Phase 2. Screen ID, Persona, Feature/UC,
      CTA, permission, UI state, priorities, navigation/mockup wave.
  Tammi_Jobs_T11_Screen_Detail_Spec_v1.0_DRAFT_2026-11-26.docx
      Thuyết minh nội dung các Screen ID, entry/exit, fields, CTA,
      validation, states, screen dependency.
  Tammi_Jobs_T11_Editable_Navigation_Maps_v1.0/Navigation_Maps/
      Candidate_Navigation, Employer_Navigation, CMS_Navigation,
      Tammi_Extension_Navigation: mỗi nhóm có .mmd, .dot, .svg, .png;
      README.txt hướng dẫn đọc; route là PROPOSED.

[T12 — CANDIDATE MOCKUP WAVE 01]
  Tammi_Jobs_T12_Candidate_Mockup_Review_Checklist_v1.0.xlsx
  Tammi_Jobs_T12_Wave1_Design_Review_Notes_v1.0.docx
  Tammi_Jobs_T12_Candidate_Wave01_Review_Pack_v1.0/
    Desktop/ : TJ-C-001, TJ-C-002, TJ-C-003, TJ-C-014 (*.png)
    Mobile_H5/: đúng 4 ID đó, bản *.png responsive
    Overview/ : Wave01_Desktop_Overview.png, Wave01_Mobile_Overview.png
    Review/   : Notes + Checklist (bản nằm trong pack)
    README.txt
      Trang chủ; kết quả tìm kiếm; chi tiết tuyển dụng; chọn CV ứng tuyển.
      Đây là ảnh/UI tham chiếu, CHƯA phải Final UI được duyệt.

[T13 — EMPLOYER MOCKUP WAVE 01]
  Tammi_Jobs_T13_Employer_Wave01_Design_Notes_v1.0.docx
  Tammi_Jobs_T13_Employer_Mockup_Review_Checklist_v1.0.xlsx
  Tammi_Jobs_T13_Employer_Wave01_Mockup_Review_Pack_v1.0_2026-11-26/
    01_Employer_Mockups/
      TJ-E-004 KYC; TJ-E-006 Dashboard; TJ-E-007 Company Profile;
      TJ-E-011 Job List; TJ-E-012 Create Job.
      Mỗi ID có .html + Desktop.png + Mobile_H5.html/.png.
      Tổng hợp Desktop/Mobile và UI_States_Reference_Proposed; README.
    02_Review_Documents/ : Notes, Checklist.
      Dữ liệu mẫu, visual proposed, chưa duyệt thành Figma final.

[T14 — ADMIN CMS MOCKUP WAVE 01]
  Tammi_Jobs_T14_CMS_Wave01_Review_Checklist_v1.0_DRAFT_2026-11-26.xlsx
  Tammi_Jobs_T14_CMS_Wave01_Designer_Review_Notes_v1.0_DRAFT_2026-11-26.docx
  Tammi_Jobs_T14_Admin_CMS_Wave01_Mockup_Review_Pack_v1.0_2026-11-26/
    01_Mockups/
      TJ-A-002 Dashboard; TJ-A-003 KYC queue; TJ-A-004 KYC decision;
      TJ-A-005 moderation queue; TJ-A-006 job decision;
      TJ-A-007 revision comparison. Mỗi màn .html + .png.
      Decision_Confirmation_States (.html/.png), UI_States_Reference
      (.html/.png), Wave01_CMS_Overview.png, README.txt.
    02_Designer_Notes/ : ghi chú duyệt design.
    03_Review_Checklist/ : tiêu chí nghiệm thu mockup.
      Chỉ dùng dữ liệu minh họa; không tự mở quyền dữ liệu nhạy cảm.

[T15 — UI DESIGNER HANDOFF]
  Tammi_Jobs_T15_UI_Designer_Handoff_Review_Pack_v1.0_2026-11-26/
    Reference_PNG/
      Candidate/: 10 ảnh (4 screen IDs x 2 nền tảng + 2 overview).
      Employer/: 13 ảnh (5 screen IDs x 2 nền tảng + state/overview).
      Admin_CMS/: 9 ảnh (6 screen IDs + state/overview).
  BỐN FILE T15 HIỆN NẰM TRONG THƯ MỤC T08 MERMAID, KHÔNG NẰM TRONG T15:
  Tammi_Jobs_T08_Editable_Mermaid_Diagrams_v1.0/
    Tammi_Jobs_T15_UI_Designer_Handoff_Guide_v1.0_DRAFT_2026-11-26.docx
      Design Brief 3 phân hệ, quy trình review, CR, Figma handoff.
    Tammi_Jobs_T15_Design_Screen_Tracker_v1.0_DRAFT_2026-11-26.xlsx
      121 design tasks đang Not Started; 0 final UI Approved, 363 UI QA rows.
    Tammi_Jobs_T15_Figma_Structure_QA_Checklist_v1.0_DRAFT_2026-11-26.docx
      Page structure, Auto Layout, responsive, variants, review gates.
    Tammi_Jobs_T15_Figma_Structure_Editable_v1.0.md
      Figma page/frames/components/naming cấu trúc ở dạng văn bản.
  VỊ TRÍ ĐẶT FILE T15 CẦN SẮP XẾP LẠI NẾU NHÓM ĐỒNG Ý; README KHÔNG DI CHUYỂN.

================================================================================
05. HƯỚNG DẪN THỰC HIỆN CHO TỪNG NHÓM DEV
================================================================================

BACKEND / SOLUTION ARCHITECT
  Đọc T02 + T03 + T05/T06/T07 + T08 + T09. Kiểm tra:
  tenant isolation; account SĐT riêng; permissions & sensitive data; job
  revision versioning; immutable CV snapshot; application uniqueness;
  consent/quota atomicity; audit/idempotency; payment maker/checker;
  dependencies API Tammi. T03 state và data dictionary chỉ logical PROPOSED.

FRONTEND — CANDIDATE (WEB/H5)
  Đọc T04 + T11 Candidate + T10 + T12. Cần UI default/loading/empty/error,
  permission, expired/offline; guest job search; login when applying;
  CV Builder 10 templates; upload/snapshot/duplicate prevention.

FRONTEND — EMPLOYER
  Đọc T05 + T11 Employer + T10 + T13. Chú trọng status KYC/tin;
  bản sửa chờ duyệt; HR role/tenant; pipeline; CV consent & quota;
  job expiry; meeting link/fallback.

FRONTEND — CMS
  Đọc T06 + RBAC CMS + T11 CMS + T10 + T14. Chú trọng permission
  checks ở backend, masking PII/KYC; audit; concurrency moderation;
  reason/confirmation; admin actions tách automated tasks.

BILLING TEAM
  Đọc T07 FSD và Matrix trong T09/02_SOURCE_UNCHANGED, T05/06,
  T09 blockers; yêu cầu Finance chốt giá, quota, invoice/refund/legal
  entity trước khi triển khai trạng thái thật. Online gateway Phase 2.

INTEGRATION TEAM
  Đọc T08 FSD + API/SDK Register + Mermaid T08 + T09. Hiện không có
  bằng chứng API Verified; phải lấy docs/sandbox từ Tammi và xác nhận
  privacy/consent, fallback; Core không được dừng nếu tiện ích lỗi.

QA / TEST
  Đọc T09 Traceability và workbook UAT cho module tương ứng.
  UAT trong T04–T08 đều Not Run. Không đánh Pass/Dev-Ready chỉ vì có
  Use Case hoặc sơ đồ. Truy vết Test ID với Feature/Story/UC/AC.

UI DESIGNER
  Đọc T10 + T11 + T12–T14 + T15. Tất cả mockup là reference;
  không lấy ảnh PNG làm component Figma editable, không đánh dấu
  Not Started thành Done. Visual Option A là Proposed.

================================================================================
06. VẤN ĐỀ CẦN ĐƯỢC GIẢI QUYẾT TRƯỚC KHI NHẬN DEV-READY
================================================================================

Theo T09 (kết quả kiểm toán tài liệu, chưa kiểm thử hệ thống):
  - 165 Feature IDs, 138 Use Cases, 1.062 UAT records (Not Run).
  - 140/165 Feature IDs có liên kết UC trực tiếp.
  - 25/165 thiếu liên kết UC trực tiếp; gồm 15 System và 10 Integration;
    21 trong số đó thuộc MVP.
  - 243 Mermaid source + 8 overlay review; không phải bộ diagram Approved.
  - 48 vấn đề tổng hợp (28 kế thừa T01 + 20 vấn đề T09 bổ sung).
  - Candidate, Employer, CMS cần sửa; Billing/Integration/System bị Blocked.
  - FSD Foundation cũng Needs Revision.

Các nhóm phụ thuộc:
  [OPEN] Rule chưa rõ; chi tiết RBAC, state enum, validation, quotas.
  [EXTERNAL] Legal/DPO/Finance; OpenID/API Tammi; SLA; dữ liệu nhạy cảm.
  [PROPOSED] Logical schema, sequence/service labels, UI route, design token.
  [APPROVED BUSINESS] Chỉ các lựa chọn nghiệp vụ được ghi nhận có thẩm quyền;
                      không đồng nghĩa Dev-Ready hoặc Baseline ACTIVE.

Vui lòng lập ticket correction và gắn mã Feature/UC/BR/Screen/Issue gốc.
Không xóa lịch sử quyết định cũ; khi có chồng chéo dùng decision owner
chốt với bằng chứng, rồi cập nhật source-of-truth qua quy trình phê duyệt.

================================================================================
07. GHI CHÚ VỀ CẤU TRÚC FOLDER / FILE LẶP
================================================================================

A. Ở DOCS cấp đầu đang có 39 mục (28 file + 11 thư mục) tại thời điểm đọc.
   Thư mục con chứa nhiều file Mermaid và mockup; README này nhóm theo
   nghiệp vụ và mẫu tên để Dev tìm nhanh, không liệt kê lặp hàng trăm
   biến thể diagram trong phần mô tả chính.

B. Bản sao có cùng tên nằm trong T09/02_SOURCE_UNCHANGED và ngoài DOCS.
   Chưa chạy checksum để kết luận hai bản giống nhau tuyệt đối; dùng một
   đường dẫn nhất quán và giữ nguồn tham chiếu trong ticket.

C. T07 Billing FSD và Package Matrix hiện tìm thấy ở T09/02_SOURCE_UNCHANGED,
   không ở cấp đầu DOCS. T15 Word/XLSX/MD đang nằm trong thư mục Mermaid T08.
   Đây là lưu ý sắp xếp, KHÔNG phải chỉ dẫn tự di chuyển khi chưa được duyệt.

D. `*.mmd` là source Mermaid, `*.dot` là source Graphviz, `.svg/.png`
   là ảnh sơ đồ, `.html` là bản mockup tham chiếu. Không nhầm với backend
   source code hoặc API SDK thật. Mọi URL/file mẫu trong mockup là sample.

E. Bộ nguồn quản trị chính (Baseline v1.3 / Decision Log / BRD v1.2) cần
   được bổ sung hoặc chỉ rõ vị trí khi BA/PO tiến hành xác nhận yêu cầu.

================================================================================
08. LINK TRUY CẬP NHANH (DRIVE)
================================================================================

[DOCS root]
https://drive.google.com/drive/folders/1Ac5r124H3IoeXjeIePJhwkYY_R7zCBPO

[T02 Master Feature List]
https://docs.google.com/spreadsheets/d/1Ykqq8XX5WVuT-eXYyHW9aOjXM3yB4BEU/edit

[T03 FSD Foundation]
https://docs.google.com/document/d/1hSzGr97xjE1uMRJq9uooIJQKGNArnX7U/edit

[T04 Candidate FSD]
https://docs.google.com/document/d/1w7GSsnrdbH4oO6aDf_W70batENgiFO-n/edit

[T05 Employer FSD]
https://docs.google.com/document/d/18WgTjg7u8MY8yWeDHg60EHdxdLICfkyA/edit

[T06 CMS FSD]
https://docs.google.com/document/d/1eD3g64zQ2hfHq93BHaByMuJ19BubiaNA/edit

[T07 Billing FSD — bản trong T09 source]
https://docs.google.com/document/d/1v7r2MHTlWilje7k6fFLx2oxJYuI6e46C/edit

[T08 Integration FSD]
https://docs.google.com/document/d/1_0FHde-pxsCazc2nqBXYf6OHwe6fzrL3/edit

[T09 FSD Master Review]
https://docs.google.com/document/d/1K8DkhK2W9DlqFhOl6iElfB2S-fMJdbwE/edit

[T09 Traceability Register]
https://docs.google.com/spreadsheets/d/1ZDUsUusD3jJAQaUVasfyvNlt0ibDuCtf/edit

[T10 UI/UX Guideline]
https://docs.google.com/document/d/1m8C_Rkn4jUP-YtZFCpiNWVGbTELmeJpD/edit

[T11 Screen Inventory]
https://docs.google.com/spreadsheets/d/1xzrByh9D2ngMACEzv_GNcHvXSFujZgbg/edit

[T15 Design Screen Tracker — hiện trong thư mục Mermaid T08]
https://docs.google.com/spreadsheets/d/1EH5n3KNyL4KmEGIEuJ1RMKr019qUwBEL/edit

================================================================================
09. THẨM QUYỀN VÀ PHẠM VI KIỂM TRA CỦA README
================================================================================

Đã kiểm tra bằng quyền truy cập Google Drive: danh sách DOCS và các nhánh
T03–T15; đã đọc trực tiếp các tài liệu trục chính T01–T11 và T15, cùng
một số bảng nguồn liên quan. Tên và số lượng assets ở các folder con
được đối chiếu bằng danh sách file. Không mở thủ công tất cả ảnh PNG,
HTML, Mermaid để đánh giá độ chính xác logic/visual từng asset; việc đó
phải thực hiện qua UI review / FSD QA theo từng task.

Đây là tài liệu định tuyến và giải thích, KHÔNG xác minh việc mã nguồn đã
được triển khai, API đã hoạt động, quyền dữ liệu đã được ký duyệt hay UAT
đã thực thi. Những tình huống chưa được nguồn xác nhận phải ghi TBD.

KẾT THÚC README — TAMMI JOBS / DEVELOPER DOCUMENTATION
================================================================================
