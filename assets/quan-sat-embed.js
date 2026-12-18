/*! MTVN Quan sat Team embed — Assess sub-tab */
(function (global) {
'use strict';
const KEY = 'ghiQuanSatTeam_v1';
const CATS = {cm: 'Chuyên môn', gt: 'Giao tiếp', kl: 'Kỷ luật'};
const CAT_COLOR = {cm: '#7c3aed', gt: '#0891b2', kl: '#475569'};
const LEVELS = [
  {max: 2, key: 'red', name: 'Đỏ', color: '#dc2626', text: '#ffffff'},
  {max: 4, key: 'orange', name: 'Cam', color: '#ea580c', text: '#ffffff'},
  {max: 6, key: 'yellow', name: 'Vàng', color: '#eab308', text: '#1e293b'},
  {max: 8, key: 'green', name: 'Xanh lá', color: '#16a34a', text: '#ffffff'},
  {max: 10, key: 'blue', name: 'Xanh dương', color: '#2563eb', text: '#ffffff'}
];
function level(score) {
  const r = Math.round(score);
  return LEVELS.find(l => r <= l.max) || LEVELS[LEVELS.length - 1];
}
function isLow(score) { return Math.round(score) <= 4; }
function emptyData() { return {engineers: [], obs: []}; }
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function today() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function fmtDate(ymd) { const [y, m, d] = ymd.split('-'); return d + '/' + m + '/' + y; }
function loadData(storage) {
  try {
    const raw = storage.getItem(KEY);
    if (!raw) return emptyData();
    const r = checkData(JSON.parse(raw));
    return r.ok ? r.data : emptyData();
  } catch (e) { return emptyData(); }
}
function saveData(storage, data) { storage.setItem(KEY, JSON.stringify(data)); }
function validateObs(o, data) {
  const errs = [];
  if (!data.engineers.some(e => e.id === o.engId)) errs.push('Chưa chọn engineer.');
  if (!CATS[o.cat]) errs.push('Chưa chọn nhóm.');
  if (!(Number.isInteger(o.score) && o.score >= 1 && o.score <= 10)) errs.push('Điểm phải từ 1 đến 10.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(o.date || '')) errs.push('Ngày không hợp lệ.');
  return errs;
}
function addEngineer(data, name) {
  name = (name || '').trim();
  if (!name) return 'Chưa nhập tên.';
  if (data.engineers.some(e => e.name.toLowerCase() === name.toLowerCase())) return 'Tên này đã có.';
  data.engineers.push({id: uid(), name});
  return '';
}
function renameEngineer(data, id, name) {
  name = (name || '').trim();
  if (!name) return 'Chưa nhập tên.';
  if (data.engineers.some(e => e.id !== id && e.name.toLowerCase() === name.toLowerCase())) return 'Tên này đã có.';
  data.engineers.find(e => e.id === id).name = name;
  return '';
}
function obsCount(data, engId) { return data.obs.filter(o => o.engId === engId).length; }
function deleteEngineer(data, id) {
  data.engineers = data.engineers.filter(e => e.id !== id);
  data.obs = data.obs.filter(o => o.engId !== id);
}
function addObs(data, o) {
  const errs = validateObs(o, data);
  if (errs.length) return errs;
  data.obs.push({id: uid(), engId: o.engId, cat: o.cat, content: (o.content || '').trim(), score: o.score, note: (o.note || '').trim(), date: o.date});
  return [];
}
function updateObs(data, id, o) {
  const errs = validateObs(o, data);
  if (errs.length) return errs;
  const t = data.obs.find(x => x.id === id);
  Object.assign(t, {engId: o.engId, cat: o.cat, content: (o.content || '').trim(), score: o.score, note: (o.note || '').trim(), date: o.date});
  return [];
}
function deleteObs(data, id) { data.obs = data.obs.filter(o => o.id !== id); }
function averages(data, engId) {
  const res = {};
  for (const c in CATS) {
    const list = data.obs.filter(o => o.engId === engId && o.cat === c);
    res[c] = list.length ? {n: list.length, avg: list.reduce((s, o) => s + o.score, 0) / list.length} : null;
  }
  return res;
}
function suggestions(data, cat, query) {
  const q = (query || '').trim().toLowerCase();
  const map = new Map();
  data.obs.forEach((o, i) => {
    if (o.cat !== cat || !o.content) return;
    const m = map.get(o.content) || {text: o.content, n: 0, last: -1};
    m.n++; m.last = i; map.set(o.content, m);
  });
  return [...map.values()]
    .filter(m => !q || (m.text.toLowerCase().includes(q) && m.text.toLowerCase() !== q))
    .sort((a, b) => b.n - a.n || b.last - a.last)
    .slice(0, 8).map(m => m.text);
}
function sortedObs(data, engId) {
  return data.obs.map((o, i) => ({o, i})).filter(x => !engId || x.o.engId === engId)
    .sort((a, b) => a.o.date.localeCompare(b.o.date) || a.i - b.i).map(x => x.o);
}
function engName(data, id) { const e = data.engineers.find(x => x.id === id); return e ? e.name : ''; }
function sortedEngineers(data) { return [...data.engineers].sort((a, b) => a.name.localeCompare(b.name, 'vi')); }
function excelRows(data) {
  return sortedObs(data).map(o => ({
    'Ngày': fmtDate(o.date), 'Engineer': engName(data, o.engId), 'Nhóm': CATS[o.cat],
    'Điểm': o.score, 'Nội dung': o.content, 'Ghi chú': o.note
  }));
}
function makeBackup(data) {
  return JSON.stringify({app: 'ghi-quan-sat-team', version: 1, exportedAt: new Date().toISOString(), data}, null, 1);
}
function checkData(d) {
  if (!d || !Array.isArray(d.engineers) || !Array.isArray(d.obs)) return {ok: false, error: 'Thiếu danh sách engineer hoặc quan sát.'};
  const ids = new Set();
  for (const e of d.engineers) {
    if (!e || typeof e.id !== 'string' || typeof e.name !== 'string' || !e.name.trim() || ids.has(e.id)) return {ok: false, error: 'Dữ liệu engineer không hợp lệ.'};
    ids.add(e.id);
  }
  for (const o of d.obs) {
    if (!o || typeof o.id !== 'string' || typeof o.content !== 'string' || typeof o.note !== 'string' || validateObs(o, d).length) return {ok: false, error: 'Dữ liệu quan sát không hợp lệ.'};
  }
  return {ok: true, data: {engineers: d.engineers.map(e => ({id: e.id, name: e.name})),
    obs: d.obs.map(o => ({id: o.id, engId: o.engId, cat: o.cat, content: o.content, score: o.score, note: o.note, date: o.date}))}};
}
function parseBackup(text) {
  let j;
  try { j = JSON.parse(text); } catch (e) { return {ok: false, error: 'File không phải JSON.'}; }
  if (!j || j.app !== 'ghi-quan-sat-team') return {ok: false, error: 'Không phải file sao lưu của app này.'};
  return checkData(j.data);
}
/* ===== HẾT LOGIC ===== */

/* ===== GIAO DIỆN ===== */
const $ = id => document.getElementById(id);
let data = loadData(localStorage);
const form = {cat: '', score: 0, editId: null};
let currentEng = '';

function esc(s) { return String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c])); }
function chartSVG(list) {
  const W = 340, H = 190, L = 26, R = 10, T = 10, B = 28;
  const ts = list.map(o => Date.parse(o.date + 'T00:00:00'));
  const t0 = Math.min(...ts), t1 = Math.max(...ts);
  const x = t => t1 === t0 ? L + (W - L - R) / 2 : L + (t - t0) / (t1 - t0) * (W - L - R);
  const y = s => T + (10 - s) / 9 * (H - T - B);
  let g = `<rect x="${L}" y="${y(4.5)}" width="${W - L - R}" height="${y(1) - y(4.5)}" fill="#fee2e2"/>`;
  for (let s = 1; s <= 10; s++) {
    g += `<line x1="${L}" x2="${W - R}" y1="${y(s)}" y2="${y(s)}" stroke="#e2e8f0"/>` +
      (s % 2 === 0 || s === 1 ? `<text x="${L - 5}" y="${y(s) + 4}" font-size="10" text-anchor="end" fill="#64748b">${s}</text>` : '');
  }
  for (const c in CATS) {
    const pts = list.filter(o => o.cat === c).map(o => [x(Date.parse(o.date + 'T00:00:00')), y(o.score), o.score]);
    if (pts.length > 1) g += `<polyline fill="none" stroke="${CAT_COLOR[c]}" stroke-width="2.5" points="${pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}"/>`;
    pts.forEach(p => g += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${isLow(p[2]) ? 6 : 4.5}" fill="${level(p[2]).color}" stroke="${CAT_COLOR[c]}" stroke-width="2"/>`);
  }
  const d0 = fmtDate(list[0].date), d1 = fmtDate(list[list.length - 1].date);
  g += `<text x="${L}" y="${H - 8}" font-size="10" fill="#64748b">${d0}</text>`;
  if (t1 !== t0) g += `<text x="${W - R}" y="${H - 8}" font-size="10" text-anchor="end" fill="#64748b">${d1}</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Biểu đồ điểm theo thời gian">${g}</svg>`;
}
const LIBS = {
  jspdf: ['https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js', 'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js'],
  xlsx: ['https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js']
};
const LIB_READY = {jspdf: () => window.jspdf, xlsx: () => window.XLSX};
async function loadLib(name) {
  if (LIB_READY[name]()) return;
  for (const url of LIBS[name]) {
    try {
      await new Promise((ok, fail) => { const s = document.createElement('script'); s.src = url; s.onload = ok; s.onerror = fail; document.head.appendChild(s); });
      if (LIB_READY[name]()) return;
    } catch (e) { /* thử link kế tiếp */ }
  }
  throw new Error('Không tải được thư viện. Kiểm tra kết nối mạng rồi thử lại.');
}
function stamp() { return today().replace(/-/g, ''); }
function isIOS() { return /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
async function saveFile(blob, name) {
  if (isIOS() && navigator.canShare) {
    const file = new File([blob], name, {type: blob.type});
    if (navigator.canShare({files: [file]})) {
      try { await navigator.share({files: [file]}); return; }
      catch (e) { if (e.name === 'AbortError') return; }
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000);
}
function hexRgb(h) { return [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)); }

function membersToEngineers(members) {
  return (members || []).filter(Boolean).map(name => ({ id: String(name), name: String(name) }));
}
function syncEngineersFromMembers(data, members) {
  const engineers = membersToEngineers(members);
  const ids = new Set(engineers.map(e => e.id));
  const orphan = [];
  (data.obs || []).forEach(o => {
    if (!ids.has(o.engId) && !orphan.some(e => e.id === o.engId)) orphan.push({ id: o.engId, name: o.engId });
  });
  data.engineers = engineers.concat(orphan);
  return data;
}

function qsCss() {
  return `.qs-root{--brand:#1a44e6;--bg:#eef2fb;--card:#fff;--text:#1e293b;--muted:#64748b;--line:#dbe2f0;--red:#dc2626;--orange:#ea580c;--yellow:#eab308;--green:#16a34a;--blue:#2563eb;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:var(--text);font-size:15px}
.qs-root *{box-sizing:border-box}
.qs-head{display:flex;align-items:center;gap:10px;margin-bottom:10px;flex-wrap:wrap}
.qs-head img.qs-logo{width:40px;height:40px;border-radius:10px;background:#fff;object-fit:contain;flex-shrink:0}
.qs-head h2{margin:0;font-size:16px;color:var(--brand);flex:1}
.qs-head button{background:#fff;color:var(--brand);border:1px solid #bfdbfe;border-radius:16px;padding:6px 12px;font-weight:600;font-size:13px;cursor:pointer}
.qs-tabs{display:flex;gap:6px;margin-bottom:12px;flex-wrap:wrap}
.qs-tabs button{border:1px solid var(--line);background:#fff;border-radius:10px;padding:8px 12px;font-size:13px;font-weight:600;color:var(--muted);cursor:pointer}
.qs-tabs button.on{background:var(--brand);color:#fff;border-color:var(--brand)}
.qs-root section{display:none}.qs-root section.on{display:block}
.qs-root .card{background:var(--card);border-radius:14px;padding:14px;margin-bottom:12px;box-shadow:0 1px 3px rgba(15,23,42,.08);border:1px solid #f1f5f9}
.qs-root h3{font-size:15px;margin:0 0 10px;color:var(--brand)}
.qs-root label{display:block;font-size:12px;font-weight:600;color:var(--muted);margin:12px 0 6px}
.qs-root label:first-child{margin-top:0}
.qs-root select,.qs-root input[type=text],.qs-root input[type=date],.qs-root textarea{width:100%;font-size:15px;padding:10px;border:1px solid var(--line);border-radius:10px;background:#fff;color:var(--text);font-family:inherit}
.qs-root textarea{min-height:56px;resize:vertical}
.qs-root .seg{display:flex;gap:6px}
.qs-root .seg button{flex:1;padding:10px 4px;border:2px solid var(--line);background:#fff;border-radius:10px;font-size:13px;font-weight:600;color:var(--text);cursor:pointer}
.qs-root .seg button.sel{border-color:var(--brand);background:var(--brand);color:#fff}
.qs-root .scores{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}
.qs-root .scores button{padding:10px 0;border:3px solid transparent;border-radius:10px;font-size:16px;font-weight:700;color:#fff;opacity:.55;cursor:pointer}
.qs-root .scores button.sel{opacity:1;border-color:#0f172a;transform:scale(1.05)}
.qs-root .chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.qs-root .chips button{border:1px solid var(--line);background:#f1f5ff;color:var(--brand);border-radius:16px;padding:6px 10px;font-size:13px;cursor:pointer}
.qs-root .btn{display:block;width:100%;padding:12px;border:0;border-radius:12px;font-size:15px;font-weight:700;background:var(--brand);color:#fff;margin-top:12px;cursor:pointer}
.qs-root .btn.sec{background:#e2e8f0;color:var(--text)}
.qs-root .btn:disabled{opacity:.5;cursor:not-allowed}
.qs-root .err{color:var(--red);font-weight:600;font-size:13px;margin-top:8px;white-space:pre-line}
.qs-root .small{font-size:12px;color:var(--muted)}
.qs-root .mini{border:0;border-radius:8px;padding:7px 10px;font-size:12px;font-weight:600;background:#e0e7ff;color:var(--brand);cursor:pointer}
.qs-root .mini.del{background:#fee2e2;color:var(--red)}
.qs-root .stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.qs-root .stat{border-radius:12px;padding:10px 6px;text-align:center;color:#fff}
.qs-root .stat .t{font-size:11px;font-weight:600}.qs-root .stat .v{font-size:22px;font-weight:800}.qs-root .stat .n{font-size:11px;opacity:.9}
.qs-root .stat.none{background:#e2e8f0;color:var(--muted)}
.qs-root .obs{border-left:5px solid var(--line);padding:10px;border-radius:10px;background:#f8fafc;margin-bottom:8px}
.qs-root .obs.low{background:#fef2f2;border-left-color:var(--red)}
.qs-root .obs .top{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.qs-root .pill{color:#fff;border-radius:8px;padding:2px 9px;font-weight:800;font-size:14px}
.qs-root .cat{font-size:11px;font-weight:700;border-radius:6px;padding:2px 7px;color:#fff}
.qs-root .obs .content{margin:6px 0 2px;font-weight:600}
.qs-root .obs .acts{display:flex;gap:6px;margin-top:8px}
.qs-root .warn{color:var(--red);font-weight:700;font-size:12px}
.qs-root .ro-banner{background:#fff7ed;border:1px solid #fed7aa;color:#c2410c;border-radius:10px;padding:8px 12px;margin-bottom:10px;font-size:13px}
.qs-modal{position:fixed;inset:0;background:rgba(15,23,42,.5);display:none;align-items:flex-start;justify-content:center;z-index:80;padding:24px 12px}
.qs-modal.on{display:flex}
.qs-modal .box{background:#fff;border-radius:14px;width:100%;max-width:640px;max-height:90%;display:flex;flex-direction:column;overflow:hidden}
.qs-modal .mh{display:flex;align-items:center;padding:12px 14px;background:var(--brand);color:#fff}
.qs-modal .mh b{flex:1}
.qs-modal .mh button{background:#fff;color:var(--brand);border:0;border-radius:8px;padding:5px 10px;font-weight:700;cursor:pointer}
.qs-modal .mb{padding:14px;overflow:auto;font-size:14px;line-height:1.5}
.qs-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#0f172a;color:#fff;padding:10px 18px;border-radius:20px;font-weight:600;display:none;z-index:90}`;
}

const HELP = `<p><b>1. Danh sách người:</b> lấy từ roster MTVN. Không thêm/xóa engineer tại đây.</p>
<p><b>2. Ghi quan sát:</b> chọn người, nhóm cm/gt/kl, nội dung, điểm 1–10 → Lưu. Sau lưu giữ người + nhóm.</p>
<p><b>3. Theo người:</b> avg theo nhóm, biểu đồ, sửa/xóa.</p>
<p><b>4. Màu điểm:</b> 1–2 đỏ, 3–4 cam, 5–6 vàng, 7–8 xanh lá, 9–10 xanh dương. ≤4 tô nổi.</p>
<p><b>5. Dữ liệu:</b> PDF (in), Excel, sao lưu JSON. Đồng bộ Firebase.</p>
<p><b>6. Quyền:</b> cần quyền Assess để ghi/sửa/xóa.</p>`;

function mount(container, opts) {
  if (!container) throw new Error('Missing container');
  const state = { opts: opts || {}, data: emptyData(), form: { engId: '', cat: 'cm', score: null, editId: null }, currentEng: '', destroyed: false };
  const canEdit = () => !!state.opts.canEdit;

  function applyOptsData() {
    const members = state.opts.members || [];
    const incoming = state.opts.data && typeof state.opts.data === 'object' ? state.opts.data : emptyData();
    const obs = Array.isArray(incoming.obs) ? incoming.obs : [];
    state.data = syncEngineersFromMembers({
      engineers: [],
      obs: obs.map(o => ({ id: o.id, engId: o.engId, cat: o.cat, content: o.content || '', score: o.score, note: o.note || '', date: o.date }))
    }, members);
  }
  function persist() {
    if (!canEdit()) return;
    if (typeof state.opts.onChange === 'function') state.opts.onChange({ obs: state.data.obs.slice() });
  }

  if (!document.getElementById('qs-embed-style')) {
    const st = document.createElement('style'); st.id = 'qs-embed-style'; st.textContent = qsCss(); document.head.appendChild(st);
  }
  container.classList.add('qs-root');
  container.innerHTML = `
    <div class="qs-head"><img class="qs-logo" src="./assets/takkebong-logo.png" alt="TaKebong" width="40" height="40"><h2>Ghi quan sát Team</h2><button type="button" data-act="help">Hướng dẫn</button></div>
    <div class="ro-banner" style="display:none">Chế độ xem — cần quyền Assess để ghi/sửa.</div>
    <div class="qs-tabs">
      <button type="button" data-tab="ghi" class="on">✎ Ghi</button>
      <button type="button" data-tab="nguoi">📊 Theo người</button>
      <button type="button" data-tab="dl">⇩ Dữ liệu</button>
    </div>
    <section id="qs-tab-ghi" class="on"><div class="card">
      <h3 id="qs-formTitle">Ghi quan sát mới</h3>
      <label>Người</label><select id="qs-fEng"></select>
      <label>Nhóm</label><div class="seg" id="qs-fCat"></div>
      <label>Nội dung</label><input type="text" id="qs-fContent" placeholder="Nhập hoặc chọn nội dung đã ghi trước"><div class="chips" id="qs-fSugg"></div>
      <label>Điểm (1-10)</label><div class="scores" id="qs-fScore"></div>
      <label>Ghi chú</label><textarea id="qs-fNote" placeholder="Không bắt buộc"></textarea>
      <label>Ngày</label><input type="date" id="qs-fDate">
      <div class="err" id="qs-fErr"></div>
      <button class="btn" id="qs-btnSave" type="button">Lưu quan sát</button>
      <button class="btn sec" id="qs-btnCancelEdit" type="button" style="display:none">Hủy sửa</button>
    </div></section>
    <section id="qs-tab-nguoi"><div class="card"><label>Chọn người</label><select id="qs-pEng"></select></div><div id="qs-pView"></div></section>
    <section id="qs-tab-dl">
      <div class="card"><h3>Xuất báo cáo</h3><p class="small">PDF mở hộp thoại in; Excel tải file. Cần mạng cho Excel.</p>
        <button class="btn" id="qs-btnPdf" type="button">Xuất PDF</button>
        <button class="btn" id="qs-btnXlsx" type="button" style="background:#16a34a">Xuất Excel</button></div>
      <div class="card"><h3>Sao lưu</h3><p class="small">JSON backup/restore. Dữ liệu team trên Firebase.</p>
        <button class="btn" id="qs-btnBackup" type="button">Sao lưu ra file</button>
        <button class="btn sec" id="qs-btnRestore" type="button">Nhập lại từ file</button>
        <input type="file" id="qs-fileRestore" accept=".json,application/json" style="display:none"></div>
    </section>
    <div class="qs-modal" id="qs-modal"><div class="box"><div class="mh"><b id="qs-mTitle"></b><button type="button" id="qs-mClose">Đóng</button></div><div class="mb" id="qs-mBody"></div></div></div>
    <div class="qs-toast" id="qs-toast"></div>`;

  const $ = (id) => container.querySelector('#' + id);
  const form = state.form;

  function toast(msg) {
    const el = $('qs-toast'); el.textContent = msg; el.style.display = 'block';
    clearTimeout(toast._t); toast._t = setTimeout(() => { el.style.display = 'none'; }, 1800);
  }
  function showModal(title, html) { $('qs-mTitle').textContent = title; $('qs-mBody').innerHTML = html; $('qs-modal').classList.add('on'); }
  function hideModal() { $('qs-modal').classList.remove('on'); }
  function showTab(tab) {
    container.querySelectorAll('.qs-tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    container.querySelectorAll(':scope > section').forEach(s => s.classList.toggle('on', s.id === 'qs-tab-' + tab));
    if (tab === 'nguoi') renderPerson();
  }
  function engOptions(sel, selected) {
    const list = sortedEngineers(state.data);
    sel.innerHTML = '<option value="">— Chọn —</option>' + list.map(e => `<option value="${esc(e.id)}"${e.id === selected ? ' selected' : ''}>${esc(e.name)}</option>`).join('');
  }
  function renderCatButtons() {
    $('qs-fCat').innerHTML = Object.keys(CATS).map(c => `<button type="button" data-cat="${c}" class="${form.cat === c ? 'sel' : ''}">${CATS[c]}</button>`).join('');
  }
  function renderScoreButtons() {
    $('qs-fScore').innerHTML = Array.from({ length: 10 }, (_, i) => i + 1).map(s => {
      const l = level(s);
      return `<button type="button" data-score="${s}" class="${form.score === s ? 'sel' : ''}" style="background:${l.color}">${s}</button>`;
    }).join('');
  }
  function renderSugg() {
    const list = suggestions(state.data, form.cat, $('qs-fContent').value);
    $('qs-fSugg').innerHTML = list.map(t => `<button type="button" data-text="${esc(t)}">${esc(t)}</button>`).join('');
  }
  function setEditableUI() {
    const ro = !canEdit();
    container.querySelector('.ro-banner').style.display = ro ? 'block' : 'none';
    ['qs-fEng','qs-fContent','qs-fNote','qs-fDate','qs-btnSave','qs-btnRestore'].forEach(id => { const el = $(id); if (el) el.disabled = ro; });
  }
  function resetForm(keep) {
    form.editId = null; form.score = null;
    if (!keep) { form.engId = ''; form.cat = 'cm'; }
    $('qs-formTitle').textContent = 'Ghi quan sát mới';
    $('qs-btnSave').textContent = 'Lưu quan sát';
    $('qs-btnCancelEdit').style.display = 'none';
    $('qs-fContent').value = ''; $('qs-fNote').value = ''; $('qs-fDate').value = today(); $('qs-fErr').textContent = '';
    engOptions($('qs-fEng'), form.engId); if (form.engId) $('qs-fEng').value = form.engId;
    renderCatButtons(); renderScoreButtons(); renderSugg(); setEditableUI();
  }
  function startEdit(id) {
    if (!canEdit()) return;
    const o = state.data.obs.find(x => x.id === id); if (!o) return;
    form.editId = id; form.engId = o.engId; form.cat = o.cat; form.score = o.score;
    $('qs-formTitle').textContent = 'Sửa quan sát'; $('qs-btnSave').textContent = 'Cập nhật';
    $('qs-btnCancelEdit').style.display = 'block';
    engOptions($('qs-fEng'), form.engId); $('qs-fEng').value = form.engId;
    $('qs-fContent').value = o.content || ''; $('qs-fNote').value = o.note || ''; $('qs-fDate').value = o.date; $('qs-fErr').textContent = '';
    renderCatButtons(); renderScoreButtons(); renderSugg(); showTab('ghi');
  }
  function saveForm() {
    if (!canEdit()) return;
    form.engId = $('qs-fEng').value;
    const payload = { engId: form.engId, cat: form.cat, content: $('qs-fContent').value, score: form.score, note: $('qs-fNote').value, date: $('qs-fDate').value };
    const editing = !!form.editId;
    const errs = editing ? updateObs(state.data, form.editId, payload) : addObs(state.data, payload);
    if (errs.length) { $('qs-fErr').textContent = errs.join('\n'); return; }
    persist();
    const keepEng = form.engId, keepCat = form.cat;
    resetForm(false); form.engId = keepEng; form.cat = keepCat;
    engOptions($('qs-fEng'), form.engId); $('qs-fEng').value = form.engId; renderCatButtons();
    refreshAll(); toast(editing ? 'Đã cập nhật' : 'Đã lưu');
  }
  function renderPerson() {
    engOptions($('qs-pEng'), state.currentEng || form.engId);
    if (!state.currentEng) state.currentEng = $('qs-pEng').value || (sortedEngineers(state.data)[0] || {}).id || '';
    if (state.currentEng) $('qs-pEng').value = state.currentEng;
    const id = state.currentEng; const view = $('qs-pView');
    if (!id) { view.innerHTML = '<div class="card small">Chưa có người trong roster.</div>'; return; }
    const av = averages(state.data, id);
    const stats = Object.keys(CATS).map(c => {
      if (!av[c]) return `<div class="stat none"><div class="t">${CATS[c]}</div><div class="v">—</div><div class="n">chưa có</div></div>`;
      const l = level(av[c].avg);
      return `<div class="stat" style="background:${l.color}"><div class="t">${CATS[c]}</div><div class="v">${av[c].avg.toFixed(1)}</div><div class="n">${av[c].n} lần</div></div>`;
    }).join('');
    const items = sortedObs(state.data, id).map(o => {
      const l = level(o.score); const low = isLow(o.score);
      return `<div class="obs${low ? ' low' : ''}"><div class="top"><span class="pill" style="background:${l.color};color:${l.text}">${o.score}</span><span class="cat" style="background:${CAT_COLOR[o.cat]}">${CATS[o.cat]}</span><span class="small">${fmtDate(o.date)}</span>${low ? '<span class="warn">⚠ thấp</span>' : ''}</div>${o.content ? `<div class="content">${esc(o.content)}</div>` : ''}${o.note ? `<div class="small">${esc(o.note)}</div>` : ''}${canEdit() ? `<div class="acts"><button type="button" class="mini" data-edit="${esc(o.id)}">Sửa</button><button type="button" class="mini del" data-delobs="${esc(o.id)}">Xóa</button></div>` : ''}</div>`;
    }).join('') || '<p class="small">Chưa có quan sát.</p>';
    const obsList = sortedObs(state.data, id);
    const chart = obsList.length ? chartSVG(obsList) : '<p class="small">Chưa đủ dữ liệu biểu đồ.</p>';
    view.innerHTML = `<div class="card"><div class="stats">${stats}</div><div style="margin-top:12px">${chart}</div></div><div class="card">${items}</div>`;
  }
  function refreshAll() {
    engOptions($('qs-fEng'), form.engId); if (form.engId) $('qs-fEng').value = form.engId;
    engOptions($('qs-pEng'), state.currentEng); renderSugg();
    if (container.querySelector('#qs-tab-nguoi').classList.contains('on')) renderPerson();
    setEditableUI();
  }

  async function exportPDFHtml() {
    const engineers = sortedEngineers(state.data);
    let body = '';
    engineers.forEach(e => {
      const av = averages(state.data, e.id);
      const avText = Object.keys(CATS).map(c => {
        const a = av[c];
        return `<span style="margin-right:12px;${a && isLow(a.avg) ? 'color:' + level(a.avg).color + ';font-weight:700' : ''}">${CATS[c]}: ${a ? a.avg.toFixed(1) + ' (' + a.n + ')' : 'chưa có'}</span>`;
      }).join('');
      const rows = sortedObs(state.data, e.id).map(o => {
        const l = level(o.score); const bg = isLow(o.score) ? '#fee2e2' : '#fff';
        return `<tr style="background:${bg}"><td>${fmtDate(o.date)}</td><td>${CATS[o.cat]}</td><td style="background:${l.color};color:${l.text};font-weight:700;text-align:center">${o.score}</td><td>${esc(o.content)}</td><td>${esc(o.note)}</td></tr>`;
      }).join('') || '<tr><td colspan="5">Chưa có quan sát.</td></tr>';
      body += `<h2 style="margin:18px 0 6px;font-size:16px">${esc(e.name)}</h2><div style="margin-bottom:6px;font-size:12px">${avText}</div><table style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:10px"><thead><tr style="background:#1a44e6;color:#fff"><th style="padding:6px;text-align:left">Ngày</th><th>Nhóm</th><th>Điểm</th><th>Nội dung</th><th>Ghi chú</th></tr></thead><tbody>${rows}</tbody></table>`;
    });
    if (!engineers.length) body = '<p>Chưa có dữ liệu.</p>';
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>quan-sat-team_${stamp()}</title><style>body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;padding:24px;color:#1e293b}h1{color:#1a44e6;font-size:20px}table td,table th{border:1px solid #dbe2f0;padding:5px 6px;vertical-align:top}@media print{body{padding:0}}</style></head><body><h1>Báo cáo quan sát Team</h1><p style="color:#64748b;font-size:12px">Ngày xuất: ${fmtDate(today())} · Màu điểm: 1-2 đỏ, 3-4 cam, 5-6 vàng, 7-8 xanh lá, 9-10 xanh dương</p>${body}<script>window.onload=function(){setTimeout(function(){window.print()},200)}<\/script></body></html>`;
    const w = window.open('', '_blank');
    if (!w) throw new Error('Trình duyệt chặn popup. Cho phép popup để xuất PDF.');
    w.document.open(); w.document.write(html); w.document.close();
  }

  async function doExportXlsx() {
    await loadLib('xlsx');
    const rows = excelRows(state.data);
    const ws = XLSX.utils.json_to_sheet(rows, { header: ['Ngày', 'Engineer', 'Nhóm', 'Điểm', 'Nội dung', 'Ghi chú'] });
    ws['!cols'] = [{ wch: 12 }, { wch: 20 }, { wch: 12 }, { wch: 6 }, { wch: 50 }, { wch: 40 }];
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Quan sát');
    const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    await saveFile(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'quan-sat-team_' + stamp() + '.xlsx');
  }
  async function runExport(fn, btn) {
    const t = btn.textContent; btn.disabled = true; btn.textContent = 'Đang xuất...';
    try { await fn(); } catch (e) { alert(e.message || String(e)); }
    btn.disabled = false; btn.textContent = t;
  }
  function restoreFromTextLocal(text) {
    if (!canEdit()) return;
    const r = parseBackup(text);
    if (!r.ok) { alert('Không nhập được: ' + r.error + '\nDữ liệu hiện tại giữ nguyên.'); return false; }
    if (!confirm('Thay toàn bộ quan sát hiện tại bằng file sao lưu (' + r.data.obs.length + ' quan sát)?')) return false;
    const nameByOldId = {}; (r.data.engineers || []).forEach(e => { nameByOldId[e.id] = e.name; });
    const memberSet = new Set((state.opts.members || []).map(String));
    const obs = r.data.obs.map(o => {
      const nm = nameByOldId[o.engId] || o.engId;
      let engId = memberSet.has(nm) ? nm : (memberSet.has(o.engId) ? o.engId : nm);
      return { id: o.id || uid(), engId, cat: o.cat, content: o.content || '', score: o.score, note: o.note || '', date: o.date };
    });
    state.data = syncEngineersFromMembers({ engineers: [], obs }, state.opts.members || []);
    persist(); state.currentEng = ''; resetForm(false); refreshAll(); toast('Đã nhập lại dữ liệu'); return true;
  }

  container.querySelector('[data-act=help]').onclick = () => showModal('Hướng dẫn', HELP);
  $('qs-mClose').onclick = hideModal;
  $('qs-modal').onclick = e => { if (e.target.id === 'qs-modal') hideModal(); };
  container.querySelector('.qs-tabs').onclick = e => { const b = e.target.closest('button[data-tab]'); if (b) showTab(b.dataset.tab); };
  $('qs-fCat').onclick = e => { const b = e.target.closest('button'); if (!b || !canEdit()) return; form.cat = b.dataset.cat; renderCatButtons(); renderSugg(); };
  $('qs-fScore').onclick = e => { const b = e.target.closest('button'); if (!b || !canEdit()) return; form.score = Number(b.dataset.score); renderScoreButtons(); };
  $('qs-fContent').oninput = renderSugg;
  $('qs-fSugg').onclick = e => { const b = e.target.closest('button'); if (!b || !canEdit()) return; $('qs-fContent').value = b.dataset.text; renderSugg(); };
  $('qs-btnSave').onclick = saveForm;
  $('qs-btnCancelEdit').onclick = () => { resetForm(false); showTab('nguoi'); };
  $('qs-pEng').onchange = e => { state.currentEng = e.target.value; renderPerson(); };
  $('qs-pView').onclick = e => {
    const ed = e.target.closest('[data-edit]'), del = e.target.closest('[data-delobs]');
    if (ed) startEdit(ed.dataset.edit);
    if (del && canEdit() && confirm('Xóa quan sát này?')) { deleteObs(state.data, del.dataset.delobs); persist(); refreshAll(); toast('Đã xóa'); }
  };
  $('qs-btnPdf').onclick = e => runExport(exportPDFHtml, e.target);
  $('qs-btnXlsx').onclick = e => runExport(doExportXlsx, e.target);
  $('qs-btnBackup').onclick = () => saveFile(new Blob([makeBackup({ engineers: state.data.engineers.slice(), obs: state.data.obs.slice() })], { type: 'application/json' }), 'sao-luu-quan-sat_' + stamp() + '.json');
  $('qs-btnRestore').onclick = () => { if (canEdit()) $('qs-fileRestore').click(); };
  $('qs-fileRestore').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    const rd = new FileReader();
    rd.onload = () => restoreFromTextLocal(String(rd.result));
    rd.onerror = () => alert('Không đọc được file. Dữ liệu hiện tại giữ nguyên.');
    rd.readAsText(f); e.target.value = '';
  };

  applyOptsData(); resetForm(false); refreshAll();
  return {
    update(nextOpts) {
      if (state.destroyed) return;
      state.opts = Object.assign({}, state.opts, nextOpts || {});
      applyOptsData(); refreshAll();
    },
    destroy() { state.destroyed = true; try { container.innerHTML = ''; container.classList.remove('qs-root'); } catch (_) {} }
  };
}

global.Mt4QuanSat = { mount, emptyData, checkData };
})(typeof window !== 'undefined' ? window : globalThis);
