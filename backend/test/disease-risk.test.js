const test = require('node:test');
const assert = require('node:assert/strict');
const runDiseaseRiskModel = require('../src/ml/diseaseRiskRunner');

test('disease-risk model works without IoT telemetry', async () => {
  const result = await runDiseaseRiskModel({
    species: 'Cattle',
    ageYears: 5,
    vaccinated: false,
    symptoms: ['fever', 'mouth lesion', 'reduced feeding'],
    mortalityCount: 0,
    recentCases: 4,
    nearbyCases: 2,
    mortalityRate: 5,
  });
  assert.equal(result.used, true);
  assert.equal(result.telemetryAvailable, false);
  assert.ok(['PREDICTED', 'INCONCLUSIVE'].includes(result.state));
  assert.ok(result.predictedDisease);
  assert.ok(result.symptomEvidenceUsed !== undefined);
  assert.ok(result.clinicalEvidenceLayer !== undefined);
  assert.ok(Number(result.confidence) >= 0 && Number(result.confidence) <= 1);
  assert.ok(result.missingTelemetry.includes('temperature'));
});

test('disease-risk model consumes IoT telemetry and baseline deviations when present', async () => {
  const result = await runDiseaseRiskModel({
    species: 'Cattle',
    ageYears: 5,
    vaccinated: false,
    symptoms: ['fever', 'mouth lesion'],
    mortalityCount: 0,
    recentCases: 4,
    nearbyCases: 2,
    mortalityRate: 5,
    telemetry: { temperature: 40.2, heartRate: 95, movement: 35 },
    baselineDeviations: {
      temperature: { deviation: 1.7 },
      heartRate: { deviation: 25 },
      movement: { deviation: -30 },
    },
  });
  assert.equal(result.used, true);
  assert.equal(result.telemetryAvailable, true);
  assert.deepEqual(result.missingTelemetry, []);
  assert.ok(Object.keys(result.probabilities).length >= 3);
});
