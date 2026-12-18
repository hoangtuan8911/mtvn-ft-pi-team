import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  TEAM_ID, makeRoster, dmId, ensureTeam, openDm, findAssignee, addMessage, sendTargets, applyVote,
  unreadCount, markRead, addNotifs, colorFor,
} from '../src/lib/conversation.js'

const roster = makeRoster([
  { login: 'Admin', name: 'Admin Demo', role: 'admin' },
  { login: 'nick', name: 'Nick Lai' },
  { login: 'ace', name: 'Ace Nguyen' },
  { login: '' },
])
const logins = roster.map((u) => u.login)

test('makeRoster: chữ thường, bỏ login rỗng', () => {
  assert.deepEqual(logins, ['admin', 'nick', 'ace'])
})

test('dmId không phụ thuộc thứ tự', () => {
  assert.equal(dmId('nick', 'Admin'), 'dm_admin__nick')
  assert.equal(dmId('admin', 'nick'), dmId('nick', 'admin'))
})

test('ensureTeam: thêm nhóm team ở đầu, đồng bộ thành viên', () => {
  const a = ensureTeam({ threads: [], messages: {} }, logins)
  assert.equal(a.threads[0].id, TEAM_ID)
  assert.deepEqual(a.threads[0].members, logins)
  const b = ensureTeam({ threads: [{ ...a.threads[0], members: ['x'], title: '' }], messages: {} }, logins)
  assert.deepEqual(b.threads[0].members, logins)
  assert.equal(b.threads[0].title, 'Tất cả tài khoản')
})

test('openDm: tạo một lần', () => {
  const c = ensureTeam({ threads: [], messages: {} }, logins)
  const r = openDm(c, 'admin', 'nick', 'Nick Lai')
  assert.equal(r.created, true)
  assert.equal(r.conv.threads[0].type, 'dm')
  assert.deepEqual(r.conv.threads[0].members, ['admin', 'nick'])
  assert.equal(openDm(r.conv, 'nick', 'admin').created, false)
})

test('findAssignee: @login, @tên, @tên kèm chữ phía sau', () => {
  assert.equal(findAssignee('nhờ @nick', roster), 'nick')
  assert.equal(findAssignee('nhờ @Ace Nguyen', roster), 'ace')
  assert.equal(findAssignee('@nick làm giúp report', roster), 'nick')
  assert.equal(findAssignee('không giao ai', roster), '')
  assert.equal(findAssignee('@zzz', roster), '')
})

test('addMessage cập nhật lastText/lastAt/lastBy', () => {
  const c = ensureTeam({ threads: [], messages: {} }, logins)
  const msg = { id: 'm1', by: 'Nick Lai', byLogin: 'nick', text: 'x'.repeat(100), at: '2026-12-18T01:00:00.000Z', assignTo: '' }
  const n = addMessage(c, TEAM_ID, msg)
  assert.equal(n.messages.team.length, 1)
  assert.equal(n.threads[0].lastText.length, 80)
  assert.equal(n.threads[0].lastBy, 'Nick Lai')
  assert.equal(c.messages.team, undefined) // không sửa dữ liệu cũ
})

test('sendTargets: nhóm = mọi người khác, riêng = người còn lại', () => {
  const c = ensureTeam({ threads: [], messages: {} }, logins)
  assert.deepEqual(sendTargets(c.threads[0], logins, 'nick'), ['admin', 'ace'])
  assert.deepEqual(sendTargets({ type: 'dm', members: ['admin', 'nick'] }, logins, 'nick'), ['admin'])
})

test('applyVote: bỏ phiếu, hủy phiếu, đủ phiếu thì xóa', () => {
  let c = openDm(ensureTeam({ threads: [], messages: {} }, logins), 'admin', 'nick').conv
  const id = 'dm_admin__nick'
  c = addMessage(c, id, { id: 'm', by: 'A', byLogin: 'admin', text: 'hi', at: 'x', assignTo: '' })
  let r = applyVote(c, id, 'admin', logins)
  assert.equal(r.result, 'voted')
  assert.equal(r.voted, 1)
  assert.equal(r.total, 2)
  r = applyVote(r.conv, id, 'admin', logins)
  assert.equal(r.result, 'unvoted')
  r = applyVote(applyVote(r.conv, id, 'admin', logins).conv, id, 'nick', logins)
  assert.equal(r.result, 'deleted')
  assert.ok(!r.conv.threads.some((t) => t.id === id))
  assert.deepEqual(r.conv.messages[id], [])
})

test('applyVote: xóa team thì tạo lại nhóm trống', () => {
  let c = ensureTeam({ threads: [], messages: { team: [{ id: 'm' }] } }, ['a', 'b'])
  c = applyVote(c, TEAM_ID, 'a', ['a', 'b']).conv
  const r = applyVote(c, TEAM_ID, 'b', ['a', 'b'])
  assert.equal(r.result, 'deleted')
  assert.equal(r.conv.threads[0].id, TEAM_ID)
  assert.deepEqual(r.conv.threads[0].deleteVotes, {})
  assert.deepEqual(r.conv.messages.team, [])
})

test('unreadCount / markRead', () => {
  const items = [
    { id: '1', to: 'nick', threadId: 'team', read: false },
    { id: '2', to: 'nick', threadId: 'team', read: true },
    { id: '3', to: 'admin', threadId: 'team', read: false },
    { id: '4', to: '', threadId: 'team', read: false },
    { id: '5', to: 'nick', threadId: 'dm_x', read: false },
  ]
  assert.equal(unreadCount(items, 'nick', 'Nick Lai', 'team'), 2)
  const next = markRead(items, 'nick', 'Nick Lai', 'team')
  assert.equal(unreadCount(next, 'nick', 'Nick Lai', 'team'), 0)
  assert.equal(next[2].read, false)
  assert.equal(markRead(next, 'nick', 'Nick Lai', 'team'), null)
  assert.equal(unreadCount(items, '', '', 'team'), 0)
})

test('addNotifs: bỏ người gửi, chèn đầu, giữ 200', () => {
  const old = Array.from({ length: 200 }, (_, i) => ({ id: 'o' + i }))
  const out = addNotifs(old, 'admin', [
    { to: 'nick', title: 'T', body: 'B', threadId: 'team' },
    { to: 'admin', title: 'T', body: 'B', threadId: 'team' },
  ])
  assert.equal(out.length, 200)
  assert.equal(out[0].to, 'nick')
  assert.equal(out[0].from, 'admin')
  assert.equal(out[0].tab, 'conversation')
  assert.equal(out[0].read, false)
  assert.equal(out[1].id, 'o0')
})

test('colorFor: cố định; Nick luôn màu đầu', () => {
  assert.deepEqual(colorFor('nick'), colorFor('nick'))
  assert.equal(colorFor('nick.lai').bg, '#dbeafe')
  assert.equal(colorFor('Lại Hoàng Tuấn').bg, '#dbeafe')
})
