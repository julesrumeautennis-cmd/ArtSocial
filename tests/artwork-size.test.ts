import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fitImageSize, resizeImageSize } from '../src/core/artwork-size.ts'

test('flat works fit the original format inside the default 70 cm envelope', () => {
  for (const [pxWidth, pxHeight] of [[4032, 3024], [1100, 1700], [900, 900], [5760, 360]]) {
    const size = fitImageSize(pxWidth, pxHeight)
    assert.equal(Math.max(size.width, size.height), 70)
    assert.ok(Math.abs(size.width / size.height - pxWidth / pxHeight) < 1e-12)
  }
})

test('custom sizes use the original aspect on each edit without accumulating rounding', () => {
  const aspect = 1100 / 1700
  const first = resizeImageSize(aspect, 'width', 43)
  const next = resizeImageSize(aspect, 'height', first.height * 2)
  assert.equal(first.width, 43)
  assert.ok(Math.abs(next.width - 86) < 1e-12)
  assert.deepEqual(fitImageSize(4, 3, 100), { width: 100, height: 75 })
  assert.throws(() => fitImageSize(300, 0), RangeError)
  assert.throws(() => resizeImageSize(aspect, 'height', Infinity), RangeError)
})
