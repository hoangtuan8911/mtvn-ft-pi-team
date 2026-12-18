// Chọn một điểm khôi phục để đưa Pending Job về trạng thái trước đó.
import { History } from 'lucide-react'
import { Modal, Button, Empty, cx } from '../../ui/ui.jsx'
import { useT } from '../../i18n/i18n.jsx'
import { fmtStamp, rpLabel } from '../../lib/pendingJobs.js'

export default function RestoreModal({ points, onPick, onClose }) {
  const t = useT()
  return (
    <Modal open onClose={onClose} title={t('Điểm khôi phục Pending Job')} footer={<Button onClick={onClose}>{t('Đóng')}</Button>}>
      <p className="text-xs text-slate-500 mb-3">
        {t('Tối đa 10 điểm, tự lưu trước khi import / sửa / xóa. Xếp theo số WO nhiều nhất. Bấm một dòng để khôi phục.')}
      </p>
      {!points.length ? (
        <Empty icon={History}>{t('Chưa có điểm khôi phục. Sau khi import / sửa Pending Job, app sẽ tự lưu.')}</Empty>
      ) : (
        <div className="space-y-2">
          {points.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onPick(p)}
              className={cx('w-full text-left px-3 py-2 rounded-lg border border-amber-300 hover:bg-amber-50', i === 0 && 'bg-amber-50/60')}
            >
              <div className="font-semibold text-sm text-amber-900">
                #{i + 1} · {p.n} WO{i === 0 ? ' · ' + t('nhiều WO nhất') : ''}
              </div>
              <div className="text-xs text-amber-800">{t(rpLabel(p.reason))}</div>
              <div className="text-[11px] text-slate-400">{fmtStamp(p.at)}</div>
            </button>
          ))}
        </div>
      )}
    </Modal>
  )
}
