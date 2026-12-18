// Danh sách tab và nhóm menu. Thêm/bớt tab chỉ cần sửa ở đây và tạo file trong src/tabs/.
import {
  LayoutDashboard, PencilLine, Lightbulb, Grid3x3, TrendingUp, Target, Gauge, NotebookPen, Ticket,
  ClipboardList, Link2, MessagesSquare, Settings, Users, Briefcase, LineChart,
} from 'lucide-react'

export const GROUPS = [
  { id: 'team', label: 'Đội ngũ', icon: Users, tabs: ['dashboard', 'assess', 'suggest', 'heatmap', 'progress'] },
  { id: 'work', label: 'Công việc', icon: Briefcase, tabs: ['pendingjobs', 'jobnote', 'issues', 'sharepoint', 'conversation'] },
  { id: 'manage', label: 'Quản lý', icon: LineChart, tabs: ['actions', 'kpi'] },
  { id: 'settings', label: 'Cài đặt', icon: Settings, tabs: ['settings'] },
]

export const TABS = {
  dashboard: { label: 'Tổng quan', icon: LayoutDashboard },
  assess: { label: 'Chấm điểm', icon: PencilLine },
  suggest: { label: 'Gợi ý', icon: Lightbulb },
  heatmap: { label: 'Heatmap', icon: Grid3x3 },
  progress: { label: 'Tiến độ', icon: TrendingUp },
  actions: { label: 'PDCA', icon: Target },
  kpi: { label: 'KPI', icon: Gauge },
  jobnote: { label: 'Job Note', icon: NotebookPen },
  issues: { label: 'Issues', icon: Ticket },
  pendingjobs: { label: 'Pending Job', icon: ClipboardList },
  sharepoint: { label: 'Sharepoint Job', icon: Link2 },
  conversation: { label: 'Trao đổi', icon: MessagesSquare },
  settings: { label: 'Cài đặt', icon: Settings },
}

export const groupOf = (tabId) => GROUPS.find((g) => g.tabs.includes(tabId)) || GROUPS[0]
