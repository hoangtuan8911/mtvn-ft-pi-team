import { Eye } from 'lucide-react'
import { useData } from '../data/DataContext.jsx'
import { useT } from '../i18n/i18n.jsx'

/** Nhắc rằng v2 đang chỉ đọc: sửa gì cũng chỉ nằm trên trang này. */
export default function ReadOnlyBanner() {
  const t = useT()
  const { writeEnabled, editCount } = useData()
  if (writeEnabled) return null
  return (
    <div className="bg-amber-50 border-b border-amber-200 text-amber-900 text-xs px-3 sm:px-5 py-1.5 flex items-center gap-2">
      <Eye size={14} className="shrink-0" />
      <span>
        <b>{t('Bản xem thử v2 · chỉ đọc.')}</b> {t('Anh sửa thử thoải mái; thay đổi không lưu lên cloud và mất khi tải lại trang.')}
        {editCount > 0 && <b className="ml-1">({editCount} {t('thay đổi chưa lưu')})</b>}
      </span>
    </div>
  )
}
