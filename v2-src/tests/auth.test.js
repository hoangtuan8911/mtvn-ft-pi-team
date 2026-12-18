import test from 'node:test'
import assert from 'node:assert/strict'
import { canShow, canEdit, packSession } from '../src/lib/auth.js'

const admin = (perms) => packSession({ login: 'nick', name: 'Nick', role: 'admin', perms })

test('admin: tab ẩn khi bỏ "Hiện", vẫn sửa được, Cài đặt luôn hiện', () => {
  const s = admin({ kpi: { show: false, edit: false } })
  assert.equal(canShow(s, false, 'kpi'), false)
  assert.equal(canShow(s, false, 'dashboard'), true)
  assert.equal(canShow(s, false, 'settings'), true)
  assert.equal(canEdit(s, false, 'kpi'), true)
})

test('admin: dữ liệu cũ (mọi tab show:true) vẫn thấy đủ 13 tab', () => {
  const s = admin({})
  for (const t of ['dashboard', 'assess', 'suggest', 'heatmap', 'progress', 'actions', 'kpi', 'jobnote', 'issues', 'pendingjobs', 'sharepoint', 'conversation', 'settings'])
    assert.equal(canShow(s, false, t), true, t)
})

test('đăng nhập bằng PIN admin: thấy tất cả', () => {
  assert.equal(canShow(null, true, 'kpi'), true)
})
