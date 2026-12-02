import { test } from 'node:test'
import assert from 'node:assert/strict'
import buildPropertyTypes from '../src/buildPropertyTypes.js'

const types = [[2, 'Retail', '10.14', 'Retail Property', '', 'retail']]
const subtypes = [
  [10, 'Shops', '', 'A1 Shop,Shop', 2, 'shops'],
  [14, 'Bars/Pubs', 'Bars,Pubs', '', 2],
]

test('the stored listing address rides on the type and subtype', () => {
  const [retail] = buildPropertyTypes(types, subtypes)
  assert.equal(retail.slug, 'retail')
  assert.equal(retail.subtypes[0].slug, 'shops')
})

test('a row without one (older catalog) has no slug key, so readers compute it', () => {
  const [retail] = buildPropertyTypes(types, subtypes)
  assert.equal('slug' in retail.subtypes[1], false)
  const [old] = buildPropertyTypes([[2, 'Retail', '10', 'Retail Property', '']], [[10, 'Shops', '', '', 2]])
  assert.equal('slug' in old, false)
  assert.equal('slug' in old.subtypes[0], false)
})

test('Unspecified (type 50, subtype 129) is left out by id, whatever it is called', () => {
  const built = buildPropertyTypes(
    [...types, [50, 'Not stated', '129', 'Not stated', '', 'unspecifieds'], [3, 'Office', '20.129', 'Office', '', 'offices']],
    [...subtypes, [129, 'Not stated', '', '', 50, 'unspecified'], [20, 'Serviced office', '', '', 3, 'serviced-offices']],
  )
  assert.deepEqual(built.map((t) => t.id), [2, 3])
  assert.deepEqual(built[1].subtypes.map((s) => s.id), [20])
})
