import { Eye, CircleAlert } from 'lucide-react'
import { useData } from '../data/DataContext.jsx'
import { useT } from '../i18n/i18n.jsx'

/** Nhắc khi thay đổi KHÔNG được lưu lên cloud: đang chỉ đọc, đang xem file / dữ liệu mẫu, hoặc ghi cloud bị lỗi. */
export default function ReadOnlyBanner() {
  const t = useT()
  const { writeEnabled, editCount, source } = useData()
  const live = writeEnabled && source === 'cloud'
  if (live && !editCount) return null
  const failed = live && editCount > 0 // đang ghi cloud nhưng có lần ghi lỗi
  return (
    <div
      className={
        'border-b text-xs px-3 sm:px-5 py-1.5 flex items-center gap-2 ' +
        (failed ? 'bg-red-50 border-red-200 text-red-800' : 'bg-amber-50 border-amber-200 text-amber-900')
      }
    >
      {failed ? <CircleAlert size={14} className="shrink-0" /> : <Eye size={14} className="shrink-0" />}
      <span>
        {failed ? (
          <b>{t('Có thay đổi chưa lưu được lên cloud. Kiểm tra mạng rồi tải lại trang và làm lại.')}</b>
        ) : (
          <>
            <b>{source === 'cloud' ? t('Bản xem thử v2 · chỉ đọc.') : t('Đang xem file sao lưu / dữ liệu mẫu.')}</b>{' '}
            {t('Anh sửa thử thoải mái; thay đổi không lưu lên cloud và mất khi tải lại trang.')}
          </>
        )}
        {editCount > 0 && <b className="ml-1">({editCount} {t('thay đổi chưa lưu')})</b>}
      </span>
    </div>
  )
}
