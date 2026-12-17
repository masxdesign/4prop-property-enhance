import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  HIDE_IDENTITY_BITS,
  HIDE_IDENTITY_ALL,
  DEFAULT_HIDE_IDENTITY_MASK,
  normaliseHideIdentityMask,
  effectiveSiteMask,
  hiddenParts,
  buildHideContext,
  maskPropertyRow,
  maskPropertyRows,
  needsViewerOrg,
  pruneCompanies,
} from '../src/hideIdentity.js';

test("EACH's bits", () => {
  assert.deepEqual(HIDE_IDENTITY_BITS.map((b) => b.bit), [1, 2, 4, 8, 32, 64, 128, 256, 512]);
  assert.equal(HIDE_IDENTITY_ALL, 1007);
  assert.equal(DEFAULT_HIDE_IDENTITY_MASK, 2 + 4 + 32 + 64 + 128);
});

test('mask normalisation', () => {
  assert.equal(normaliseHideIdentityMask(null), null);
  assert.equal(normaliseHideIdentityMask(''), null);
  assert.equal(normaliseHideIdentityMask('abc'), null);
  assert.equal(normaliseHideIdentityMask(-1), null);
  assert.equal(normaliseHideIdentityMask(0), 0, '0 = honour nothing, not the default');
  assert.equal(normaliseHideIdentityMask(16 | 2), 2, 'unknown bits dropped');
  assert.equal(normaliseHideIdentityMask('9'), 9);
  assert.equal(effectiveSiteMask(null), DEFAULT_HIDE_IDENTITY_MASK);
  assert.equal(effectiveSiteMask(0), 0);
});

test('a part is hidden only when the property AND the site say so', () => {
  // EACH test property: price + rent & rates + building name + street number.
  const h = 836;
  assert.deepEqual(
    Object.entries(hiddenParts(h, null)).filter(([k, v]) => k !== 'bits' && v).map(([k]) => k),
    ['streetNumber', 'building'],
    'default site: address parts only',
  );
  const all = hiddenParts(h, HIDE_IDENTITY_ALL);
  assert.equal(all.price, true);
  assert.equal(all.rentRates, true);
  assert.equal(all.agents, false);
  assert.equal(hiddenParts(h, 0).bits, 0, 'a site honouring nothing hides nothing');
  assert.equal(hiddenParts(1 | 8, 1).agents, true);
  assert.equal(hiddenParts(1 | 8, 1).pics, false);
  assert.equal(hiddenParts(null, HIDE_IDENTITY_ALL).bits, 0);
});

// AgentAB: the managing agent stands in for every property's agents, for everyone.
const agentAb = (extra = {}) => buildHideContext({
  advertiserId: 7,
  advertiser: { name: 'Their site', logo_url: '/l.webp', stand_in: { name: 'SHW', phone: '01273 876 200' } },
  ...extra,
});
const rowOf826 = () => ({
  pid: 1, hideidentity: 4, streetnumber: '12', cids: ',826,', dids: ',2554,', dealswith: ',103171,',
  shared_by_agent_nid: '5', shared_by_agent_name: 'Someone', shared_contact_cids: ',99,', share_conversation_id: '3',
});

test('with a stand-in nobody sees the real agents', () => {
  for (const extra of [
    {},
    { user: { role: 8 } },
    { user: { role: 32, neg_id: 103171, userId: 1 }, viewerOrg: { cid: '826', did: '2554', nid: '103171' } },
  ]) {
    const ctx = agentAb(extra);
    const row = rowOf826();
    assert.equal(maskPropertyRows([row], ctx), true);
    assert.equal(row.cids, ',site7,');
    assert.equal(row.dids + row.dealswith, '');
    assert.deepEqual(Object.keys(row).filter((k) => k.startsWith('share')), []);
    const { companies } = pruneCompanies({ rows: [row], companies: [{ c: '826' }, { c: '99' }], agentsHidden: true, ctx });
    assert.deepEqual(companies.map((c) => [c.c, c.name, c.phone, c.logo_url]), [['site7', 'SHW', '01273 876 200', '']]);
  }
});

test('a stand-in leaves the other parts to the usual rules', () => {
  const hidden = rowOf826();
  maskPropertyRow(hidden, agentAb());
  assert.equal(hidden.streetnumber, '');
  const admins = rowOf826();
  maskPropertyRow(admins, agentAb({ user: { role: 8 } }));
  assert.equal(admins.streetnumber, '12');
});

test('a stand-in site looks up every agent: they may still filter by their own agency', () => {
  const user = { role: 8, neg_id: 1, userId: 1 };
  assert.equal(needsViewerOrg(agentAb({ user }), user), true);
  assert.equal(needsViewerOrg(buildHideContext({ advertiserId: 1, user }), user), false);
});
