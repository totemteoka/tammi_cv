export type ToolMenuItem = {
  id: string
  title: string
  href: string
  badge?: string
  icon: 'interview' | 'mbti' | 'mi' | 'skills' | 'gross' | 'tax' | 'salary' | 'interest' | 'unemployment' | 'insurance' | 'savings'
  color: string
}

export const toolsDiscover: ToolMenuItem[] = [
  {
    id: 'interview',
    title: 'Bộ câu hỏi phỏng vấn',
    href: '/cong-cu/phong-van',
    badge: 'Mới',
    icon: 'interview',
    color: '#00B14F',
  },
  {
    id: 'mbti',
    title: 'Trắc nghiệm MBTI',
    href: '/cong-cu/mbti',
    icon: 'mbti',
    color: '#00B14F',
  },
  {
    id: 'mi',
    title: 'Trắc nghiệm MI',
    href: '/cong-cu/mi',
    icon: 'mi',
    color: '#2EB6F0',
  },
  {
    id: 'skills',
    title: 'TopCV Skills',
    href: '/cong-cu/skills',
    icon: 'skills',
    color: '#F0A020',
  },
]

export const toolsCalculators: ToolMenuItem[] = [
  {
    id: 'gross-net',
    title: 'Tính lương Gross - Net',
    href: '/cong-cu/tinh-luong',
    icon: 'gross',
    color: '#7B5CFF',
  },
  {
    id: 'tax',
    title: 'Tính thuế thu nhập cá nhân',
    href: '/cong-cu/tinh-thue',
    icon: 'tax',
    color: '#E85A4F',
  },
  {
    id: 'salary',
    title: 'Tra cứu lương',
    href: '/cong-cu/tra-cuu-luong',
    badge: 'Mới',
    icon: 'salary',
    color: '#1AAA9A',
  },
  {
    id: 'interest',
    title: 'Tính lãi suất kép',
    href: '/cong-cu/lai-kep',
    icon: 'interest',
    color: '#3B82F6',
  },
  {
    id: 'unemployment',
    title: 'Tính bảo hiểm thất nghiệp',
    href: '/cong-cu/bhtn',
    icon: 'unemployment',
    color: '#F59E0B',
  },
  {
    id: 'insurance',
    title: 'Tính bảo hiểm xã hội một lần',
    href: '/cong-cu/bhxh',
    icon: 'insurance',
    color: '#EC4899',
  },
  {
    id: 'savings',
    title: 'Lập kế hoạch tiết kiệm',
    href: '/cong-cu/tiet-kiem',
    icon: 'savings',
    color: '#10B981',
  },
]
