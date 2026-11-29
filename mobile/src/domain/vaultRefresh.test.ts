import test from 'node:test';
import assert from 'node:assert/strict';
import { createVaultRefreshGate } from './vaultRefresh.ts';

test('slow polling is coalesced without blocking a newer explicit refresh', () => {
  const gate = createVaultRefreshGate();
  const poll = gate.begin(true)!;
  assert.equal(gate.begin(true), null);
  const explicit = gate.begin(false)!;
  assert.equal(poll.current(), false);
  poll.finish();
  assert.equal(gate.begin(true), null);
  explicit.finish();
  assert.ok(gate.begin(true));
});

test('a transaction invalidates stale reads before signing; late results cannot replace confirmed state', () => {
  const gate = createVaultRefreshGate();
  const beforeSigning = gate.begin(true)!;
  gate.invalidate();
  const afterConfirmation = gate.begin(false)!;
  assert.equal(beforeSigning.current(), false);
  beforeSigning.finish();
  assert.equal(afterConfirmation.current(), true);
  assert.equal(gate.begin(true), null);
  afterConfirmation.finish();
  assert.ok(gate.begin(true));
});
