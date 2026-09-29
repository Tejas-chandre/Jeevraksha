const test = require('node:test');
const assert = require('node:assert/strict');
const runAMUModel = require('../src/ml/amuRunner');
const runMRLModel = require('../src/ml/mrlRunner');

test('repository AMU artifact performs a structured inference', async () => {
  const result = await runAMUModel({
    animalType: 'Cattle',
    weightKg: 420,
    drug: 'Oxytetracycline',
    doseMl: 8.4,
    treatmentDays: 3,
  });
  assert.ok(result && typeof result === 'object');
  assert.ok(String(result.status || '').length > 0);
  assert.equal(result.tissue, 'Milk');
  assert.ok(Number.isFinite(Number(result.recommendedDose)));
  if (result.runtimeCompatibility) {
    assert.equal(result.runtimeCompatibility.status, 'WARNING');
    assert.ok(result.runtimeCompatibility.artifactSklearnVersion);
    assert.ok(result.runtimeCompatibility.runtimeSklearnVersion);
  }
});

test('repository MRL artifact performs a structured withdrawal inference', async () => {
  const result = await runMRLModel({
    animalType: 'Cattle',
    productType: 'Milk',
    weightKg: 420,
    drug: 'Oxytetracycline',
    doseMl: 8.4,
    prescriptionDate: new Date().toISOString().slice(0, 10),
  });
  assert.ok(result && typeof result === 'object');
  assert.ok(String(result.status || '').length > 0);
  assert.equal(result.tissue, 'Milk');
  assert.ok(Number(result.withdrawalPeriod) >= 0);
  if (result.runtimeCompatibility) {
    assert.equal(result.runtimeCompatibility.status, 'WARNING');
    assert.ok(result.runtimeCompatibility.artifactSklearnVersion);
    assert.ok(result.runtimeCompatibility.runtimeSklearnVersion);
  }
});
