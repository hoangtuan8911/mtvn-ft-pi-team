import { BookOpen } from 'lucide-react'
import { Modal } from '../ui/ui.jsx'
import { TABS, GROUPS } from '../tabs/registry.js'
import { HELP, HELP_GENERAL } from '../tabs/help.js'
import { useT } from '../i18n/i18n.jsx'

/** Nút Hướng dẫn: cách dùng chung + hướng dẫn riêng cho tab đang mở. */
export default function HelpModal({ open, onClose, tab }) {
  const t = useT()
  const T = TABS[tab]
  return (
    <Modal open={open} onClose={onClose} title={t('Hướng dẫn sử dụng')} width="max-w-2xl">
      <div className="space-y-5 text-sm text-slate-700">
        {/* File PDF riêng cho đội Scheduler (public/huong-dan-scheduler.pdf), mở ở tab mới */}
        <a
          href="./huong-dan-scheduler.pdf"
          target="_blank"
          rel="noopener"
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border font-semibold bg-indigo-50 text-indigo-700 border-indigo-300 hover:bg-indigo-100"
        >
          <BookOpen size={15} /> {t('Hướng dẫn cho Scheduler (PDF)')}
        </a>
        {HELP[tab] && (
          <section>
            <h3 className="font-semibold text-brand-700 flex items-center gap-1.5 mb-1.5">
              <T.icon size={16} /> {t(T.label)}
            </h3>
            <ul className="list-disc pl-5 space-y-1">
              {HELP[tab].map((l, i) => (
                <li key={i}>{l}</li>
              ))}
            </ul>
          </section>
        )}
        <section>
          <h3 className="font-semibold text-slate-800 mb-1.5">{t('Cách dùng chung')}</h3>
          <ul className="list-disc pl-5 space-y-1">
            {HELP_GENERAL.map((l, i) => (
              <li key={i}>{l}</li>
            ))}
          </ul>
        </section>
        <section>
          <h3 className="font-semibold text-slate-800 mb-1.5">{t('Các nhóm menu')}</h3>
          <ul className="space-y-1">
            {GROUPS.map((g) => (
              <li key={g.id}>
                <b>{t(g.label)}:</b> {g.tabs.map((id) => t(TABS[id].label)).join(' · ')}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Modal>
  )
}
