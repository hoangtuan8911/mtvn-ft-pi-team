// Dữ liệu mẫu (mở trang với ?demo=1). Không phải dữ liệu thật; chỉ để thử giao diện và chạy test.
import { makeTeamDemo } from './demo/team.js'

const PARTS = import.meta.glob('./demo/*.js', { eager: true })

export function makeDemo() {
  const d = makeTeamDemo()
  Object.values(PARTS).forEach((m) => m.default && Object.assign(d, m.default()))
  return d
}
