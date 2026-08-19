import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getCalendar, leadingBlanks, resolveWeekStart, weekdayLabels } from './calendar'

const greg = getCalendar('gregorian')
const jal = getCalendar('jalali')

test('weekday initials rotate to the chosen start day', () => {
  assert.deepEqual(weekdayLabels(greg, 0), ['S', 'M', 'T', 'W', 'T', 'F', 'S'])
  assert.deepEqual(weekdayLabels(greg, 1), ['M', 'T', 'W', 'T', 'F', 'S', 'S'])
  // Saturday first, then Sunday onward.
  assert.deepEqual(weekdayLabels(greg, 6), ['S', 'S', 'M', 'T', 'W', 'T', 'F'])
  // شنبه leads when the week starts on Saturday.
  assert.deepEqual(weekdayLabels(jal, 6), ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'])
  assert.equal(weekdayLabels(jal, 0)[0], 'ی', 'Sunday start leads with یکشنبه')
})

test('a day lands under its own weekday column, whatever the start day', () => {
  // 1 August 2026 is a Saturday.
  assert.equal(greg.firstWeekday('2026-08'), 6)

  for (const start of [0, 1, 6] as const) {
    const blanks = leadingBlanks(greg, '2026-08', start)
    const labels = weekdayLabels(greg, start)
    // The column the 1st occupies must be labelled with its real weekday.
    assert.equal(labels[blanks], 'S', `start=${start} put 1 Aug under ${labels[blanks]}`)
  }
})

test('Mordad 1405 starts on Thursday in every week layout', () => {
  // 1 Mordad 1405 = 23 July 2026, a Thursday.
  assert.equal(jal.firstWeekday('j1405-05'), 4)

  assert.equal(leadingBlanks(jal, 'j1405-05', 6), 5, 'Saturday-start: 5 blanks')
  assert.equal(leadingBlanks(jal, 'j1405-05', 0), 4, 'Sunday-start: 4 blanks')

  for (const start of [0, 1, 6] as const) {
    const labels = weekdayLabels(jal, start)
    assert.equal(labels[leadingBlanks(jal, 'j1405-05', start)], 'پ')
  }
})

test('week start falls back to the calendar convention', () => {
  assert.equal(resolveWeekStart(jal, null), 6, 'Jalali defaults to Saturday')
  assert.equal(resolveWeekStart(greg, null), 0, 'Gregorian defaults to Sunday')
  assert.equal(resolveWeekStart(greg, 6), 6, 'an explicit choice wins')
  assert.equal(resolveWeekStart(jal, 1), 1)
  assert.equal(resolveWeekStart(jal, 99), 6, 'out-of-range falls back')
})

test('every month fits in its grid', () => {
  for (const [cal, keys] of [
    [greg, ['2026-01', '2026-02', '2026-08', '2024-02']],
    [jal, ['j1405-01', 'j1405-05', 'j1405-12', 'j1403-12']],
  ] as const) {
    for (const key of keys) {
      for (const start of [0, 1, 6] as const) {
        const total = leadingBlanks(cal, key, start) + cal.daysInMonth(key)
        assert.ok(total <= 42, `${key} start=${start} needs ${total} cells`)
      }
    }
  }
})
