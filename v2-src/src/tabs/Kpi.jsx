// Tab KPI: KPI chung cả team theo năm. Mỗi tháng nhập số liệu từng người → % target → điểm 0–10
// (chọn tay hoặc bấm "Tự tính điểm"). Xem kết quả theo Tháng / Quý / Năm, điểm tổng có trọng số.
// Dữ liệu: mục `kpis` (mảng KPI, cấu trúc xem src/lib/kpi.js). Thành viên lấy từ cfg.members.
// Quyền: khóa 'kpi' (can('kpi')). Không có quyền → chỉ xem.
import { useRef, useState } from 'react'
import { Target, Plus, Trash2, ChevronDown, ChevronUp, Zap, BarChart3, PencilLine } from 'lucide-react'
import { Card, Button, IconButton, Modal, Field, Input, Select, Segmented, Badge, Empty, ViewOnlyNote, cx } from '../ui/ui.jsx'
import { useData } from '../data/DataContext.jsx'
import { useAuth } from '../lib/AuthContext.jsx'
import { useNotify } from '../lib/notify.js'
import { useTeam, PEOPLE_COLORS } from '../lib/team.js'
import { scoreColor } from '../lib/scores.js'
import { useT } from '../i18n/i18n.jsx'
import {
  MONTHS, MONTH_LABEL, QUARTER_LABEL, num, bag, pct, weightOf, avgVals, periodMonths, memberAvg, teamAvg,
  setCell, setBatchNote, autoScoreMonth, weightedScore, weightedPct, newKpi, kpisOfYear, yearList, pctColor,
} from '../lib/kpi.js'

const EMPTY_FORM = { name: '', target: '', unit: '', period: 'month', higher: true, weight: '' }
const f1 = (v, d = 1) => (v == null ? '—' : v.toFixed(d))
// Ô nhập nhỏ trong bảng (không dùng <Input> vì lớp h-9/px-3 sẵn có sẽ đè lớp cỡ nhỏ)
const SMALL = 'h-8 px-2 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-brand-200 disabled:bg-slate-50'

function Dot({ i }) {
  return <span className="inline-block w-2 h-2 rounded-full mr-1.5 shrink-0" style={{ background: PEOPLE_COLORS[i % PEOPLE_COLORS.length] }} />
}

export default function Kpi() {
  const t = useT()
  const { data, save } = useData()
  const { can, who } = useAuth()
  const { notify } = useNotify()
  const { members } = useTeam()
  const canEdit = can('kpi')
  const list = data.kpis

  const now = new Date()
  const [yr, setYr] = useState(now.getFullYear())
  const [mon, setMon] = useState(now.getMonth() + 1)
  const [mode, setMode] = useState('month') // kỳ xem kết quả: month | quarter | year
  const [view, setView] = useState('input') // input | result
  const [openNew, setOpenNew] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [openId, setOpenId] = useState(null) // null = mở KPI đầu tiên; '__none__' = đóng hết

  // Thông báo "KPI cập nhật" gom lại sau 1,8 giây (như bản cũ) để không báo mỗi lần gõ phím
  const notifyRef = useRef(notify)
  notifyRef.current = notify
  const timer = useRef(null)
  function saveList(next) {
    if (!canEdit) return
    save('kpis', next)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => notifyRef.current('kpi', 'kpi', 'KPI cập nhật', who + ' đã cập nhật mục KPI'), 1800)
  }
  const updKpi = (id, fn) => saveList(list.map((k) => (k.id === id ? fn(k) : k)))

  function createKpi() {
    if (!form.name.trim()) return
    const item = newKpi(form, yr)
    saveList([item, ...list])
    setForm(EMPTY_FORM)
    setOpenNew(false)
    setOpenId(item.id)
    setView('input')
  }
  function delKpi(id) {
    if (window.confirm(t('Xóa KPI này?'))) saveList(list.filter((k) => k.id !== id))
  }

  const shown = kpisOfYear(list, yr)
  const weightSum = shown.reduce((a, k) => a + weightOf(k), 0)
  const weightOk = Math.abs(weightSum - 100) < 0.5
  const ms = periodMonths(mode, mon)
  const periodLabel =
    mode === 'month' ? `${MONTH_LABEL(mon)} / ${yr}` : mode === 'quarter' ? `${QUARTER_LABEL(Math.floor((mon - 1) / 3))} / ${yr}` : t('Cả năm {y}', { y: yr })
  const setF = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  return (
    <div className="space-y-3">
      <ViewOnlyNote show={!canEdit} />

      {/* Thanh điều khiển */}
      <Card bodyClass="p-3">
        <div className="flex flex-wrap items-center gap-3 justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <Target size={16} className="text-brand-600" />
              {t('KPI cả team')}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              {members.length} {t('thành viên')} · {t('Tổng trọng số')}:{' '}
              <b className={weightOk ? 'text-emerald-600' : 'text-amber-600'}>{weightSum.toFixed(0)}%</b>
              {weightSum > 0 && !weightOk && <span className="text-amber-600"> ({t('nên = 100%')})</span>}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select className="w-24" value={yr} onChange={(e) => setYr(Number(e.target.value))} options={yearList(list, yr)} />
            <Segmented
              value={view}
              onChange={setView}
              size="sm"
              options={[
                { value: 'input', label: t('Nhập điểm'), icon: PencilLine },
                { value: 'result', label: t('Xem kết quả'), icon: BarChart3 },
              ]}
            />
            {canEdit && (
              <Button variant="primary" size="sm" icon={Plus} onClick={() => setOpenNew(true)}>
                {t('Thêm KPI')}
              </Button>
            )}
          </div>
        </div>
        {/* Chọn kỳ: nhập điểm luôn theo tháng; xem kết quả theo tháng / quý / năm */}
        <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-slate-100">
          {view === 'result' && (
            <Segmented
              value={mode}
              onChange={setMode}
              size="sm"
              options={[
                { value: 'month', label: t('Tháng') },
                { value: 'quarter', label: t('Quý') },
                { value: 'year', label: t('Năm') },
              ]}
            />
          )}
          {view === 'result' && mode === 'quarter' ? (
            <Select
              className="w-32 font-semibold"
              value={(Math.floor((mon - 1) / 3)) * 3 + 1}
              onChange={(e) => setMon(Number(e.target.value))}
              options={[0, 1, 2, 3].map((qi) => ({ value: qi * 3 + 1, label: `${QUARTER_LABEL(qi)} / ${yr}` }))}
            />
          ) : (
            (view === 'input' || mode === 'month') && (
              <Select
                className="w-40 font-semibold"
                value={mon}
                onChange={(e) => setMon(Number(e.target.value))}
                options={MONTHS.map((m) => ({ value: m, label: `${t('Đợt')} ${MONTH_LABEL(m)} / ${yr}` }))}
              />
            )
          )}
          {view === 'result' && <span className="text-xs text-slate-500">{t('Kỳ')}: <b className="text-slate-700">{periodLabel}</b></span>}
        </div>
      </Card>

      {view === 'result' ? (
        <ResultTable t={t} shown={shown} members={members} ms={ms} weightSum={weightSum} weightOk={weightOk} />
      ) : !shown.length ? (
        <Card>
          <Empty icon={Target}>
            <p className="mb-3">{t('Chưa có KPI cho năm {y}', { y: yr })}</p>
            {canEdit && (
              <Button variant="primary" icon={Plus} onClick={() => setOpenNew(true)}>
                {t('Thêm KPI')}
              </Button>
            )}
          </Empty>
        </Card>
      ) : (
        <div className="space-y-3">
          {shown.map((k, i) => {
            const isOpen = openId === k.id || (openId == null && i === 0)
            const tAvg = teamAvg(k, 'months', mon, members)
            const tSc = teamAvg(k, 'scores', mon, members)
            return (
              <section key={k.id} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div
                  className="px-3 py-2.5 flex items-center gap-2 flex-wrap cursor-pointer hover:bg-slate-50"
                  onClick={() => setOpenId(isOpen ? '__none__' : k.id)}
                >
                  <div className="text-sm font-semibold text-slate-800 flex-1 min-w-[8rem]">{k.name}</div>
                  <Badge color="#4338ca">{t('Trọng số')} {weightOf(k)}%</Badge>
                  <Badge color="#1d4ed8">
                    Target {k.target != null ? k.target : '—'} {k.unit || ''}
                  </Badge>
                  <Badge color="#475569">{k.period === 'quarter' ? t('Đánh giá: Quý') : t('Đánh giá: Tháng')}</Badge>
                  <span className="text-xs text-slate-500">
                    {MONTH_LABEL(mon)} TB: {f1(tAvg)}
                  </span>
                  <span className="text-xs font-bold" style={{ color: scoreColor(tSc) }}>
                    {tSc == null ? '—' : tSc.toFixed(1) + '/10'}
                  </span>
                  {isOpen ? <ChevronUp size={15} className="text-slate-400" /> : <ChevronDown size={15} className="text-slate-400" />}
                  {canEdit && (
                    <IconButton
                      icon={Trash2}
                      title={t('Xóa KPI')}
                      className="hover:text-red-600"
                      onClick={(ev) => {
                        ev.stopPropagation()
                        delKpi(k.id)
                      }}
                    />
                  )}
                </div>
                {isOpen && (
                  <KpiInput
                    t={t} k={k} mon={mon} yr={yr} members={members} canEdit={canEdit}
                    onChange={(fn) => updKpi(k.id, fn)}
                    onResult={() => setView('result')}
                  />
                )}
              </section>
            )
          })}
        </div>
      )}

      <Modal
        open={openNew}
        onClose={() => setOpenNew(false)}
        title={t('KPI mới (áp dụng cả team)')}
        footer={
          <>
            <Button onClick={() => setOpenNew(false)}>{t('Hủy')}</Button>
            <Button variant="primary" onClick={createKpi} disabled={!form.name.trim()}>
              {t('Tạo')}
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('Nội dung KPI *')} className="col-span-2">
            <Input value={form.name} onChange={setF('name')} placeholder={t('vd: Machine Utilization')} autoFocus />
          </Field>
          <Field label="Target">
            <Input type="number" value={form.target} onChange={setF('target')} />
          </Field>
          <Field label={t('Đơn vị')}>
            <Input value={form.unit} onChange={setF('unit')} placeholder="%" />
          </Field>
          <Field label={t('Trọng số %')}>
            <Input type="number" value={form.weight} onChange={setF('weight')} placeholder={t('vd: 20')} />
          </Field>
          <Field label={t('Đánh giá theo')}>
            <Select
              value={form.period}
              onChange={setF('period')}
              options={[
                { value: 'month', label: t('Tháng') },
                { value: 'quarter', label: t('Quý') },
              ]}
            />
          </Field>
          <label className="col-span-2 flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={form.higher} onChange={setF('higher')} />
            {t('Cao hơn = tốt hơn')}
          </label>
        </div>
      </Modal>
    </div>
  )
}

/** Phần mở rộng của một KPI: bảng nhập tháng đang chọn + ghi chú đợt + cài đặt KPI */
function KpiInput({ t, k, mon, yr, members, canEdit, onChange, onResult }) {
  const mb = bag(k.months, mon)
  const sb = bag(k.scores, mon)
  return (
    <div className="border-t border-slate-100 p-3 space-y-3">
      <div className="flex gap-2 flex-wrap items-center">
        <div className="text-xs font-semibold text-brand-700">
          {t('Đợt nhập')}: {MONTH_LABEL(mon)} / {yr} — {members.length} {t('người')}
        </div>
        {canEdit && (
          <Button size="sm" icon={Zap} onClick={() => onChange((x) => autoScoreMonth(x, mon, members))} title={t('Điểm = số liệu / target × 10 (thấp hơn = tốt thì ngược lại)')}>
            {t('Tự tính điểm cả team')}
          </Button>
        )}
        <Button size="sm" variant="success" icon={BarChart3} onClick={onResult}>
          {t('Xem kết quả')}
        </Button>
      </div>

      {!members.length ? (
        <div className="text-xs text-amber-600">{t('Chưa có thành viên trong danh sách Team.')}</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="text-slate-500 text-left">
                <th className="p-1.5 border-b border-slate-200 sticky left-0 bg-white">{t('Thành viên')}</th>
                <th className="p-1.5 border-b border-slate-200">{t('Số liệu')}</th>
                <th className="p-1.5 border-b border-slate-200">% Target</th>
                <th className="p-1.5 border-b border-slate-200">{t('Điểm')}</th>
              </tr>
            </thead>
            <tbody>
              {members.map((p, i) => {
                const a = mb[p] != null ? Number(mb[p]) : null
                const sc = sb[p] != null ? Number(sb[p]) : null
                const p0 = pct(a, k.target)
                return (
                  <tr key={p} className="border-b border-slate-50 hover:bg-slate-50">
                    <td className="p-1.5 font-semibold text-slate-800 sticky left-0 bg-white whitespace-nowrap">
                      <Dot i={i} />
                      {p}
                    </td>
                    <td className="p-1.5">
                      <input
                        type="number"
                        className={cx(SMALL, 'w-28')}
                        value={a == null ? '' : a}
                        disabled={!canEdit}
                        onChange={(ev) => onChange((x) => setCell(x, 'months', mon, p, ev.target.value))}
                      />
                    </td>
                    <td className="p-1.5 font-semibold" style={{ color: pctColor(p0) }}>
                      {p0 == null ? '—' : p0.toFixed(0) + '%'}
                    </td>
                    <td className="p-1.5">
                      <select
                        value={sc == null ? '' : String(sc)}
                        disabled={!canEdit}
                        onChange={(ev) => onChange((x) => setCell(x, 'scores', mon, p, ev.target.value))}
                        className="h-8 border border-slate-300 rounded-lg px-2 text-xs font-bold bg-white disabled:bg-slate-50"
                        style={{ color: scoreColor(sc) }}
                      >
                        <option value="">—</option>
                        {/* Điểm tự tính có thể lẻ (vd 8.5) → thêm vào danh sách để hiện đúng */}
                        {[...new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, ...(sc == null ? [] : [sc])])].sort((x, y) => x - y).map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <Field label={t('Ghi chú đợt {m}', { m: MONTH_LABEL(mon) })}>
        <input
          className={cx(SMALL, 'w-full')}
          value={(k.batchNotes && k.batchNotes[mon]) || ''}
          disabled={!canEdit}
          onChange={(ev) => onChange((x) => setBatchNote(x, mon, ev.target.value))}
          placeholder={t('Ghi chú đợt chấm…')}
        />
      </Field>

      <div className="flex gap-3 flex-wrap items-center pt-2 border-t border-slate-100 text-xs text-slate-600">
        <label className="flex items-center gap-1.5">
          {t('Trọng số %')}
          <input type="number" className={cx(SMALL, 'w-16 font-bold text-indigo-700')} value={k.weight == null ? '' : k.weight} disabled={!canEdit}
            onChange={(ev) => onChange((x) => ({ ...x, weight: num(ev.target.value) || 0 }))} />
        </label>
        <label className="flex items-center gap-1.5">
          Target
          <input type="number" className={cx(SMALL, 'w-20')} value={k.target == null ? '' : k.target} disabled={!canEdit}
            onChange={(ev) => onChange((x) => ({ ...x, target: num(ev.target.value) }))} />
        </label>
        <label className="flex items-center gap-1.5">
          {t('Đơn vị')}
          <input className={cx(SMALL, 'w-16')} value={k.unit || ''} disabled={!canEdit} onChange={(ev) => onChange((x) => ({ ...x, unit: ev.target.value }))} />
        </label>
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={k.higher !== false} disabled={!canEdit} onChange={(ev) => onChange((x) => ({ ...x, higher: ev.target.checked }))} />
          {t('Cao hơn = tốt')}
        </label>
      </div>
    </div>
  )
}

/** Bảng kết quả: mỗi người × mỗi KPI (điểm TB + số liệu TB của kỳ), điểm tổng có trọng số, % target TB */
function ResultTable({ t, shown, members, ms, weightSum, weightOk }) {
  const teamWs = avgVals(members.map((p) => weightedScore(shown, p, ms)))
  const teamWp = avgVals(members.map((p) => weightedPct(shown, p, ms)))
  return (
    <Card
      title={t('Kết quả KPI')}
      icon={BarChart3}
      bodyClass="p-0"
      actions={
        <span className="text-xs text-slate-500">
          {t('Tổng trọng số')}: <b className={weightOk ? 'text-emerald-600' : 'text-amber-600'}>{weightSum.toFixed(0)}%</b>
        </span>
      }
    >
      <div className="px-4 py-2 text-[11px] text-slate-500 border-b border-slate-100">{t('Điểm tổng = Σ (điểm × trọng số) / Σ trọng số')}</div>
      {!shown.length ? (
        <Empty icon={Target}>{t('Chưa có KPI')}</Empty>
      ) : !members.length ? (
        <div className="p-8 text-center text-sm text-amber-600">{t('Chưa có thành viên trong Team')}</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="text-slate-500 bg-slate-50 text-left">
                <th className="p-2 border-b border-slate-200 sticky left-0 bg-slate-50 z-10">{t('Thành viên')}</th>
                {shown.map((k) => (
                  <th key={k.id} className="p-2 border-b border-slate-200 min-w-[5.5rem]">
                    <div className="font-semibold text-slate-700 truncate max-w-[7rem]" title={k.name}>
                      {k.name}
                    </div>
                    <div className="text-brand-600 font-bold">{weightOf(k)}%</div>
                  </th>
                ))}
                <th className="p-2 border-b border-slate-200 bg-emerald-50">{t('Điểm tổng')}</th>
                <th className="p-2 border-b border-slate-200 bg-blue-50">{t('% Target TB')}</th>
              </tr>
            </thead>
            <tbody>
              {members.map((p, i) => {
                const ws = weightedScore(shown, p, ms)
                const wp = weightedPct(shown, p, ms)
                return (
                  <tr key={p} className="border-b border-slate-50 hover:bg-slate-50">
                    <td className="p-2 font-semibold sticky left-0 bg-white whitespace-nowrap">
                      <Dot i={i} />
                      {p}
                    </td>
                    {shown.map((k) => {
                      const sc = memberAvg(k, 'scores', p, ms)
                      const a = memberAvg(k, 'months', p, ms)
                      return (
                        <td key={k.id} className="p-2">
                          <div className="text-sm font-black" style={{ color: scoreColor(sc) }}>
                            {f1(sc)}
                          </div>
                          <div className="text-slate-400">
                            {f1(a)}
                            {k.unit ? ' ' + k.unit : ''}
                          </div>
                        </td>
                      )
                    })}
                    <td className="p-2 bg-emerald-50 text-lg font-black" style={{ color: scoreColor(ws) }}>
                      {f1(ws, 2)}
                    </td>
                    <td className="p-2 bg-blue-50 font-bold" style={{ color: pctColor(wp) }}>
                      {wp == null ? '—' : wp.toFixed(0) + '%'}
                    </td>
                  </tr>
                )
              })}
              <tr className="bg-slate-50 font-semibold">
                <td className="p-2 sticky left-0 bg-slate-50">{t('Team TB')}</td>
                {shown.map((k) => {
                  const sc = avgVals(members.map((p) => memberAvg(k, 'scores', p, ms)))
                  return (
                    <td key={k.id} className="p-2" style={{ color: scoreColor(sc) }}>
                      {f1(sc)}
                    </td>
                  )
                })}
                <td className="p-2 bg-emerald-50" style={{ color: scoreColor(teamWs) }}>
                  {f1(teamWs, 2)}
                </td>
                <td className="p-2 bg-blue-50" style={{ color: pctColor(teamWp) }}>
                  {teamWp == null ? '—' : teamWp.toFixed(0) + '%'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}
