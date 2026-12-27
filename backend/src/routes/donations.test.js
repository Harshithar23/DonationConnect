import test from 'node:test';
import assert from 'node:assert/strict';
import { moneyDonationAmountSchema, validateRequestGoodsFulfillment } from './donations.js';

test('request-bound goods donations require exact complete fulfillment', () => {
  const needed = [{ item: 'Notebooks', quantity: 50, quantityPledged: 0, unit: 'items' }];
  assert.equal(validateRequestGoodsFulfillment(needed, [{ name: 'Notebooks', quantity: 50 }]).ok, true);
  assert.equal(validateRequestGoodsFulfillment(needed, [{ name: 'Notebooks', quantity: 49 }]).ok, false);
  assert.equal(validateRequestGoodsFulfillment(needed, []).ok, false);
});

test('request-bound goods donations must include every remaining requested item', () => {
  const needed = [
    { item: 'Notebooks', quantity: 50, quantityPledged: 0, unit: 'items' },
    { item: 'Pens', quantity: 20, quantityPledged: 0, unit: 'items' }
  ];
  const donated = [{ name: 'Notebooks', quantity: 50 }];
  assert.equal(validateRequestGoodsFulfillment(needed, donated).ok, false);
});

test('money donation amounts accept fixed choices from ₹1,000 through ₹10,000', () => {
  for (let amount = 1000; amount <= 10000; amount += 1000) {
    assert.equal(moneyDonationAmountSchema.safeParse(amount).success, true);
  }
});

test('money donation amounts reject values outside fixed choices', () => {
  for (const amount of [1, 999, 1500, 10500, 100000]) {
    assert.equal(moneyDonationAmountSchema.safeParse(amount).success, false);
  }
});
