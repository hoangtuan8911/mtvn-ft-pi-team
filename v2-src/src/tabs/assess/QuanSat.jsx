// Tab con "Quan sát Team": nhúng app Ghi quan sát (public/quan-sat-embed.js, viết bằng JS thuần).
// Script đặt window.Mt4QuanSat = { mount(el, opts) → { update(opts), destroy() } }.
// index.html đã nạp sẵn script; nếu chưa có thì nạp động một lần. Dữ liệu: mục quan_sat = { obs: [...] }.
import { useEffect, useRef, useState } from 'react'
import { useData } from '../../data/DataContext.jsx'
import { useT } from '../../i18n/i18n.jsx'

let loading = null
function loadEmbed() {
  if (window.Mt4QuanSat) return Promise.resolve()
  if (!loading)
    loading = new Promise((ok, fail) => {
      const s = document.createElement('script')
      s.src = './quan-sat-embed.js'
      s.onload = ok
      s.onerror = () => ((loading = null), fail(new Error('load')))
      document.head.appendChild(s)
    })
  return loading
}

export default function QuanSat({ members, canEdit }) {
  const t = useT()
  const { data, save } = useData()
  const host = useRef(null)
  const api = useRef(null)
  const [err, setErr] = useState(false)
  // Gói tùy chọn mới nhất; onChange luôn ghi cả mục quan_sat
  const opts = { members, canEdit, data: data.quan_sat, onChange: (next) => save('quan_sat', { obs: Array.isArray(next && next.obs) ? next.obs : [] }) }
  const optsRef = useRef(opts)
  optsRef.current = opts

  // Gắn một lần khi mở tab con, gỡ khi rời đi
  useEffect(() => {
    let alive = true
    loadEmbed()
      .then(() => {
        if (alive && host.current) api.current = window.Mt4QuanSat.mount(host.current, optsRef.current)
      })
      .catch(() => alive && setErr(true))
    return () => {
      alive = false
      try {
        api.current && api.current.destroy()
      } catch {}
      api.current = null
    }
  }, [])

  // Dữ liệu / người / quyền đổi → báo cho app nhúng vẽ lại
  useEffect(() => {
    if (api.current) api.current.update(optsRef.current)
  }, [members, canEdit, data.quan_sat])

  if (err) return <div className="text-sm text-red-600 py-6 text-center">{t('Không tải được app Ghi quan sát.')}</div>
  return <section ref={host} className="mt4-qs-host" />
}
