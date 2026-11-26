import {
  Award,
  Calculator,
  ClipboardList,
  Coins,
  HandCoins,
  Lightbulb,
  PiggyBank,
  Puzzle,
  Receipt,
  Search,
  Shield,
  type LucideIcon,
} from 'lucide-react'
import type { ToolMenuItem } from '../data/toolsMenu'

const map: Record<ToolMenuItem['icon'], LucideIcon> = {
  interview: ClipboardList,
  mbti: Puzzle,
  mi: Lightbulb,
  skills: Award,
  gross: Calculator,
  tax: Receipt,
  salary: Search,
  interest: Coins,
  unemployment: HandCoins,
  insurance: Shield,
  savings: PiggyBank,
}

export function ToolIcon({
  name,
  size = 20,
}: {
  name: ToolMenuItem['icon']
  size?: number
}) {
  const Icon = map[name] ?? Calculator
  return <Icon size={size} strokeWidth={2.2} />
}
