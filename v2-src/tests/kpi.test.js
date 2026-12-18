import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  num, bag, pct, weightOf, periodMonths, memberAvg, teamAvg, setCell, setBatchNote, autoScoreMonth,
  weightedScore, weightedPct, newKpi, kpisOfYear, yearList, pctColor,
} from '../src/lib/kpi.js'

const M = ['A', 'B']
const k = (o = {}) => ({ id: 'k', target: 100, higher: true, weight: 50, months: {}, scores: {}, batchNotes: {}, ...o })

test('num / bag / pct / weightOf', () => {
  assert.equal(num(''), null)
  assert.equal(num('abc'), null)
  assert.equal(num('3.5'), 3.5)
  assert.deepEqual(bag({ 1: [1] }, 1), {})
  assert.deepEqual(bag({ 1: { A: 2 } }, '1'), { A: 2 }) // khóa tháng dạng chuỗi trên cloud
  assert.equal(pct(80, 100), 80)
  assert.equal(pct(80, 0), null)
  assert.equal(weightOf({ weight: '-5' }), 0)
  assert.equal(weightOf({ weight: '20' }), 20)
})

test('periodMonths', () => {
  assert.deepEqual(periodMonths('month', 5), [5])
  assert.deepEqual(periodMonths('quarter', 5), [4, 5, 6])
  assert.equal(periodMonths('year', 5).length, 12)
})

test('setCell: ghi, xóa ô, xóa tháng rỗng; không sửa object gốc', () => {
  const a = k()
  const b = setCell(a, 'months', 3, 'A', '90')
  assert.deepEqual(b.months, { 3: { A: 90 } })
  assert.deepEqual(a.months, {})
  const c = setCell(b, 'months', 3, 'A', '')
  assert.deepEqual(c.months, {})
})

test('setBatchNote', () => {
  const a = setBatchNote(k(), 4, 'ghi chú')
  assert.equal(a.batchNotes[4], 'ghi chú')
  assert.deepEqual(setBatchNote(a, 4, '').batchNotes, {})
})

test('autoScoreMonth: cao hơn = tốt và thấp hơn = tốt, giới hạn 0–10', () => {
  const up = autoScoreMonth(k({ months: { 1: { A: 85, B: 150 } } }), 1, M)
  assert.deepEqual(up.scores[1], { A: 8.5, B: 10 })
  const down = autoScoreMonth(k({ target: 4, higher: false, months: { 1: { A: 5, B: 2 } } }), 1, M)
  assert.deepEqual(down.scores[1], { A: 8, B: 10 })
  const noTarget = autoScoreMonth(k({ target: null, months: { 1: { A: 5 } } }), 1, M)
  assert.deepEqual(noTarget.scores[1], {})
})

test('memberAvg / teamAvg', () => {
  const x = k({ months: { 1: { A: 80, B: 100 }, 2: { A: 100 } } })
  assert.equal(memberAvg(x, 'months', 'A', [1, 2]), 90)
  assert.equal(memberAvg(x, 'months', 'B', [2]), null)
  assert.equal(teamAvg(x, 'months', 1, M), 90)
})

test('weightedScore / weightedPct: bỏ KPI chưa có điểm hoặc trọng số 0', () => {
  const list = [
    k({ id: '1', weight: 60, scores: { 1: { A: 10 } }, months: { 1: { A: 100 } } }),
    k({ id: '2', weight: 40, scores: { 1: { A: 5 } }, months: { 1: { A: 50 } } }),
    k({ id: '3', weight: 0, scores: { 1: { A: 0 } }, months: { 1: { A: 0 } } }),
  ]
  assert.equal(weightedScore(list, 'A', [1]), 8)
  assert.equal(weightedPct(list, 'A', [1]), 80)
  assert.equal(weightedScore(list, 'B', [1]), null)
})

test('newKpi / kpisOfYear / yearList', () => {
  const n = newKpi({ name: '  FTFR ', target: '95', unit: ' % ', period: 'month', higher: true, weight: '' }, 2026)
  assert.equal(n.name, 'FTFR')
  assert.equal(n.target, 95)
  assert.equal(n.unit, '%')
  assert.equal(n.weight, 0)
  assert.equal(n.year, 2026)
  assert.ok(n.id.startsWith('kpi_'))
  const list = [{ id: 'a', year: 2025 }, { id: 'b', year: 2026 }, { id: 'c' }]
  assert.deepEqual(kpisOfYear(list, 2026).map((x) => x.id), ['b', 'c'])
  assert.ok(yearList(list, 2026).includes(2025))
})

test('pctColor', () => {
  assert.equal(pctColor(100), '#15803d')
  assert.equal(pctColor(85), '#ca8a04')
  assert.equal(pctColor(50), '#ef4444')
})
