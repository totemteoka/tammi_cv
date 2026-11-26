export type QuizOption = { label: string; value: string }
export type QuizQuestion = { id: string; text: string; options: QuizOption[]; dim?: string }

export const mbtiQuestions: QuizQuestion[] = [
  {
    id: 'e1',
    dim: 'EI',
    text: 'Cuối tuần bạn thường thấy mình…',
    options: [
      { label: 'Muốn gặp gỡ bạn bè, sự kiện đông người', value: 'E' },
      { label: 'Muốn ở nhà, đọc sách hoặc làm việc một mình', value: 'I' },
    ],
  },
  {
    id: 'e2',
    dim: 'EI',
    text: 'Khi làm việc nhóm, bạn…',
    options: [
      { label: 'Thích thảo luận và brainstorm cùng mọi người', value: 'E' },
      { label: 'Thích suy nghĩ kỹ trước rồi mới chia sẻ', value: 'I' },
    ],
  },
  {
    id: 'e3',
    dim: 'EI',
    text: 'Năng lượng của bạn được nạp khi…',
    options: [
      { label: 'Tương tác với người khác', value: 'E' },
      { label: 'Có không gian riêng yên tĩnh', value: 'I' },
    ],
  },
  {
    id: 's1',
    dim: 'SN',
    text: 'Khi học điều mới, bạn ưu tiên…',
    options: [
      { label: 'Thực tế, ví dụ cụ thể, kinh nghiệm', value: 'S' },
      { label: 'Ý tưởng, mô hình, khả năng tương lai', value: 'N' },
    ],
  },
  {
    id: 's2',
    dim: 'SN',
    text: 'Bạn tin tưởng hơn vào…',
    options: [
      { label: 'Những gì đã chứng minh được', value: 'S' },
      { label: 'Trực giác và khả năng nhìn xa', value: 'N' },
    ],
  },
  {
    id: 's3',
    dim: 'SN',
    text: 'Mô tả công việc lý tưởng của bạn…',
    options: [
      { label: 'Rõ quy trình, kết quả đo được', value: 'S' },
      { label: 'Sáng tạo, thay đổi, khám phá', value: 'N' },
    ],
  },
  {
    id: 't1',
    dim: 'TF',
    text: 'Khi quyết định quan trọng, bạn dựa vào…',
    options: [
      { label: 'Logic, dữ liệu, tiêu chí khách quan', value: 'T' },
      { label: 'Giá trị, cảm xúc, ảnh hưởng tới người khác', value: 'F' },
    ],
  },
  {
    id: 't2',
    dim: 'TF',
    text: 'Đồng nghiệp đánh giá bạn là người…',
    options: [
      { label: 'Thẳng thắn, phân tích rõ ràng', value: 'T' },
      { label: 'Thấu cảm, biết lắng nghe', value: 'F' },
    ],
  },
  {
    id: 't3',
    dim: 'TF',
    text: 'Trong xung đột, bạn ưu tiên…',
    options: [
      { label: 'Làm đúng và công bằng', value: 'T' },
      { label: 'Hài hòa và giữ mối quan hệ', value: 'F' },
    ],
  },
  {
    id: 'j1',
    dim: 'JP',
    text: 'Lịch làm việc của bạn…',
    options: [
      { label: 'Có kế hoạch, deadline rõ', value: 'J' },
      { label: 'Linh hoạt, thích ứng theo tình huống', value: 'P' },
    ],
  },
  {
    id: 'j2',
    dim: 'JP',
    text: 'Khi bắt đầu dự án, bạn…',
    options: [
      { label: 'Lập outline và checklist ngay', value: 'J' },
      { label: 'Khám phá nhiều hướng rồi mới chốt', value: 'P' },
    ],
  },
  {
    id: 'j3',
    dim: 'JP',
    text: 'Bạn cảm thấy thoải mái hơn khi…',
    options: [
      { label: 'Mọi thứ được sắp xếp trước', value: 'J' },
      { label: 'Còn nhiều lựa chọn mở', value: 'P' },
    ],
  },
]

export const mbtiProfiles: Record<
  string,
  { name: string; summary: string; careers: string[] }
> = {
  INTJ: {
    name: 'Nhà chiến lược',
    summary: 'Tư duy hệ thống, thích kế hoạch dài hạn và cải tiến quy trình.',
    careers: ['Product Manager', 'Kiến trúc sư phần mềm', 'Chiến lược kinh doanh', 'Data Scientist'],
  },
  INTP: {
    name: 'Nhà logic',
    summary: 'Tò mò, phân tích sâu, thích giải bài toán phức tạp.',
    careers: ['Backend Engineer', 'Nghiên cứu', 'Phân tích dữ liệu', 'Architect'],
  },
  ENTJ: {
    name: 'Nhà điều hành',
    summary: 'Quyết đoán, định hướng mục tiêu và dẫn dắt đội nhóm.',
    careers: ['CEO/Founder', 'Management Consultant', 'Sales Leader', 'Project Director'],
  },
  ENTP: {
    name: 'Người tranh biện',
    summary: 'Nhanh nhạy, thích ý tưởng mới và thử nghiệm.',
    careers: ['Startup', 'Marketing', 'Business Development', 'Innovation'],
  },
  INFJ: {
    name: 'Người che chở',
    summary: 'Sâu sắc, có tầm nhìn và quan tâm giá trị con người.',
    careers: ['HR BP', 'Coach', 'UX Researcher', 'Giáo dục'],
  },
  INFP: {
    name: 'Người lý tưởng',
    summary: 'Sáng tạo, trung thành với giá trị cá nhân.',
    careers: ['Content Creator', 'Designer', 'Psychologist', 'NGO'],
  },
  ENFJ: {
    name: 'Người dẫn dắt',
    summary: 'Truyền cảm hứng, giỏi kết nối và phát triển người khác.',
    careers: ['People Manager', 'Trainer', 'Account Manager', 'Community'],
  },
  ENFP: {
    name: 'Người truyền lửa',
    summary: 'Nhiệt huyết, sáng tạo, thích môi trường năng động.',
    careers: ['Brand Marketing', 'Recruiter', 'Event', 'Product Marketing'],
  },
  ISTJ: {
    name: 'Người trách nhiệm',
    summary: 'Kỷ luật, đáng tin cậy, làm việc có quy trình.',
    careers: ['Kế toán', 'Operations', 'QA', 'Luật / Compliance'],
  },
  ISFJ: {
    name: 'Người bảo vệ',
    summary: 'Tận tâm, hỗ trợ đồng đội và chú ý chi tiết.',
    careers: ['Customer Success', 'Admin', 'Nurse', 'HR Admin'],
  },
  ESTJ: {
    name: 'Người giám sát',
    summary: 'Tổ chức tốt, thực thi mạnh, thích kết quả rõ ràng.',
    careers: ['Operations Manager', 'Project Manager', 'Sales Manager'],
  },
  ESFJ: {
    name: 'Người quan tâm',
    summary: 'Hòa đồng, chu đáo, tạo môi trường làm việc ấm áp.',
    careers: ['HR', 'Teacher', 'Office Manager', 'CSKH'],
  },
  ISTP: {
    name: 'Thợ thủ công',
    summary: 'Thực tế, giải quyết vấn đề nhanh bằng hành động.',
    careers: ['Kỹ sư', 'DevOps', 'Technician', 'Pilot'],
  },
  ISFP: {
    name: 'Nghệ sĩ',
    summary: 'Nhạy cảm thẩm mỹ, thích tự do thể hiện.',
    careers: ['UI Designer', 'Photographer', 'Stylist', 'Content'],
  },
  ESTP: {
    name: 'Người năng động',
    summary: 'Hành động nhanh, thích thử thách và môi trường thực tế.',
    careers: ['Sales', 'Entrepreneur', 'Trader', 'Onsite Lead'],
  },
  ESFP: {
    name: 'Người trình diễn',
    summary: 'Vui vẻ, linh hoạt, giỏi tạo trải nghiệm.',
    careers: ['MC/Event', 'PR', 'Hospitality', 'Influencer'],
  },
}

export const miQuestions: QuizQuestion[] = [
  { id: 'mi1', dim: 'language', text: 'Bạn thích viết / kể chuyện / thuyết trình?', options: [{ label: 'Rất đúng', value: '2' }, { label: 'Đúng một phần', value: '1' }, { label: 'Ít khi', value: '0' }] },
  { id: 'mi2', dim: 'language', text: 'Bạn nhanh nhớ từ mới, slogan, câu nói?', options: [{ label: 'Rất đúng', value: '2' }, { label: 'Đúng một phần', value: '1' }, { label: 'Ít khi', value: '0' }] },
  { id: 'mi3', dim: 'logic', text: 'Bạn thích giải đố logic, toán, phân tích số?', options: [{ label: 'Rất đúng', value: '2' }, { label: 'Đúng một phần', value: '1' }, { label: 'Ít khi', value: '0' }] },
  { id: 'mi4', dim: 'logic', text: 'Bạn hay tìm pattern / nguyên nhân – kết quả?', options: [{ label: 'Rất đúng', value: '2' }, { label: 'Đúng một phần', value: '1' }, { label: 'Ít khi', value: '0' }] },
  { id: 'mi5', dim: 'visual', text: 'Bạn dễ hình dung sơ đồ, bố cục, màu sắc?', options: [{ label: 'Rất đúng', value: '2' }, { label: 'Đúng một phần', value: '1' }, { label: 'Ít khi', value: '0' }] },
  { id: 'mi6', dim: 'visual', text: 'Bạn thích vẽ, thiết kế hoặc chỉnh ảnh?', options: [{ label: 'Rất đúng', value: '2' }, { label: 'Đúng một phần', value: '1' }, { label: 'Ít khi', value: '0' }] },
  { id: 'mi7', dim: 'body', text: 'Bạn học tốt hơn khi được thực hành tay chân?', options: [{ label: 'Rất đúng', value: '2' }, { label: 'Đúng một phần', value: '1' }, { label: 'Ít khi', value: '0' }] },
  { id: 'mi8', dim: 'body', text: 'Bạn thích thể thao / thao tác kỹ thuật?', options: [{ label: 'Rất đúng', value: '2' }, { label: 'Đúng một phần', value: '1' }, { label: 'Ít khi', value: '0' }] },
  { id: 'mi9', dim: 'music', text: 'Bạn nhạy với nhịp điệu, giai điệu?', options: [{ label: 'Rất đúng', value: '2' }, { label: 'Đúng một phần', value: '1' }, { label: 'Ít khi', value: '0' }] },
  { id: 'mi10', dim: 'music', text: 'Bạn dễ nhớ nội dung khi gắn với âm nhạc?', options: [{ label: 'Rất đúng', value: '2' }, { label: 'Đúng một phần', value: '1' }, { label: 'Ít khi', value: '0' }] },
  { id: 'mi11', dim: 'people', text: 'Bạn dễ đọc cảm xúc người khác?', options: [{ label: 'Rất đúng', value: '2' }, { label: 'Đúng một phần', value: '1' }, { label: 'Ít khi', value: '0' }] },
  { id: 'mi12', dim: 'people', text: 'Bạn thích làm việc nhóm / kết nối?', options: [{ label: 'Rất đúng', value: '2' }, { label: 'Đúng một phần', value: '1' }, { label: 'Ít khi', value: '0' }] },
  { id: 'mi13', dim: 'self', text: 'Bạn hiểu rõ điểm mạnh / yếu của mình?', options: [{ label: 'Rất đúng', value: '2' }, { label: 'Đúng một phần', value: '1' }, { label: 'Ít khi', value: '0' }] },
  { id: 'mi14', dim: 'self', text: 'Bạn thích tự đặt mục tiêu và tự đánh giá?', options: [{ label: 'Rất đúng', value: '2' }, { label: 'Đúng một phần', value: '1' }, { label: 'Ít khi', value: '0' }] },
  { id: 'mi15', dim: 'nature', text: 'Bạn thích quan sát môi trường / thiên nhiên?', options: [{ label: 'Rất đúng', value: '2' }, { label: 'Đúng một phần', value: '1' }, { label: 'Ít khi', value: '0' }] },
  { id: 'mi16', dim: 'nature', text: 'Bạn dễ phân loại / nhận diện chi tiết xung quanh?', options: [{ label: 'Rất đúng', value: '2' }, { label: 'Đúng một phần', value: '1' }, { label: 'Ít khi', value: '0' }] },
]

export const miLabels: Record<string, { name: string; tip: string }> = {
  language: { name: 'Ngôn ngữ', tip: 'Phù hợp Content, PR, giảng dạy, luật.' },
  logic: { name: 'Logic – Toán', tip: 'Phù hợp Data, Engineering, Finance, Research.' },
  visual: { name: 'Không gian – Hình ảnh', tip: 'Phù hợp Design, Architecture, Video.' },
  body: { name: 'Vận động', tip: 'Phù hợp kỹ thuật thực hành, thể thao, ops field.' },
  music: { name: 'Âm nhạc', tip: 'Phù hợp audio, sáng tạo nhịp điệu, event.' },
  people: { name: 'Giao tiếp xã hội', tip: 'Phù hợp Sales, HR, CSKH, quản lý.' },
  self: { name: 'Nội tâm', tip: 'Phù hợp coaching, nghiên cứu độc lập, sáng tạo.' },
  nature: { name: 'Thiên nhiên', tip: 'Phù hợp môi trường, nông nghiệp, khoa học đời sống.' },
}

export const skillItems = [
  { id: 'comm', label: 'Giao tiếp' },
  { id: 'team', label: 'Làm việc nhóm' },
  { id: 'problem', label: 'Giải quyết vấn đề' },
  { id: 'excel', label: 'Tin học văn phòng' },
  { id: 'english', label: 'Tiếng Anh' },
  { id: 'lead', label: 'Lãnh đạo' },
  { id: 'time', label: 'Quản lý thời gian' },
  { id: 'adapt', label: 'Thích ứng thay đổi' },
]

export const interviewBank = [
  {
    category: 'Câu hỏi chung',
    items: [
      { q: 'Hãy giới thiệu về bản thân?', a: 'Tóm tắt 60–90 giây: học vấn/kinh nghiệm nổi bật → kỹ năng phù hợp JD → động lực ứng tuyển.' },
      { q: 'Điểm mạnh / điểm yếu của bạn?', a: 'Chọn điểm mạnh có minh chứng. Điểm yếu nên thật và kèm cách cải thiện.' },
      { q: 'Vì sao bạn muốn làm việc tại công ty chúng tôi?', a: 'Nêu sản phẩm/văn hoá/định hướng cụ thể + cách bạn đóng góp.' },
    ],
  },
  {
    category: 'Kinh nghiệm & hành vi',
    items: [
      { q: 'Kể về một dự án bạn tự hào nhất (STAR)?', a: 'Situation → Task → Action → Result. Nhấn số liệu nếu có.' },
      { q: 'Bạn xử lý xung đột trong nhóm thế nào?', a: 'Lắng nghe, làm rõ kỳ vọng, đề xuất phương án, follow-up.' },
      { q: 'Khi deadline gấp bạn ưu tiên ra sao?', a: 'Phân loại impact, giao tiếp sớm với stakeholder, cắt scope hợp lý.' },
    ],
  },
  {
    category: 'Câu hỏi cho Fresher',
    items: [
      { q: 'Bạn đã chuẩn bị gì cho vị trí này?', a: 'Kể project cá nhân, khoá học, internship và những gì học được.' },
      { q: 'Mức lương mong muốn?', a: 'Đưa khoảng dựa tra cứu thị trường, thể hiện linh hoạt theo phúc lợi.' },
    ],
  },
]

export const salaryMarket = [
  { role: 'Nhân viên Kinh doanh', city: 'Hà Nội', junior: '10–15', mid: '15–25', senior: '25–40' },
  { role: 'Nhân viên Kinh doanh', city: 'TP.HCM', junior: '11–16', mid: '16–28', senior: '28–45' },
  { role: 'Kế toán tổng hợp', city: 'Hà Nội', junior: '9–13', mid: '13–20', senior: '20–30' },
  { role: 'Kế toán tổng hợp', city: 'TP.HCM', junior: '9–14', mid: '14–22', senior: '22–32' },
  { role: 'Marketing Executive', city: 'Hà Nội', junior: '10–15', mid: '15–25', senior: '25–40' },
  { role: 'Marketing Executive', city: 'TP.HCM', junior: '11–16', mid: '16–26', senior: '26–42' },
  { role: 'Frontend Developer', city: 'Hà Nội', junior: '12–18', mid: '18–35', senior: '35–55' },
  { role: 'Frontend Developer', city: 'TP.HCM', junior: '13–20', mid: '20–38', senior: '38–60' },
  { role: 'Backend Developer', city: 'Hà Nội', junior: '13–20', mid: '20–38', senior: '38–60' },
  { role: 'Backend Developer', city: 'TP.HCM', junior: '14–22', mid: '22–40', senior: '40–65' },
  { role: 'Nhân sự (Talent Acquisition)', city: 'Hà Nội', junior: '10–14', mid: '14–22', senior: '22–35' },
  { role: 'Nhân sự (Talent Acquisition)', city: 'TP.HCM', junior: '10–15', mid: '15–24', senior: '24–38' },
  { role: 'CSKH / Customer Service', city: 'Hà Nội', junior: '8–12', mid: '12–18', senior: '18–28' },
  { role: 'CSKH / Customer Service', city: 'TP.HCM', junior: '8–12', mid: '12–18', senior: '18–28' },
]
