import test from 'node:test';
import assert from 'node:assert/strict';
import { routeFromIntent } from './alertRoute.ts';

test('router normalizes the real Android alert link and its internal route', () => {
  assert.equal(routeFromIntent('argus://alert/aBc_123-xyz'), '/alert/aBc_123-xyz');
  assert.equal(routeFromIntent('/alert/aBc_123-xyz'), '/alert/aBc_123-xyz');
});
test('router rejects transaction parameters, foreign origins and malformed alert intents', () => {
  for (const path of ['argus://alert/x?amount=100', '/alert/x?destination=y', 'https://other.example/alert/x',
    'argus://alert/../x', 'argus://alert/%78', '/alert/', '/alert/' + 'x'.repeat(129), 'argus://freeze/vault', '/', '']) {
    assert.equal(routeFromIntent(path), '/', path);
  }
});
