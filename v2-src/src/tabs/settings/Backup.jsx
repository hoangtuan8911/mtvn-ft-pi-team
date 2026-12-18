// Mục "Sao lưu / Khôi phục" (chỉ admin). File JSON cùng định dạng bản cũ (bkCollect):
// { v, at, reason, cfg, sessions, scores, actions, jobnotes, projects, kpis, issues, pending_jobs, sharepoint_jobs, att_items, app_users, quan_sat }.
// - Tải file sao lưu: gom dữ liệu đang có ra file.
// - Mở file để xem: hiện dữ liệu trong file, KHÔNG ghi gì lên cloud (loadBackup).
// - Khôi phục lên cloud: save() từng mục có trong file, hỏi xác nhận trước. Ghi cloud đang tắt thì chỉ đổi trong trình duyệt.
// - Dọn lịch sử sao lưu: backups/hist chỉ giữ HIST_KEEP bản mới nhất (anh Nick duyệt 18/12/2026).
// App tự sao lưu lên backups/* mỗi ngày 1 bản (dailyBackup trong cloudBackup.js).
import { useState } from 'react'
import { Cloud, Download, Eye, UploadCloud, CircleCheck, CircleAlert, FileJson, Trash2, Search } from 'lucide-react'
import { useData } from '../../data/DataContext.jsx'
import { useT } from '../../i18n/i18n.jsx'
import { Card, Button, useFlash, FlashText, confirmDo, ProgressBar } from '../../ui/ui.jsx'
import { backupFromData } from '../../data/collections.js'
import { downloadText } from '../../lib/excel.js'
import { useAuth } from '../../lib/AuthContext.jsx'
import { backupWorth, backupSummary, backupFileName, restorePlan } from '../../lib/settings.js'
import { FileButton } from './TeamSkills.jsx'
import { readRootParts, listKeys, removeChildren } from '../../data/firebase.js'
import { HIST_KEEP } from '../../data/cloudBackup.js'
import { rawJsonParts, histStats, histToDelete } from '../../lib/rawJson.js'
import { fmtDateTime } from '../../data/ids.js'

const readJson = async (file) => JSON.parse(await file.text())

function CloudStatus() {
  const t = useT()
  const { source, status, writeEnabled } = useData()
  const ok = status === 'connected'
  const src = { cloud: t('Cloud (Firebase)'), file: t('File sao lưu đang mở'), demo: t('Dữ liệu mẫu') }[source]
  const st = { connected: t('đã kết nối'), connecting: t('đang kết nối…'), offline: t('không kết nối được') }[status]
  return (
    <div className={'rounded-xl border p-3 text-sm flex items-start gap-2 ' + (ok ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200')}>
      {ok ? <CircleCheck size={18} className="text-emerald-600 shrink-0" /> : <CircleAlert size={18} className="text-red-600 shrink-0" />}
      <div>
        <div className="font-semibold text-slate-800">
          {t('Nguồn dữ liệu')}: {src} · {st}
        </div>
        <div className={writeEnabled ? 'text-emerald-700' : 'text-amber-700'}>
          {writeEnabled ? t('Ghi cloud: đang bật — thay đổi được lưu lên cloud.') : t('Ghi cloud: đang tắt — thay đổi chỉ nằm trong trình duyệt, mất khi tải lại trang.')}
        </div>
      </div>
    </div>
  )
}

function Action({ icon: Icon, title, desc, children, tone = 'slate' }) {
  const color = { slate: 'text-brand-600', amber: 'text-amber-600', red: 'text-red-600' }[tone]
  return (
    <div className="border border-slate-200 rounded-xl p-3 flex flex-col gap-2">
      <div className="flex items-center gap-2 font-semibold text-slate-800 text-sm">
        <Icon size={16} className={color} />
        {title}
      </div>
      <p className="text-xs text-slate-500 flex-1">{desc}</p>
      <div>{children}</div>
    </div>
  )
}

/**
 * Dọn lịch sử sao lưu backups/hist: chỉ giữ HIST_KEEP bản mới nhất (anh Nick duyệt 18/12/2026).
 * Bước 1 "Kiểm tra": đếm số bản (chỉ đọc danh sách khóa). Bước 2 "Xóa": hỏi xác nhận, xóa từng đợt 500 bản, đếm lại.
 * Chỉ xóa trong backups/hist; dữ liệu chính, backups/latest, prev, meta không bị đụng tới.
 */
function HistCleanup() {
  const t = useT()
  const [st, setSt] = useState({ state: 'idle' }) // idle | checking | ready {keys, del, stats} | deleting {done,total} | done {deleted, left} | error {msg}
  const check = async () => {
    setSt({ state: 'checking' })
    try {
      const keys = await listKeys('backups/hist')
      setSt({ state: 'ready', del: histToDelete(keys, HIST_KEEP), stats: histStats(keys) })
    } catch (e) {
      setSt({ state: 'error', msg: t('Không đọc được cloud') + ': ' + (e.message || e) })
    }
  }
  const run = async () => {
    const { del } = st
    if (!confirmDo(t('Xóa vĩnh viễn {n} bản sao lưu cũ trên cloud, chỉ giữ {k} bản mới nhất? Không lấy lại được.', { n: del.length.toLocaleString('vi-VN'), k: HIST_KEEP }))) return
    setSt({ state: 'deleting', done: 0, total: del.length })
    try {
      await removeChildren('backups/hist', del, (done) => setSt({ state: 'deleting', done, total: del.length }))
      const left = (await listKeys('backups/hist')).length
      setSt({ state: 'done', deleted: del.length, left })
    } catch (e) {
      setSt({ state: 'error', msg: t('Xóa bị dừng giữa chừng') + ': ' + (e.message || e) + '. ' + t('Bấm Kiểm tra để xem còn lại bao nhiêu rồi xóa tiếp.') })
    }
  }
  const n = (x) => x.toLocaleString('vi-VN')
  return (
    <Action icon={Trash2} tone="amber" title={t('Dọn lịch sử sao lưu')} desc={t('App tự sao lưu lên cloud mỗi ngày 1 bản và chỉ giữ {k} bản mới nhất. Nút này xóa các bản cũ hơn còn tồn từ trước.', { k: HIST_KEEP })}>
      {st.state === 'ready' ? (
        <div className="flex flex-col items-start gap-1.5">
          <span className="text-xs text-slate-600">
            {t('Đang có {n} bản', { n: n(st.stats.count) })}
            {st.stats.first && ` · ${fmtDateTime(st.stats.first)} → ${fmtDateTime(st.stats.last)}`}
          </span>
          {st.del.length ? (
            <Button variant="danger" icon={Trash2} onClick={run}>
              {t('Xóa {n} bản cũ, giữ {k} bản', { n: n(st.del.length), k: HIST_KEEP })}
            </Button>
          ) : (
            <span className="text-xs text-emerald-700">{t('Không có gì để dọn.')}</span>
          )}
        </div>
      ) : st.state === 'deleting' ? (
        <ProgressBar tone="red" done={st.done} total={st.total} label={t('Đã xóa {done}/{total} bản', { done: n(st.done), total: n(st.total) })} />
      ) : (
        <div className="flex flex-col items-start gap-1.5">
          <Button icon={Search} onClick={check} disabled={st.state === 'checking'}>
            {st.state === 'checking' ? t('Đang kiểm tra…') : t('Kiểm tra')}
          </Button>
          {st.state === 'done' && (
            <span className="text-xs text-emerald-700">{t('Đã xóa {n} bản, còn {left} bản.', { n: n(st.deleted), left: n(st.left) })}</span>
          )}
          {st.state === 'error' && <span className="text-xs text-red-600">{st.msg}</span>}
        </div>
      )}
    </Action>
  )
}

export default function Backup() {
  const t = useT()
  const { data, save, loadBackup, writeEnabled, backupFirst, source } = useData()
  const { users } = useAuth()
  const [msg, flash] = useFlash(8000)
  const sumText = (s) => `${s.at} · ${s.reason}\n${s.scores} ${t('điểm')} · ${s.wo} WO · ${s.users} user`

  const download = () => {
    const p = backupFromData(data, 'manual')
    if (!backupWorth(p)) return flash(t('Chưa có dữ liệu để sao lưu'))
    downloadText(backupFileName(p), JSON.stringify(p, null, 2))
    flash(t('Đã tải file sao lưu') + ' · ' + sumText(backupSummary(p)).replace('\n', ' · '))
  }

  // Bản gốc nguyên vẹn của cả database (mỗi mục còn {_json}), kể cả backups/*. Dùng để giữ một bản an toàn trên máy.
  // Hai bước: đọc cloud trước, rồi bấm "Lưu file" để tải. iPhone (Safari) chỉ cho tải file khi lệnh tải nằm ngay
  // trong cú bấm, nên không tải ngay sau khi chờ đọc cloud được.
  const [raw, setRaw] = useState({ state: 'idle' }) // idle | loading {done,total,bytes} | ready {name, parts, n, mb, hist} | error {msg}
  const mbOf = (bytes) => (bytes / 1048576).toFixed(1)
  const readRaw = async () => {
    setRaw({ state: 'loading', done: 0, total: 0, bytes: 0 })
    try {
      // Đọc từng nhánh, bỏ qua lịch sử sao lưu backups/hist (rất nặng) — xem readRootParts.
      const { leaves, histKeys } = await readRootParts((p) => setRaw({ state: 'loading', ...p }))
      const parts = rawJsonParts(leaves)
      const bytes = parts.reduce((s, x) => s + x.length, 0)
      if (bytes <= 2) return setRaw({ state: 'error', msg: t('Cloud chưa có dữ liệu') })
      const at = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')
      setRaw({ state: 'ready', name: `mtvn-ft-pi-cloud-raw-${at}.json`, parts, n: leaves.length, mb: mbOf(bytes), hist: histStats(histKeys) })
    } catch (e) {
      setRaw({ state: 'error', msg: t('Không đọc được cloud') + ': ' + (e.message || e) })
    }
  }
  const saveRaw = () => {
    downloadText(raw.name, raw.parts)
    flash(t('Đã tải toàn bộ dữ liệu cloud') + ` (${raw.n} ${t('mục')})`)
  }

  const view = async (file) => {
    try {
      const p = await readJson(file)
      const ok = confirmDo(
        t('Mở file sao lưu để xem?') + '\n' + sumText(backupSummary(p)) + '\n\n' +
          t('Trang sẽ hiện dữ liệu trong file thay cho dữ liệu cloud. KHÔNG ghi gì lên cloud. Tải lại trang để quay về dữ liệu cloud.') + '\n' +
          t('Nếu tài khoản của anh không có trong file, anh sẽ bị đăng xuất.'),
      )
      if (!ok) return
      loadBackup(p)
      flash(t('Đã mở file sao lưu (chỉ xem trong trình duyệt)'))
    } catch (e) {
      flash(t('Không đọc được file') + ': ' + (e.message || e))
    }
  }

  const restore = async (file) => {
    let p
    try {
      p = await readJson(file)
    } catch (e) {
      return flash(t('Không đọc được file') + ': ' + (e.message || e))
    }
    if (!p || typeof p !== 'object' || !backupWorth(p)) return flash(t('File không có dữ liệu hữu ích (0 điểm / 0 job / 0 thành viên)'))
    const { entries, usersSkipped } = restorePlan(p, users)
    const ok = confirmDo(
      t('KHÔI PHỤC từ file sao lưu?') + '\n' + sumText(backupSummary(p)) + '\n\n' +
        t('Các mục sau sẽ bị GHI ĐÈ toàn bộ') + ': ' + entries.map(([k]) => k).join(', ') + '\n' +
        (usersSkipped ? t('Bỏ qua app_users: danh sách hiện tại có nhiều tài khoản hơn file.') + '\n' : '') +
        (writeEnabled ? t('Ghi cloud đang BẬT: dữ liệu trên cloud sẽ bị thay.') : t('Ghi cloud đang tắt: chỉ đổi dữ liệu trong trình duyệt.')),
    )
    if (!ok) return
    if (!(await backupFirst('before-restore')).ok) return flash(t('Không sao lưu được lên cloud nên đã dừng để an toàn. Kiểm tra mạng rồi thử lại.'))
    let failed = 0
    for (const [k, v] of entries) {
      const res = await save(k, v)
      if (writeEnabled && !res.ok) failed++
    }
    flash(
      failed
        ? t('Khôi phục xong nhưng {n} mục ghi cloud lỗi — kiểm tra mạng rồi thử lại.', { n: failed })
        : writeEnabled
          ? t('Đã khôi phục {n} mục lên cloud.', { n: entries.length })
          : t('Đã khôi phục {n} mục trong trình duyệt (ghi cloud đang tắt).', { n: entries.length }),
    )
  }

  return (
    <>
      <CloudStatus />
      <Card title={t('Sao lưu / Khôi phục')} icon={FileJson}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Action icon={Download} title={t('Tải file sao lưu JSON')} desc={t('Gom toàn bộ dữ liệu đang hiển thị (điểm, job, KPI, tài khoản…) vào một file JSON trên máy.')}>
            <Button onClick={download} icon={Download}>
              {t('Tải file')}
            </Button>
          </Action>
          <Action icon={Cloud} title={t('Tải toàn bộ dữ liệu cloud (bản gốc)')} desc={t('Tải nguyên vẹn database Firebase, đúng định dạng đang lưu. Không kèm lịch sử sao lưu tự động của bản cũ (rất nặng). Bấm 1 lần để đọc, rồi bấm Lưu file.')}>
            {source === 'demo' ? (
              <p className="text-xs text-slate-400">{t('Không dùng được với dữ liệu mẫu.')}</p>
            ) : raw.state === 'ready' ? (
              <div className="flex flex-col items-start gap-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="primary" onClick={saveRaw} icon={Download}>
                    {t('Lưu file')} ({raw.mb} MB)
                  </Button>
                  <span className="text-xs text-emerald-700">{t('Đã đọc {n} phần từ cloud', { n: raw.n })}</span>
                </div>
                {raw.hist.count > 0 && (
                  <span className="text-xs text-amber-700">
                    {t('Lịch sử sao lưu trên cloud (không tải kèm): {n} bản', { n: raw.hist.count.toLocaleString('vi-VN') })}
                    {raw.hist.first && ` · ${fmtDateTime(raw.hist.first)} → ${fmtDateTime(raw.hist.last)}`}
                    {' · '}
                    {t('24 giờ qua: {n} bản', { n: raw.hist.recent })}
                  </span>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-start gap-1.5 w-full">
                <Button onClick={readRaw} icon={Cloud} disabled={raw.state === 'loading'}>
                  {raw.state === 'loading' ? t('Đang đọc cloud…') : t('Tải bản gốc')}
                </Button>
                {raw.state === 'loading' && raw.total > 0 && <ProgressBar done={raw.done} total={raw.total} label={t('Đã đọc {done}/{total} phần', { done: raw.done, total: raw.total }) + ` · ${mbOf(raw.bytes)} MB`} />}
                {raw.state === 'error' && <span className="text-xs text-red-600">{raw.msg}</span>}
              </div>
            )}
          </Action>
          {source === 'cloud' && <HistCleanup />}
          <Action icon={Eye} title={t('Mở file sao lưu để xem')} desc={t('Xem dữ liệu trong file ngay trên trang. Chỉ xem trong trình duyệt, không ghi lên cloud.')}>
            <FileButton icon={Eye} accept="application/json,.json" onFile={view}>
              {t('Chọn file…')}
            </FileButton>
          </Action>
          <Action icon={UploadCloud} tone="red" title={t('Khôi phục lên cloud')} desc={t('Ghi đè các mục có trong file lên dữ liệu hiện tại. Có hỏi xác nhận trước khi ghi.')}>
            <FileButton icon={UploadCloud} accept="application/json,.json" onFile={restore} variant="danger">
              {t('Chọn file…')}
            </FileButton>
          </Action>
        </div>
        <FlashText msg={msg} />
        <p className="mt-3 text-[11px] text-slate-400 flex items-center gap-1">
          <Cloud size={12} /> {t('Nên tải file sao lưu trước khi khôi phục hoặc nhập Excel.')}
        </p>
      </Card>
    </>
  )
}
