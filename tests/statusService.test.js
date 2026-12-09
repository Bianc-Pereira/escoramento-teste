const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validateStatusTransition } = require('../src/services/statusService');

const validTransitions = [
  ['PENDING', 'UNDER_REVIEW'],
  ['PENDING', 'CANCELLED'],
  ['UNDER_REVIEW', 'APPROVED'],
  ['UNDER_REVIEW', 'CANCELLED'],
];

for (const [current, next] of validTransitions) {
  test(`permite ${current} → ${next}`, () => {
    assert.doesNotThrow(() => validateStatusTransition(current, next));
  });
}

const invalidTransitions = [
  ['CANCELLED', 'APPROVED'],
  ['APPROVED', 'PENDING'],
  ['PENDING', 'APPROVED'],
  ['INVALID', 'PENDING'],
  ['PENDING', 'INVALID'],
];

for (const [current, next] of invalidTransitions) {
  test(`rejeita ${current} → ${next}`, () => {
    assert.throws(() => validateStatusTransition(current, next), /status não permitida/);
  });
}
