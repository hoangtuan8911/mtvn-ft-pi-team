import { GROUPS, TABS, groupOf } from '../tabs/registry.js'
import { useAuth } from '../lib/AuthContext.jsx'
import { useT } from '../i18n/i18n.jsx'
import { cx } from '../ui/ui.jsx'

/** Menu 2 tầng: 4 nhóm ở trên, các tab của nhóm đang chọn ở dưới. */
export default function Nav({ tab, go }) {
  const t = useT()
  const { canSee } = useAuth()
  const groups = GROUPS.map((g) => ({ ...g, tabs: g.tabs.filter(canSee) })).filter((g) => g.tabs.length)
  const cur = groupOf(tab)
  const curGroup = groups.find((g) => g.id === cur.id)
  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-30">
      <div className="flex gap-0.5 sm:gap-1 px-1.5 sm:px-4 pt-1.5 overflow-x-auto">
        {groups.map((g) => {
          const active = g.id === cur.id
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => !active && go(g.tabs[0])}
              className={cx(
                'inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-t-lg text-[13px] sm:text-sm font-semibold whitespace-nowrap',
                active ? 'bg-brand-50 text-brand-700' : 'text-slate-500 hover:text-slate-800',
              )}
            >
              <g.icon size={16} />
              {t(g.label)}
            </button>
          )
        })}
      </div>
      {curGroup && curGroup.tabs.length > 1 && (
        <div className="flex flex-wrap gap-1 px-2 sm:px-4 py-1.5 bg-brand-50">
          {curGroup.tabs.map((id) => {
            const T = TABS[id]
            return (
              <button
                key={id}
                type="button"
                onClick={() => go(id)}
                className={cx(
                  'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[13px] font-medium whitespace-nowrap transition',
                  tab === id ? 'bg-white text-brand-700 shadow-sm ring-1 ring-brand-100' : 'text-slate-600 hover:bg-white/60',
                )}
              >
                <T.icon size={14} />
                {t(T.label)}
              </button>
            )
          })}
        </div>
      )}
    </nav>
  )
}
